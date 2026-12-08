import {
	callApi4,
	confirmedComments,
	isPlaceholderName,
	publicGroup,
	signatoriesGroup
} from './declarationCivi'

// Compteur et liste publique des signataires de la déclaration recueillis sur
// pauseia.fr (CiviCRM). Partagé par /api/declaration (notre page) et
// /api/declaration/signataires.json (flux pour PauseAI Global).
// Jamais d'adresse e-mail : seulement le nom, la fonction et le commentaire
// des personnes qui ont accepté d'être affichées.

// Taille d'une page de lecture. La liste publique est lue page par page
// jusqu'au bout : une limite fixe aurait tronqué la liste en silence le jour
// où on la dépasse, et une liste tronquée se voit d'autant moins qu'elle est
// longue. Le garde-fou ci-dessous n'est là que contre une boucle infinie si
// CiviCRM renvoyait toujours une page pleine.
const PAGE = 1000
const MAX_PAGES = 100

export interface SignataireLocal {
	name: string
	title?: string
	/** Pourquoi c'est important pour la personne (commentaire confirmé). */
	comment?: string
}

export interface StatsLocales {
	/** Toutes les signatures confirmées, affichées ou non. */
	count: number
	/** Signataires qui acceptent d'être affichés, du plus récent au plus ancien. */
	signatories: SignataireLocal[]
}

interface LignePublique {
	contact_id: number
	'contact_id.first_name'?: string | null
	'contact_id.last_name'?: string | null
	'contact_id.job_title'?: string | null
}

/** Toute la liste publique, lue page par page, du plus récent au plus ancien. */
async function lirePublics(pubGroup: number): Promise<LignePublique[]> {
	const rows: LignePublique[] = []
	for (let page = 0; page < MAX_PAGES; page++) {
		const res = await callApi4<LignePublique>('GroupContact', 'get', {
			checkPermissions: false,
			select: [
				'contact_id',
				'contact_id.first_name',
				'contact_id.last_name',
				'contact_id.job_title'
			],
			where: [
				['group_id', '=', pubGroup],
				['status', '=', 'Added'],
				['contact_id.is_deleted', '=', false]
			],
			orderBy: { id: 'DESC' },
			limit: PAGE,
			offset: page * PAGE
		})
		const lot = res.values ?? []
		rows.push(...lot)
		if (lot.length < PAGE) return rows
	}
	console.warn('[declaration] liste publique tronquée : plus de', MAX_PAGES * PAGE, 'signataires')
	return rows
}

export async function fetchLocalStats(): Promise<StatsLocales> {
	const allGroup = signatoriesGroup()
	const pubGroup = publicGroup()

	const [all, rows] = await Promise.all([
		callApi4('GroupContact', 'get', {
			checkPermissions: false,
			select: ['row_count'],
			where: [
				['group_id', '=', allGroup],
				['status', '=', 'Added'],
				['contact_id.is_deleted', '=', false]
			]
		}),
		lirePublics(pubGroup)
	])

	// Les commentaires ne sont qu'un complément : leur lecture ne doit pas
	// empêcher d'afficher la liste.
	const comments = await confirmedComments(rows.map((v) => Number(v.contact_id))).catch(
		(e: unknown) => {
			console.warn('[declaration] lecture des commentaires impossible (ignoré) :', e)
			return new Map<number, string>()
		}
	)
	const signatories = rows
		.map((v) => ({
			name: [v['contact_id.first_name'], v['contact_id.last_name']]
				.filter(Boolean)
				.join(' ')
				.trim(),
			title: v['contact_id.job_title']?.trim() || undefined,
			comment: comments.get(Number(v.contact_id))
		}))
		// Un nom provisoire de don (« Donateur Stripe ») n'est pas un nom : la
		// signature reste comptée, comme anonyme.
		.filter(
			(s, i) =>
				s.name &&
				!isPlaceholderName(rows[i]['contact_id.first_name'], rows[i]['contact_id.last_name'])
		)

	return { count: all.count ?? all.countMatched ?? 0, signatories }
}
