import { json } from '@sveltejs/kit'
import { fetchLocalStats, type StatsLocales } from '$lib/server/declarationLocal'
import type { RequestHandler } from './$types'

// Signataires de la déclaration recueillis sur pauseia.fr, pour PauseAI Global
// (pauseai.info/statement). C'est la même déclaration : la nôtre en est la
// traduction.
//   - count : toutes les signatures confirmées. Celles des personnes qui ont
//     demandé à ne pas être affichées en font partie : elles ont refusé
//     d'apparaître, pas d'être comptées. C'est déjà ainsi sur notre page.
//   - signatories : uniquement les personnes qui ont accepté d'être affichées
//     (nom, fonction, commentaire), déjà publiques sur /fr/declaration.
// Jamais d'adresse e-mail.
export const prerender = false

export interface SignatairesFlux extends StatsLocales {
	/** Nom du chapitre national, tel que Global l'écrit (« France »). */
	chapter: string
}

export const GET: RequestHandler = async ({ setHeaders }) => {
	try {
		const stats = await fetchLocalStats()
		setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=900' })
		const body: SignatairesFlux = { chapter: 'France', ...stats }
		return json(body)
	} catch (e) {
		console.error('[declaration] flux des signataires indisponible :', e)
		setHeaders({ 'cache-control': 'no-store' })
		return json({ error: 'indisponible' }, { status: 503 })
	}
}
