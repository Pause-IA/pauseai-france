/**
 * Limitation de débit des routes publiques qui écrivent quelque part.
 *
 * `/api/rejoindre` crée un contact dans CiviCRM, une ligne dans Notion, un
 * message dans Discord et trois e-mails. Sans limite, un script qui boucle
 * remplit le CRM de faux contacts et inonde les boîtes des groupes locaux. Le
 * pot de miel de ces routes n'arrête que les robots qui remplissent tous les
 * champs d'un formulaire, pas un appel direct à la route.
 *
 * Fenêtre glissante en mémoire : rien à installer, rien à administrer. Sur
 * Netlify, chaque instance de fonction a sa propre mémoire, donc la limite
 * réelle est un multiple du seuil selon le nombre d'instances actives. Ça
 * suffit pour ce qu'on vise — empêcher qu'une seule machine nous noie — et pas
 * pour arrêter une attaque distribuée, qui demanderait un compteur partagé.
 */

interface Seau {
	/** Horodatages des appels retenus, du plus ancien au plus récent. */
	appels: number[]
	/** Dernier appel : sert au ménage. */
	vu: number
}

const seaux = new Map<string, Seau>()

/** Au-delà, on oublie les adresses inactives plutôt que de garder la carte à vie. */
const MENAGE_MS = 60 * 60 * 1000
let dernierMenage = 0

function menage(now: number) {
	if (now - dernierMenage < MENAGE_MS) return
	dernierMenage = now
	for (const [cle, s] of seaux) {
		if (now - s.vu > MENAGE_MS) seaux.delete(cle)
	}
}

export interface Limite {
	/** Nombre d'appels autorisés dans la fenêtre. */
	max: number
	/** Largeur de la fenêtre, en millisecondes. */
	fenetreMs: number
}

export interface Verdict {
	ok: boolean
	/** Secondes à attendre avant le prochain appel autorisé (en-tête Retry-After). */
	retryApresS: number
}

/**
 * Compte l'appel et dit s'il est autorisé.
 * `cle` identifie l'appelant : l'adresse IP, préfixée par la route, pour que
 * deux routes ne se partagent pas le même quota.
 */
export function autoriser(cle: string, limite: Limite, now = Date.now()): Verdict {
	menage(now)
	const debut = now - limite.fenetreMs
	const s = seaux.get(cle) ?? { appels: [], vu: now }
	s.appels = s.appels.filter((t) => t > debut)
	s.vu = now
	seaux.set(cle, s)
	if (s.appels.length >= limite.max) {
		const plusAncien = s.appels[0]
		return {
			ok: false,
			retryApresS: Math.max(1, Math.ceil((plusAncien + limite.fenetreMs - now) / 1000))
		}
	}
	s.appels.push(now)
	return { ok: true, retryApresS: 0 }
}

/** Remet les compteurs à zéro (tests). */
export function reinitialiser() {
	seaux.clear()
	dernierMenage = 0
}
