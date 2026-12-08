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

const MAX_PUBLIC = 5000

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

export async function fetchLocalStats(): Promise<StatsLocales> {
	const allGroup = signatoriesGroup()
	const pubGroup = publicGroup()

	const [all, pub] = await Promise.all([
		callApi4('GroupContact', 'get', {
			checkPermissions: false,
			select: ['row_count'],
			where: [
				['group_id', '=', allGroup],
				['status', '=', 'Added'],
				['contact_id.is_deleted', '=', false]
			]
		}),
		callApi4<{
			contact_id: number
			'contact_id.first_name'?: string | null
			'contact_id.last_name'?: string | null
			'contact_id.job_title'?: string | null
		}>('GroupContact', 'get', {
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
			limit: MAX_PUBLIC
		})
	])

	const rows = pub.values ?? []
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
