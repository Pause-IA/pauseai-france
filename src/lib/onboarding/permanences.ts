/**
 * Créneaux de rendez-vous avec l’équipe d’accueil (/fr/rejoindre/rendez-vous).
 *
 * Source unique : la base Notion « BDD - Permanences onboarding PauseIA ».
 * Chaque ligne est un créneau hebdomadaire récurrent (jour + heure de Paris,
 * 30 minutes) tenu par une personne, rapprochée par e-mail de la base
 * « BDD - Contributeurs » (prénom, e-mail). Réserver envoie un e-mail au
 * membre et au visiteur ; si le membre a un jeton Calendly, le serveur y
 * réserve aussi (POST /invitees) et retire les créneaux déjà pris.
 * Lecture Notion et Calendly : src/lib/server/permanences.ts. Ici, les règles pures.
 */

export const FUSEAU = 'Europe/Paris'
export const HORIZON_JOURS = 14

/** Une ligne de la base des permanences. */
export interface Permanence {
	/** « Lundi » … « Dimanche ». */
	jour: string
	/** Heure de Paris du début (14 = 14 h ; 14.5 = 14 h 30). */
	heure: number
	/** Heure de fin : le créneau est découpé en demi-heures jusque-là. Absente,
	 * la ligne vaut un seul créneau, comme avant les plages horaires. */
	fin?: number
	/** E-mail de la personne qui tient le créneau. */
	email: string
	/** Prénom lu dans la colonne « Personne » de Notion, quand elle le donne. */
	prenom?: string
	/** « Visio impossible » : le rendez-vous se fait par téléphone. */
	telephone: boolean
	/** « Pause jusqu'au » (AAAA-MM-JJ) : aucun créneau jusqu'à cette date
	 * incluse, puis ils reviennent d'eux-mêmes. Pour une absence. */
	pause?: string
}

/** Une ligne utile de la base des contributeurs. */
export interface Contributeur {
	/** Identifiant de la fiche Notion, pour les lignes qui la lient. */
	id?: string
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
}

/** Occurrence avant filtrage Calendly : avec l’e-mail, jamais envoyée au navigateur. */
export type Occurrence = Omit<Creneau, 'membre'> & { email: string }

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

/* Le jour est saisi à la main dans Notion. « Vendredi », « vendredi matin »,
   « Vendredi (visio) » désignent le même jour : on compare sans accents, sans
   casse et sans ponctuation, et on accepte ce qui commence par le nom du jour.
   Un libellé qu'on ne reconnaît pas ne doit pas disparaître en silence : il
   est signalé par `lignesIncomprises`, et le créneau n'est pas proposé — mieux
   vaut un créneau manquant qu'un rendez-vous le mauvais jour. */
const sansAccents = (v: string) =>
	v
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z]/g, '')

const jourDe = (v: string) => JOURS.find((j) => sansAccents(v).startsWith(j))

/** Une ligne peut couvrir plusieurs jours : « Jeudi, Vendredi », « mardi et
 * jeudi », ou une sélection multiple Notion. */
export const joursDe = (v: string) => {
	const j = v
		.split(/[,;/]| et /)
		.map(jourDe)
		.filter((x): x is string => Boolean(x))
	return [...new Set(j)]
}

/**
 * Les plages écrites dans une cellule de jour : « 14-16 », « 14h-16h30 »,
 * « 9:30-11 », plusieurs séparées par une virgule, un point-virgule ou « et ».
 * Une cellule vide ne dit rien, et ce qui n'est pas lisible est signalé
 * plutôt qu'ignoré. Les heures sont en heures décimales (16.5 = 16 h 30).
 */
export function plagesDuTexte(v: string): { heure: number; fin: number }[] {
	const plages: { heure: number; fin: number }[] = []
	for (const morceau of v.split(/[,;]| et /)) {
		const t = morceau.trim()
		if (!t) continue
		const m = /^(\d{1,2})\s*[h:.]?\s*(\d{2})?\s*[-–—à]+\s*(\d{1,2})\s*[h:.]?\s*(\d{2})?$/.exec(t)
		if (!m) return []
		const heure = Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0)
		const fin = Number(m[3]) + (m[4] ? Number(m[4]) / 60 : 0)
		plages.push({ heure, fin })
	}
	return plages
}

/** Durée d'un créneau : trente minutes, comme les liens Calendly de l'équipe. */
const PAS = 0.5

/** Une plage de plus de douze heures est une faute de frappe, pas une permanence. */
const PLAGE_MAX = 12

/** Les heures de début des créneaux d'une ligne, dans l'ordre. */
export function heuresDe(p: Permanence): number[] {
	if (!Number.isFinite(p.heure)) return []
	const fin = p.fin
	if (fin === undefined || !Number.isFinite(fin)) return [p.heure]
	if (fin <= p.heure || fin - p.heure > PLAGE_MAX) return []
	const h: number[] = []
	for (let x = p.heure; x + PAS <= fin + 1e-9; x += PAS) h.push(x)
	return h
}

/**
 * Les lignes qu'`occurrences` écarte faute de pouvoir les lire : jour non
 * reconnu, heure absente. Jamais de donnée personnelle, seulement ce qui a
 * été saisi dans la colonne, pour que le journal de déploiement le dise.
 */
export function lignesIncomprises(permanences: Permanence[]): string[] {
	const pb: string[] = []
	for (const p of permanences) {
		const ou = p.jour.trim() || '(vide)'
		if (!joursDe(p.jour).length) pb.push(`jour non reconnu : « ${ou} »`)
		else if (!Number.isFinite(p.heure)) pb.push(`heure absente ou illisible (${ou})`)
		else if (!heuresDe(p).length) {
			pb.push(`plage horaire incohérente, fin avant le début ou trop longue (${ou})`)
		}
	}
	return pb
}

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
 * passés exclus, triées. Un créneau dont on ne connaît le prénom de personne
 * n’est pas proposé ; une fiche Contributeur n’est pas nécessaire.
 */
export function occurrences(
	permanences: Permanence[],
	contributeurs: Contributeur[],
	now = new Date(),
	jours = HORIZON_JOURS
): Occurrence[] {
	const liens = parEmail(contributeurs)
	/* La table des permanences décide seule qu'un créneau existe : le prénom
	   vient de sa colonne « Personne ». La fiche Contributeur n'apporte plus
	   que le lien Calendly, et un prénom de repli si Notion n'en donne pas. */
	const fin = now.getTime() + jours * 86_400_000
	const aujourdhui = partiesParis(now)
	const liste: Occurrence[] = []
	for (let n = 0; n <= jours; n++) {
		// Midi UTC : le jour civil de Paris est sûr, quelle que soit l’heure d’été.
		const jour = new Date(Date.UTC(aujourdhui.annee, aujourdhui.mois - 1, aujourdhui.jour + n, 12))
		const semaine = JOURS[jour.getUTCDay()]
		for (const p of permanences) {
			const c = liens.get(p.email.trim().toLowerCase())
			const prenom = p.prenom?.trim() || c?.prenom || ''
			if (!prenom || !joursDe(p.jour).includes(semaine)) continue
			// En pause : ce jour-là, cette personne ne propose rien.
			if (p.pause && jourParis(jour.toISOString()) <= p.pause) continue
			for (const h of heuresDe(p)) {
				const debut = depuisHeureParis(
					jour.getUTCFullYear(),
					jour.getUTCMonth() + 1,
					jour.getUTCDate(),
					Math.round(h * 60)
				)
				if (debut.getTime() <= now.getTime() || debut.getTime() > fin) continue
				liste.push({
					debut: debut.toISOString(),
					prenom,
					telephone: p.telephone,
					email: (c?.email || p.email).trim().toLowerCase()
				})
			}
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
