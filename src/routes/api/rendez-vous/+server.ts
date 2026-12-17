import { json, type RequestHandler } from '@sveltejs/kit'
import { reserver } from '$lib/server/permanences'

/**
 * Réservation d'un créneau de /fr/rejoindre/rendez-vous dans le Calendly du
 * membre (voir reserver) : { debut, membre, prenom, nom, email, telephone, website }.
 */
export const POST: RequestHandler = async ({ request }) => {
	const corps: unknown = await request.json().catch(() => null)
	const r = await reserver(corps)
	return json(r, { status: r.status })
}
