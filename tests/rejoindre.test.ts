import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RequestEvent } from '@sveltejs/kit'
import { ficheDe, proprietesNotion } from '../src/lib/server/rejoindre'

// Route d'inscription des bénévoles : faux CiviCRM, faux Notion (fetch
// intercepté) et faux mailer. Aucun appel réseau réel.
const mail = vi.hoisted(() => ({
	configured: true,
	sent: [] as { to: string; subject: string; text: string; html?: string; replyTo?: string }[]
}))
vi.mock('$lib/server/mailer', () => ({
	isMailConfigured: () => mail.configured,
	sendMail: (m: { to: string; subject: string; text: string }) => {
		mail.sent.push(m)
		return Promise.resolve()
	}
}))

const env = vi.hoisted((): Record<string, string | undefined> => ({
	CIVICRM_BASE_URL: 'https://civicrm.test',
	CIVICRM_API_KEY: 'key',
	CIVICRM_SITE_KEY: 'site',
	ONBOARDING_TOKEN_SECRET: 'secret-jeton',
	NOTION_API_KEY: 'cle-lecture',
	NOTION_API_KEY_INSCRIPTIONS: 'cle-inscriptions',
	NOTION_INSCRIPTIONS_DATABASE_ID: 'base-inscriptions'
}))
vi.mock('$env/dynamic/private', () => ({ env }))

interface Call {
	entity: string
	action: string
	params: Record<string, unknown>
}
interface NotionCall {
	method: string
	path: string
	body: Record<string, unknown> | null
	auth: string | null
}

let civiCalls: Call[] = []
let notionCalls: NotionCall[] = []
let civi: Record<string, (p: Record<string, unknown>) => unknown> = {}
let civiEnPanne = false
let notionEnPanne = false

// Colonnes de la base Notion, telles que l'API les décrit.
const SCHEMA = {
	properties: {
		Prénom: { type: 'rich_text' },
		Nom: { type: 'title' },
		Date: { type: 'date' },
		'Heure d’envoi': { type: 'rich_text' },
		'Je souhaite devenir :': { type: 'multi_select', multi_select: { options: [] } },
		Ville: { type: 'rich_text' },
		'Numéro du département': { type: 'rich_text' },
		Lieu: { type: 'rich_text' },
		Notes: { type: 'rich_text' },
		Intégré: { type: 'checkbox' },
		'Êtes vous sur présent sur Discord «PauseIA»?': {
			type: 'select',
			select: { options: [{ name: 'Oui' }, { name: 'Non' }] }
		},
		'Sur discord, quel est votre nom d’utilisateur ?': { type: 'rich_text' },
		Email: { type: 'email' },
		Téléphone: { type: 'phone_number' },
		'Groupe pas encore là': { type: 'rich_text' }
	}
}

function installFetch() {
	vi.stubGlobal(
		'fetch',
		vi.fn((input: string | URL | Request, init?: RequestInit) => {
			try {
				return Promise.resolve(repondre(input, init))
			} catch (e) {
				return Promise.reject(e as Error)
			}
		})
	)
}

function repondre(input: string | URL | Request, init?: RequestInit): Response {
	const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
	const c = /\/civicrm\/ajax\/api4\/([^/]+)\/([^/?]+)/.exec(url)
	if (c) {
		if (civiEnPanne) return new Response('panne', { status: 500 })
		const params = JSON.parse(
			new URLSearchParams(String(init?.body ?? '')).get('params') ?? '{}'
		) as Record<string, unknown>
		civiCalls.push({ entity: c[1], action: c[2], params })
		const h = civi[`${c[1]}.${c[2]}`] as ((p: Record<string, unknown>) => unknown) | undefined
		return Response.json(h ? h(params) : { values: [] })
	}
	if (url.startsWith('https://api.notion.com/v1/')) {
		if (notionEnPanne) return new Response('panne', { status: 500 })
		const path = url.slice('https://api.notion.com/v1/'.length)
		const method = init?.method ?? 'GET'
		const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
		const auth = new Headers(init?.headers).get('Authorization')
		notionCalls.push({ method, path, body, auth })
		if (method === 'GET' && path.startsWith('databases/')) return Response.json(SCHEMA)
		return Response.json({ id: 'page-1' })
	}
	if (url.startsWith('https://geo.api.gouv.fr/communes?lat=')) {
		return Response.json([{ codeDepartement: '33' }])
	}
	throw new Error(`fetch inattendu : ${url}`)
}

const post = async (body: Record<string, unknown>) => {
	const { POST } = await import('../src/routes/api/rejoindre/+server')
	const request = new Request('https://pauseia.fr/api/rejoindre', {
		method: 'POST',
		body: JSON.stringify(body)
	})
	const res = await POST({ request, url: new URL(request.url) } as unknown as RequestEvent)
	return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

const BORDEAUX = { name: 'Bordeaux', lat: 44.84, lon: -0.58, email: 'bordeaux@pauseia.fr' }
const etape1 = {
	etape: 1,
	prenom: 'Ada',
	nom: 'Lovelace',
	email: 'ada@example.org',
	ville: { nom: 'Quimper', departement: '29' }
}
const precisions = {
	telephone: '06 12 34 56 78',
	discordDeja: 'oui',
	groupeLocal: 'oui',
	referent: false,
	discordPseudo: '@ada_l',
	presentation: 'Je veux aider.'
}

/** Passe l'étape 1 et renvoie le jeton. */
async function inscrire(ville: Record<string, unknown> = etape1.ville, email?: string) {
	const r = await post({ ...etape1, ville, ...(email ? { email } : {}) })
	expect(r.status).toBe(200)
	return String(r.body.jeton)
}

const notionCree = () => notionCalls.find((c) => c.method === 'POST' && c.path === 'pages')

beforeEach(() => {
	/* L'envoi final pose un verrou par adresse et par jour : chaque test part
	   d'un dossier de verrous neuf, sinon le second envoi serait vu comme un
	   doublon. */
	env.RDV_VERROUS_DIR = mkdtempSync(join(tmpdir(), 'inscription-test-'))
	civiCalls = []
	notionCalls = []
	civi = { 'Contact.create': () => ({ values: [{ id: 42 }] }) }
	civiEnPanne = false
	notionEnPanne = false
	env.NOTION_API_KEY_INSCRIPTIONS = 'cle-inscriptions'
	env.ONBOARDING_TOKEN_SECRET = 'secret-jeton'
	env.CIVICRM_BASE_URL = 'https://civicrm.test'
	mail.configured = true
	mail.sent = []
	installFetch()
	vi.spyOn(console, 'error').mockImplementation(() => undefined)
	vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
	if (env.RDV_VERROUS_DIR) rmSync(env.RDV_VERROUS_DIR, { recursive: true, force: true })
})

describe('étape 1 : CiviCRM', () => {
	it('la fiche dit à l’équipe ce qui a été promis au bénévole', async () => {
		const { mailGroupe } = await import('../src/lib/onboarding/emails')
		const base = {
			prenom: 'Ada',
			nom: 'Lovelace',
			email: 'ada@example.org',
			telephone: '',
			discordDeja: 'non' as const,
			referent: false,
			presentation: ''
		}
		// Sans groupe actif, mais la personne en veut un : un créneau lui est proposé.
		const accueil = mailGroupe({
			...base,
			ville: { nom: 'Angers' },
			groupeLocal: 'oui' as const
		})
		expect(accueil.text).toContain(
			'créneau de 30 minutes avec l’équipe d’accueil lui a été proposé'
		)
		// Elle n'en veut pas : personne ne doit croire qu'on la rappellera.
		const generique = mailGroupe({
			...base,
			ville: { nom: 'Angers' },
			groupeLocal: 'non' as const
		})
		expect(generique.text).toContain('Personne n’a promis de la recontacter')
	})

	it('crée le contact avec la ville dans son adresse (city) et l’ajoute au groupe 4', async () => {
		const r = await post(etape1)
		expect(r.status).toBe(200)
		const cree = civiCalls.find((c) => c.entity === 'Contact' && c.action === 'create')
		expect(cree?.params.values).toMatchObject({ first_name: 'Ada', last_name: 'Lovelace' })
		const chain = cree?.params.chain as Record<string, [string, string, { values: unknown }]>
		expect(chain.email[2].values).toMatchObject({ email: 'ada@example.org' })
		expect(chain.adresse[0]).toBe('Address')
		expect(chain.adresse[2].values).toMatchObject({ contact_id: '$id', city: 'Quimper' })
		const groupe = civiCalls.find((c) => c.entity === 'GroupContact' && c.action === 'save')
		expect(groupe?.params.records).toEqual([{ contact_id: 42, group_id: 4, status: 'Added' }])
	})

	it('contact déjà connu sans adresse : pas de doublon, l’adresse est créée avec la ville', async () => {
		civi['Email.get'] = () => ({ values: [{ contact_id: 7 }] })
		await post(etape1)
		expect(civiCalls.some((c) => c.entity === 'Contact' && c.action === 'create')).toBe(false)
		const adresse = civiCalls.find((c) => c.entity === 'Address' && c.action === 'create')
		expect(adresse?.params.values).toMatchObject({ contact_id: 7, city: 'Quimper' })
		const groupe = civiCalls.find((c) => c.entity === 'GroupContact' && c.action === 'save')
		expect(groupe?.params.records).toEqual([{ contact_id: 7, group_id: 4, status: 'Added' }])
	})

	it('contact déjà connu avec une ville : l’adresse existante n’est pas écrasée', async () => {
		civi['Email.get'] = () => ({ values: [{ contact_id: 7 }] })
		civi['Address.get'] = () => ({ values: [{ id: 3, city: 'Brest' }] })
		await post(etape1)
		expect(civiCalls.some((c) => c.entity === 'Address' && c.action !== 'get')).toBe(false)
	})
})

describe('étape 1 : rien dans Notion, aucun e-mail', () => {
	it('renvoie un jeton sans écrire dans Notion ni envoyer d’e-mail', async () => {
		const r = await post(etape1)
		expect(r.body.jeton).toEqual(expect.any(String))
		expect(notionCalls).toEqual([])
		expect(mail.sent).toEqual([])
	})

	it('CiviCRM en panne : le jeton est quand même rendu, CiviCRM est retenté à la fin', async () => {
		civiEnPanne = true
		const jeton = await inscrire()
		expect(console.error).toHaveBeenCalledWith('[rejoindre] échec CiviCRM :', expect.any(String))
		civiEnPanne = false
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(civiCalls.some((c) => c.entity === 'Contact' && c.action === 'create')).toBe(true)
	})
})

describe('envoi final : une seule ligne Notion, complète', () => {
	it('crée la ligne une fois, colonnes exactes, pseudo dans sa colonne', async () => {
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(r.status).toBe(200)
		const pages = notionCalls.filter((c) => c.method !== 'GET')
		expect(pages).toHaveLength(1)
		expect(pages[0].path).toBe('pages')
		expect(pages[0].auth).toBe('Bearer cle-inscriptions')
		expect(pages[0].body?.parent).toEqual({ database_id: 'base-inscriptions' })
		const props = pages[0].body?.properties as Record<string, unknown>
		expect(props).toMatchObject({
			Prénom: { rich_text: [{ text: { content: 'Ada' } }] },
			Nom: { title: [{ text: { content: 'Lovelace' } }] },
			Email: { email: 'ada@example.org' },
			Téléphone: { phone_number: '06 12 34 56 78' },
			Ville: { rich_text: [{ text: { content: 'Quimper' } }] },
			'Numéro du département': { rich_text: [{ text: { content: '29' } }] },
			Notes: { rich_text: [{ text: { content: 'Je veux aider.' } }] },
			'Êtes vous sur présent sur Discord «PauseIA»?': { select: { name: 'Oui' } },
			'Sur discord, quel est votre nom d’utilisateur ?': {
				rich_text: [{ text: { content: 'ada_l' } }]
			},
			Date: { date: { start: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) as unknown } }
		})
		expect(props).not.toHaveProperty('Groupe pas encore là')
		expect(props).not.toHaveProperty('Intégré')
	})

	it('aucune option de select n’est inventée', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, discordDeja: '', etape: 2, jeton })
		const props = notionCree()?.body?.properties as Record<string, unknown>
		expect(props).not.toHaveProperty('Êtes vous sur présent sur Discord «PauseIA»?')
	})

	it('ville prise dans la liste des groupes : département quand même rempli', async () => {
		const ville = { nom: 'Bordeaux', groupe: BORDEAUX }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		const props = notionCree()?.body?.properties as Record<string, unknown>
		expect(props['Numéro du département']).toEqual({ rich_text: [{ text: { content: '33' } }] })
	})

	it('clé Notion absente : avertissement, aucun appel Notion, les e-mails partent', async () => {
		env.NOTION_API_KEY_INSCRIPTIONS = ''
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(r.status).toBe(200)
		expect(notionCalls).toEqual([])
		expect(mail.sent).toHaveLength(2)
		expect(console.warn).toHaveBeenCalled()
	})

	it('maquette : CiviCRM, Notion et SMTP absents, la personne n’est pas bloquée', async () => {
		env.CIVICRM_BASE_URL = ''
		env.NOTION_API_KEY_INSCRIPTIONS = ''
		mail.configured = false
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(r.status).toBe(200)
		expect(civiCalls).toEqual([])
		expect(notionCalls).toEqual([])
	})

	it('tout ce qui a été tenté a échoué : 503', async () => {
		civiEnPanne = true
		notionEnPanne = true
		mail.configured = false
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(r.status).toBe(503)
	})

	it('jeton absent ou forgé : 400, rien n’est écrit ni envoyé', async () => {
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton: 'faux.jeton' })
		expect(r.status).toBe(400)
		expect(mail.sent).toEqual([])
		expect(notionCalls).toEqual([])
	})

	it('l’ancienne étape 3 (vérification Discord) n’existe plus', async () => {
		const jeton = await inscrire()
		expect((await post({ etape: 3, jeton, discord: 'ada' })).status).toBe(400)
	})
})

describe('secret du jeton', () => {
	it('ONBOARDING_TOKEN_SECRET absent : erreur journalisée, 503, rien n’est enregistré', async () => {
		env.ONBOARDING_TOKEN_SECRET = ''
		const r = await post(etape1)
		expect(r.status).toBe(503)
		expect(civiCalls).toEqual([])
		expect(console.error).toHaveBeenCalledWith(
			expect.stringContaining('ONBOARDING_TOKEN_SECRET manquant')
		)
	})
})

describe('frontière', () => {
	it('pot de miel rempli : succès apparent, rien n’est enregistré', async () => {
		const r = await post({ ...etape1, website: 'http://spam' })
		expect(r.status).toBe(200)
		expect(civiCalls).toEqual([])
	})

	it('champs requis manquants ou invalides : 400', async () => {
		for (const champ of [{ prenom: '' }, { email: 'pas-un-email' }, { ville: null }]) {
			expect((await post({ ...etape1, ...champ })).status).toBe(400)
		}
	})
})

describe('e-mails : routage de la fiche', () => {
	const fiche = () => mail.sent[1]

	it('groupe actif à 35 km ou moins : la fiche part au groupe, avec le vrai pseudo', async () => {
		const ville = { nom: 'Mérignac', departement: '33', groupe: BORDEAUX, distanceKm: 6 }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org', 'bordeaux@pauseia.fr'])
		expect(fiche().subject).toBe('Nouvelle inscription au groupe local de Bordeaux : Ada Lovelace')
		expect(fiche().text).toContain('Discord : ada_l')
		for (const corps of [fiche().text, fiche().html]) {
			expect(corps).not.toMatch(/pris contact|contact-confirme|créneau/i)
		}
	})

	it('l’adresse du groupe vient du serveur, jamais du navigateur', async () => {
		const ville = { nom: 'Bordeaux', groupe: { ...BORDEAUX, email: 'pirate@example.org' } }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(fiche().to).toBe('bordeaux@pauseia.fr')
	})

	it('groupe à plus de 35 km, en création, ou aucun : la fiche part à onboarding@', async () => {
		const villes = [
			{ nom: 'Arcachon', groupe: BORDEAUX, distanceKm: 50 },
			{ nom: 'Angers', groupe: { name: 'Angers', lat: 47.47, lon: -0.55, forming: true } },
			etape1.ville
		]
		for (const ville of villes) {
			mail.sent = []
			// Une adresse par cas : l'envoi final n'est fait qu'une fois par adresse.
			const email = `ada-${ville.nom}@example.org`
			const jeton = await inscrire(ville, email)
			await post({ ...etape1, email, ...precisions, ville, etape: 2, jeton })
			expect(fiche().to).toBe('onboarding@pauseia.fr')
		}
	})

	it('envoi final rejoué : ni seconde ligne Notion, ni e-mails en double', async () => {
		const jeton = await inscrire()
		const un = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(un.status).toBe(200)
		const lignes = notionCalls.filter((c) => c.method === 'POST' && c.path === 'pages').length
		const envoyes = mail.sent.length
		// Double clic, relance réseau, ou jeton renvoyé plus tard.
		const deux = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(deux.status).toBe(200)
		expect(notionCalls.filter((c) => c.method === 'POST' && c.path === 'pages')).toHaveLength(
			lignes
		)
		expect(mail.sent).toHaveLength(envoyes)
	})

	it('sans groupe, souhaite en rejoindre un : lien vers la page de rendez-vous', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(mail.sent[0].text).toContain('https://pauseia.fr/fr/rejoindre/rendez-vous')
	})

	it('ne souhaite pas de groupe : pas de lien de rendez-vous', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, groupeLocal: 'non', etape: 2, jeton })
		expect(mail.sent[0].text).not.toContain('rendez-vous')
	})

	it('référent·e : e-mail des référents, l’équipe Initiatives locales recontacte', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, referent: true, etape: 2, jeton })
		expect(mail.sent[0].text).toContain('équipe Initiatives locales')
	})

	it('référent·e : la fiche part aussi à initiatives@, en plus du destinataire habituel', async () => {
		let jeton = await inscrire()
		await post({ ...etape1, ...precisions, referent: true, etape: 2, jeton })
		expect(fiche().to).toBe('onboarding@pauseia.fr, initiatives@pauseia.fr')
		mail.sent = []
		// Autre adresse : un envoi final n'est fait qu'une fois par adresse et par jour.
		const email = 'ada-non-referente@example.org'
		jeton = await inscrire(etape1.ville, email)
		await post({ ...etape1, email, ...precisions, referent: false, etape: 2, jeton })
		expect(fiche().to).toBe('onboarding@pauseia.fr')
	})
})

describe('écran 4 : téléphone ajouté après coup', () => {
	async function final(precisionsSansTel = { ...precisions, telephone: '' }) {
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisionsSansTel, etape: 2, jeton })
		expect(r.status).toBe(200)
		return String(r.body.jeton)
	}

	it('met à jour la seule colonne Téléphone de la ligne créée, sans e-mail', async () => {
		const jeton = await final()
		notionCalls = []
		mail.sent = []
		const r = await post({ etape: 3, jeton, telephone: '06 98 76 54 32' })
		expect(r.status).toBe(200)
		const maj = notionCalls.filter((c) => c.method !== 'GET')
		expect(maj).toHaveLength(1)
		expect(maj[0]).toMatchObject({
			method: 'PATCH',
			path: 'pages/page-1',
			auth: 'Bearer cle-inscriptions',
			body: { properties: { Téléphone: { phone_number: '06 98 76 54 32' } } }
		})
		expect(mail.sent).toHaveLength(0)
	})

	it('numéro invalide refusé, vide accepté sans appel, jeton faux refusé', async () => {
		const jeton = await final()
		notionCalls = []
		expect((await post({ etape: 3, jeton, telephone: '06 12' })).status).toBe(400)
		expect((await post({ etape: 3, jeton, telephone: '' })).status).toBe(200)
		expect((await post({ etape: 3, jeton: 'faux.jeton', telephone: '0612345678' })).status).toBe(
			400
		)
		expect(notionCalls).toHaveLength(0)
	})

	it('le téléphone de l’écran 2 suit la même validation', async () => {
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, telephone: '12', etape: 2, jeton })
		expect(r.status).toBe(400)
	})
})

describe('colonne « Je souhaite devenir : »', () => {
	const schema = {
		'Je souhaite devenir :': {
			type: 'select',
			select: {
				options: [{ name: 'Référent-e d’un groupe local' }, { name: 'Membre d’un groupe local' }]
			}
		}
	}

	it('membre par défaut, référent·e si la personne l’a demandé', async () => {
		const base = {
			prenom: 'Ada',
			nom: 'Lovelace',
			email: 'ada@example.org',
			telephone: '',
			ville: null,
			discordDeja: '' as const,
			appel: false,
			groupeLocal: 'oui' as const,
			presentation: ''
		}
		const membre = proprietesNotion(schema as never, await ficheDe({ ...base, referent: false }))
		expect(membre['Je souhaite devenir :']).toEqual({
			select: { name: 'Membre d’un groupe local' }
		})
		const referent = proprietesNotion(schema as never, await ficheDe({ ...base, referent: true }))
		expect(referent['Je souhaite devenir :']).toEqual({
			select: { name: 'Référent-e d’un groupe local' }
		})
	})
})
