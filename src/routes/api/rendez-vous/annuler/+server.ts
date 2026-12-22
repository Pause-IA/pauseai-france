import { json, type RequestHandler } from '@sveltejs/kit'
import { autoriser } from '$lib/server/debit'
import { annuler } from '$lib/server/permanences'

/* Annuler est moins coûteux que réserver, mais le jeton est signé : inutile
   de laisser quelqu'un en essayer des milliers. */
const LIMITE = { max: 20, fenetreMs: 15 * 60 * 1000 }

/** Annulation d'un rendez-vous : { t } (le jeton du lien). Sur clic, jamais à l'ouverture. */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const ip = typeof getClientAddress === 'function' ? getClientAddress() : ''
	const d = ip ? autoriser(`annuler:${ip}`, LIMITE) : { ok: true, retryApresS: 0 }
	if (!d.ok) {
		return json(
			{ ok: false, erreur: 'Trop de tentatives. Réessayez dans quelques minutes.' },
			{ status: 429, headers: { 'retry-after': String(d.retryApresS) } }
		)
	}
	const corps = (await request.json().catch(() => null)) as { t?: unknown } | null
	const r = await annuler(corps?.t)
	return json({ ok: r.ok }, { status: r.status })
}
