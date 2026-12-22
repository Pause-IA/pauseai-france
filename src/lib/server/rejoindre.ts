import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { env as privateEnv } from '$env/dynamic/private'
import { localGroups } from '$lib/data/local-groups'
import { mailBienvenue, mailBienvenueReferent, mailGroupe } from '$lib/onboarding/emails'
import type { Mail } from './mailer'
import { trouverDepartement } from '$lib/departements'
import { telephoneInvalide, type Inscription, type VilleChoisie } from '$lib/onboarding/parcours'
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
	// À noter : la distance vient du navigateur (calculée depuis l'API Géo) ;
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
	if (telephoneInvalide(telephone)) return 'Numéro de téléphone invalide.'
	const pseudo = texte(body.discordPseudo, 100)
	if (pseudo === null) return 'Nom d’utilisateur Discord invalide.'
	const ouiNon = (v: unknown) => (v === 'oui' || v === 'non' ? v : '')
	return {
		prenom,
		nom,
		email,
		ville,
		telephone,
		presentation,
		discordDeja: ouiNon(body.discordDeja),
		groupeLocal: ouiNon(body.groupeLocal),
		referent: body.referent === true,
		// Pas de vérification sur le serveur Discord : le pseudo est écrit tel quel.
		discordPseudo: pseudo.replace(/^@+/, '')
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

/** Faux (et avertissement) si CiviCRM n'est pas configuré : le contact n'est pas enregistré. */
export function civiConfigure(): boolean {
	if (privateEnv.CIVICRM_BASE_URL && privateEnv.CIVICRM_API_KEY && privateEnv.CIVICRM_SITE_KEY)
		return true
	console.warn('[rejoindre] CiviCRM non configuré : contact non enregistré')
	return false
}

// ── Notion : base des inscriptions ──

type Valeur = string | boolean | undefined

/** Colonnes de la base des inscriptions, par leur nom exact (apostrophes ’). */
export const COLONNES = {
	prenom: 'Prénom',
	nom: 'Nom',
	date: 'Date',
	heure: 'Heure d’envoi',
	ville: 'Ville',
	departement: 'Numéro du département',
	notes: 'Notes',
	discordDeja: 'Êtes vous sur présent sur Discord «PauseIA»?',
	discord: 'Sur discord, quel est votre nom d’utilisateur ?',
	email: 'Email',
	telephone: 'Téléphone',
	souhaite: 'Je souhaite devenir :'
} as const

/* Options existantes de la colonne « Je souhaite devenir : ». Elles sont
   rapprochées sans accents ni casse (valeurNotion), mais le texte doit rester
   proche : une option inventée n'est jamais créée, la case resterait vide. */
export const SOUHAITE = {
	referent: 'Référent-e d’un groupe local',
	membre: 'Membre d’un groupe local'
} as const

export type Fiche = Partial<Record<keyof typeof COLONNES, Valeur>>

/** Date et heure de Paris, au format AAAA-MM-JJ et HH:MM. */
function maintenantParis(now: Date) {
	const p = new Intl.DateTimeFormat('sv-SE', {
		timeZone: 'Europe/Paris',
		dateStyle: 'short',
		timeStyle: 'short'
	}).format(now)
	const [date, heure] = p.split(' ')
	return { date, heure }
}

/**
 * Code du département : celui de la commune de l’API Géo, sinon déduit du nom
 * (trouverDepartement), sinon celui de la commune au point du groupe local.
 */
export async function departementDe(v: VilleChoisie | null): Promise<string | undefined> {
	if (!v) return undefined
	const code = v.departement || trouverDepartement(v.nom)?.code
	if (code || !v.groupe) return code
	try {
		const res = await fetch(
			`https://geo.api.gouv.fr/communes?lat=${v.groupe.lat.toString()}&lon=${v.groupe.lon.toString()}&fields=codeDepartement`,
			{ signal: AbortSignal.timeout(3000) }
		)
		const c = (await res.json()) as { codeDepartement?: string }[]
		return c[0]?.codeDepartement
	} catch {
		return undefined
	}
}

/** La ligne Notion complète de l’inscription (écrite une seule fois, à la fin). */
export async function ficheDe(i: Inscription, now = new Date()): Promise<Fiche> {
	const { date, heure } = maintenantParis(now)
	return {
		prenom: i.prenom,
		nom: i.nom,
		date,
		heure,
		email: i.email,
		telephone: i.telephone,
		ville: i.ville?.nom,
		departement: await departementDe(i.ville),
		discordDeja: i.discordDeja,
		discord: i.discordPseudo,
		notes: i.presentation,
		souhaite: i.referent ? SOUHAITE.referent : SOUHAITE.membre
	}
}

const riche = (t: string) => [{ text: { content: t.slice(0, 2000) } }]
const sansAccent = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim()

interface Colonne {
	type: string
	select?: { options: { name: string }[] }
	status?: { options: { name: string }[] }
	multi_select?: { options: { name: string }[] }
}

/**
 * Valeur au format de la colonne, ou undefined si elle est vide ou ne peut pas
 * y aller : un select n’accepte qu’une option qui existe déjà (aucune n’est créée).
 */
function valeurNotion(c: Colonne, v: Valeur): unknown {
	if (v === undefined || v === '') return undefined
	const t = typeof v === 'boolean' ? (v ? 'oui' : 'non') : v
	const option = () =>
		c[c.type as 'select']?.options.find((o) => sansAccent(o.name) === sansAccent(t))?.name
	switch (c.type) {
		case 'title':
			return { title: riche(t) }
		case 'rich_text':
			return { rich_text: riche(t) }
		case 'email':
			return { email: t }
		case 'phone_number':
			return { phone_number: t }
		case 'url':
			return { url: t }
		case 'number':
			return /^\d+$/.test(t) ? { number: Number(t) } : undefined
		case 'checkbox':
			return { checkbox: v === true || t === 'oui' }
		case 'date':
			return /^\d{4}-\d{2}-\d{2}/.test(t) ? { date: { start: t } } : undefined
		case 'select':
		case 'status': {
			const name = option()
			return name ? { [c.type]: { name } } : undefined
		}
		case 'multi_select': {
			const name = option()
			return name ? { multi_select: [{ name }] } : undefined
		}
		default:
			return undefined
	}
}

/** Propriétés de la page, d'après le schéma de la base (noms de colonnes exacts). */
export function proprietesNotion(
	schema: Record<string, Colonne>,
	f: Fiche
): Record<string, unknown> {
	const props: Record<string, unknown> = {}
	const nonEcrit: string[] = []
	for (const [champ, nom] of Object.entries(COLONNES) as [keyof Fiche, string][]) {
		if (f[champ] === undefined || f[champ] === '') continue
		const c = schema[nom] as Colonne | undefined
		const v = c && valeurNotion(c, f[champ])
		if (v !== undefined) props[nom] = v
		else nonEcrit.push(nom)
	}
	// La colonne titre est obligatoire : si ce n'est aucune des nôtres, elle reçoit le nom complet.
	const titre = Object.entries(schema).find(([, c]) => c.type === 'title')
	if (titre && !(titre[0] in props)) {
		props[titre[0]] = { title: riche(`${String(f.prenom ?? '')} ${String(f.nom ?? '')}`.trim()) }
	}
	// Noms de colonnes seulement : aucune donnée personnelle dans les journaux.
	if (nonEcrit.length) console.warn(`[rejoindre] Notion : non écrit dans ${nonEcrit.join(', ')}`)
	return props
}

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

/**
 * Faux (et avertissement) si la base des inscriptions n'est pas configurée.
 * Seules NOTION_API_KEY_INSCRIPTIONS et NOTION_INSCRIPTIONS_DATABASE_ID servent :
 * jamais de repli sur NOTION_API_KEY, en lecture seule.
 */
export function notionConfigure(): boolean {
	if (privateEnv.NOTION_API_KEY_INSCRIPTIONS && privateEnv.NOTION_INSCRIPTIONS_DATABASE_ID)
		return true
	console.warn(
		'[rejoindre] NOTION_API_KEY_INSCRIPTIONS ou NOTION_INSCRIPTIONS_DATABASE_ID manquante : inscription non écrite dans Notion'
	)
	return false
}

/**
 * Crée la ligne, complète d'un coup : sa création déclenche l'automatisation
 * Notion qui poste dans Discord #bienvenue. Renvoie l'ID de la page.
 */
export async function ecrireNotion(f: Fiche): Promise<string> {
	const base = privateEnv.NOTION_INSCRIPTIONS_DATABASE_ID ?? ''
	const cle = privateEnv.NOTION_API_KEY_INSCRIPTIONS ?? ''
	const schema = await notion(cle, `databases/${encodeURIComponent(base)}`)
	const properties = proprietesNotion((schema.properties ?? {}) as Record<string, Colonne>, f)
	const page = await notion(cle, 'pages', 'POST', { parent: { database_id: base }, properties })
	return String(page.id)
}

/** Complément de l'écran 4 : met à jour la seule colonne Téléphone de la ligne. */
export async function ajouterTelephoneNotion(page: string, telephone: string): Promise<true> {
	const base = privateEnv.NOTION_INSCRIPTIONS_DATABASE_ID ?? ''
	const cle = privateEnv.NOTION_API_KEY_INSCRIPTIONS ?? ''
	const schema = await notion(cle, `databases/${encodeURIComponent(base)}`)
	const nom = COLONNES.telephone
	const c = (schema.properties as Record<string, Colonne> | undefined)?.[nom]
	const v = c && valeurNotion(c, telephone)
	if (v === undefined) throw new Error(`colonne ${nom} absente ou d'un autre type`)
	await notion(cle, `pages/${encodeURIComponent(page)}`, 'PATCH', { properties: { [nom]: v } })
	return true
}

// ── E-mails ──

/**
 * E-mails de la fin du formulaire : la bienvenue au bénévole (référent·e ou
 * non), et la fiche au groupe local actif à DISTANCE_MAX_KM au plus, sinon à
 * l'équipe d'accueil (voir `mailGroupe`).
 */
export function mailsDe(i: Inscription): Mail[] {
	// La fiche (groupe, onboarding@ ou initiatives@) part à une équipe.
	return [
		i.referent ? mailBienvenueReferent(i) : mailBienvenue(i),
		{ ...mailGroupe(i), equipe: true }
	]
}

// ── Jeton de l'inscription (de l'étape 1 à l'envoi final) ──

export interface Jeton {
	/** ID du contact CiviCRM, s'il a été enregistré. */
	c?: number
	/** Empreinte de l'e-mail : le jeton ne vaut que pour cette adresse. */
	h: string
	/** ID de la ligne Notion, une fois créée (complément de l'écran 4). */
	p?: string
	/** Expiration (secondes depuis l'epoch). */
	e: number
}

const VALIDITE_S = 30 * 24 * 3600

// Seul ONBOARDING_TOKEN_SECRET signe le jeton : jamais de repli sur une autre clé.
function secret(): string {
	const s = privateEnv.ONBOARDING_TOKEN_SECRET
	if (!s) throw new Error('ONBOARDING_TOKEN_SECRET manquant')
	return `rejoindre:${s}`
}

/** Faux (et erreur journalisée) si ONBOARDING_TOKEN_SECRET manque : sans lui, pas de jeton (503). */
export function secretConfigure(): boolean {
	if (privateEnv.ONBOARDING_TOKEN_SECRET) return true
	console.error(
		'[rejoindre] ONBOARDING_TOKEN_SECRET manquant : inscription refusée, aucun jeton signable'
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
