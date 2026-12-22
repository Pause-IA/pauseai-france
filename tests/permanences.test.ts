import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>)
vi.mock('$env/dynamic/private', () => ({ env }))
// Faux mailer : aucun e-mail réel. `echoue` : destinataires dont l'envoi lève.
interface MailEnvoye {
	to: string
	replyTo?: string
	subject: string
	text: string
	equipe?: boolean
	icalEvent?: { content: string }
}
const mail = vi.hoisted(() => ({ sent: [] as MailEnvoye[], echoue: new Set<string>() }))
vi.mock('$lib/server/mailer', () => ({
	sendMail: (m: MailEnvoye) => {
		if (mail.echoue.has(m.to)) return Promise.reject(new Error('SMTP en panne'))
		mail.sent.push(m)
		return Promise.resolve()
	}
}))
import {
	lignesIncomprises,
	plagesDuTexte,
	occurrences,
	parEmail,
	type Contributeur,
	type Permanence
} from '../src/lib/onboarding/permanences'
import { suiteDe } from '../src/lib/onboarding/parcours'
import { joursProp, prenomProp, texteProp } from '../src/lib/server/permanences'

// Jeudi 17 décembre 2026, 10 h à Paris (UTC+1).
const NOW = new Date('2026-12-17T09:00:00Z')
const CLEMENCE: Contributeur = {
	email: 'clemence@pauseia.fr',
	prenom: 'Clémence',
	calendly: 'https://calendly.com/clemence-pauseia/30min'
}
const perm = (p: Partial<Permanence>): Permanence => ({
	jour: 'Jeudi',
	heure: 18,
	email: 'Clemence@PauseIA.fr',
	telephone: false,
	...p
})

describe('créneaux de rendez-vous (Notion)', () => {
	it('occurrences hebdomadaires sur 14 jours, à l’heure de Paris', () => {
		const c = occurrences([perm({})], [CLEMENCE], NOW)
		expect(c.map((x) => x.debut)).toEqual([
			'2026-12-17T17:00:00.000Z',
			'2026-12-24T17:00:00.000Z'
			// 31 décembre 18 h : au-delà des 14 jours.
		])
		expect(c[0]).toMatchObject({ prenom: 'Clémence', telephone: false })
	})

	it('une ligne, une plage : découpée en créneaux de trente minutes', () => {
		const c = occurrences([perm({ heure: 18, fin: 20 })], [CLEMENCE], NOW)
		// 18 h → 20 h : quatre créneaux, sur chacun des deux jeudis de l'horizon.
		expect(c.map((x) => x.debut)).toEqual([
			'2026-12-17T17:00:00.000Z',
			'2026-12-17T17:30:00.000Z',
			'2026-12-17T18:00:00.000Z',
			'2026-12-17T18:30:00.000Z',
			'2026-12-24T17:00:00.000Z',
			'2026-12-24T17:30:00.000Z',
			'2026-12-24T18:00:00.000Z',
			'2026-12-24T18:30:00.000Z'
		])
	})

	it('« Pause jusqu’au » : plus de créneau jusqu’à cette date incluse', () => {
		// NOW est le 16 décembre : les jeudis de l'horizon sont les 17 et 24.
		expect(
			occurrences([perm({ pause: '2026-12-17' })], [CLEMENCE], NOW).map((x) => x.debut)
		).toEqual(['2026-12-24T17:00:00.000Z'])
		expect(occurrences([perm({ pause: '2026-12-31' })], [CLEMENCE], NOW)).toEqual([])
		// Pause passée : les créneaux sont revenus d'eux-mêmes.
		expect(occurrences([perm({ pause: '2026-12-01' })], [CLEMENCE], NOW)).toHaveLength(2)
	})

	it('une ligne, plusieurs jours', () => {
		const c = occurrences([perm({ jour: 'Jeudi, Vendredi', heure: 18, fin: 19 })], [CLEMENCE], NOW)
		// Deux jeudis et deux vendredis dans l'horizon, deux créneaux chaque fois.
		expect(c).toHaveLength(8)
		expect(new Set(c.map((x) => x.debut.slice(0, 10))).size).toBe(4)
		expect(occurrences([perm({ jour: 'mardi et jeudi' })], [CLEMENCE], NOW)).toHaveLength(4)
	})

	it('sans heure de fin : un seul créneau, comme avant', () => {
		expect(occurrences([perm({})], [CLEMENCE], NOW)).toHaveLength(2)
	})

	it('plage incohérente : aucun créneau, et signalée', () => {
		expect(occurrences([perm({ heure: 18, fin: 17 })], [CLEMENCE], NOW)).toEqual([])
		expect(occurrences([perm({ heure: 2, fin: 23 })], [CLEMENCE], NOW)).toEqual([])
		expect(lignesIncomprises([perm({ heure: 18, fin: 17 })])).toEqual([
			'plage horaire incohérente, fin avant le début ou trop longue (Jeudi)'
		])
	})

	it('jours d’une sélection multiple Notion', () => {
		expect(
			joursProp({ type: 'multi_select', multi_select: [{ name: 'Jeudi' }, { name: 'Vendredi' }] })
		).toBe('Jeudi, Vendredi')
		expect(joursProp({ type: 'select', select: { name: 'Mardi' } })).toBe('Mardi')
	})

	it('jour saisi librement : accents, casse et précisions acceptés', () => {
		for (const jour of ['jeudi', 'JEUDI', 'Jeudi matin', 'Jeudi (visio)', ' Jeudi ']) {
			expect(occurrences([perm({ jour })], [CLEMENCE], NOW).length, jour).toBe(2)
		}
	})

	it('jour non reconnu : créneau écarté, jamais placé un autre jour, et signalé', () => {
		expect(occurrences([perm({ jour: 'Friday' })], [CLEMENCE], NOW)).toEqual([])
		expect(occurrences([perm({ jour: '' })], [CLEMENCE], NOW)).toEqual([])
		expect(lignesIncomprises([perm({ jour: 'Friday' })])).toEqual(['jour non reconnu : « Friday »'])
		expect(lignesIncomprises([perm({ jour: '' })])).toEqual(['jour non reconnu : « (vide) »'])
		expect(lignesIncomprises([perm({ heure: NaN })])).toEqual([
			'heure absente ou illisible (Jeudi)'
		])
		expect(lignesIncomprises([perm({})])).toEqual([])
	})

	it('exclut les créneaux passés, garde « par téléphone », heure d’été comprise', () => {
		const matin = occurrences([perm({ heure: 9, telephone: true })], [CLEMENCE], NOW)
		expect(matin[0].debut).toBe('2026-12-24T08:00:00.000Z')
		expect(matin[0].telephone).toBe(true)
		const ete = occurrences([perm({ heure: 14.5 })], [CLEMENCE], new Date('2026-07-01T00:00:00Z'))
		expect(ete[0].debut).toBe('2026-07-02T12:30:00.000Z')
	})

	it('sans prénom nulle part : créneau non proposé', () => {
		expect(occurrences([perm({ email: '' })], [CLEMENCE], NOW)).toEqual([])
		expect(occurrences([perm({ email: 'erin@pauseia.fr' })], [CLEMENCE], NOW)).toEqual([])
	})

	it('prénom donné par Notion : créneau proposé sans fiche Contributeur', () => {
		const c = occurrences([perm({ email: 'erin@pauseia.fr', prenom: 'Erin' })], [CLEMENCE], NOW)
		expect(c).toHaveLength(2)
		expect(c[0]).toMatchObject({ prenom: 'Erin', email: 'erin@pauseia.fr' })
	})

	it('aucun contributeur du tout : les permanences suffisent', () => {
		expect(occurrences([perm({ prenom: 'Clémence' })], [], NOW)).toHaveLength(2)
	})

	it('prénom de Notion préféré, fiche Contributeur en repli', () => {
		expect(occurrences([perm({ prenom: 'Clem' })], [CLEMENCE], NOW)[0].prenom).toBe('Clem')
		expect(occurrences([perm({})], [CLEMENCE], NOW)[0].prenom).toBe('Clémence')
	})

	it('rapprochement par e-mail insensible à la casse', () => {
		expect(
			parEmail([{ ...CLEMENCE, email: ' Clemence@PAUSEIA.fr ' }]).get('clemence@pauseia.fr')
		).toBeDefined()
	})

	it('lit l’e-mail d’une formule Notion et le titre', () => {
		expect(texteProp({ type: 'formula', formula: { type: 'string', string: 'a@b.fr' } })).toBe(
			'a@b.fr'
		)
		expect(texteProp({ type: 'title', title: [{ plain_text: 'Clémence D' }] })).toBe('Clémence D')
		expect(texteProp({ type: 'email', email: 'x@y.fr' })).toBe('x@y.fr')
	})

	it('lit le prénom d’une colonne Notion de type personne', () => {
		expect(
			prenomProp({
				type: 'people',
				people: [{ name: 'Clémence Dupont', person: { email: 'c@d.fr' } }]
			})
		).toBe('Clémence')
		// Colonne de texte libre : pas de nom à lire, la fiche Contributeur prendra le relais.
		expect(prenomProp({ type: 'rich_text', rich_text: [{ plain_text: 'c@d.fr' }] })).toBe('')
		expect(prenomProp({ type: 'people', people: [] })).toBe('')
		expect(prenomProp(undefined)).toBe('')
	})
})

describe('écran 4 : lien « Prendre rendez-vous avec l’équipe d’accueil »', () => {
	const BORDEAUX = { name: 'Bordeaux', lat: 44.84, lon: -0.58, email: 'bordeaux@pauseia.fr' }
	it('seulement si la personne veut un groupe et qu’aucun groupe actif n’est à 35 km ou moins', () => {
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: 'oui' })).toBe('accueil')
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: 'non' })).toBe('generique')
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: '' })).toBe('generique')
		expect(
			suiteDe({ ville: { nom: 'Mérignac', groupe: BORDEAUX, distanceKm: 6 }, groupeLocal: 'oui' })
		).toBe('groupe')
		expect(
			suiteDe({ ville: { nom: 'Arcachon', groupe: BORDEAUX, distanceKm: 50 }, groupeLocal: 'oui' })
		).toBe('accueil')
		const angers = { name: 'Angers', lat: 47.47, lon: -0.55, forming: true }
		expect(suiteDe({ ville: { nom: 'Angers', groupe: angers }, groupeLocal: 'oui' })).toBe(
			'accueil'
		)
	})
})

// ── Calendly : disponibilité réelle et réservation côté serveur ──
// fetch est TOUJOURS bouchonné : une URL inconnue fait échouer le test, aucun
// appel réel à Calendly ni à Notion.
const API = 'https://api.calendly.com'
const ET_CL = `${API}/event_types/et-cl`
const ET_ER = `${API}/event_types/et-er`
const sel = (name: string) => ({ type: 'select', select: { name } })
const num = (n: number) => ({ type: 'number', number: n })
const pers = (email: string) => ({ type: 'people', people: [{ person: { email } }] })
const coche = (b: boolean) => ({ type: 'checkbox', checkbox: b })
const PERMANENCES = [
	{ Jour: sel('Jeudi'), Heure: num(18), Personne: pers('clemence@pauseia.fr') },
	{ Jour: sel('Jeudi'), Heure: num(18.5), Personne: pers('clemence@pauseia.fr') },
	{ Jour: sel('Jeudi'), Heure: num(19), Personne: pers('romain@pauseia.fr') },
	{
		Jour: sel('Vendredi'),
		Heure: num(9),
		Personne: pers('erin@pauseia.fr'),
		'Visio impossible': coche(true)
	},
	{ Jour: sel('Jeudi'), Heure: num(20), Personne: pers('antonin@pauseia.fr') }
].map((properties) => ({ properties }))
const contributeur = (email: string, nom: string, lien = '') => ({
	properties: {
		Actif: coche(true),
		Email: { type: 'email', email },
		Nom: { type: 'title', title: [{ plain_text: nom }] },
		'Lien calendly': { type: 'url', url: lien }
	}
})
const CONTRIBUTEURS = [
	contributeur(
		'clemence@pauseia.fr',
		'Clémence Dupont',
		'https://calendly.com/clemence-pauseia/30min'
	),
	contributeur('romain@pauseia.fr', 'Romain X', 'https://calendly.com/romain'),
	contributeur('erin@pauseia.fr', 'Erin Y'),
	// Actif, mais sans « Email » : ses permanences ne sont pas proposées.
	contributeur('', 'Antonin Z')
]

interface Bouchon {
	/** Lignes Notion à servir, à la place des tables par défaut. */
	lignes?: { permanences: unknown[]; contributeurs: unknown[] }
	dispo: Record<string, string[]>
	invitee: { status: number; body?: unknown }
	appels: { url: string; init?: RequestInit }[]
}
let b: Bouchon

function installerFetch() {
	b = {
		dispo: {
			[ET_CL]: ['2026-12-17T17:00:00Z', '2026-12-24T17:30:00Z'],
			[ET_ER]: ['2026-12-18T08:00:00Z']
		},
		invitee: { status: 201, body: { resource: { uri: `${API}/invitees/x` } } },
		appels: []
	}
	vi.stubGlobal(
		'fetch',
		vi.fn((url: string, init?: RequestInit) => {
			b.appels.push({ url, init })
			const u = new URL(url)
			const jeton = new Headers(init?.headers).get('Authorization')
			const r = (body: unknown, status = 200) => Promise.resolve(Response.json(body, { status }))
			if (u.hostname === 'api.notion.com') {
				const perm = url.includes('43328fc9')
				return r({
					results: perm
						? (b.lignes?.permanences ?? PERMANENCES)
						: (b.lignes?.contributeurs ?? CONTRIBUTEURS),
					has_more: false
				})
			}
			if (u.origin !== API) throw new Error(`URL non bouchonnée : ${url}`)
			const qui = jeton === 'Bearer tok-cl' ? 'cl' : jeton === 'Bearer tok-er' ? 'er' : ''
			if (!qui) return r({ title: 'Unauthenticated' }, 401)
			if (u.pathname === '/users/me') return r({ resource: { uri: `${API}/users/u-${qui}` } })
			if (u.pathname === '/event_types') {
				expect(u.searchParams.get('user')).toBe(`${API}/users/u-${qui}`)
				return r({
					collection:
						qui === 'cl'
							? [
									{ uri: `${API}/event_types/et-60`, slug: '60min', duration: 60, active: true },
									{
										uri: ET_CL,
										slug: '30min',
										duration: 30,
										active: true,
										locations: [{ kind: 'google_conference' }]
									}
								]
							: [
									{
										uri: ET_ER,
										slug: 'appel',
										duration: 30,
										active: true,
										locations: [{ kind: 'outbound_call' }]
									}
								]
				})
			}
			if (u.pathname === '/event_type_available_times') {
				const et = u.searchParams.get('event_type') ?? ''
				return r({
					collection: (b.dispo[et] ?? []).map((start_time) => ({ status: 'available', start_time }))
				})
			}
			if (u.pathname === '/invitees' && init?.method === 'POST') {
				return r(b.invitee.body ?? {}, b.invitee.status)
			}
			throw new Error(`URL non bouchonnée : ${url}`)
		})
	)
}

async function serveur() {
	vi.resetModules()
	return import('../src/lib/server/permanences')
}
const posts = () => b.appels.filter((a) => a.url.endsWith('/invitees'))

const ADA = { prenom: 'Ada', nom: 'Lovelace', email: 'ada@example.org', telephone: '' }
const demandeDe = (c: { debut: string; membre: string }, en_plus: Record<string, string> = {}) => ({
	debut: c.debut,
	membre: c.membre,
	...ADA,
	ville: 'Aurillac',
	website: '',
	...en_plus
})

describe('rendez-vous : e-mails, Calendly facultatif (fetch et mailer bouchonnés)', () => {
	beforeEach(() => {
		env.NOTION_API_KEY_PERMANENCES = 'cle-notion-test'
		env.CALENDLY_TOKENS = JSON.stringify({
			'clemence@pauseia.fr': 'tok-cl',
			'Erin@PauseIA.fr': 'tok-er'
		})
		mail.sent = []
		mail.echoue.clear()
		// Verrous de créneaux : repli fichier, un dossier neuf par test.
		env.RDV_VERROUS_DIR = mkdtempSync(join(tmpdir(), 'rdv-test-'))
		installerFetch()
		vi.spyOn(console, 'info').mockImplementation(() => undefined)
	})
	afterEach(() => {
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
		delete env.CALENDLY_TOKENS
		rmSync(env.RDV_VERROUS_DIR ?? '', { recursive: true, force: true })
	})

	async function creneaux() {
		const m = await serveur()
		return { ...m, c: (await m.creneauxDisponibles(NOW)).creneaux }
	}
	const de = (c: { prenom: string }[], prenom: string) => {
		const x = c.find((y) => y.prenom === prenom)
		if (!x) throw new Error(`créneau de ${prenom} attendu`)
		return x as { debut: string; membre: string; prenom: string }
	}

	it('sans NOTION_API_KEY_PERMANENCES, la clé de lecture du site sert de repli', async () => {
		delete env.NOTION_API_KEY_PERMANENCES
		env.NOTION_API_KEY = 'cle-lecture-site'
		const { creneauxDisponibles } = await serveur()
		const { creneaux } = await creneauxDisponibles(NOW)
		expect(creneaux.length).toBeGreaterThan(0)
		const notion = b.appels.find((a) => a.url.includes('api.notion.com'))
		expect(new Headers(notion?.init?.headers).get('Authorization')).toBe('Bearer cle-lecture-site')
		delete env.NOTION_API_KEY
	})

	it('horaires écrits dans une cellule de jour', () => {
		expect(plagesDuTexte('14-16')).toEqual([{ heure: 14, fin: 16 }])
		expect(plagesDuTexte('14h-16h30')).toEqual([{ heure: 14, fin: 16.5 }])
		expect(plagesDuTexte('9:30 - 11')).toEqual([{ heure: 9.5, fin: 11 }])
		expect(plagesDuTexte('14-16, 18-19')).toEqual([
			{ heure: 14, fin: 16 },
			{ heure: 18, fin: 19 }
		])
		expect(plagesDuTexte('18h à 20h')).toEqual([{ heure: 18, fin: 20 }])
		expect(plagesDuTexte('')).toEqual([])
		// Illisible : rien, plutôt qu'une moitié de vérité.
		expect(plagesDuTexte('le matin')).toEqual([])
		expect(plagesDuTexte('14-16, nimportequoi')).toEqual([])
	})

	it('une ligne par personne : sept colonnes de jours', async () => {
		// Sans jeton Calendly, aucun filtrage de disponibilités : les créneaux
		// viennent uniquement des cellules de jours.
		delete env.CALENDLY_TOKENS
		b.lignes = {
			permanences: [
				{
					properties: {
						Personne: { type: 'relation', relation: [{ id: 'fiche-clemence' }] },
						Jeudi: { type: 'rich_text', rich_text: [{ plain_text: '18-19' }] },
						Vendredi: { type: 'rich_text', rich_text: [{ plain_text: '' }] }
					}
				}
			],
			contributeurs: [
				{
					id: 'fiche-clemence',
					properties: {
						Email: { type: 'email', email: 'clemence@pauseia.fr' },
						Nom: { type: 'title', title: [{ plain_text: 'Clémence Dupont' }] }
					}
				}
			]
		}
		const { creneauxDisponibles } = await serveur()
		const { creneaux } = await creneauxDisponibles(NOW)
		// Deux jeudis dans l'horizon, deux créneaux de trente minutes chacun.
		expect(creneaux).toHaveLength(4)
		expect(creneaux[0].prenom).toBe('Clémence')
	})

	it('deux colonnes acceptées côte à côte : la première de la liste l’emporte', async () => {
		/* « Jour » et « Jours » laissées ensemble après une migration, avec des
		   valeurs différentes : le jour ne doit pas dépendre de l'ordre où
		   Notion renvoie les propriétés. */
		b.lignes = {
			permanences: [
				{
					properties: {
						Jours: { type: 'multi_select', multi_select: [{ name: 'Lundi' }] },
						Jour: { type: 'select', select: { name: 'Jeudi' } },
						De: { type: 'number', number: 18 },
						Personne: { type: 'relation', relation: [{ id: 'fiche-clemence' }] }
					}
				}
			],
			contributeurs: [
				{
					id: 'fiche-clemence',
					properties: {
						Email: { type: 'email', email: 'clemence@pauseia.fr' },
						Nom: { type: 'title', title: [{ plain_text: 'Clémence Dupont' }] }
					}
				}
			]
		}
		const { creneauxDisponibles } = await serveur()
		const { creneaux } = await creneauxDisponibles(NOW)
		// Jeudi, celui de « Jour », et non lundi.
		expect(creneaux.length).toBeGreaterThan(0)
		expect(
			creneaux.every((c) => c.debut.startsWith('2026-12-17') || c.debut.startsWith('2026-12-24'))
		).toBe(true)
	})

	it('« Personne » en relation : l’adresse vient de la fiche liée, rien à retaper', async () => {
		// Une ligne qui ne porte aucune adresse, seulement un lien vers la fiche.
		b.lignes = {
			permanences: [
				{
					properties: {
						Jours: { type: 'multi_select', multi_select: [{ name: 'Jeudi' }] },
						De: { type: 'number', number: 18 },
						À: { type: 'number', number: 19 },
						Personne: { type: 'relation', relation: [{ id: 'fiche-clemence' }] }
					}
				}
			],
			contributeurs: [
				{
					id: 'fiche-clemence',
					properties: {
						Email: { type: 'email', email: 'clemence@pauseia.fr' },
						Nom: { type: 'title', title: [{ plain_text: 'Clémence Dupont' }] },
						'Lien calendly': { type: 'url', url: 'https://calendly.com/clemence-pauseia/30min' }
					}
				}
			]
		}
		const { creneauxDisponibles } = await serveur()
		const { creneaux } = await creneauxDisponibles(NOW)
		expect(creneaux.length).toBeGreaterThan(0)
		expect(creneaux[0].prenom).toBe('Clémence')
	})

	it('créneau affiché dès que le membre a un e-mail ; sans e-mail : masqué ; aucun secret exposé', async () => {
		const info = vi.mocked(console.info)
		const { c } = await creneaux()
		expect(c.map((x) => [x.debut, x.prenom, x.telephone])).toEqual([
			// Clémence (jeton) : seulement ses heures libres dans Calendly.
			['2026-12-17T17:00:00.000Z', 'Clémence', false],
			// Romain : sans jeton, toutes ses permanences Notion.
			['2026-12-17T18:00:00.000Z', 'Romain', false],
			['2026-12-18T08:00:00.000Z', 'Erin', true],
			['2026-12-24T17:30:00.000Z', 'Clémence', false],
			['2026-12-24T18:00:00.000Z', 'Romain', false]
		])
		expect(c.some((x) => x.prenom === 'Antonin')).toBe(false)
		expect(info).toHaveBeenCalledWith(expect.stringContaining('1 permanence(s) masquée(s)'))
		expect(JSON.stringify(info.mock.calls)).not.toContain('@')
		const texte = JSON.stringify(c)
		expect(texte).not.toContain('tok-')
		expect(texte).not.toContain('@')
		expect(texte).not.toContain('calendly')
		const notion = b.appels.find((a) => a.url.includes('api.notion.com'))
		expect(new Headers(notion?.init?.headers).get('Notion-Version')).toBe('2022-06-28')
	})

	it('jeton mais API Calendly en erreur : créneau Notion affiché quand même', async () => {
		env.CALENDLY_TOKENS = JSON.stringify({ 'erin@pauseia.fr': 'tok-inconnu' })
		vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const { c } = await creneaux()
		expect(c.filter((x) => x.prenom === 'Erin').map((x) => x.debut)).toEqual([
			'2026-12-18T08:00:00.000Z',
			'2026-12-25T08:00:00.000Z'
		])
	})

	it('annulation : créneau rendu, les deux prévenus, événement retiré des agendas', async () => {
		env.ONBOARDING_TOKEN_SECRET = 'secret-de-test'
		const { c, reserver } = await creneaux()
		const mod = await serveur()
		expect(await reserver(demandeDe(c[0]), NOW)).toMatchObject({ ok: true })
		const lien = /\/annuler\?t=([\w.-]+)/.exec(mail.sent.at(-1)?.text ?? '')?.[1]
		expect(lien, 'le lien d’annulation figure dans l’e-mail').toBeTruthy()

		mail.sent = []
		expect(await mod.annuler(decodeURIComponent(lien ?? ''))).toMatchObject({ ok: true })
		// Les deux sont prévenus, et leur agenda retire le rendez-vous.
		expect(mail.sent).toHaveLength(2)
		for (const m of mail.sent) expect(m.icalEvent?.content).toContain('METHOD:CANCEL')
		// Et le créneau est de nouveau proposé.
		const apres = await mod.creneauxDisponibles(NOW)
		expect(apres.creneaux.some((x) => x.debut === c[0].debut)).toBe(true)

		// Un second clic ne réécrit à personne.
		mail.sent = []
		expect(await mod.annuler(decodeURIComponent(lien ?? ''))).toMatchObject({ ok: true })
		expect(mail.sent).toHaveLength(0)
	})

	it('le verrou ne garde que de quoi prévenir, et pas éternellement', async () => {
		env.ONBOARDING_TOKEN_SECRET = 'secret-de-test'
		const { c, reserver } = await creneaux()
		expect(await reserver(demandeDe(c[0]), NOW)).toMatchObject({ ok: true })
		const { lireVerrou, prises } = await import('../src/lib/server/verrous')
		const cle = [...(await prises())][0]
		const v = await lireVerrou<{ rdv?: { visiteur?: Record<string, string> } }>(cle)
		// Prénom et e-mail suffisent pour écrire : le reste n'a rien à faire là.
		expect(v?.rdv?.visiteur).toMatchObject({ prenom: 'Ada', email: 'ada@example.org' })
		expect(v?.rdv?.visiteur).toMatchObject({ nom: '', telephone: '', ville: '' })
	})

	it('annulation sans secret configuré : lien périmé, pas d’erreur 500', async () => {
		delete env.ONBOARDING_TOKEN_SECRET
		const mod = await serveur()
		// Un jeton signé ailleurs, reçu par e-mail avant que le secret disparaisse.
		expect(await mod.annuler('charge.signature')).toMatchObject({ ok: false, status: 400 })
	})

	it('annulation : un jeton inventé ne libère rien', async () => {
		env.ONBOARDING_TOKEN_SECRET = 'secret-de-test'
		const { c, reserver } = await creneaux()
		const mod = await serveur()
		await reserver(demandeDe(c[0]), NOW)
		mail.sent = []
		expect(await mod.annuler('nimportequoi.signature')).toMatchObject({ ok: false, status: 400 })
		expect(mail.sent).toHaveLength(0)
		const apres = await mod.creneauxDisponibles(NOW)
		expect(apres.creneaux.some((x) => x.debut === c[0].debut)).toBe(false)
	})

	it('sans jeton : 2 e-mails (membre puis visiteur), aucun appel Calendly', async () => {
		delete env.CALENDLY_TOKENS
		const { c, reserver } = await creneaux()
		const romain = de(c, 'Romain')
		expect(await reserver(demandeDe(romain, { telephone: '06 12 34 56 78' }), NOW)).toEqual({
			status: 200,
			ok: true,
			prenom: 'Romain',
			debut: '2026-12-17T18:00:00.000Z'
		})
		expect(b.appels.some((a) => a.url.startsWith(API))).toBe(false)
		expect(mail.sent).toHaveLength(2)
		const [membre, visiteur] = mail.sent
		expect(membre).toMatchObject({
			to: 'romain@pauseia.fr',
			replyTo: 'ada@example.org',
			equipe: true
		})
		for (const t of [
			'jeudi 17 décembre à 19 h',
			'Ada Lovelace',
			'ada@example.org',
			'06 12 34 56 78',
			'Aurillac'
		]) {
			expect(membre.text).toContain(t)
		}
		expect(visiteur).toMatchObject({ to: 'ada@example.org', replyTo: 'romain@pauseia.fr' })
		expect(visiteur.equipe).toBeUndefined()
		expect(visiteur.text).toContain('rendez-vous avec Romain le jeudi 17 décembre à 19 h')
		/* La salle est fabriquée à la réservation et envoyée aux deux : personne
		   n'a de lien à transmettre après coup. */
		const salle = /https:\/\/visio\.pauseia\.fr\/PauseIA-Accueil-Romain-Ada-[0-9a-f]{16}/.exec(
			visiteur.text
		)?.[0]
		expect(salle).toBeTruthy()
		expect(membre.text).toContain(salle)
		/* Les lignes d'un .ics sont pliées à 75 octets : on déplie avant de
		   chercher, comme le fait un agenda. */
		const ics = (visiteur.icalEvent?.content ?? '').replace(/\r\n /g, '')
		expect(ics).toContain(`LOCATION:${salle ?? ''}`)
		for (const ligne of (visiteur.icalEvent?.content ?? '').split('\r\n')) {
			expect(Buffer.from(ligne, 'utf8').length, ligne).toBeLessThanOrEqual(75)
		}
		expect(membre.text).not.toContain('Envoyez-lui le lien de visio')
		expect(visiteur.text).not.toContain('vous contactera')
		// Chacun voit le prénom de l'autre dans son agenda, pas le sien.
		expect(membre.icalEvent?.content).toContain('SUMMARY:Rendez-vous d’accueil Pause IA avec Ada')
		expect(visiteur.icalEvent?.content).toContain(
			'SUMMARY:Rendez-vous d’accueil Pause IA avec Romain'
		)
		expect(visiteur.icalEvent?.content).toContain('DTSTART:20261217T180000Z')
		expect(visiteur.icalEvent?.content).toContain('DTEND:20261217T183000Z')
		/* Une invitation, pas une pièce jointe inerte : c'est METHOD:REQUEST,
		   avec organisateur et invité, qui la fait entrer dans l'agenda. */
		for (const m of [membre, visiteur]) {
			expect(m.icalEvent?.content).toContain('METHOD:REQUEST')
			expect(m.icalEvent?.content).toContain('ORGANIZER;CN=Romain:mailto:romain@pauseia.fr')
			expect(m.icalEvent?.content).toContain('STATUS:CONFIRMED')
		}
		expect(membre.icalEvent?.content).toContain('ATTENDEE;CN=Romain')
		expect(visiteur.icalEvent?.content).toContain('mailto:ada@example.org')
		// Et un lien visible, pour les clients qui ignorent le fichier joint.
		for (const m of [membre, visiteur]) {
			expect(m.text).toContain('calendar.google.com/calendar/render')
		}
		// Le pied « bénévole » ne convient pas à une confirmation de rendez-vous.
		expect(visiteur.text).not.toContain('Merci pour votre engagement')
	})

	it('avec jeton : 2 e-mails et un POST /invitees (UTC, Europe/Paris, lieu du type)', async () => {
		const { c, reserver } = await creneaux()
		expect(await reserver(demandeDe(c[0]), NOW)).toMatchObject({ ok: true, prenom: 'Clémence' })
		expect(posts()).toHaveLength(1)
		const init = posts()[0].init
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tok-cl')
		expect(JSON.parse(String(init?.body))).toEqual({
			event_type: ET_CL,
			start_time: '2026-12-17T17:00:00Z',
			invitee: { name: 'Ada Lovelace', email: 'ada@example.org', timezone: 'Europe/Paris' },
			location: { kind: 'google_conference' }
		})
		expect(mail.sent.map((m) => m.to)).toEqual(['clemence@pauseia.fr', 'ada@example.org'])
	})

	it('Calendly en erreur (500, limite du jour) : e-mails envoyés et confirmation', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const { c, reserver, creneauxDisponibles } = await creneaux()
		b.invitee = { status: 500, body: {} }
		expect(await reserver(demandeDe(c[0]), NOW)).toMatchObject({ ok: true, prenom: 'Clémence' })
		expect(posts()).toHaveLength(1)
		expect(mail.sent).toHaveLength(2)
		// Limite Calendly : réservation confirmée, puis plus d'appel Calendly ce jour-là.
		b.invitee = { status: 429, body: { title: 'Too Many Requests' } }
		expect(await reserver(demandeDe(c[3]), NOW)).toMatchObject({ ok: true })
		expect(posts()).toHaveLength(2)
		expect(mail.sent).toHaveLength(4)
		const apres = (await creneauxDisponibles(NOW)).creneaux
		expect(apres.filter((x) => x.prenom === 'Clémence').length).toBeGreaterThan(0)
	})

	it('doublons : même créneau refusé (verrou) ; Calendly dit « pris » : 409 sans e-mail', async () => {
		const { c, reserver } = await creneaux()
		expect(await reserver(demandeDe(c[0]), NOW)).toMatchObject({ ok: true })
		expect(await reserver(demandeDe(c[0], { email: 'ADA@example.org' }), NOW)).toMatchObject({
			ok: false,
			status: 409
		})
		expect(mail.sent).toHaveLength(2)
		b.dispo[ET_CL] = ['2026-12-24T17:30:00Z']
		expect(await reserver(demandeDe(c[0], { email: 'bob@example.org' }), NOW)).toMatchObject({
			ok: false,
			status: 409
		})
		b.dispo[ET_CL] = ['2026-12-24T17:30:00Z']
		b.invitee = { status: 409, body: {} }
		expect(await reserver(demandeDe(c[3], { email: 'bob@example.org' }), NOW)).toMatchObject({
			ok: false,
			status: 409
		})
		expect(mail.sent).toHaveLength(2)
	})

	it('sans jeton : créneau pris par un visiteur → 409 sans e-mail pour le second, et retiré de la liste', async () => {
		delete env.CALENDLY_TOKENS
		const { c, reserver, creneauxDisponibles } = await creneaux()
		const [r1, r2] = c.filter((x) => x.prenom === 'Romain')
		expect(await reserver(demandeDe(r1), NOW)).toMatchObject({ ok: true })
		expect(await reserver(demandeDe(r1, { email: 'bob@example.org' }), NOW)).toMatchObject({
			ok: false,
			status: 409
		})
		expect(mail.sent).toHaveLength(2)
		// Autre instance (modules rechargés) : le verrou tient toujours.
		const autre = await serveur()
		const apres = (await autre.creneauxDisponibles(NOW)).creneaux
		expect(apres.some((x) => x.debut === r1.debut && x.membre === r1.membre)).toBe(false)
		expect(apres.some((x) => x.debut === r2.debut && x.membre === r2.membre)).toBe(true)
		expect(await creneauxDisponibles(NOW)).toEqual({ creneaux: apres })
		// Créneau différent : accepté.
		expect(await autre.reserver(demandeDe(r2, { email: 'bob@example.org' }), NOW)).toMatchObject({
			ok: true
		})
		expect(mail.sent).toHaveLength(4)
	})

	it('verrou : deux réservations simultanées du même créneau, une seule passe', async () => {
		delete env.CALENDLY_TOKENS
		const { c, reserver } = await creneaux()
		const r = de(c, 'Romain')
		const res = await Promise.all([
			reserver(demandeDe(r), NOW),
			reserver(demandeDe(r, { email: 'bob@example.org' }), NOW)
		])
		expect(res.map((x) => x.status).sort()).toEqual([200, 409])
		expect(mail.sent).toHaveLength(2)
	})

	it('Netlify, store Blobs indisponible : liste complète et réservation acceptée (console.error)', async () => {
		delete env.CALENDLY_TOKENS
		vi.stubEnv('AWS_LAMBDA_FUNCTION_NAME', 'sveltekit-render')
		vi.doMock('@netlify/blobs', () => ({
			getStore: () => {
				throw new Error('MissingBlobsEnvironmentError')
			}
		}))
		const erreur = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		try {
			const { c, reserver } = await creneaux()
			expect(c.length).toBeGreaterThan(0)
			expect(await reserver(demandeDe(de(c, 'Romain')), NOW)).toMatchObject({ ok: true })
			expect(mail.sent).toHaveLength(2)
			expect(erreur.mock.calls.map((x) => String(x[0]))).toEqual([
				'[rendez-vous] verrous illisibles :',
				'[rendez-vous] verrou indisponible :'
			])
		} finally {
			vi.unstubAllEnvs()
			vi.doUnmock('@netlify/blobs')
		}
	})

	it('« Visio impossible » : numéro exigé, appel sortant vers ce numéro', async () => {
		const { c, reserver } = await creneaux()
		const erin = de(c, 'Erin')
		expect(await reserver(demandeDe(erin), NOW)).toMatchObject({ ok: false, status: 400 })
		expect(posts()).toHaveLength(0)
		expect(await reserver(demandeDe(erin, { telephone: '06 12 34 56 78' }), NOW)).toMatchObject({
			ok: true,
			prenom: 'Erin'
		})
		expect((JSON.parse(String(posts()[0].init?.body)) as { location: unknown }).location).toEqual({
			kind: 'outbound_call',
			location: '06 12 34 56 78'
		})
		expect(mail.sent[1].text).toContain('Erin vous appellera')
	})

	it('e-mail au membre en échec sans Calendly : 502, rien au visiteur', async () => {
		delete env.CALENDLY_TOKENS
		vi.spyOn(console, 'error').mockImplementation(() => undefined)
		mail.echoue.add('romain@pauseia.fr')
		const { c, reserver } = await creneaux()
		expect(await reserver(demandeDe(de(c, 'Romain')), NOW)).toMatchObject({
			ok: false,
			status: 502
		})
		expect(mail.sent).toHaveLength(0)
		// Réservation ratée : le créneau est rendu.
		mail.echoue.clear()
		expect(await reserver(demandeDe(de(c, 'Romain')), NOW)).toMatchObject({ ok: true })
	})

	it('pot de miel ou entrée invalide : ni e-mail ni réservation', async () => {
		const { c, reserver } = await creneaux()
		const ok = demandeDe(c[0])
		expect(await reserver({ ...ok, website: 'http://spam' }, NOW)).toMatchObject({ ok: true })
		expect(await reserver({ ...ok, email: 'pas-un-mail' }, NOW)).toMatchObject({
			ok: false,
			status: 400
		})
		expect(await reserver({ ...ok, prenom: ' ' }, NOW)).toMatchObject({ ok: false, status: 400 })
		expect(await reserver({ ...ok, membre: 'inconnu' }, NOW)).toMatchObject({
			ok: false,
			status: 409
		})
		expect(await reserver(null, NOW)).toMatchObject({ ok: false, status: 400 })
		expect(posts()).toHaveLength(0)
		expect(mail.sent).toHaveLength(0)
	})
})
