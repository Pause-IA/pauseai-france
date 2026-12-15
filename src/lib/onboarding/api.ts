/**
 * Échanges du formulaire d’arrivée des bénévoles avec le serveur
 * (/api/rejoindre, voir src/routes/api/rejoindre/+server.ts). Le formulaire
 * n’appelle que ce module.
 *
 * La vérification du pseudo Discord reste SIMULÉE (en attente de décision).
 */
import type { Inscription } from './parcours'

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Envoie à la route ; lève une erreur avec le message du serveur si rien n’est enregistré. */
async function envoyer(corps: Record<string, unknown>): Promise<Record<string, unknown>> {
	const res = await fetch('/api/rejoindre', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(corps)
	})
	const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
	if (!res.ok || data.ok !== true) {
		throw new Error(typeof data.error === 'string' ? data.error : `HTTP ${res.status.toString()}`)
	}
	return data
}

/**
 * Étape 1 : enregistre l’inscription (prénom, nom, e-mail, ville) dans
 * CiviCRM et Notion. `piege` est le champ anti-robots : rempli, le serveur
 * ignore l’envoi en silence, pour qu’un robot n’apprenne pas qu’il a été repéré.
 * Renvoie le jeton de l’inscription : il identifie la personne à l’étape 2,
 * pour la prise de rendez-vous (./rendezvous.ts) et dans le lien de l’e-mail
 * de bienvenue, sans redemander son nom ni son e-mail.
 */
export async function inscrire(donnees: Inscription, piege = ''): Promise<string> {
	const data = await envoyer({ ...donnees, etape: 1, website: piege })
	return String(data.jeton)
}

/**
 * Étape 2 : ajoute les précisions facultatives (téléphone, présentation…) à
 * l’inscription identifiée par `donnees.jeton`, puis le serveur envoie les
 * e-mails (bienvenue, et fiche au groupe local proche s’il y en a un).
 */
export async function enregistrerPrecisions(donnees: Inscription): Promise<void> {
	await envoyer({ ...donnees, etape: 2 })
}

export type ResultatDiscord = 'trouve' | 'introuvable'

/**
 * Étape 3 : vérifie que le compte Discord a rejoint le serveur Pause IA.
 * Simulation : le seul nom « inconnu » est introuvable (pour tester l’erreur).
 */
export async function verifierDiscord(pseudo: string): Promise<ResultatDiscord> {
	await attendre(600)
	return pseudo.trim().toLowerCase().replace(/^@/, '') === 'inconnu' ? 'introuvable' : 'trouve'
}
