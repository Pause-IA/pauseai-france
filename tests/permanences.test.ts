import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>)
vi.mock('$env/dynamic/private', () => ({ env }))
import {
	occurrences,
	parEmail,
	type Contributeur,
	type Permanence
} from '../src/lib/onboarding/permanences'
import { suiteDe } from '../src/lib/onboarding/parcours'
import { texteProp } from '../src/lib/server/permanences'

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

	it('exclut les créneaux passés, garde « par téléphone », heure d’été comprise', () => {
		const matin = occurrences([perm({ heure: 9, telephone: true })], [CLEMENCE], NOW)
		expect(matin[0].debut).toBe('2026-12-24T08:00:00.000Z')
		expect(matin[0].telephone).toBe(true)
		const ete = occurrences([perm({ heure: 14.5 })], [CLEMENCE], new Date('2026-07-01T00:00:00Z'))
		expect(ete[0].debut).toBe('2026-07-02T12:30:00.000Z')
	})

	it('sans personne ou personne inconnue des contributeurs : créneau non proposé', () => {
		expect(occurrences([perm({ email: '' })], [CLEMENCE], NOW)).toEqual([])
		expect(occurrences([perm({ email: 'erin@pauseia.fr' })], [CLEMENCE], NOW)).toEqual([])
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
	}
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
	contributeur('erin@pauseia.fr', 'Erin Y')
]

interface Bouchon {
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
				return r({
					results: url.includes('43328fc9') ? PERMANENCES : CONTRIBUTEURS,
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

describe('Calendly (fetch bouchonné)', () => {
	beforeEach(() => {
		env.NOTION_API_KEY_PERMANENCES = 'cle-notion-test'
		env.CALENDLY_TOKENS = JSON.stringify({
			'clemence@pauseia.fr': 'tok-cl',
			'Erin@PauseIA.fr': 'tok-er'
		})
		installerFetch()
	})
	afterEach(() => {
		vi.unstubAllGlobals()
		delete env.CALENDLY_TOKENS
	})

	it('jeton : retire les créneaux pris dans Calendly ; sans jeton + lien : mode lien ; aucun secret exposé', async () => {
		const { creneauxDisponibles } = await serveur()
		const { creneaux: c } = await creneauxDisponibles(NOW)
		expect(c.map((x) => [x.debut, x.prenom, x.telephone, x.calendly])).toEqual([
			['2026-12-17T17:00:00.000Z', 'Clémence', false, undefined],
			['2026-12-17T18:00:00.000Z', 'Romain', false, 'https://calendly.com/romain'],
			['2026-12-18T08:00:00.000Z', 'Erin', true, undefined],
			['2026-12-24T17:30:00.000Z', 'Clémence', false, undefined],
			['2026-12-24T18:00:00.000Z', 'Romain', false, 'https://calendly.com/romain']
		])
		const texte = JSON.stringify(c)
		expect(texte).not.toContain('tok-')
		expect(texte).not.toContain('@')
		// Type 30 min trouvé par le slug du lien Contributeurs.
		const dispo = b.appels.filter((a) => a.url.includes('/event_type_available_times'))
		expect(dispo.map((a) => new URL(a.url).searchParams.get('event_type')).sort()).toEqual([
			ET_CL,
			ET_ER
		])
		// Romain n'a pas de jeton : Calendly jamais interrogé pour lui, réservation serveur refusée.
		const { reserver } = await serveur()
		const r = await reserver(
			{ debut: c[1].debut, membre: c[1].membre, prenom: 'A', email: 'a@b.fr' },
			NOW
		)
		expect(r.status).toBe(400)
		expect(posts()).toHaveLength(0)
		// En-têtes Notion conservés.
		const notion = b.appels.find((a) => a.url.includes('api.notion.com'))
		expect(new Headers(notion?.init?.headers).get('Notion-Version')).toBe('2022-06-28')
	})

	it('aucun jeton : créneaux Notion avec lien affichés en mode lien, ni jeton ni lien masqués', async () => {
		delete env.CALENDLY_TOKENS
		const info = vi.spyOn(console, 'info').mockImplementation(() => undefined)
		const { creneauxDisponibles } = await serveur()
		const { creneaux: c } = await creneauxDisponibles(NOW)
		expect(c.map((x) => [x.prenom, x.calendly])).toEqual([
			['Clémence', 'https://calendly.com/clemence-pauseia/30min'],
			['Clémence', 'https://calendly.com/clemence-pauseia/30min'],
			['Romain', 'https://calendly.com/romain'],
			['Clémence', 'https://calendly.com/clemence-pauseia/30min'],
			['Clémence', 'https://calendly.com/clemence-pauseia/30min'],
			['Romain', 'https://calendly.com/romain']
		])
		// Erin : ni jeton ni lien → masquée, comptée sans donnée personnelle.
		expect(c.some((x) => x.prenom === 'Erin')).toBe(false)
		expect(info).toHaveBeenCalledWith(expect.stringContaining('2 créneau(x) masqué(s)'))
		expect(JSON.stringify(info.mock.calls)).not.toContain('@')
		expect(b.appels.some((a) => a.url.startsWith(API))).toBe(false)
		info.mockRestore()
	})

	it('jeton mais API Calendly en erreur : créneau Notion affiché quand même', async () => {
		env.CALENDLY_TOKENS = JSON.stringify({ 'erin@pauseia.fr': 'tok-inconnu' })
		const err = vi.spyOn(console, 'error').mockImplementation(() => undefined)
		const { creneauxDisponibles } = await serveur()
		const { creneaux: c } = await creneauxDisponibles(NOW)
		expect(c.filter((x) => x.prenom === 'Erin').map((x) => [x.debut, x.calendly])).toEqual([
			['2026-12-18T08:00:00.000Z', undefined],
			['2026-12-25T08:00:00.000Z', undefined]
		])
		err.mockRestore()
	})

	it('lien Calendly : jour présélectionné, identité préremplie', async () => {
		const { lienCalendly } = await import('../src/lib/onboarding/permanences')
		const u = new URL(
			lienCalendly(
				{
					debut: '2026-12-17T18:00:00.000Z',
					telephone: true,
					calendly: 'https://calendly.com/romain/30min'
				},
				{ prenom: 'Ana', nom: 'Lima', email: 'ana@x.fr', telephone: '0601020304' }
			)
		)
		expect(u.origin + u.pathname).toBe('https://calendly.com/romain/30min')
		expect(Object.fromEntries(u.searchParams)).toEqual({
			month: '2026-12',
			date: '2026-12-17',
			name: 'Ana Lima',
			email: 'ana@x.fr',
			location: '0601020304'
		})
	})

	it('réserve via POST /invitees (UTC, Europe/Paris, lieu du type) puis refuse le doublon', async () => {
		const { creneauxDisponibles, reserver } = await serveur()
		const [c] = (await creneauxDisponibles(NOW)).creneaux
		const demande = {
			debut: c.debut,
			membre: c.membre,
			prenom: 'Ada',
			nom: 'Lovelace',
			email: 'ada@example.org',
			telephone: '',
			website: ''
		}
		expect(await reserver(demande, NOW)).toEqual({
			status: 200,
			ok: true,
			prenom: 'Clémence',
			debut: '2026-12-17T17:00:00.000Z'
		})
		expect(posts()).toHaveLength(1)
		const init = posts()[0].init
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tok-cl')
		expect(JSON.parse(String(init?.body))).toEqual({
			event_type: ET_CL,
			start_time: '2026-12-17T17:00:00Z',
			invitee: { name: 'Ada Lovelace', email: 'ada@example.org', timezone: 'Europe/Paris' },
			location: { kind: 'google_conference' }
		})
		const bis = await reserver({ ...demande, email: 'ADA@example.org' }, NOW)
		expect(bis).toMatchObject({ ok: false, status: 409 })
		expect(posts()).toHaveLength(1)
	})

	it('« Visio impossible » : appel sortant vers le numéro donné, numéro exigé', async () => {
		const { creneauxDisponibles, reserver } = await serveur()
		const erin = (await creneauxDisponibles(NOW)).creneaux.find((x) => x.prenom === 'Erin')
		if (!erin) throw new Error('créneau d’Erin attendu')
		const base = {
			debut: erin.debut,
			membre: erin.membre,
			prenom: 'Ada',
			nom: '',
			email: 'ada@example.org',
			website: ''
		}
		expect(await reserver({ ...base, telephone: '' }, NOW)).toMatchObject({
			ok: false,
			status: 400
		})
		expect(posts()).toHaveLength(0)
		expect(await reserver({ ...base, telephone: '06 12 34 56 78' }, NOW)).toMatchObject({
			ok: true,
			prenom: 'Erin'
		})
		expect((JSON.parse(String(posts()[0].init?.body)) as { location: unknown }).location).toEqual({
			kind: 'outbound_call',
			location: '06 12 34 56 78'
		})
	})

	it('créneau pris entre-temps : 409 sans POST ; refus de Calendly : 409 aussi', async () => {
		const { creneauxDisponibles, reserver } = await serveur()
		const [c] = (await creneauxDisponibles(NOW)).creneaux
		const demande = {
			debut: c.debut,
			membre: c.membre,
			prenom: 'Ada',
			nom: '',
			email: 'ada@example.org',
			telephone: '',
			website: ''
		}
		b.dispo[ET_CL] = ['2026-12-24T17:30:00Z']
		expect(await reserver(demande, NOW)).toMatchObject({ ok: false, status: 409 })
		expect(posts()).toHaveLength(0)
		b.dispo[ET_CL] = ['2026-12-17T17:00:00Z']
		b.invitee = { status: 400, body: { title: 'Invalid Argument' } }
		expect(await reserver(demande, NOW)).toMatchObject({ ok: false, status: 409 })
		expect(posts()).toHaveLength(1)
	})

	it('limite de 5 réservations par jour (429) : message clair, membre masqué jusqu’à minuit', async () => {
		const { creneauxDisponibles, reserver } = await serveur()
		const [c] = (await creneauxDisponibles(NOW)).creneaux
		b.invitee = { status: 429, body: { title: 'Too Many Requests' } }
		const r = await reserver(
			{
				debut: c.debut,
				membre: c.membre,
				prenom: 'Ada',
				nom: '',
				email: 'ada@example.org',
				telephone: '',
				website: ''
			},
			NOW
		)
		expect(r).toMatchObject({
			ok: false,
			status: 429,
			error: expect.stringContaining('onboarding@pauseia.fr') as string
		})
		expect((await creneauxDisponibles(NOW)).creneaux.map((x) => x.prenom)).not.toContain('Clémence')
		const demain = new Date('2026-12-17T23:30:00Z')
		expect((await creneauxDisponibles(demain)).creneaux.map((x) => x.prenom)).toContain('Clémence')
	})

	it('pot de miel ou entrée invalide : aucune réservation', async () => {
		const { creneauxDisponibles, reserver } = await serveur()
		const [c] = (await creneauxDisponibles(NOW)).creneaux
		const ok = {
			debut: c.debut,
			membre: c.membre,
			prenom: 'Ada',
			nom: '',
			email: 'ada@example.org',
			telephone: '',
			website: ''
		}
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
	})
})
