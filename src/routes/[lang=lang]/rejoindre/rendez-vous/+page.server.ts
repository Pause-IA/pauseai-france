import { creneauxDisponibles } from '$lib/server/permanences'
import type { PageServerLoad } from './$types'

// Créneaux lus dans Notion à la visite (cache de quelques minutes) : pas de prérendu.
export const prerender = false

export const load: PageServerLoad = async () => ({ creneaux: await creneauxDisponibles() })
