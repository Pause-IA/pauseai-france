/**
 * Échanges du formulaire d’arrivée des bénévoles avec le serveur
 * (/api/rejoindre, voir src/routes/api/rejoindre/+server.ts). Le formulaire
 * n’appelle que ce module.
 */
import type { Inscription } from './parcours'

/** Envoie à la route ; lève une erreur avec le message du serveur si rien n’est enregistré. */
async function envoyer(
	corps: Record<string, unknown>,
	keepalive = false
): Promise<Record<string, unknown>> {
	const res = await fetch('/api/rejoindre', {
		method: 'POST',
		keepalive,
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(corps)
	})
	const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
	if (!res.ok || data.ok !== true) {
		const e = new Error(
			typeof data.error === 'string' ? data.error : `HTTP ${res.status.toString()}`
		)
		throw Object.assign(e, { status: res.status })
	}
	return data
}

/**
 * Étape 1 : enregistre le contact (prénom, nom, e-mail, ville) dans CiviCRM.
 * `piege` est le champ anti-robots : rempli, le serveur ignore l’envoi en
 * silence, pour qu’un robot n’apprenne pas qu’il a été repéré. Renvoie le
 * jeton de l’inscription, qui l’identifie à l’envoi final.
 */
export async function inscrire(donnees: Inscription, piege = ''): Promise<string> {
	const data = await envoyer({ ...donnees, etape: 1, website: piege })
	return String(data.jeton)
}

/**
 * Envoi final, une fois le pseudo Discord donné ou sauté : le serveur écrit la
 * ligne Notion complète (identifiée par `donnees.jeton`), puis envoie les
 * e-mails (bienvenue, et fiche au groupe local ou à l’équipe d’accueil).
 * Renvoie le jeton qui désigne cette ligne, pour `ajouterTelephone`.
 */
export async function terminer(donnees: Inscription): Promise<string> {
	const data = await envoyer({ ...donnees, etape: 2 })
	return typeof data.jeton === 'string' ? data.jeton : ''
}

/**
 * Écran 4 : ajoute le téléphone à la ligne Notion de l’inscription (colonne
 * Téléphone seule, aucun e-mail). Le numéro part dans le corps, jamais dans l’URL.
 * `keepalive` laisse la requête aboutir même si la page change entre-temps.
 */
export async function ajouterTelephone(
	jeton: string,
	telephone: string,
	keepalive = false
): Promise<void> {
	await envoyer({ etape: 3, jeton, telephone }, keepalive)
}
