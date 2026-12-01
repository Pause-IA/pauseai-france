import { getLocalEvents } from '$lib/notion'
import { actionsPourLaPresse } from '$lib/presse'
import type { PageServerLoad } from './$types'

// Non prérendu, comme /presse : une action ajoutée dans Notion doit apparaître
// ici sans attendre un déploiement.
export const prerender = false

export const load: PageServerLoad = async () => {
	const events = await getLocalEvents()

	// Les photos de la page des groupes locaux, les plus récentes d'abord. Rien
	// à tenir à jour ici : ajouter une action dans Notion la met du même coup à
	// disposition de la presse.
	const actions = actionsPourLaPresse(events)

	return { actions }
}
