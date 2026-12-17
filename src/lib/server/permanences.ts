import { createHash } from 'node:crypto'
import { env as privateEnv } from '$env/dynamic/private'
import { ADRESSE_ACCUEIL, telephoneInvalide } from '$lib/onboarding/parcours'
import {
	depuisHeureParis,
	FUSEAU,
	HORIZON_JOURS,
	jourParis,
	occurrences,
	type Contributeur,
	type Creneau,
	type Occurrence,
	type Permanence
} from '$lib/onboarding/permanences'

// Lecture des bases Notion « BDD - Permanences onboarding PauseIA » et
// « BDD - Contributeurs » pour la page de rendez-vous. Lecture seule, avec la
// clé NOTION_API_KEY_PERMANENCES (jamais NOTION_API_KEY_INSCRIPTIONS).
// Les lignes sont gardées CACHE_MS en mémoire ; les occurrences sont
// recalculées à chaque visite.
//
// Calendly : chaque membre a son jeton personnel (Personal Access Token)
// dans CALENDLY_TOKENS, JSON {"email": "jeton"} (e-mail de Permanences /
// Contributeurs). Les créneaux viennent de Notion seul ; le jeton sert à
// réserver ici (POST /invitees) et à retirer les créneaux déjà pris dans
// Calendly (cache DISPO_MS ; API en erreur : créneau gardé). Sans jeton mais
// avec « Lien calendly », le créneau est proposé et la réservation se termine
// sur Calendly ; sans l'un ni l'autre, il est masqué. Jetons jamais
// journalisés ni envoyés au navigateur.
//
// Un jeton personnel Calendly donne accès au compte entier de la personne,
// pas seulement à ses créneaux : quand quelqu'un quitte l'équipe d'accueil,
// il révoque le sien dans Calendly (Integrations > API & webhooks) et on
// retire sa ligne de CALENDLY_TOKENS. Sans ça, le site garderait un accès à
// l'agenda de quelqu'un qui n'est plus là.

const PERMANENCES = '43328fc9-4b77-8070-8fb6-d216179a8cac'
const CONTRIBUTEURS = '23f28fc9-4b77-8088-977d-ed144f14bdbc'
const CACHE_MS = 5 * 60_000
const CALENDLY = 'https://api.calendly.com'
const DISPO_MS = 60_000
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Prop = Record<string, unknown> & { type: string }
interface Ligne {
	properties: Partial<Record<string, Prop>>
}

/** Texte d'une propriété Notion (titre, texte, e-mail, url, select, formule, personne). */
export function texteProp(p: Prop | undefined): string {
	if (!p) return ''
	const v = p[p.type]
	if (typeof v === 'string') return v
	if (Array.isArray(v)) {
		return v
			.map((x: Record<string, unknown>) =>
				typeof x.plain_text === 'string'
					? x.plain_text
					: String((x.person as { email?: string } | undefined)?.email ?? '')
			)
			.join('')
	}
	if (v && typeof v === 'object') {
		const o = v as Record<string, unknown>
		return typeof o.string === 'string' ? o.string : typeof o.name === 'string' ? o.name : ''
	}
	return ''
}

async function lireBase(cle: string, base: string): Promise<Ligne[]> {
	const lignes: Ligne[] = []
	let curseur: string | undefined
	do {
		const res = await fetch(
			`https://api.notion.com/v1/databases/${encodeURIComponent(base)}/query`,
			{
				method: 'POST',
				headers: {
					Authorization: `Bearer ${cle}`,
					'Notion-Version': '2022-06-28',
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ page_size: 100, ...(curseur ? { start_cursor: curseur } : {}) }),
				signal: AbortSignal.timeout(8000)
			}
		)
		if (!res.ok) throw new Error(`Notion a répondu ${res.status.toString()}`)
		const d = (await res.json()) as { results: Ligne[]; has_more: boolean; next_cursor: string }
		lignes.push(...d.results)
		curseur = d.has_more ? d.next_cursor : undefined
	} while (curseur)
	return lignes
}

async function lire(): Promise<{ permanences: Permanence[]; contributeurs: Contributeur[] }> {
	const cle = privateEnv.NOTION_API_KEY_PERMANENCES
	if (!cle) throw new Error('NOTION_API_KEY_PERMANENCES manquante')
	const [p, c] = await Promise.all([
		lireBase(cle, privateEnv.NOTION_PERMANENCES_DATABASE_ID || PERMANENCES),
		lireBase(cle, privateEnv.NOTION_CONTRIBUTEURS_DATABASE_ID || CONTRIBUTEURS)
	])
	const permanences = p
		.map(({ properties: x }) => ({
			jour: texteProp(x.Jour),
			heure: Number(x.Heure?.number ?? NaN),
			email: texteProp(x.Personne).trim(),
			telephone: x['Visio impossible']?.checkbox === true
		}))
		.filter((x) => x.email)
	const contributeurs = c
		.filter(({ properties: x }) => x.Actif?.checkbox === true)
		.map(({ properties: x }) => ({
			email: texteProp(x.Email),
			prenom: texteProp(x.Nom).trim().split(/\s+/)[0] ?? '',
			calendly: texteProp(x['Lien calendly'])
		}))
	return { permanences, contributeurs }
}

let cache: { t: number; donnees: Awaited<ReturnType<typeof lire>> } | undefined

/** CALENDLY_TOKENS → e-mail (minuscules) → jeton. */
function jetons(): Map<string, string> {
	const brut = privateEnv.CALENDLY_TOKENS
	if (!brut) return new Map()
	try {
		const o = JSON.parse(brut) as Record<string, unknown>
		return new Map(
			Object.entries(o).flatMap(([k, v]) =>
				typeof v === 'string' && v ? [[k.trim().toLowerCase(), v] as const] : []
			)
		)
	} catch {
		console.error('[rendez-vous] CALENDLY_TOKENS illisible (JSON {"email": "jeton"} attendu)')
		return new Map()
	}
}

const empreinte = (email: string) => createHash('sha256').update(email).digest('hex').slice(0, 16)

function calendly(jeton: string, chemin: string, init?: RequestInit): Promise<Response> {
	return fetch(`${CALENDLY}${chemin}`, {
		...init,
		headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' },
		signal: AbortSignal.timeout(8000)
	})
}

async function lireJson<T>(res: Response): Promise<T> {
	if (!res.ok) throw new Error(`Calendly a répondu ${res.status.toString()}`)
	return (await res.json()) as T
}

interface Lieu {
	kind: string
	location?: string
}
interface TypeRdv {
	uri: string
	slug?: string
	duration?: number
	locations?: Lieu[] | null
}
interface Agenda {
	t: number
	type: TypeRdv
	libres: Set<number>
}
const agendas = new Map<string, Agenda>()
/** Membres ayant atteint la limite Calendly du jour → fin du jour de Paris. */
const satures = new Map<string, number>()
// ponytail: mémoire du processus (perdue au redémarrage, non partagée entre
// fonctions Netlify) ; Calendly refuse de toute façon un 2e invité sur un créneau 1:1.
const reservees = new Set<string>()

/** Le type de rendez-vous du membre : slug de son lien Contributeurs, sinon 30 min, sinon le premier. */
async function typeRdv(jeton: string, lien: string): Promise<TypeRdv> {
	const moi = await lireJson<{ resource: { uri: string } }>(await calendly(jeton, '/users/me'))
	const q = new URLSearchParams({ user: moi.resource.uri, active: 'true' })
	const { collection } = await lireJson<{ collection: TypeRdv[] }>(
		await calendly(jeton, `/event_types?${q.toString()}`)
	)
	const slug = /calendly\.com\/[^/]+\/([^/?#]+)/.exec(lien)?.[1]
	const t =
		collection.find((x) => slug && x.slug === slug) ??
		collection.find((x) => x.duration === 30) ??
		collection.at(0)
	if (!t) throw new Error('aucun type de rendez-vous actif')
	return t
}

/** Créneaux libres du membre dans Calendly (cache DISPO_MS, sauf `frais`). */
async function agenda(email: string, jeton: string, lien: string, now: Date, frais: boolean) {
	const a = agendas.get(email)
	if (a && !frais && now.getTime() - a.t < DISPO_MS) return a
	const type = frais && a ? a.type : await typeRdv(jeton, lien)
	const q = new URLSearchParams({
		event_type: type.uri,
		start_time: new Date(now.getTime() + 60_000).toISOString(),
		end_time: new Date(now.getTime() + HORIZON_JOURS * 86_400_000 + 60_000).toISOString()
	})
	const { collection } = await lireJson<{ collection: { status?: string; start_time: string }[] }>(
		await calendly(jeton, `/event_type_available_times?${q.toString()}`)
	)
	const n: Agenda = {
		t: now.getTime(),
		type,
		libres: new Set(
			collection.filter((x) => x.status !== 'unavailable').map((x) => Date.parse(x.start_time))
		)
	}
	agendas.set(email, n)
	return n
}

interface Etat {
	occ: Occurrence[]
	jetons: Map<string, string>
	liens: Map<string, string>
}

/** Occurrences Notion des membres réservables : jeton (hors limite du jour) ou lien Calendly. */
async function preparer(now: Date): Promise<Etat> {
	if (!cache || now.getTime() - cache.t > CACHE_MS) {
		cache = { t: now.getTime(), donnees: await lire() }
	}
	const j = jetons()
	const liens = new Map(
		cache.donnees.contributeurs.map((c: Contributeur) => [
			c.email.trim().toLowerCase(),
			// Seul un lien https://calendly.com/… est gardé (il finit en href côté navigateur).
			/^https:\/\/calendly\.com\/[^\s]+$/.test(c.calendly.trim()) ? c.calendly.trim() : ''
		])
	)
	const tous = occurrences(cache.donnees.permanences, cache.donnees.contributeurs, now)
	const masques = tous.filter((o) => !j.has(o.email) && !liens.get(o.email)).length
	if (masques) {
		console.info(
			`[rendez-vous] ${masques.toString()} créneau(x) masqué(s) : ni jeton ni lien Calendly`
		)
	}
	return {
		occ: tous.filter((o) =>
			j.has(o.email) ? (satures.get(o.email) ?? 0) <= now.getTime() : Boolean(liens.get(o.email))
		),
		jetons: j,
		liens
	}
}

/**
 * Retire les occurrences déjà prises dans le Calendly des membres qui ont un
 * jeton (avec leur type de rendez-vous). Sans jeton ou API en erreur :
 * occurrence gardée, sans type.
 */
async function filtrer(e: Etat, now: Date, frais = '') {
	const emails = [...new Set(e.occ.map((o) => o.email))].filter((x) => e.jetons.has(x))
	const ag = new Map(
		await Promise.all(
			emails.map(async (email) => {
				try {
					const jeton = e.jetons.get(email) ?? ''
					const a = await agenda(email, jeton, e.liens.get(email) ?? '', now, email === frais)
					return [email, a] as const
				} catch (err) {
					console.error(
						'[rendez-vous] Calendly illisible :',
						err instanceof Error ? err.message : err
					)
					return [email, undefined] as const
				}
			})
		)
	)
	return e.occ.flatMap((o): { o: Occurrence; type?: TypeRdv }[] => {
		const a = ag.get(o.email)
		if (!a) return [{ o }]
		return a.libres.has(Date.parse(o.debut)) ? [{ o, type: a.type }] : []
	})
}

/**
 * Pourquoi la liste est vide : la page ne doit pas annoncer « tout est pris »
 * quand rien n'a jamais été proposé.
 * `aucune` : aucune permanence tenue par quelqu'un de joignable (base vide,
 * personne d'actif, aucun jeton Calendly). `complet` : des permanences
 * existent, mais aucun créneau n'est libre. `panne` : Notion ou Calendly
 * n'a pas répondu.
 */
export type Vide = 'aucune' | 'complet' | 'panne'

/** Les créneaux réservables des 14 prochains jours, et pourquoi s'il n'y en a pas. */
export async function creneauxDisponibles(
	now = new Date()
): Promise<{ creneaux: Creneau[]; vide?: Vide }> {
	try {
		const e = await preparer(now)
		const libres = await filtrer(e, now)
		const creneaux = libres.map(({ o }) => ({
			debut: o.debut,
			prenom: o.prenom,
			telephone: o.telephone,
			membre: empreinte(o.email),
			// Sans jeton : réservation sur la page Calendly publique du membre.
			...(e.jetons.has(o.email) ? {} : { calendly: e.liens.get(o.email) })
		}))
		if (creneaux.length) return { creneaux }
		return { creneaux, vide: e.occ.length ? 'complet' : 'aucune' }
	} catch (e) {
		console.error('[rendez-vous] permanences illisibles :', e instanceof Error ? e.message : e)
		return { creneaux: [], vide: 'panne' }
	}
}

const SANS_SAISIE = [
	'google_conference',
	'zoom_conference',
	'microsoft_teams_conference',
	'gotomeeting_conference',
	'webex_conference',
	'inbound_call'
]

/**
 * Le lieu à envoyer à Calendly, selon le type de rendez-vous : undefined si
 * le type n'en a pas, null s'il faut un numéro de téléphone qui manque.
 */
function choisirLieu(lieux: Lieu[] | null | undefined, parTelephone: boolean, tel: string) {
	if (!lieux?.length) return undefined
	if (parTelephone && lieux.some((l) => l.kind === 'outbound_call')) {
		return tel ? { kind: 'outbound_call', location: tel } : null
	}
	const l = lieux.find((x) => SANS_SAISIE.includes(x.kind)) ?? lieux[0]
	if (SANS_SAISIE.includes(l.kind)) return { kind: l.kind }
	if (l.kind === 'outbound_call') return tel ? { kind: l.kind, location: tel } : null
	if (l.kind === 'ask_invitee') {
		return { kind: l.kind, location: tel || 'Visio : lien à envoyer par e-mail' }
	}
	return { kind: l.kind, location: l.location ?? '' } // physical, custom : fixé par l'hôte
}

export type Reservation =
	| { status: number; ok: true; prenom: string; debut: string }
	| { status: number; ok: false; error: string }

const echec = (status: number, error: string): Reservation => ({ status, ok: false, error })
const PRIS = echec(
	409,
	'Ce créneau vient d’être pris ou n’est plus disponible. Choisissez-en un autre dans la liste mise à jour.'
)
const TELEPHONE = echec(400, 'Ce rendez-vous se fait par téléphone : indiquez votre numéro.')

/** Réserve le créneau dans le Calendly du membre (POST /invitees), après revérification. */
export async function reserver(brut: unknown, now = new Date()): Promise<Reservation> {
	if (!brut || typeof brut !== 'object') return echec(400, 'Requête invalide.')
	const d = brut as Record<string, unknown>
	const champ = (k: string) => (typeof d[k] === 'string' ? d[k].trim() : '')
	const [debut, membre, prenom, nom, email, telephone] = [
		'debut',
		'membre',
		'prenom',
		'nom',
		'email',
		'telephone'
	].map(champ)
	// Pot de miel : succès apparent, pour qu'un robot n'apprenne pas qu'il est repéré.
	if (champ('website')) return { status: 200, ok: true, prenom: '', debut }
	if (
		!prenom ||
		prenom.length > 80 ||
		nom.length > 80 ||
		email.length > 200 ||
		!EMAIL.test(email) ||
		telephone.length > 30 ||
		telephoneInvalide(telephone) ||
		Number.isNaN(Date.parse(debut))
	) {
		return echec(400, 'Merci de vérifier votre prénom, votre e-mail et votre numéro.')
	}
	try {
		const e = await preparer(now)
		const iso = new Date(debut).toISOString()
		const cible = e.occ.find((o) => o.debut === iso && empreinte(o.email) === membre)
		if (!cible) return PRIS
		if (!e.jetons.has(cible.email)) return echec(400, 'Ce créneau se réserve sur Calendly.')
		if (cible.telephone && !telephone) return TELEPHONE
		const cle = `${email.toLowerCase()}|${cible.debut}`
		if (reservees.has(cle)) {
			return echec(409, 'Vous avez déjà réservé ce créneau : vérifiez vos e-mails.')
		}
		const libre = (await filtrer({ ...e, occ: [cible] }, now, cible.email)).at(0)
		if (!libre) return PRIS
		if (!libre.type) throw new Error('Calendly illisible')
		const lieu = choisirLieu(libre.type.locations, cible.telephone, telephone)
		if (lieu === null) return TELEPHONE
		const res = await calendly(e.jetons.get(cible.email) ?? '', '/invitees', {
			method: 'POST',
			body: JSON.stringify({
				event_type: libre.type.uri,
				start_time: cible.debut.replace('.000Z', 'Z'),
				invitee: { name: `${prenom} ${nom}`.trim(), email, timezone: FUSEAU },
				...(lieu ? { location: lieu } : {})
			})
		})
		agendas.delete(cible.email)
		if (res.ok) {
			reservees.add(cle)
			return { status: 200, ok: true, prenom: cible.prenom, debut: cible.debut }
		}
		const corps = await res.text().catch(() => '')
		if (res.status === 429 || (res.status === 403 && /limit/i.test(corps))) {
			// Limite Calendly (5 réservations par membre et par jour) : membre masqué jusqu'à minuit.
			const j = jourParis(now)
			const minuit = depuisHeureParis(
				Number(j.slice(0, 4)),
				Number(j.slice(5, 7)),
				Number(j.slice(8)) + 1,
				0
			)
			satures.set(cible.email, minuit.getTime())
			return echec(
				429,
				`${cible.prenom || 'Ce ou cette bénévole'} ne peut plus prendre de rendez-vous en ligne aujourd’hui. Choisissez un créneau avec une autre personne, ou écrivez à ${ADRESSE_ACCUEIL}.`
			)
		}
		if ([400, 404, 409].includes(res.status)) return PRIS
		console.error('[rendez-vous] réservation Calendly refusée :', res.status)
	} catch (err) {
		console.error(
			'[rendez-vous] réservation impossible :',
			err instanceof Error ? err.message : err
		)
	}
	return echec(
		502,
		`La réservation n’a pas abouti. Réessayez dans un instant ou écrivez à ${ADRESSE_ACCUEIL}.`
	)
}
