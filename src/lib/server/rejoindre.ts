import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { env as privateEnv } from '$env/dynamic/private'
import { localGroups } from '$lib/data/local-groups'
import {
	mailBienvenue,
	mailBienvenueReferent,
	mailGroupe,
	type MailApercu
} from '$lib/onboarding/emails'
import { DISTANCE_MAX_KM, type Inscription, type VilleChoisie } from '$lib/onboarding/parcours'
import { callApi4, setGroups } from './declarationCivi'

// Inscription des bénévoles (/api/rejoindre) : CiviCRM, Notion, e-mails.

// ── Lecture des données envoyées par le formulaire (frontière de confiance) ──

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Texte nettoyé, ou null s'il n'est pas une chaîne ou dépasse `max`. */
function texte(v: unknown, max: number): string | null {
	if (v == null) return ''
	if (typeof v !== 'string') return null
	const t = v.trim()
	return t.length > max ? null : t
}

/**
 * La ville envoyée par le navigateur. Le groupe est retrouvé ici, par son nom,
 * dans la liste du site : son adresse ne vient jamais du navigateur.
 */
function lireVille(v: unknown): VilleChoisie | null {
	if (!v || typeof v !== 'object') return null
	const o = v as Record<string, unknown>
	const nom = texte(o.nom, 100)
	if (!nom) return null
	const departement = texte(o.departement, 3) || undefined
	const g = o.groupe && typeof o.groupe === 'object' ? (o.groupe as Record<string, unknown>) : {}
	const groupe = localGroups.find((x) => x.name === g.name)
	// ponytail: la distance vient du navigateur (calculée depuis l'API Géo) ;
	// la recalculer ici demanderait les coordonnées de la commune côté serveur.
	const km =
		typeof o.distanceKm === 'number' && Number.isFinite(o.distanceKm) ? o.distanceKm : undefined
	return {
		nom,
		...(departement ? { departement } : {}),
		...(groupe ? { groupe } : {}),
		...(groupe && km !== undefined ? { distanceKm: km } : {})
	}
}

/** L'inscription validée, ou le message d'erreur à renvoyer (400). */
export function lireInscription(body: Record<string, unknown>): Inscription | string {
	const prenom = texte(body.prenom, 100)
	const nom = texte(body.nom, 100)
	const email = texte(body.email, 254)
	const ville = lireVille(body.ville)
	if (!prenom || !nom) return 'Prénom et nom sont requis.'
	if (!email || !EMAIL.test(email)) return 'Adresse e-mail invalide.'
	if (!ville) return 'Ville requise.'
	const telephone = texte(body.telephone, 30)
	const presentation = texte(body.presentation, 1000)
	if (telephone === null || presentation === null) return 'Précisions invalides.'
	const discordDeja =
		body.discordDeja === 'oui' || body.discordDeja === 'non' ? body.discordDeja : ''
	return {
		prenom,
		nom,
		email,
		ville,
		telephone,
		presentation,
		discordDeja,
		appel: body.appel === true,
		referent: body.referent === true
	}
}

// ── CiviCRM ──

/** Groupe CiviCRM « Bénévoles ». */
export const GROUPE_BENEVOLES = 4

const DOMICILE = { is_primary: true, 'location_type_id:label': 'Domicile' }

/**
 * Retrouve le contact par son e-mail ou le crée, met la ville dans son adresse
 * (sans écraser une ville déjà connue) et l'ajoute au groupe des bénévoles.
 */
export async function enregistrerCivi(i: Inscription): Promise<number> {
	const city = i.ville?.nom ?? ''
	const trouve = await callApi4<{ contact_id: number | null }>('Email', 'get', {
		checkPermissions: false,
		select: ['contact_id'],
		where: [
			['email', '=', i.email],
			['contact_id.is_deleted', '=', false]
		],
		orderBy: { is_primary: 'DESC', id: 'ASC' },
		limit: 1
	})
	let id = Number(trouve.values?.[0]?.contact_id) || 0
	if (!id) {
		const cree = await callApi4<{ id: number }>('Contact', 'create', {
			checkPermissions: false,
			values: {
				contact_type: 'Individual',
				first_name: i.prenom,
				last_name: i.nom,
				source: 'pauseia.fr/rejoindre',
				contact_sub_type: ['Sympathisant']
			},
			chain: {
				email: [
					'Email',
					'create',
					{ checkPermissions: false, values: { contact_id: '$id', email: i.email, ...DOMICILE } }
				],
				adresse: [
					'Address',
					'create',
					{ checkPermissions: false, values: { contact_id: '$id', city, ...DOMICILE } }
				]
			}
		})
		id = Number(cree.values?.[0]?.id) || 0
		if (!id) throw new Error('création du contact impossible')
	} else {
		const adresses = await callApi4<{ id: number; city: string | null }>('Address', 'get', {
			checkPermissions: false,
			select: ['id', 'city'],
			where: [
				['contact_id', '=', id],
				['is_primary', '=', true]
			],
			limit: 1
		})
		const a = adresses.values?.[0]
		if (!a) {
			await callApi4('Address', 'create', {
				checkPermissions: false,
				values: { contact_id: id, city, ...DOMICILE }
			})
		} else if (!a.city) {
			await callApi4('Address', 'update', {
				checkPermissions: false,
				values: { city },
				where: [['id', '=', a.id]]
			})
		}
	}
	await setGroups(id, [GROUPE_BENEVOLES], 'Added')
	return id
}

// ── Notion : base des inscriptions ──

type Valeur = string | boolean | undefined

/**
 * Champs écrits dans Notion, et les mots qui reconnaissent leur colonne (nom
 * sans accents, casse ni ponctuation). Le nom exact des colonnes n'a pas à être
 * deviné, comme dans scripts/groupes-locaux-notion.mjs ; le titre est toujours
 * la colonne de type `title`.
 * ponytail: première colonne qui contient le mot ; une colonne « Email du
 * groupe » placée avant « Email » serait prise à sa place. Passer à des noms
 * exacts si la base le demande.
 */
const COLONNES: [string[], keyof Fiche][] = [
	[['email', 'mail', 'courriel'], 'email'],
	[['telephone', 'portable'], 'telephone'],
	[['departement'], 'departement'],
	[['ville', 'commune'], 'ville'],
	[['groupe'], 'groupe'],
	// Avant « discord » : la colonne de l'ID ne doit pas recevoir le pseudo.
	[['iddiscord', 'discordid'], 'discordId'],
	[['discord'], 'discord'],
	[['appel', 'visio'], 'appel'],
	[['referent'], 'referent'],
	[['presentation', 'message'], 'presentation']
]

export interface Fiche {
	titre: string
	email: string
	telephone?: string
	ville?: string
	departement?: string
	groupe?: string
	discord?: string
	/** ID du compte Discord, quand le bot l'a trouvé sur le serveur (étape 3). */
	discordId?: string
	appel?: boolean
	referent?: boolean
	presentation?: string
}

/** Ce que Notion reçoit. `complet` = après l'étape 2 (précisions comprises). */
export function ficheDe(i: Inscription, complet: boolean): Fiche {
	const base: Fiche = {
		titre: `${i.prenom} ${i.nom}`,
		email: i.email,
		ville: i.ville?.nom,
		departement: i.ville?.departement,
		groupe: i.ville?.groupe?.name
	}
	if (!complet) return base
	return {
		...base,
		telephone: i.telephone,
		discord: i.discordPseudo,
		appel: i.appel,
		referent: i.referent,
		presentation: i.presentation
	}
}

const cle = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '')

const riche = (t: string) => [{ text: { content: t.slice(0, 2000) } }]

/** Valeur au format de la colonne, ou undefined si elle est vide ou le type non géré. */
function valeurNotion(type: string, v: Valeur): unknown {
	if (v === undefined || v === '') return undefined
	const t = typeof v === 'boolean' ? (v ? 'oui' : 'non') : v
	switch (type) {
		case 'title':
			return { title: riche(t) }
		case 'rich_text':
			return { rich_text: riche(t) }
		case 'email':
			return { email: t }
		case 'phone_number':
			return { phone_number: t }
		case 'checkbox':
			return { checkbox: typeof v === 'boolean' ? v : true }
		case 'select':
			return { select: { name: t.replace(/,/g, ' ').slice(0, 100) } }
		default:
			return undefined
	}
}

/** Propriétés de la page, d'après le schéma de la base. */
export function proprietesNotion(
	schema: Record<string, { type: string }>,
	f: Fiche
): Record<string, unknown> {
	const props: Record<string, unknown> = {}
	const colonnes = Object.entries(schema)
	const titre = colonnes.find(([, c]) => c.type === 'title')
	if (titre) props[titre[0]] = valeurNotion('title', f.titre)
	const sansColonne: string[] = []
	for (const [mots, champ] of COLONNES) {
		if (f[champ] === undefined || f[champ] === '') continue
		const col = colonnes.find(
			([nom, c]) => c.type !== 'title' && !(nom in props) && mots.some((m) => cle(nom).includes(m))
		)
		const v = col && valeurNotion(col[1].type, f[champ])
		if (col && v !== undefined) props[col[0]] = v
		else sansColonne.push(champ)
	}
	// Noms de champs seulement : aucune donnée personnelle dans les journaux.
	if (sansColonne.length)
		console.warn(`[rejoindre] Notion : pas de colonne pour ${sansColonne.join(', ')}`)
	return props
}

// La base a sa propre intégration, en écriture, connectée à elle seule.
// Jamais de repli sur NOTION_API_KEY : elle est en lecture seule.
async function notion(
	cleApi: string,
	chemin: string,
	method = 'GET',
	body?: unknown
): Promise<Record<string, unknown>> {
	const res = await fetch(`https://api.notion.com/v1/${chemin}`, {
		method,
		headers: {
			Authorization: `Bearer ${cleApi}`,
			'Notion-Version': '2022-06-28',
			'Content-Type': 'application/json'
		},
		body: body === undefined ? undefined : JSON.stringify(body)
	})
	if (!res.ok) throw new Error(`Notion a répondu ${res.status.toString()}`)
	return (await res.json()) as Record<string, unknown>
}

/** Crée la ligne (ou la met à jour si `pageId` est connu) ; renvoie l'ID de la page. */
export async function ecrireNotion(f: Fiche, pageId?: string): Promise<string> {
	const base = privateEnv.NOTION_INSCRIPTIONS_DATABASE_ID
	if (!base) throw new Error('NOTION_INSCRIPTIONS_DATABASE_ID manquant')
	const cle = privateEnv.NOTION_API_KEY_INSCRIPTIONS
	if (!cle) {
		console.warn(
			'[rejoindre] NOTION_API_KEY_INSCRIPTIONS manquante : inscription non écrite dans Notion (pas de repli sur NOTION_API_KEY, en lecture seule)'
		)
		throw new Error('NOTION_API_KEY_INSCRIPTIONS manquante')
	}
	const schema = await notion(cle, `databases/${encodeURIComponent(base)}`)
	const properties = proprietesNotion(
		(schema.properties ?? {}) as Record<string, { type: string }>,
		f
	)
	if (pageId) {
		await notion(cle, `pages/${encodeURIComponent(pageId)}`, 'PATCH', { properties })
		return pageId
	}
	const page = await notion(cle, 'pages', 'POST', { parent: { database_id: base }, properties })
	return String(page.id)
}

// ── E-mails ──

/**
 * E-mails de la fin de l'étape 2 : la bienvenue au bénévole (référent·e, ou
 * sinon appel / classique selon `mailBienvenue`), et la fiche au groupe local
 * s'il est actif et à DISTANCE_MAX_KM au plus. Hors groupe, l'équipe ne reçoit
 * rien.
 */
export function mailsDe(i: Inscription): MailApercu[] {
	const mails = [i.referent ? mailBienvenueReferent(i) : mailBienvenue(i)]
	const g = i.ville?.groupe
	if (g && !g.forming && !g.inactif && g.email && (i.ville?.distanceKm ?? 0) <= DISTANCE_MAX_KM) {
		mails.push(mailGroupe(i))
	}
	return mails
}

// ── Jeton de l'inscription (étape 2, lien de rendez-vous) ──

export interface Jeton {
	/** ID de la page Notion, si elle a été créée. */
	n?: string
	/** ID du contact CiviCRM, s'il a été enregistré. */
	c?: number
	/** Empreinte de l'e-mail : le jeton ne vaut que pour cette adresse. */
	h: string
	/** Expiration (secondes depuis l'epoch). */
	e: number
}

const VALIDITE_S = 30 * 24 * 3600

// Seul DECLARATION_TOKEN_SECRET signe le jeton : jamais de repli sur une clé d'API.
function secret(): string {
	const s = privateEnv.DECLARATION_TOKEN_SECRET
	if (!s) throw new Error('DECLARATION_TOKEN_SECRET manquant')
	return `rejoindre:${s}`
}

/** Faux (et erreur journalisée) si DECLARATION_TOKEN_SECRET manque : sans lui, pas de jeton. */
export function secretConfigure(): boolean {
	if (privateEnv.DECLARATION_TOKEN_SECRET) return true
	console.error(
		'[rejoindre] DECLARATION_TOKEN_SECRET manquant : inscription refusée, aucun jeton signable'
	)
	return false
}

const signer = (charge: string) => createHmac('sha256', secret()).update(charge).digest('base64url')

export const empreinte = (email: string) =>
	createHash('sha256').update(email.trim().toLowerCase()).digest('base64url').slice(0, 16)

export function creerJeton(j: Omit<Jeton, 'e'>, now = Date.now()): string {
	const charge = Buffer.from(
		JSON.stringify({ ...j, e: Math.floor(now / 1000) + VALIDITE_S })
	).toString('base64url')
	return `${charge}.${signer(charge)}`
}

/** Le contenu du jeton, ou null s'il est invalide ou expiré. */
export function lireJeton(jeton: unknown, now = Date.now()): Jeton | null {
	if (typeof jeton !== 'string') return null
	const parts = jeton.split('.')
	if (parts.length !== 2) return null
	const [charge, mac] = parts
	const attendu = Buffer.from(signer(charge))
	const donne = Buffer.from(mac)
	if (attendu.length !== donne.length || !timingSafeEqual(attendu, donne)) return null
	try {
		const j = JSON.parse(Buffer.from(charge, 'base64url').toString()) as Partial<Jeton>
		return typeof j.h === 'string' && typeof j.e === 'number' && j.e * 1000 >= now
			? (j as Jeton)
			: null
	} catch {
		return null
	}
}
