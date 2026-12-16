import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RequestEvent } from '@sveltejs/kit'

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
	DECLARATION_TOKEN_SECRET: 'secret-jeton',
	NOTION_API_KEY: 'cle-lecture',
	NOTION_API_KEY_INSCRIPTIONS: 'cle-inscriptions',
	NOTION_INSCRIPTIONS_DATABASE_ID: 'base-inscriptions',
	DISCORD_BOT_TOKEN: 'jeton-bot',
	DISCORD_GUILD_ID: 'serveur-1'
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

// Faux Discord : membres renvoyés par la recherche, pannes simulées.
interface DiscordCall {
	method: string
	path: string
	body: Record<string, unknown> | null
	auth: string | null
}
let discordCalls: DiscordCall[] = []
let membres: Record<string, unknown>[] = []
let discordEnPanne = false
let mpFermes = false

// Colonnes de la base Notion, telles que l'API les décrit.
const SCHEMA = {
	properties: {
		Nom: { id: 'title', type: 'title' },
		Email: { id: 'e', type: 'email' },
		Téléphone: { id: 't', type: 'phone_number' },
		Ville: { id: 'v', type: 'rich_text' },
		'Numéro du département': { id: 'd', type: 'rich_text' },
		'Groupe local': { id: 'g', type: 'select' },
		'Appel souhaité': { id: 'a', type: 'checkbox' },
		'Référent·e': { id: 'r', type: 'checkbox' },
		Présentation: { id: 'p', type: 'rich_text' },
		'Nom d’utilisateur Discord': { id: 'du', type: 'rich_text' },
		'ID Discord': { id: 'di', type: 'rich_text' }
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
	if (url.startsWith('https://discord.com/api/v10/')) {
		const path = url.slice('https://discord.com/api/v10/'.length)
		const method = init?.method ?? 'GET'
		const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null
		const auth = new Headers(init?.headers).get('Authorization')
		discordCalls.push({ method, path, body, auth })
		if (discordEnPanne) return new Response('panne', { status: 502 })
		if (path.startsWith('guilds/serveur-1/members/search?')) return Response.json(membres)
		if (method === 'POST' && path === 'users/@me/channels') return Response.json({ id: 'mp-1' })
		if (method === 'POST' && path === 'channels/mp-1/messages') {
			return mpFermes
				? Response.json(
						{ code: 50007, message: 'Cannot send messages to this user' },
						{ status: 403 }
					)
				: Response.json({ id: 'message-1' })
		}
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
	discordDeja: 'non',
	appel: false,
	referent: false,
	presentation: 'Je veux aider.'
}

/** Passe l'étape 1 et renvoie le jeton. */
async function inscrire(ville: Record<string, unknown> = etape1.ville) {
	const r = await post({ ...etape1, ville })
	expect(r.status).toBe(200)
	return String(r.body.jeton)
}

const notionCree = () => notionCalls.find((c) => c.method === 'POST' && c.path === 'pages')

beforeEach(() => {
	civiCalls = []
	notionCalls = []
	civi = { 'Contact.create': () => ({ values: [{ id: 42 }] }) }
	civiEnPanne = false
	notionEnPanne = false
	discordCalls = []
	membres = []
	discordEnPanne = false
	mpFermes = false
	env.DISCORD_BOT_TOKEN = 'jeton-bot'
	env.DISCORD_GUILD_ID = 'serveur-1'
	env.NOTION_API_KEY_INSCRIPTIONS = 'cle-inscriptions'
	env.DECLARATION_TOKEN_SECRET = 'secret-jeton'
	mail.configured = true
	mail.sent = []
	installFetch()
	vi.spyOn(console, 'error').mockImplementation(() => undefined)
	vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe('étape 1 : CiviCRM', () => {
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

describe('étape 1 : Notion', () => {
	it('écrit la ligne dans la base des inscriptions, colonnes selon leur type', async () => {
		await post(etape1)
		const page = notionCree()
		expect(page?.body?.parent).toEqual({ database_id: 'base-inscriptions' })
		const props = page?.body?.properties as Record<string, unknown>
		expect(props).toEqual({
			Nom: { title: [{ text: { content: 'Ada Lovelace' } }] },
			Email: { email: 'ada@example.org' },
			Ville: { rich_text: [{ text: { content: 'Quimper' } }] },
			'Numéro du département': { rich_text: [{ text: { content: '29' } }] }
		})
	})

	it('renvoie un jeton, et n’envoie encore aucun e-mail', async () => {
		const r = await post(etape1)
		expect(r.body).toMatchObject({ ok: true })
		expect(typeof r.body.jeton).toBe('string')
		expect(mail.sent).toEqual([])
	})
})

describe('clé Notion des inscriptions', () => {
	it('création et mise à jour signées avec NOTION_API_KEY_INSCRIPTIONS, jamais la clé en lecture', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(notionCalls.some((c) => c.method === 'POST')).toBe(true)
		expect(notionCalls.some((c) => c.method === 'PATCH')).toBe(true)
		for (const c of notionCalls) expect(c.auth).toBe('Bearer cle-inscriptions')
	})

	it('clé absente : avertissement clair, aucun appel Notion, pas de repli', async () => {
		env.NOTION_API_KEY_INSCRIPTIONS = undefined
		const r = await post(etape1)
		expect(r.status).toBe(200)
		expect(notionCalls).toEqual([])
		expect(console.warn).toHaveBeenCalledWith(
			expect.stringContaining('NOTION_API_KEY_INSCRIPTIONS manquante')
		)
	})
})

describe('secret du jeton', () => {
	it('DECLARATION_TOKEN_SECRET absent : erreur journalisée, 503, rien n’est enregistré, pas de repli sur une clé d’API', async () => {
		env.DECLARATION_TOKEN_SECRET = undefined
		const r = await post(etape1)
		expect(r.status).toBe(503)
		expect(r.body.ok).toBe(false)
		expect(typeof r.body.error).toBe('string')
		expect(r.body.jeton).toBeUndefined()
		expect(civiCalls).toEqual([])
		expect(notionCalls).toEqual([])
		expect(console.error).toHaveBeenCalledWith(
			expect.stringContaining('DECLARATION_TOKEN_SECRET manquant')
		)
	})
})

describe('étape 1 : frontière', () => {
	it('pot de miel rempli : succès apparent, rien n’est enregistré', async () => {
		const r = await post({ ...etape1, website: 'http://spam' })
		expect(r.status).toBe(200)
		expect(civiCalls).toEqual([])
		expect(notionCalls).toEqual([])
	})

	it.each([
		['e-mail invalide', { email: 'pas-un-email' }],
		['prénom vide', { prenom: ' ' }],
		['ville absente', { ville: null }],
		['nom trop long', { nom: 'x'.repeat(300) }]
	])('%s : 400, rien n’est enregistré', async (_, champ) => {
		const r = await post({ ...etape1, ...champ })
		expect(r.status).toBe(400)
		expect(civiCalls).toEqual([])
		expect(notionCalls).toEqual([])
	})
})

describe('échecs partiels', () => {
	it('CiviCRM en panne : Notion est quand même écrit, et le log serveur le dit', async () => {
		civiEnPanne = true
		const r = await post(etape1)
		expect(r.status).toBe(200)
		expect(notionCree()).toBeDefined()
		expect(console.error).toHaveBeenCalledWith(
			expect.stringContaining('CiviCRM'),
			expect.anything()
		)
	})

	it('Notion en panne : CiviCRM suffit pour répondre ok', async () => {
		notionEnPanne = true
		const r = await post(etape1)
		expect(r.status).toBe(200)
		expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Notion'), expect.anything())
	})

	it('les deux en panne : 503 et message clair, le formulaire affichera l’erreur', async () => {
		civiEnPanne = true
		notionEnPanne = true
		const r = await post(etape1)
		expect(r.status).toBe(503)
		expect(r.body.ok).toBe(false)
		expect(String(r.body.error)).toMatch(/réessayer/)
	})

	it('Notion en panne à l’étape 1 : la ligne est créée à l’étape 2, rien n’est perdu', async () => {
		notionEnPanne = true
		const jeton = await inscrire()
		notionEnPanne = false
		notionCalls = []
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		const props = notionCree()?.body?.properties as Record<string, unknown>
		expect(props.Email).toEqual({ email: 'ada@example.org' })
		expect(props.Téléphone).toEqual({ phone_number: '06 12 34 56 78' })
	})
})

describe('étape 2 : précisions et e-mails', () => {
	it('met à jour la ligne Notion avec les précisions', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		const maj = notionCalls.find((c) => c.method === 'PATCH' && c.path === 'pages/page-1')
		expect(maj?.body?.properties).toMatchObject({
			Téléphone: { phone_number: '06 12 34 56 78' },
			'Appel souhaité': { checkbox: false },
			'Référent·e': { checkbox: false },
			Présentation: { rich_text: [{ text: { content: 'Je veux aider.' } }] }
		})
	})

	it('cas classique hors groupe : seul le bénévole reçoit un e-mail, l’équipe rien', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org'])
		expect(mail.sent[0].subject).toBe('Bienvenue chez Pause IA, Ada')
		expect(mail.sent[0].text).not.toContain('Choisir mon créneau')
		expect(mail.sent.some((m) => m.to.startsWith('onboarding@'))).toBe(false)
		// L'équipe ne reçoit rien : le mail ne doit pas promettre qu'elle reviendra vers la personne.
		expect(mail.sent[0].text).not.toMatch(/équipe d’accueil a bien reçu|reviendra vers vous/)
	})

	it('cas appel hors groupe : e-mail de bienvenue avec le lien de rendez-vous', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, appel: true, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org'])
		expect(mail.sent[0].text).toContain('Choisir mon créneau')
	})

	it('cas référent·e : e-mail de bienvenue des référents', async () => {
		const jeton = await inscrire()
		await post({ ...etape1, ...precisions, referent: true, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org'])
		expect(mail.sent[0].subject).toMatch(/merci de vouloir animer votre groupe local/)
	})

	it('groupe actif à 35 km ou moins : le groupe reçoit la fiche à son adresse ville@', async () => {
		const ville = { nom: 'Mérignac', departement: '33', groupe: BORDEAUX, distanceKm: 8 }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org', 'bordeaux@pauseia.fr'])
		expect(mail.sent[1].subject).toBe(
			'Nouvelle inscription au groupe local de Bordeaux : Ada Lovelace'
		)
		expect(mail.sent[1].text).toContain('ada@example.org')
		// Plus de bouton « J’ai pris contact » vers une page qui n’existe pas.
		for (const corps of [mail.sent[1].text, mail.sent[1].html]) {
			expect(corps).not.toMatch(/pris contact|contact-confirme/)
		}
	})

	it('l’adresse du groupe vient du serveur, jamais du navigateur', async () => {
		const ville = { nom: 'Bordeaux', groupe: { ...BORDEAUX, email: 'pirate@example.org' } }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org', 'bordeaux@pauseia.fr'])
	})

	it('groupe à plus de 35 km : pas d’e-mail au groupe', async () => {
		const ville = { nom: 'Arcachon', groupe: BORDEAUX, distanceKm: 50 }
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org'])
	})

	it('groupe en création : pas d’e-mail au groupe', async () => {
		const ville = {
			nom: 'Angers',
			groupe: { name: 'Angers', lat: 47.47, lon: -0.55, forming: true }
		}
		const jeton = await inscrire(ville)
		await post({ ...etape1, ...precisions, ville, etape: 2, jeton })
		expect(mail.sent.map((m) => m.to)).toEqual(['ada@example.org'])
	})

	it('jeton absent ou forgé : 400, rien n’est envoyé', async () => {
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton: 'faux.jeton' })
		expect(r.status).toBe(400)
		expect(mail.sent).toEqual([])
		expect(notionCalls).toEqual([])
	})

	it('SMTP non configuré : les données sont enregistrées, la réponse reste ok', async () => {
		mail.configured = false
		const jeton = await inscrire()
		const r = await post({ ...etape1, ...precisions, etape: 2, jeton })
		expect(r.status).toBe(200)
		expect(mail.sent).toEqual([])
		expect(console.error).toHaveBeenCalled()
	})
})

describe('étape 3 : pseudo Discord vérifié par le bot', () => {
	const CAMILLE = {
		user: { id: '111', username: 'camille_m', global_name: 'Camille M' },
		nick: 'Camille (Lyon)'
	}
	const majDiscord = () =>
		notionCalls.find((c) => c.method === 'PATCH' && c.path === 'pages/page-1')?.body?.properties as
			Record<string, unknown> | undefined
	const mp = () => discordCalls.find((c) => c.path === 'channels/mp-1/messages')

	it('membre trouvé : pseudo et ID dans Notion, message privé de bienvenue', async () => {
		membres = [CAMILLE]
		const jeton = await inscrire()
		const r = await post({ etape: 3, jeton, discord: 'camille_m' })
		expect(r).toEqual({ status: 200, body: { ok: true, verifie: true } })
		const recherche = discordCalls[0]
		expect(recherche.method).toBe('GET')
		expect(recherche.path).toBe('guilds/serveur-1/members/search?query=camille_m&limit=10')
		expect(recherche.auth).toBe('Bot jeton-bot')
		expect(majDiscord()).toEqual({
			'Nom d’utilisateur Discord': { rich_text: [{ text: { content: 'camille_m' } }] },
			'ID Discord': { rich_text: [{ text: { content: '111' } }] }
		})
		expect(discordCalls.find((c) => c.path === 'users/@me/channels')?.body).toEqual({
			recipient_id: '111'
		})
		const texte = String(mp()?.body?.content)
		expect(texte).toContain('#présentations')
		expect(texte).toContain('vous')
		expect(texte).not.toMatch(/\p{Extended_Pictographic}/u)
		expect(mp()?.body?.allowed_mentions).toEqual({ parse: [] })
	})

	it('casse différente, @ devant, ou nom affiché / surnom : trouvé quand même', async () => {
		membres = [CAMILLE]
		const jeton = await inscrire()
		for (const saisie of ['@CAMILLE_M', 'camille m', 'CAMILLE (LYON)']) {
			const r = await post({ etape: 3, jeton, discord: saisie })
			expect(r.status, saisie).toBe(200)
			expect(r.body.verifie, saisie).toBe(true)
		}
	})

	it('membre introuvable : 404 et message clair, rien écrit ni envoyé', async () => {
		// La recherche Discord est par préfixe : « camille_m » ne doit pas valider « camille_martin ».
		membres = [{ user: { id: '222', username: 'camille_martin', global_name: null }, nick: null }]
		const jeton = await inscrire()
		const r = await post({ etape: 3, jeton, discord: 'camille_m' })
		expect(r.status).toBe(404)
		expect(r.body.error).toBe(
			'Pseudo introuvable sur le serveur Discord Pause IA. Vérifiez l’orthographe ou rejoignez d’abord le serveur.'
		)
		expect(majDiscord()).toBeUndefined()
		expect(mp()).toBeUndefined()
	})

	it('bot non configuré : pseudo enregistré non vérifié, avertissement, aucun appel Discord', async () => {
		env.DISCORD_BOT_TOKEN = ''
		const jeton = await inscrire()
		const r = await post({ etape: 3, jeton, discord: 'camille_m' })
		expect(r).toEqual({ status: 200, body: { ok: true, verifie: false } })
		expect(discordCalls).toEqual([])
		expect(majDiscord()).toEqual({
			'Nom d’utilisateur Discord': { rich_text: [{ text: { content: 'camille_m' } }] }
		})
		expect(console.warn).toHaveBeenCalled()
	})

	it('Discord en panne : pseudo enregistré non vérifié, la personne n’est pas bloquée', async () => {
		discordEnPanne = true
		const jeton = await inscrire()
		const r = await post({ etape: 3, jeton, discord: 'camille_m' })
		expect(r).toEqual({ status: 200, body: { ok: true, verifie: false } })
		expect(majDiscord()?.['Nom d’utilisateur Discord']).toBeDefined()
		expect(console.warn).toHaveBeenCalled()
	})

	it('messages privés fermés : journalisé, la personne passe quand même', async () => {
		membres = [CAMILLE]
		mpFermes = true
		const jeton = await inscrire()
		const r = await post({ etape: 3, jeton, discord: 'camille_m' })
		expect(r).toEqual({ status: 200, body: { ok: true, verifie: true } })
		expect(majDiscord()?.['ID Discord']).toBeDefined()
		expect(console.warn).toHaveBeenCalled()
	})

	it('jeton absent ou forgé : 400, ni Discord ni Notion', async () => {
		membres = [CAMILLE]
		for (const jeton of [undefined, 'faux.jeton']) {
			const r = await post({ etape: 3, jeton, discord: 'camille_m' })
			expect(r.status).toBe(400)
		}
		expect(discordCalls).toEqual([])
		expect(notionCalls).toEqual([])
	})

	it('pseudo vide ou trop long : 400, rien n’est appelé', async () => {
		const jeton = await inscrire()
		notionCalls = []
		for (const discord of ['', '  ', 'x'.repeat(101), 42]) {
			expect((await post({ etape: 3, jeton, discord })).status).toBe(400)
		}
		expect(discordCalls).toEqual([])
		expect(notionCalls).toEqual([])
	})
})
