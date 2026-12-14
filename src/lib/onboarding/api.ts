/**
 * Échanges du formulaire d’arrivée des bénévoles avec le serveur.
 *
 * À BRANCHER sur le backend : pour l’instant, ces trois fonctions renvoient
 * une réponse simulée dans le navigateur (courte attente, puis succès) et
 * aucune donnée ne quitte la page. Le formulaire n’appelle que ce module :
 * le branchement réel se fait ici, sans toucher aux composants.
 */
import type { Inscription } from './parcours'

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Étape 1 : enregistre l’inscription (prénom, nom, e-mail, ville).
 * `piege` est le champ anti-robots : rempli, le serveur ignore l’envoi en
 * silence, pour qu’un robot n’apprenne pas qu’il a été repéré.
 * Renvoie le jeton de l’inscription : il identifie la personne pour la
 * prise de rendez-vous (./rendezvous.ts) et dans le lien de l’e-mail de
 * bienvenue, sans redemander son nom ni son e-mail.
 * Simulation : succès après une courte attente, jeton aléatoire.
 */
export async function inscrire(donnees: Inscription, piege = ''): Promise<string> {
	void donnees
	void piege
	await attendre(700)
	return `sim-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Étape 2 : ajoute les précisions facultatives (téléphone, Discord,
 * présentation…) à une inscription déjà enregistrée.
 * Simulation : succès après une courte attente.
 */
export async function enregistrerPrecisions(donnees: Inscription): Promise<void> {
	void donnees
	await attendre(500)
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
