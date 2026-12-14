/**
 * Rendez-vous d’accueil (visio ou téléphone) du parcours d’arrivée.
 *
 * À BRANCHER sur trois webhooks n8n ; les composants n’appellent que ce
 * module, le branchement réel se fait donc ici, sans toucher à l’interface :
 *   - creneaux(mode)                         → créneaux libres groupés par jour,
 *                                              sans nom de membre ;
 *   - reserver(jeton, debut, mode, tel?)     → rendez-vous confirmé, ou erreur
 *                                              `creneau_pris` ;
 *   - annuler(jeton, idRdv)                  → { ok }.
 * `jeton` identifie l’inscription (renvoyé par l’inscription, et présent dans
 * le lien de l’e-mail de bienvenue) : le nom et l’e-mail ne sont jamais
 * redemandés.
 *
 * SIMULATION pour l’instant (comme ./api.ts) : rien ne quitte le navigateur.
 *   - créneaux calculés de façon déterministe, de J+1 à J+10, jamais à moins
 *     de 24 h, en soirée et le week-end compris, plus nombreux par téléphone ;
 *   - le tout premier créneau proposé est « pris » au moment de réserver
 *     (pour montrer cet état), puis disparaît de la liste ;
 *   - `?rdv=vide` dans l’adresse de la page simule « aucun créneau ».
 */

export type Mode = 'visio' | 'telephone'

export interface Creneau {
	/** Début, ISO 8601 en UTC. */
	debut: string
	/** Fin, ISO 8601 en UTC. */
	fin: string
}

export interface JourCreneaux {
	/** Date locale (Europe/Paris), AAAA-MM-JJ. */
	jour: string
	creneaux: Creneau[]
}

export interface RendezVous {
	ok: true
	idRdv: string
	debut: string
	fin: string
	membrePrenom: string
	mode: Mode
	telephone?: string
	lienVisio?: string
}

export interface ErreurRendezVous {
	ok: false
	erreur: 'creneau_pris' | 'invalide'
}

export const FUSEAU = 'Europe/Paris'
export const DUREE_MIN = 30
export const DELAI_MIN_H = 24
export const JOURS = 10

/** Adresse de la page dédiée (lien de l’e-mail de bienvenue). */
export const PAGE_RENDEZ_VOUS = '/fr/rejoindre/rendez-vous'

/** Adresse de l’équipe d’accueil (pas encore fixée : à changer ici seulement). */
export const ADRESSE_ACCUEIL = 'onboarding@pauseia.fr'

// ── Simulation ──

const MEMBRES = ['Camille', 'Thomas', 'Inès', 'Hugo', 'Léa', 'Karim']

/**
 * Heures proposées par jour de la semaine (0 = dimanche), heure de Paris.
 * Le téléphone a toutes ces heures ; la visio seulement celles marquées `v`.
 */
const GRILLE: Record<number, [string, boolean][]> = {
	0: [
		['11:00', false],
		['17:00', true],
		['17:30', false],
		['18:00', false]
	],
	1: [
		['12:30', false],
		['18:00', true],
		['18:30', false],
		['19:00', false],
		['20:30', true]
	],
	2: [
		['12:30', false],
		['13:00', true],
		['18:30', false],
		['19:00', true],
		['20:00', false]
	],
	3: [
		['10:00', false],
		['14:00', true],
		['17:30', false],
		['18:00', false],
		['21:00', true]
	],
	4: [
		['12:30', true],
		['18:00', false],
		['19:30', true],
		['20:00', false]
	],
	5: [
		['12:00', false],
		['17:00', false],
		['18:00', true]
	],
	6: [
		['10:00', false],
		['10:30', true],
		['11:00', false],
		['14:00', false],
		['15:30', true],
		['16:00', false]
	]
}

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))
const DELAI = import.meta.env.MODE === 'test' ? 0 : 650

/** Créneaux déjà réservés pendant la visite (simulation). */
const pris = new Set<string>()
/** Le premier créneau de la toute première liste : « pris » au moment de réserver. */
let piege: string | undefined
let piegeUtilise = false

/** Date et heure au fuseau de Paris, en parties numériques. */
function partiesParis(d: Date) {
	const f = new Intl.DateTimeFormat('en-GB', {
		timeZone: FUSEAU,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		weekday: 'short',
		hourCycle: 'h23'
	}).formatToParts(d)
	const v = (t: string) => f.find((p) => p.type === t)?.value ?? ''
	const jours = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
	return {
		annee: Number(v('year')),
		mois: Number(v('month')),
		jour: Number(v('day')),
		heure: Number(v('hour')),
		minute: Number(v('minute')),
		semaine: jours.indexOf(v('weekday'))
	}
}

/** Instant UTC correspondant à une heure locale de Paris (heure d’été comprise). */
export function depuisHeureParis(
	annee: number,
	mois: number,
	jour: number,
	h: number,
	m: number
): Date {
	const naif = Date.UTC(annee, mois - 1, jour, h, m)
	const p = partiesParis(new Date(naif))
	const decalage = Date.UTC(p.annee, p.mois - 1, p.jour, p.heure, p.minute) - naif
	return new Date(naif - decalage)
}

/** Date locale (Paris) AAAA-MM-JJ d’un instant. */
export function jourParis(iso: string | Date): string {
	const p = partiesParis(new Date(iso))
	return `${p.annee}-${String(p.mois).padStart(2, '0')}-${String(p.jour).padStart(2, '0')}`
}

interface CreneauSimule extends Creneau {
	membre: string
	visio: boolean
}

/** Tous les créneaux simulés, triés, à partir de `maintenant`. */
function generer(maintenant: Date): CreneauSimule[] {
	const p = partiesParis(maintenant)
	const limite = maintenant.getTime() + DELAI_MIN_H * 3600_000
	const liste: CreneauSimule[] = []
	for (let n = 1; n <= JOURS + 1; n++) {
		// Midi à Paris, n jours plus tard : évite les pièges du changement d’heure.
		const midi = depuisHeureParis(p.annee, p.mois, p.jour + n, 12, 0)
		const j = partiesParis(midi)
		GRILLE[j.semaine].forEach(([hm, visio], k) => {
			// Quelques trous, différents d’un jour à l’autre.
			if ((j.jour * 7 + k * 3) % 5 === 0) return
			const [h, m] = hm.split(':').map(Number)
			const debut = depuisHeureParis(j.annee, j.mois, j.jour, h, m)
			if (debut.getTime() < limite) return
			liste.push({
				debut: debut.toISOString(),
				fin: new Date(debut.getTime() + DUREE_MIN * 60_000).toISOString(),
				membre: MEMBRES[(j.jour + k) % MEMBRES.length],
				visio
			})
		})
	}
	const jours = [...new Set(liste.map((c) => jourParis(c.debut)))].slice(0, JOURS)
	return liste
		.filter((c) => jours.includes(jourParis(c.debut)))
		.sort((a, b) => a.debut.localeCompare(b.debut))
}

function demandeVide(): boolean {
	if (typeof location === 'undefined') return false
	return new URLSearchParams(location.search).get('rdv') === 'vide'
}

export interface OptionsSimulation {
	maintenant?: Date
	vide?: boolean
}

/** Créneaux libres pour un mode, groupés par jour (Paris), triés. Sans nom de membre. */
export async function creneaux(mode: Mode, o: OptionsSimulation = {}): Promise<JourCreneaux[]> {
	await attendre(DELAI)
	if (o.vide ?? demandeVide()) return []
	const libres = generer(o.maintenant ?? new Date()).filter(
		(c) => (mode === 'telephone' || c.visio) && !pris.has(c.debut)
	)
	if (!piegeUtilise) piege ??= libres[0]?.debut
	const jours: JourCreneaux[] = []
	for (const { debut, fin } of libres) {
		const jour = jourParis(debut)
		const dernier = jours.at(-1)
		if (dernier?.jour === jour) dernier.creneaux.push({ debut, fin })
		else jours.push({ jour, creneaux: [{ debut, fin }] })
	}
	return jours
}

/** Réserve un créneau. Erreur `creneau_pris` si quelqu’un l’a pris entre-temps. */
export async function reserver(
	jeton: string,
	debut: string,
	mode: Mode,
	telephone?: string,
	o: OptionsSimulation = {}
): Promise<RendezVous | ErreurRendezVous> {
	void jeton
	await attendre(DELAI)
	if (debut === piege || pris.has(debut)) {
		pris.add(debut)
		piege = undefined
		piegeUtilise = true
		return { ok: false, erreur: 'creneau_pris' }
	}
	const c = generer(o.maintenant ?? new Date()).find(
		(x) => x.debut === debut && (mode === 'telephone' || x.visio)
	)
	if (!c || (mode === 'telephone' && !telephone?.trim())) return { ok: false, erreur: 'invalide' }
	pris.add(debut)
	return {
		ok: true,
		idRdv: `rdv-${Date.parse(debut).toString(36)}`,
		debut: c.debut,
		fin: c.fin,
		membrePrenom: c.membre,
		mode,
		...(mode === 'telephone'
			? { telephone: telephone?.trim() }
			: { lienVisio: `https://meet.jit.si/pauseia-accueil-${Date.parse(debut).toString(36)}` })
	}
}

/** Annule un rendez-vous : le créneau redevient libre. */
export async function annuler(jeton: string, idRdv: string): Promise<{ ok: true }> {
	void jeton
	await attendre(DELAI)
	for (const d of pris) if (`rdv-${Date.parse(d).toString(36)}` === idRdv) pris.delete(d)
	return { ok: true }
}

/** Remet la simulation à zéro (tests). */
export function reinitialiserSimulation() {
	pris.clear()
	piege = undefined
	piegeUtilise = false
}

// ── Libellés (heure de Paris) ──

/** « mardi 15 décembre » */
export function libelleJour(iso: string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		timeZone: FUSEAU,
		weekday: 'long',
		day: 'numeric',
		month: 'long'
	}).format(new Date(iso))
}

/** Pour la liste des jours : { semaine: « mar. », date: « 15 déc. » }. */
export function libelleJourCourt(jour: string): { semaine: string; date: string } {
	const d = new Date(`${jour}T12:00:00Z`)
	const f = (o: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(d)
	return { semaine: f({ weekday: 'short' }), date: f({ day: 'numeric', month: 'short' }) }
}

/** « 18 h » ou « 18 h 30 » (usage français). */
export function libelleHeure(iso: string): string {
	const p = partiesParis(new Date(iso))
	return p.minute
		? `${p.heure}\u00a0h\u00a0${String(p.minute).padStart(2, '0')}`
		: `${p.heure}\u00a0h`
}

/** Fichier .ics du rendez-vous, pour l’ajouter à son agenda. */
export function fichierIcs(r: RendezVous): string {
	const t = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')
	const echapper = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
	const description =
		r.mode === 'visio'
			? `Visio d’accueil avec ${r.membrePrenom}, bénévole de Pause IA.\nLien : ${r.lienVisio}`
			: `${r.membrePrenom}, bénévole de Pause IA, vous appellera au ${r.telephone}.`
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Pause IA//Accueil des benevoles//FR',
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		'BEGIN:VEVENT',
		`UID:${r.idRdv}@pauseia.fr`,
		`DTSTAMP:${t(new Date().toISOString())}`,
		`DTSTART:${t(r.debut)}`,
		`DTEND:${t(r.fin)}`,
		`SUMMARY:${echapper(`Pause IA : ${r.mode === 'visio' ? 'visio' : 'appel'} d’accueil avec ${r.membrePrenom}`)}`,
		`DESCRIPTION:${echapper(description)}`,
		...(r.lienVisio ? [`URL:${r.lienVisio}`] : []),
		'END:VEVENT',
		'END:VCALENDAR',
		''
	].join('\r\n')
}
