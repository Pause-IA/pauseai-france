/**
 * Parcours d’arrivée des bénévoles : données et règles partagées entre le
 * formulaire (OnboardingForm), le sélecteur de ville et les gabarits d’e-mails.
 * Les échanges avec le serveur sont dans ./api.ts.
 */
import { localGroups, type LocalGroup } from '$lib/data/local-groups'

export const DISCORD = 'https://discord.gg/vyXGd7AeGc'
export const ADHESION =
	'https://www.helloasso.com/associations/pause-ia/adhesions/formulaire-d-adhesion-a-pause-ia'

export const PRESENTATION_MAX = 500

/** Ville choisie : un groupe local de la liste, ou une commune de l’API Géo. */
export interface VilleChoisie {
	nom: string
	/** Code du département (« 29 »), connu pour les communes de l’API. */
	departement?: string
	/**
	 * Le groupe local correspondant, s’il existe (actif ou en création), ou à
	 * défaut le groupe actif le plus proche (voir `distanceKm`).
	 */
	groupe?: LocalGroup
	/** Rempli quand `groupe` est un groupe voisin : distance en km depuis la commune. */
	distanceKm?: number
}

export interface Inscription {
	prenom: string
	nom: string
	email: string
	telephone: string
	ville: VilleChoisie | null
	discordDeja: 'oui' | 'non' | ''
	/** « Souhaitez-vous rencontrer votre groupe local ? » (écran 2, « oui » par défaut). */
	groupeLocal: 'oui' | 'non' | ''
	referent: boolean
	presentation: string
	discordPseudo?: string
	/** Renvoyé par l’étape 1 : identifie l’inscription à l’envoi final. */
	jeton?: string
}

/** Vrai si un numéro est saisi mais n’a pas 9 à 15 chiffres (vide : accepté). */
export function telephoneInvalide(t: string): boolean {
	const chiffres = t.replace(/\D/g, '')
	return Boolean(t.trim()) && (chiffres.length < 9 || chiffres.length > 15)
}

/**
 * Écran 4 : on redemande le téléphone (utile pour un rendez-vous par
 * téléphone) seulement si le lien de rendez-vous s’affiche et qu’il n’a pas
 * été donné à l’écran 2.
 */
export function demanderTelephone(
	i: Pick<Inscription, 'ville' | 'groupeLocal' | 'telephone'>
): boolean {
	return suiteDe(i) === 'accueil' && !i.telephone.trim()
}

/** Page de prise de rendez-vous avec l’équipe d’accueil (non listée). */
export const PAGE_RENDEZ_VOUS = '/fr/rejoindre/rendez-vous'
/** Adresse de l’équipe d’accueil. */
export const ADRESSE_ACCUEIL = 'onboarding@pauseia.fr'
/** Équipe Initiatives locales : reçoit aussi la fiche des futurs référent·es. */
export const ADRESSE_INITIATIVES = 'initiatives@pauseia.fr'

/** Groupes proposés en premier dans le sélecteur : actifs, puis en création. */
export const groupesProposes: LocalGroup[] = localGroups
	.filter((g) => !g.inactif)
	.sort(
		(a, b) =>
			Number(Boolean(a.forming)) - Number(Boolean(b.forming)) || a.name.localeCompare(b.name, 'fr')
	)

/** Retrouve un groupe local par son nom, sans tenir compte des accents ni de la casse. */
export function groupeDe(nom: string): LocalGroup | undefined {
	const cle = normaliser(nom)
	return groupesProposes.find((g) => normaliser(g.name) === cle)
}

/** Groupes du sélecteur dont le nom contient la saisie (tous si elle est vide). */
export function groupesFiltres(saisie: string): LocalGroup[] {
	const filtre = normaliser(saisie)
	return groupesProposes.filter((g) => !filtre || normaliser(g.name).includes(filtre))
}

/**
 * Ville retenue pour une saisie libre, tant que rien n’est choisi dans la
 * liste : le groupe local du même nom s’il existe, sinon le texte tel quel.
 */
export function villeDepuisSaisie(saisie: string): VilleChoisie | null {
	const nom = saisie.trim()
	if (!nom) return null
	const g = groupeDe(nom)
	return g ? { nom: g.name, groupe: g } : { nom }
}

export function normaliser(s: string): string {
	return s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim()
}

/** Ce qui va se passer ensuite, selon le cas (écran 3 et e-mail de bienvenue). */
export type Suite = 'groupe' | 'accueil' | 'generique'

/**
 * `accueil` : la personne veut rejoindre un groupe local et il n’y a aucun
 * groupe actif à DISTANCE_MAX_KM au plus ; l’écran 4 et l’e-mail proposent
 * alors un rendez-vous avec l’équipe d’accueil.
 */
export function suiteDe(i: Pick<Inscription, 'ville' | 'groupeLocal'>): Suite {
	if (groupeActif(i.ville)) return 'groupe'
	if (i.groupeLocal === 'oui') return 'accueil'
	return 'generique'
}

/** Le groupe actif (adresse connue) de la ville, ou voisin à DISTANCE_MAX_KM au plus. */
export function groupeActif(v: VilleChoisie | null | undefined): LocalGroup | undefined {
	const g = v?.groupe
	return g && !g.forming && !g.inactif && g.email && (v.distanceKm ?? 0) <= DISTANCE_MAX_KM
		? g
		: undefined
}

/**
 * Au-delà de cette distance (à vol d’oiseau, du centre de la commune au point
 * du groupe), une commune sans groupe n’est pas rattachée au groupe voisin.
 */
export const DISTANCE_MAX_KM = 35

interface Point {
	lat: number
	lon: number
}

/** Distance à vol d’oiseau (formule de haversine), arrondie au km. */
export function distanceKm(a: Point, b: Point): number {
	const rad = (d: number) => (d * Math.PI) / 180
	const h =
		Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
		Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
	return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)))
}

/**
 * Le groupe actif (ni en création, ni en sommeil, avec une adresse) le plus
 * proche du point, s’il est à DISTANCE_MAX_KM au plus.
 */
export function groupeProche(
	p: Point,
	groupes: LocalGroup[] = localGroups
): { groupe: LocalGroup; km: number } | undefined {
	return groupes
		.filter((g) => !g.forming && !g.inactif && g.email)
		.map((g) => ({ groupe: g, km: distanceKm(p, g) }))
		.filter((x) => x.km <= DISTANCE_MAX_KM)
		.sort((a, b) => a.km - b.km)[0]
}

/** Commune renvoyée par https://geo.api.gouv.fr/communes. */
export interface Commune {
	nom: string
	codeDepartement: string
	codesPostaux: string[]
	/** Centre de la commune, en GeoJSON : [longitude, latitude]. */
	centre?: { coordinates: [number, number] }
}

/** Groupe actif voisin d’une commune de l’API (sans groupe à elle). */
export function procheDeCommune(c: Commune) {
	if (!c.centre) return undefined
	const [lon, lat] = c.centre.coordinates
	return groupeProche({ lat, lon })
}

/** Ville retenue pour une commune de l’API : rattachée au groupe voisin s’il y en a un. */
export function villeDeCommune(c: Commune): VilleChoisie {
	const proche = procheDeCommune(c)
	return proche
		? { nom: c.nom, departement: c.codeDepartement, groupe: proche.groupe, distanceKm: proche.km }
		: { nom: c.nom, departement: c.codeDepartement }
}

/** Recherche réelle d’une commune française (API publique, sans clé). */
export async function chercherCommunes(saisie: string, signal?: AbortSignal): Promise<Commune[]> {
	const url =
		'https://geo.api.gouv.fr/communes?nom=' +
		encodeURIComponent(saisie) +
		'&fields=nom,codeDepartement,codesPostaux,centre&boost=population&limit=8'
	const res = await fetch(url, { signal })
	if (!res.ok) throw new Error(`API Géo : ${res.status}`)
	return (await res.json()) as Commune[]
}
