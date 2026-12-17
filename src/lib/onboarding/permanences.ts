/**
 * Créneaux de rendez-vous avec l’équipe d’accueil (/fr/rejoindre/rendez-vous).
 *
 * Source unique : la base Notion « BDD - Permanences onboarding PauseIA ».
 * Chaque ligne est un créneau hebdomadaire récurrent (jour + heure de Paris,
 * 30 minutes) tenu par une personne, rapprochée par e-mail de la base
 * « BDD - Contributeurs » (prénom, lien Calendly). Avec un jeton, le serveur
 * retire les créneaux déjà pris dans Calendly et y réserve directement
 * (POST /invitees) ; sans jeton, la réservation se termine sur le lien Calendly.
 * Lecture Notion et Calendly : src/lib/server/permanences.ts. Ici, les règles pures.
 */

export const FUSEAU = 'Europe/Paris'
export const HORIZON_JOURS = 14

/** Une ligne de la base des permanences. */
export interface Permanence {
	/** « Lundi » … « Dimanche ». */
	jour: string
	/** Heure de Paris (14 = 14 h ; 14.5 = 14 h 30). */
	heure: number
	/** E-mail de la personne qui tient le créneau. */
	email: string
	/** « Visio impossible » : le rendez-vous se fait par téléphone. */
	telephone: boolean
}

/** Une ligne utile de la base des contributeurs. */
export interface Contributeur {
	email: string
	prenom: string
	/** Lien Calendly (sert à repérer le type de rendez-vous par son slug). */
	calendly: string
}

/** Un créneau réservable, prêt à afficher. */
export interface Creneau {
	/** Début, en ISO (UTC). */
	debut: string
	prenom: string
	telephone: boolean
	/** Identifiant opaque de la personne (empreinte de l’e-mail), renvoyé à la réservation. */
	membre: string
	/** Lien Calendly public, seulement si la personne n’a pas de jeton : réservation sur Calendly. */
	calendly?: string
}

/** Occurrence avant filtrage Calendly : avec l’e-mail, jamais envoyée au navigateur. */
export type Occurrence = Omit<Creneau, 'membre'> & { email: string }

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

/** Date et heure au fuseau de Paris, en parties numériques. */
function partiesParis(d: Date) {
	const f = new Intl.DateTimeFormat('en-GB', {
		timeZone: FUSEAU,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(d)
	const v = (t: string) => Number(f.find((p) => p.type === t)?.value)
	return {
		annee: v('year'),
		mois: v('month'),
		jour: v('day'),
		heure: v('hour'),
		minute: v('minute')
	}
}

/** Instant UTC d’une heure locale de Paris (heure d’été comprise). */
export function depuisHeureParis(annee: number, mois: number, jour: number, minutes: number): Date {
	const naif = Date.UTC(annee, mois - 1, jour, 0, minutes)
	const p = partiesParis(new Date(naif))
	const decalage = Date.UTC(p.annee, p.mois - 1, p.jour, p.heure, p.minute) - naif
	return new Date(naif - decalage)
}

/** Date locale (Paris) AAAA-MM-JJ d’un instant. */
export function jourParis(d: Date | string): string {
	const p = partiesParis(new Date(d))
	return `${p.annee.toString()}-${String(p.mois).padStart(2, '0')}-${String(p.jour).padStart(2, '0')}`
}

/** Contributeurs indexés par e-mail, sans tenir compte de la casse. */
export function parEmail(c: Contributeur[]): Map<string, Contributeur> {
	return new Map(c.map((x) => [x.email.trim().toLowerCase(), x]))
}

/**
 * Les prochaines occurrences des permanences sur `jours` jours, créneaux
 * passés exclus, triées. Un créneau sans personne ou dont la personne n’est
 * pas dans `contributeurs` n’est pas proposé.
 */
export function occurrences(
	permanences: Permanence[],
	contributeurs: Contributeur[],
	now = new Date(),
	jours = HORIZON_JOURS
): Occurrence[] {
	const liens = parEmail(contributeurs)
	const fin = now.getTime() + jours * 86_400_000
	const aujourdhui = partiesParis(now)
	const liste: Occurrence[] = []
	for (let n = 0; n <= jours; n++) {
		// Midi UTC : le jour civil de Paris est sûr, quelle que soit l’heure d’été.
		const jour = new Date(Date.UTC(aujourdhui.annee, aujourdhui.mois - 1, aujourdhui.jour + n, 12))
		const semaine = JOURS[jour.getUTCDay()]
		for (const p of permanences) {
			const c = liens.get(p.email.trim().toLowerCase())
			if (!c || p.jour.trim().toLowerCase() !== semaine || !Number.isFinite(p.heure)) continue
			const debut = depuisHeureParis(
				jour.getUTCFullYear(),
				jour.getUTCMonth() + 1,
				jour.getUTCDate(),
				Math.round(p.heure * 60)
			)
			if (debut.getTime() <= now.getTime() || debut.getTime() > fin) continue
			liste.push({
				debut: debut.toISOString(),
				prenom: c.prenom,
				telephone: p.telephone,
				email: c.email.trim().toLowerCase()
			})
		}
	}
	return liste.sort((a, b) => a.debut.localeCompare(b.debut))
}

/** « mardi 15 décembre » */
export function libelleJour(iso: string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		timeZone: FUSEAU,
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	}).format(new Date(iso))
}

/** « 18 h » ou « 18 h 30 » (usage français). */
export function libelleHeure(iso: string): string {
	const p = partiesParis(new Date(iso))
	return p.minute
		? `${p.heure.toString()}\u00a0h\u00a0${String(p.minute).padStart(2, '0')}`
		: `${p.heure.toString()}\u00a0h`
}

/**
 * Lien Calendly du créneau (mode sans jeton) : jour présélectionné et identité
 * préremplie (paramètres documentés par Calendly : name, email, location).
 * ponytail: Calendly ne documente pas de lien vers une heure précise ; on
 * ouvre le bon jour, la personne y reclique l’heure.
 */
export function lienCalendly(
	c: Pick<Creneau, 'debut' | 'telephone'> & { calendly: string },
	qui: { prenom?: string; nom?: string; email?: string; telephone?: string } = {}
): string {
	const u = new URL(c.calendly)
	const jour = jourParis(c.debut)
	u.searchParams.set('month', jour.slice(0, 7))
	u.searchParams.set('date', jour)
	const nom = `${qui.prenom ?? ''} ${qui.nom ?? ''}`.trim()
	if (nom) u.searchParams.set('name', nom)
	if (qui.email?.trim()) u.searchParams.set('email', qui.email.trim())
	if (c.telephone && qui.telephone?.trim()) u.searchParams.set('location', qui.telephone.trim())
	return u.toString()
}
