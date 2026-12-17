import { json, type RequestHandler } from '@sveltejs/kit'
import { autoriser } from '$lib/server/debit'
import { reserver } from '$lib/server/permanences'

/* Chaque réservation écrit dans le Calendly d'un bénévole et lui envoie une
   invitation : cinq tentatives par quart d'heure suffisent largement. */
const LIMITE = { max: 5, fenetreMs: 15 * 60 * 1000 }

/**
 * Réservation d'un créneau de /fr/rejoindre/rendez-vous dans le Calendly du
 * membre (voir reserver) : { debut, membre, prenom, nom, email, telephone, website }.
 */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	/* SvelteKit fournit toujours l'adresse en service ; elle manque seulement
	   quand la route est appelée directement, dans les tests. */
	const ip = typeof getClientAddress === 'function' ? getClientAddress() : ''
	const d = ip ? autoriser(`rendez-vous:${ip}`, LIMITE) : { ok: true, retryApresS: 0 }
	if (!d.ok) {
		return json(
			{
				status: 429,
				ok: false,
				erreur: 'Trop de tentatives. Merci de réessayer dans quelques minutes.'
			},
			{ status: 429, headers: { 'retry-after': String(d.retryApresS) } }
		)
	}

	const corps: unknown = await request.json().catch(() => null)
	const r = await reserver(corps)
	return json(r, { status: r.status })
}
