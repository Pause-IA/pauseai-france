import { createHmac, timingSafeEqual } from 'node:crypto'
import { env as privateEnv } from '$env/dynamic/private'

/*
 * Jeton d'annulation d'un rendez-vous d'accueil. Il voyage dans le lien
 * « Annuler ce rendez-vous » envoyé aux deux personnes, et ne dit qu'une chose :
 * quel créneau libérer. Signé, parce qu'une adresse devinable laisserait
 * n'importe qui annuler le rendez-vous d'un autre.
 *
 * Même secret que l'inscription (ONBOARDING_TOKEN_SECRET), jamais de repli sur
 * une autre clé : sans secret, pas de lien d'annulation, et on le dit.
 */

const VALIDITE_S = 60 * 24 * 3600

function secret(): string {
	const s = privateEnv.ONBOARDING_TOKEN_SECRET
	if (!s) throw new Error('ONBOARDING_TOKEN_SECRET manquant')
	return `annulation:${s}`
}

/** Faux si le secret manque : le lien d'annulation est alors simplement absent. */
export function annulationConfigurable(): boolean {
	return Boolean(privateEnv.ONBOARDING_TOKEN_SECRET)
}

const signer = (charge: string) => createHmac('sha256', secret()).update(charge).digest('base64url')

export function creerJetonAnnulation(cle: string, now = Date.now()): string {
	const charge = Buffer.from(
		JSON.stringify({ k: cle, e: Math.floor(now / 1000) + VALIDITE_S })
	).toString('base64url')
	return `${charge}.${signer(charge)}`
}

/** La clé du créneau à libérer, ou null si le jeton est invalide ou expiré. */
export function lireJetonAnnulation(jeton: unknown, now = Date.now()): string | null {
	if (typeof jeton !== 'string') return null
	const parts = jeton.split('.')
	if (parts.length !== 2) return null
	const [charge, mac] = parts
	const attendu = Buffer.from(signer(charge))
	const donne = Buffer.from(mac)
	if (attendu.length !== donne.length || !timingSafeEqual(attendu, donne)) return null
	try {
		const j = JSON.parse(Buffer.from(charge, 'base64url').toString()) as {
			k?: unknown
			e?: unknown
		}
		if (typeof j.k !== 'string' || typeof j.e !== 'number') return null
		if (j.e * 1000 < now) return null
		return j.k
	} catch {
		return null
	}
}
