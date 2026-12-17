// Utility to enumerate public static routes for sitemap generation
// Excludes API endpoints, dynamic parameterized routes, and non-page server endpoints

/**
 * Routes à ne pas référencer dans les sitemaps, en chemin sans préfixe de
 * langue. Les gabarits de page n’ont rien à faire dans l'index des moteurs.
 */
const EXCLUDED = [
	'/campagne-modele',
	'/declaration/confirmer',
	'/plan-du-site',
	// Listes de signataires des tribunes : on y arrive par le lien publié.
	'/tribunes/le-monde-octobre-2026',
	// Sans offre en cours : la page existe (pied de page, 301 de
	// /directeur-france) mais n'a rien à faire dans les résultats de recherche.
	// À retirer d'ici quand un poste rouvre.
	'/recrutement-emploi',
	// Ressources de plaidoyer : on partage le lien lors d'un rendez-vous, la
	// page n'a pas vocation à être trouvée par un moteur.
	//
	// Attention : écartée du sitemap et absente du menu, cette page n'est plus
	// atteignable par le robot de prérendu, sauf par le plan du site
	// (src/lib/data/plan-du-site.json, régénéré par `pnpm run plan-du-site`),
	// qui la liste et la rend donc constructible. Si elle en disparaît, la
	// construction échoue sur « handleUnseenRoutes » : il faut alors l'ajouter
	// à `prerender.entries` dans svelte.config.js, comme /declaration/confirmer.
	'/ressources-decideurs',
	// Rendez-vous avec l’équipe d’accueil : non listée, on y arrive par le formulaire d’arrivée.
	'/rejoindre/rendez-vous'
]

/**
 * Pages qui n'existent qu’en français : le site anglais n’y mène pas, et leur
 * contenu vient d’une source française. Seule l'adresse /fr est référencée,
 * pour ne pas proposer aux moteurs une URL anglaise au contenu français.
 */
const FR_SEULEMENT = ['/idees-recues']

/**
 * Chemins sans préfixe de langue redirigés en 301 par static/_redirects : un
 * sitemap ne doit lister que des URL canoniques, pas des sources de
 * redirection. À tenir à jour avec ce fichier.
 */
const REDIRECTED = ['/campagnes']

/** Langues du site : le segment [lang=lang] n'accepte que celles-ci. */
const LANGS = ['fr', 'en']

export function getStaticRoutes(): string[] {
	// Match top-level and nested +page.svelte under src/routes, excluding api and parameterized folders
	// Using eager true to get keys synchronously
	const pageModules = import.meta.glob('/src/routes/**/+page.svelte', { eager: true })

	const routes = Object.keys(pageModules)
		.map((absolutePath) => {
			// Strip prefix and filename to get a route path
			// e.g., /src/routes/rejoindre/+page.svelte -> /rejoindre
			// e.g., /src/routes/+page.svelte -> /
			const routePath =
				absolutePath.replace(/^\/src\/routes/, '').replace(/\/\+page\.svelte$/, '') || '/'

			return routePath === '' ? '/' : routePath
		})
		.flatMap((routePath) => {
			// Exclude private/non-public segments
			if (routePath.startsWith('/api')) return []
			if (routePath.startsWith('/sitemap')) return []

			// Le segment de langue n'est pas un paramètre libre : il vaut « fr » ou
			// « en ». On le développe plutôt que d’écarter la route, sinon aucune
			// page localisée (campagnes, FAQ, pages de campagne…) n’est référencée.
			if (routePath.startsWith('/[lang=lang]')) {
				const suffix = routePath.replace('/[lang=lang]', '')
				if (suffix.includes('[')) return [] // params libres, ex. [slug]
				if (EXCLUDED.includes(suffix)) return []
				if (FR_SEULEMENT.includes(suffix)) return [`/fr${suffix}`]
				return LANGS.map((lang) => `/${lang}${suffix}`)
			}

			if (routePath.includes('[')) return [] // dynamic params
			if (EXCLUDED.includes(routePath)) return []
			if (REDIRECTED.includes(routePath)) return []
			return [routePath]
		})

	// Deduplicate and sort for stability
	const unique = Array.from(new Set(routes)).sort()
	return unique
}
