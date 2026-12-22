import { createHash, randomUUID } from 'node:crypto'
import { env as privateEnv } from '$env/dynamic/private'
import {
	annulationRdv,
	invitationRdv,
	mailAnnulationMembre,
	mailAnnulationVisiteur,
	mailRdvMembre,
	mailRdvVisiteur,
	type RendezVous
} from '$lib/onboarding/emails'
import { ADRESSE_ACCUEIL, telephoneInvalide } from '$lib/onboarding/parcours'
import {
	depuisHeureParis,
	FUSEAU,
	HORIZON_JOURS,
	JOURS,
	jourParis,
	lignesIncomprises,
	occurrences,
	plagesDuTexte,
	parEmail,
	type Contributeur,
	type Creneau,
	type Occurrence,
	type Permanence
} from '$lib/onboarding/permanences'
import { sendMail } from '$lib/server/mailer'
import { liberer, lireVerrou, prendre, prises } from '$lib/server/verrous'
import {
	annulationConfigurable,
	creerJetonAnnulation,
	lireJetonAnnulation
} from '$lib/server/annulationToken'

// Lecture des bases Notion « BDD - Permanences onboarding PauseIA » et
// « BDD - Contributeurs » pour la page de rendez-vous. Lecture seule, avec la
// clé NOTION_API_KEY_PERMANENCES (jamais NOTION_API_KEY_INSCRIPTIONS).
// Les lignes sont gardées CACHE_MS en mémoire ; les occurrences sont
// recalculées à chaque visite.
//
// Un créneau est proposé dès que la permanence a une « Personne » (e-mail)
// qui est un contributeur actif avec un « Email ». Réserver = un e-mail au
// membre (fiche équipe, réponse au visiteur) et un au visiteur (réponse au
// membre, invitation .ics).
// Un créneau réservé est verrouillé (verrous.ts, Netlify Blobs) : retiré de la
// liste, et toute autre réservation du même créneau reçoit 409.
//
// Calendly, facultatif : un membre peut mettre son jeton personnel (Personal
// Access Token) dans CALENDLY_TOKENS, JSON {"email": "jeton"}. Le site
// réserve alors aussi dans son Calendly (POST /invitees) et retire les
// créneaux déjà pris (cache DISPO_MS ; API en erreur : créneau gardé). Une
// panne Calendly n'empêche pas la réservation : les e-mails partent. Jetons
// jamais journalisés ni envoyés au navigateur.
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
	id?: string
	properties: Partial<Record<string, Prop>>
}

/** Les identifiants de fiches liées par une colonne de type relation. */
function relationProp(p: Prop | undefined): string[] {
	const v = p?.type === 'relation' ? p.relation : undefined
	if (!Array.isArray(v)) return []
	return (v as Record<string, unknown>[])
		.map((x) => (typeof x.id === 'string' ? x.id : ''))
		.filter(Boolean)
}

/** Notion écrit les identifiants avec ou sans tirets selon l'endroit. */
const sansTirets = (id: string) => id.replace(/-/g, '')

/** La date d'une colonne de type date, au format AAAA-MM-JJ. */
function dateProp(p: Prop | undefined): string {
	const v = p?.type === 'date' ? (p.date as { start?: string } | null) : undefined
	const d = v?.start
	return typeof d === 'string' ? d.slice(0, 10) : ''
}

/** Texte d'une propriété Notion (titre, texte, e-mail, url, select, formule, personne). */
/**
 * Le prénom d'une propriété Notion de type personne. Notion y donne le nom
 * complet à côté de l'e-mail : c'est ce qui permet de proposer un créneau sans
 * fiche Contributeur. Vide si la colonne est un simple texte.
 */
/* Les intitulés de colonnes ne sont pas devinés : on les rapproche sans
   accents, sans casse et sans ponctuation, et plusieurs intitulés sont
   acceptés, comme pour l'import des groupes locaux. Personne n'a à renommer
   une colonne pour que le site la lise. */
const clefNormale = (v: string) =>
	v
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '')

function colonne(x: Partial<Record<string, Prop>>, noms: string[]): Prop | undefined {
	/* On parcourt les intitulés voulus dans l'ordre, et non les colonnes de la
	   table : quand deux colonnes acceptées coexistent, par exemple « Jour » et
	   « Jours » laissées côte à côte après une migration, c'est toujours la
	   première de la liste qui l'emporte. Sinon le résultat dépendrait de
	   l'ordre où Notion renvoie les propriétés, et une permanence pourrait
	   changer de jour sans que personne n'ait rien touché. */
	const table = Object.entries(x).filter(([, v]) => v) as [string, Prop][]
	for (const voulu of noms.map(clefNormale)) {
		const trouve = table.find(([k]) => clefNormale(k) === voulu)
		if (trouve) return trouve[1]
	}
	return undefined
}

/** Un nombre d'heures, quelle que soit la colonne qui le porte. */
function heureProp(p: Prop | undefined): number {
	if (!p) return NaN
	if (typeof p.number === 'number') return p.number
	/* « 18 h 30 », « 18:30 », « 18h » : écrit à la main dans une colonne de
	   texte plutôt que dans une colonne de nombre. */
	const m = /^\s*(\d{1,2})\s*[h:.]?\s*(\d{2})?/.exec(texteProp(p))
	if (!m) return NaN
	return Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0)
}

/** Les jours d'une colonne, sélection multiple comprise. */
export function joursProp(p: Prop | undefined): string {
	if (!p) return ''
	const v = p[p.type]
	if (Array.isArray(v)) {
		const noms = (v as Record<string, unknown>[])
			.map((x) => (typeof x.name === 'string' ? x.name : (x.plain_text as string | undefined)))
			.filter((x): x is string => Boolean(x))
		if (noms.length) return noms.join(', ')
	}
	return texteProp(p)
}

export function prenomProp(p: Prop | undefined): string {
	const v = p?.[p.type]
	if (!Array.isArray(v)) return ''
	for (const x of v as Record<string, unknown>[]) {
		if (typeof x.name === 'string' && x.name.trim()) return x.name.trim().split(/\s+/)[0]
	}
	return ''
}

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
	/* Ces deux bases sont lues, jamais écrites : la clé de lecture du site
	   suffit, et c'est elle qui sert par défaut. NOTION_API_KEY_PERMANENCES
	   reste possible si on veut un jour une intégration à part, mais une
	   variable de plus est une panne de plus le jour où elle manque. */
	const cle = privateEnv.NOTION_API_KEY_PERMANENCES || privateEnv.NOTION_API_KEY
	if (!cle) throw new Error('Aucune clé Notion : NOTION_API_KEY manquante')
	const [p, c] = await Promise.all([
		lireBase(cle, privateEnv.NOTION_PERMANENCES_DATABASE_ID || PERMANENCES),
		lireBase(cle, privateEnv.NOTION_CONTRIBUTEURS_DATABASE_ID || CONTRIBUTEURS)
	])
	/* Plus de filtre sur « Actif » : la table des permanences décide seule
	   qu'un créneau existe, et cette table-ci ne fait plus qu'apporter le
	   lien Calendly. Pour retirer quelqu'un, on retire sa permanence, là où
	   on se trouve déjà. */
	const contributeurs = c.map(({ id, properties: x }) => ({
		email: texteProp(colonne(x, ['Email', 'E-mail', 'Adresse e-mail', 'Courriel'])),
		prenom:
			texteProp(colonne(x, ['Nom', 'Prénom', 'Nom complet']))
				.trim()
				.split(/\s+/)[0] ?? '',
		calendly: texteProp(colonne(x, ['Lien calendly', 'Calendly', 'Lien de réservation'])),
		...(id ? { id: sansTirets(id) } : {})
	}))
	/* Quand « Personne » est une relation vers les contributeurs, l'adresse
	   n'est plus écrite nulle part : on la retrouve par la fiche liée. Rien à
	   rapprocher, donc rien à mal taper. Une colonne de texte ou de personne
	   reste lue comme avant, pour que les lignes existantes continuent de
	   fonctionner. */
	const parId = new Map(contributeurs.filter((x) => x.id).map((x) => [x.id, x]))
	const permanences: Permanence[] = p.flatMap(({ properties: x }): Permanence[] => {
		const qui = colonne(x, ['Personne', 'Qui', 'Membre', 'Bénévole'])
		const lie = relationProp(qui)
			.map((r) => parId.get(sansTirets(r)))
			.find(Boolean)
		const base = {
			email: (lie?.email || texteProp(qui)).trim(),
			prenom: lie?.prenom || prenomProp(qui),
			telephone: colonne(x, ['Visio impossible', 'Par téléphone'])?.checkbox === true,
			pause: dateProp(colonne(x, ['Pause jusqu’au', "Pause jusqu'au", 'Pause', 'Absent jusqu’au']))
		}
		if (!base.email) return []
		/* Une ligne par personne : sept colonnes, une par jour, chacune portant
		   ses horaires (« 14-16 », « 14-16, 18-19 »). Une cellule vide ne dit
		   rien. C'est la forme la plus lisible pour qui tient la table : la
		   semaine d'une personne se lit sur une ligne. */
		const parJour = JOURS.flatMap((j) => {
			const cel = texteProp(colonne(x, [j])).trim()
			if (!cel) return []
			const plages = plagesDuTexte(cel)
			// Cellule illisible : une entrée sans heure, que lignesIncomprises signale.
			if (!plages.length) return [{ ...base, jour: `${j} ${cel}`, heure: NaN }]
			return plages.map((pl) => ({ ...base, jour: j, heure: pl.heure, fin: pl.fin }))
		})
		if (parJour.length) return parJour
		// Forme précédente : une ligne par plage, avec « Jours », « De » et « À ».
		const fin = heureProp(colonne(x, ['À', 'Fin', 'Heure de fin', "Jusqu'à", 'Fin de plage']))
		return [
			{
				...base,
				jour: joursProp(colonne(x, ['Jour', 'Jours', 'Jour de la semaine'])),
				heure: heureProp(colonne(x, ['Heure', 'De', 'Heure de début', 'Début'])),
				...(Number.isFinite(fin) ? { fin } : {})
			}
		]
	})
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

/** Jeton Calendly du membre, sauf s'il a atteint la limite Calendly du jour. */
function jetonActif(e: Etat, email: string, now: Date): string | undefined {
	return (satures.get(email) ?? 0) <= now.getTime() ? e.jetons.get(email) : undefined
}

/**
 * La salle de visio d'un rendez-vous, fabriquée ici plutôt que demandée à un
 * service : une salle Jitsi existe dès qu'on y entre, il n'y a rien à appeler.
 * Le nom est tiré au hasard sur 128 bits, parce qu'une salle devinable est une
 * salle où un inconnu peut s'asseoir au milieu d'un rendez-vous.
 *
 * Même variable que la Fresque des risques de l'IA, `VISIO_BASE`, pour n'en
 * avoir qu'une à connaître. Mais notre instance par défaut, et non meet.jit.si :
 * depuis août 2023, créer une réunion y demande un compte Google, GitHub ou
 * Facebook. Le service reste gratuit, mais le bénévole devrait se connecter
 * avant chaque rendez-vous, ce qui est exactement l'étape qu'on supprime ici.
 * Les invités, eux, n'ont jamais eu besoin de compte.
 */
function salleVisio(membre: string, visiteur: string): string {
	const base = (privateEnv.VISIO_BASE || 'https://visio.pauseia.fr').replace(/\/+$/, '')
	return `${base}/PauseIA-Accueil-${motDeNom(membre)}-${motDeNom(visiteur)}-${randomUUID().replace(/-/g, '').slice(0, 16)}`
}

/**
 * Un prénom réduit à ce qui passe dans une adresse de salon : sans accents,
 * sans espaces, sans ponctuation. Vide ou illisible, on écrit « Invite »
 * plutôt que de laisser un tiret orphelin.
 */
function motDeNom(v: string): string {
	const m = v
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^A-Za-z0-9]/g, '')
		.slice(0, 20)
	return m || 'Invite'
}

/** Occurrences Notion des membres joignables (contributeur actif avec un e-mail). */
async function preparer(now: Date): Promise<Etat> {
	if (!cache || now.getTime() - cache.t > CACHE_MS) {
		cache = { t: now.getTime(), donnees: await lire() }
	}
	const { permanences, contributeurs } = cache.donnees
	const connus = parEmail(contributeurs.filter((c) => c.email.trim()))
	/* Une ligne qu'on ne sait pas lire ne se voit nulle part : ni sur la page,
	   ni dans Notion, où elle paraît remplie. On la dit ici. */
	for (const pb of lignesIncomprises(permanences)) {
		console.warn(`[rendez-vous] permanence ignorée, ${pb}`)
	}
	const masques = permanences.filter((p) => !connus.has(p.email.toLowerCase())).length
	if (masques) {
		console.info(
			`[rendez-vous] ${masques.toString()} permanence(s) masquée(s) : personne absente des contributeurs actifs avec e-mail`
		)
	}
	return {
		occ: occurrences(permanences, contributeurs, now),
		jetons: jetons(),
		liens: new Map(
			contributeurs.map((c: Contributeur) => [c.email.trim().toLowerCase(), c.calendly])
		)
	}
}

/**
 * Retire les occurrences déjà prises dans le Calendly des membres qui ont un
 * jeton (avec leur type de rendez-vous). Sans jeton ou API en erreur :
 * occurrence gardée, sans type.
 */
async function filtrer(e: Etat, now: Date, frais = '') {
	const emails = [...new Set(e.occ.map((o) => o.email))].filter((x) => jetonActif(e, x, now))
	const ag = new Map(
		await Promise.all(
			emails.map(async (email) => {
				try {
					const jeton = jetonActif(e, email, now) ?? ''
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
 * personne d'actif, ou sans e-mail). `complet` : des permanences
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
		// Store illisible : liste complète ; la réservation revérifie le verrou.
		const pris = await prises().catch((err: unknown) => {
			console.error('[rendez-vous] verrous illisibles :', err instanceof Error ? err.message : err)
			return new Set<string>()
		})
		const libres = (await filtrer(e, now)).filter(({ o }) => !pris.has(cleDe(o)))
		const creneaux = libres.map(({ o }) => ({
			debut: o.debut,
			prenom: o.prenom,
			telephone: o.telephone,
			membre: empreinte(o.email)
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

/** Clé du verrou d'un créneau (voir verrous.ts). */
const cleDe = (o: Occurrence) => `${o.email}|${o.debut}`

/**
 * Annule un rendez-vous : le créneau redevient libre pour tout le monde, et les
 * deux personnes sont prévenues. Appelée sur un clic, jamais à l'ouverture du
 * lien : les antivirus de messagerie ouvrent les liens des e-mails, et un
 * rendez-vous annulé par un scanner serait perdu sans que personne le sache.
 *
 * Un jeton déjà utilisé ou périmé n'est pas une erreur à afficher : le créneau
 * est libre, c'est ce qu'on voulait.
 */
export async function annuler(jeton: unknown): Promise<{ status: number; ok: boolean }> {
	/* Sans ONBOARDING_TOKEN_SECRET, lire un jeton lève : les liens déjà envoyés
	   rendaient alors une erreur 500 et une page blanche. On répond comme à un
	   lien périmé, et on le dit dans les journaux. */
	let cle: string | null = null
	try {
		cle = lireJetonAnnulation(jeton)
	} catch (err) {
		console.error('[rendez-vous] annulation impossible :', err instanceof Error ? err.message : err)
	}
	if (!cle) return { status: 400, ok: false }
	const info = await lireVerrou<{ rdv?: RendezVous }>(cle).catch(() => undefined)
	await liberer(cle).catch((err: unknown) => {
		console.error('[rendez-vous] créneau non libéré :', err instanceof Error ? err.message : err)
	})
	/* Deux clics, ou le lien ouvert des deux côtés : libérer deux fois est sans
	   effet, mais écrire deux fois aux gens se voit. Le premier qui pose ce
	   verrou-ci est le seul à prévenir, par la même écriture conditionnelle que
	   la réservation. Sa clé finit par la même date, donc elle s'oublie avec. */
	const premier = await prendre(`annule|${cle}`, { le: new Date().toISOString() }).catch(() => true)
	if (info?.rdv && premier) {
		for (const m of [mailAnnulationMembre(info.rdv), mailAnnulationVisiteur(info.rdv)]) {
			await sendMail(m).catch((err: unknown) => {
				console.error(
					'[rendez-vous] e-mail d’annulation non envoyé :',
					err instanceof Error ? err.message : err
				)
			})
		}
	}
	return { status: 200, ok: true }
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

/**
 * Réservation dans le Calendly du membre (POST /invitees), après
 * revérification : `pris` si Calendly dit le créneau occupé, `echec` pour
 * toute autre erreur (journalisée ; les e-mails partent quand même).
 */
async function reserverCalendly(
	e: Etat,
	cible: Occurrence,
	jeton: string,
	v: { prenom: string; nom: string; email: string; telephone: string },
	now: Date
): Promise<'ok' | 'pris' | 'echec'> {
	try {
		const libre = (await filtrer({ ...e, occ: [cible] }, now, cible.email)).at(0)
		if (!libre) return 'pris'
		if (!libre.type) throw new Error('Calendly illisible')
		const lieu = choisirLieu(libre.type.locations, cible.telephone, v.telephone)
		if (lieu === null) throw new Error('numéro de téléphone exigé par le type Calendly')
		const res = await calendly(jeton, '/invitees', {
			method: 'POST',
			body: JSON.stringify({
				event_type: libre.type.uri,
				start_time: cible.debut.replace('.000Z', 'Z'),
				invitee: { name: `${v.prenom} ${v.nom}`.trim(), email: v.email, timezone: FUSEAU },
				...(lieu ? { location: lieu } : {})
			})
		})
		agendas.delete(cible.email)
		if (res.ok) return 'ok'
		const corps = await res.text().catch(() => '')
		if (res.status === 429 || (res.status === 403 && /limit/i.test(corps))) {
			// Limite Calendly (5 réservations par membre et par jour) : plus d'appel Calendly jusqu'à minuit.
			const j = jourParis(now)
			const minuit = depuisHeureParis(
				Number(j.slice(0, 4)),
				Number(j.slice(5, 7)),
				Number(j.slice(8)) + 1,
				0
			)
			satures.set(cible.email, minuit.getTime())
		} else if ([400, 404, 409].includes(res.status)) {
			return 'pris'
		}
		console.error('[rendez-vous] réservation Calendly refusée :', res.status)
	} catch (err) {
		console.error(
			'[rendez-vous] réservation Calendly impossible :',
			err instanceof Error ? err.message : err
		)
	}
	return 'echec'
}

/**
 * Réserve le créneau : e-mail au membre puis au visiteur ; en plus, dans le
 * Calendly du membre s'il a un jeton (bonus : une panne Calendly n'empêche
 * pas la réservation).
 */
export async function reserver(brut: unknown, now = new Date()): Promise<Reservation> {
	if (!brut || typeof brut !== 'object') return echec(400, 'Requête invalide.')
	const d = brut as Record<string, unknown>
	const champ = (k: string) => (typeof d[k] === 'string' ? d[k].trim() : '')
	const [debut, membre, prenom, nom, email, telephone, ville] = [
		'debut',
		'membre',
		'prenom',
		'nom',
		'email',
		'telephone',
		'ville'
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
		ville.length > 120 ||
		Number.isNaN(Date.parse(debut))
	) {
		return echec(400, 'Merci de vérifier votre prénom, votre e-mail et votre numéro.')
	}
	let verrou = ''
	try {
		const e = await preparer(now)
		const iso = new Date(debut).toISOString()
		const cible = e.occ.find((o) => o.debut === iso && empreinte(o.email) === membre)
		if (!cible) return PRIS
		if (cible.telephone && !telephone) return TELEPHONE
		// Verrou partagé AVANT Calendly et les e-mails : un seul visiteur par créneau.
		// Gardé si Calendly dit « pris » (le créneau l'est bien), rendu si on échoue.
		const rdvPris: RendezVous = {
			debut: cible.debut,
			membre: { prenom: cible.prenom, email: cible.email },
			parTelephone: cible.telephone,
			...(cible.telephone ? {} : { visio: salleVisio(cible.prenom, prenom) }),
			visiteur: { prenom, nom, email, telephone, ville }
		}
		/* Le verrou garde de quoi prévenir les deux en cas d'annulation : sans
		   cela, libérer le créneau laisserait deux personnes attendre. Mais
		   seulement cela : le nom, le téléphone et la ville de la personne ne
		   servent pas à annuler, et ce magasin n'est pas un fichier de contacts.
		   Ils sont déjà dans l'e-mail du bénévole, qui en est le destinataire. */
		const pourAnnuler: RendezVous = {
			...rdvPris,
			visiteur: { prenom, nom: '', email, telephone: '', ville: '' }
		}
		if (!(await prendre(cleDe(cible), { prenom, le: now.toISOString(), rdv: pourAnnuler }))) {
			return PRIS
		}
		verrou = cleDe(cible)
		const jeton = jetonActif(e, cible.email, now)
		const cal = jeton
			? await reserverCalendly(e, cible, jeton, { prenom, nom, email, telephone }, now)
			: 'sans'
		if (cal === 'pris') return PRIS
		/* Le jeton signe la clé du verrou : le lien d'annulation ne dit rien
		   d'autre que « libère ce créneau ». Sans secret, pas de lien, et le
		   message retombe sur « répondez à cet e-mail ». */
		const rdv: RendezVous = annulationConfigurable()
			? { ...rdvPris, annulation: creerJetonAnnulation(cleDe(cible), now.getTime()) }
			: rdvPris
		try {
			await sendMail({
				...mailRdvMembre(rdv),
				equipe: true,
				icalEvent: {
					method: 'REQUEST',
					filename: 'rendez-vous.ics',
					content: invitationRdv(rdv, 'membre')
				}
			})
		} catch (err) {
			console.error(
				'[rendez-vous] e-mail au membre non envoyé :',
				err instanceof Error ? err.message : err
			)
			// Sans e-mail ni Calendly, le membre ne saurait rien du rendez-vous.
			if (cal !== 'ok') throw err
		}
		try {
			await sendMail({
				...mailRdvVisiteur(rdv),
				icalEvent: { method: 'REQUEST', filename: 'rendez-vous.ics', content: invitationRdv(rdv) }
			})
		} catch (err) {
			console.error(
				'[rendez-vous] e-mail au visiteur non envoyé :',
				err instanceof Error ? err.message : err
			)
		}
		return { status: 200, ok: true, prenom: cible.prenom, debut: cible.debut }
	} catch (err) {
		console.error(
			'[rendez-vous] réservation impossible :',
			err instanceof Error ? err.message : err
		)
		if (verrou) await liberer(verrou).catch(() => undefined)
	}
	return echec(
		502,
		`La réservation n’a pas abouti. Réessayez dans un instant ou écrivez à ${ADRESSE_ACCUEIL}.`
	)
}
