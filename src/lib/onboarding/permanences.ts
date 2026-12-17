/**
 * Créneaux de rendez-vous avec l’équipe d’accueil (/fr/rejoindre/rendez-vous).
 *
 * Source unique : la base Notion « BDD - Permanences onboarding PauseIA ».
 * Chaque ligne est un créneau hebdomadaire récurrent (jour + heure de Paris,
 * 30 minutes) tenu par une personne. Son lien Calendly vient de la base
 * « BDD - Contributeurs », rapprochée par e-mail. La personne confirme dans
 * le widget Calendly : aucune réservation n’est faite par le site.
 * Lecture Notion : src/lib/server/permanences.ts. Ici, les règles pures.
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
	calendly: string
}

/** Un créneau réservable, prêt à afficher. */
export interface Creneau {
	/** Début, en ISO (UTC). */
	debut: string
	prenom: string
	telephone: boolean
	/** Lien Calendly de la personne, préréglé sur la date du créneau. */
	calendly: string
}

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

/** Lien Calendly préréglé sur le jour du créneau (`?month=AAAA-MM&date=AAAA-MM-JJ`). */
export function lienCalendly(base: string, debut: Date | string): string {
	const date = jourParis(debut)
	const u = new URL(base)
	u.searchParams.set('month', date.slice(0, 7))
	u.searchParams.set('date', date)
	return u.toString()
}

/** Contributeurs indexés par e-mail, sans tenir compte de la casse. */
export function parEmail(c: Contributeur[]): Map<string, Contributeur> {
	return new Map(c.filter((x) => x.calendly).map((x) => [x.email.trim().toLowerCase(), x]))
}

/**
 * Les prochaines occurrences des permanences sur `jours` jours, créneaux
 * passés exclus, triées. Un créneau sans personne ou dont la personne n’a pas
 * de lien Calendly n’est pas proposé.
 */
export function occurrences(
	permanences: Permanence[],
	contributeurs: Contributeur[],
	now = new Date(),
	jours = HORIZON_JOURS
): Creneau[] {
	const liens = parEmail(contributeurs)
	const fin = now.getTime() + jours * 86_400_000
	const aujourdhui = partiesParis(now)
	const liste: Creneau[] = []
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
				calendly: lienCalendly(c.calendly, debut)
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
