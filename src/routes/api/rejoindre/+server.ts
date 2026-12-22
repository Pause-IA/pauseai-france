import { json, type RequestHandler } from '@sveltejs/kit'
import { randomUUID } from 'node:crypto'

import { autoriser } from '$lib/server/debit'
import { prendre } from '$lib/server/verrous'
import { isMailConfigured, sendMail } from '$lib/server/mailer'
import { telephoneInvalide } from '$lib/onboarding/parcours'
import {
	ajouterTelephoneNotion,
	civiConfigure,
	creerJeton,
	ecrireNotion,
	empreinte,
	enregistrerCivi,
	ficheDe,
	lireInscription,
	lireJeton,
	mailsDe,
	notionConfigure,
	secretConfigure
} from '$lib/server/rejoindre'

/**
 * Formulaire d'arrivée des bénévoles (OnboardingForm, via $lib/onboarding/api).
 *
 * Étape 1 (`etape: 1`) : contact CiviCRM (groupe Bénévoles, ville dans
 * l'adresse) ; renvoie le jeton, même si CiviCRM a échoué (retenté à la fin).
 * Étape 2 (`etape: 2`, avec le jeton) : envoi final, une fois le pseudo
 * Discord donné ou sauté. Une seule écriture Notion, la ligne complète : sa
 * création déclenche l'automatisation qui poste dans Discord #bienvenue
 * (/api/bienvenue-groupe-local). Puis les e-mails. Le pseudo n'est pas vérifié.
 * Renvoie un nouveau jeton qui porte l'ID de la ligne Notion.
 * Étape 3 (`etape: 3`, avec ce jeton) : complément de l'écran 4, le téléphone
 * seul, écrit dans la colonne Téléphone de la ligne. Aucun e-mail.
 *
 * Chaque service peut tomber seul : les autres sont tentés quand même et
 * l'échec est journalisé. Un service non configuré est sauté (avertissement).
 * Erreur 503 seulement si tout ce qui a été tenté a échoué. Les journaux ne
 * contiennent aucune donnée personnelle.
 */

const ERREUR =
	'L’inscription n’a pas pu être enregistrée. Merci de réessayer dans quelques minutes.'
const JETON_INVALIDE = 'Lien d’inscription invalide ou expiré.'
const TROP = 'Trop de tentatives. Merci de réessayer dans quelques minutes.'

/* Une inscription, c'est deux ou trois appels (écran 1, envoi final, parfois
   le téléphone). Dix par quart d'heure laissent passer quelqu'un qui recommence
   ou qui hésite, et arrêtent un script qui boucle. */
const LIMITE = { max: 10, fenetreMs: 15 * 60 * 1000 }

/** Le résultat, ou undefined si le service a échoué (journalisé). */
async function tenter<T>(nom: string, f: () => Promise<T>): Promise<T | undefined> {
	try {
		return await f()
	} catch (e) {
		console.error(`[rejoindre] échec ${nom} :`, e instanceof Error ? e.message : e)
		return undefined
	}
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	/* SvelteKit fournit toujours l'adresse en service ; elle manque seulement
	   quand la route est appelée directement, dans les tests. */
	const ip = typeof getClientAddress === 'function' ? getClientAddress() : ''
	const d = ip ? autoriser(`rejoindre:${ip}`, LIMITE) : { ok: true, retryApresS: 0 }
	if (!d.ok) {
		return json(
			{ ok: false, error: TROP },
			{ status: 429, headers: { 'retry-after': String(d.retryApresS) } }
		)
	}

	let brut: unknown
	try {
		brut = await request.json()
	} catch {
		brut = null
	}
	if (!brut || typeof brut !== 'object') {
		return json({ ok: false, error: 'Requête invalide.' }, { status: 400 })
	}
	const body = brut as Record<string, unknown>

	// Sans secret, aucun jeton : on refuse avant d'écrire quoi que ce soit.
	if (!secretConfigure()) return json({ ok: false, error: ERREUR }, { status: 503 })

	// Pot de miel : succès apparent, pour qu'un robot n'apprenne pas qu'il est repéré.
	if (body.etape === 1 && body.website) return json({ ok: true, jeton: randomUUID() })

	if (body.etape === 3) {
		const j = lireJeton(body.jeton)
		if (!j) return json({ ok: false, error: JETON_INVALIDE }, { status: 400 })
		const tel = typeof body.telephone === 'string' ? body.telephone.trim() : null
		if (tel === null || tel.length > 30 || telephoneInvalide(tel)) {
			return json({ ok: false, error: 'Numéro de téléphone invalide.' }, { status: 400 })
		}
		// Sans ligne Notion (base non configurée ou en échec à l'envoi final), rien à compléter.
		if (!tel || !j.p || !notionConfigure()) return json({ ok: true })
		const page = j.p
		if (await tenter('Notion (téléphone)', () => ajouterTelephoneNotion(page, tel))) {
			return json({ ok: true })
		}
		return json({ ok: false, error: ERREUR }, { status: 503 })
	}
	if (body.etape !== 1 && body.etape !== 2) {
		return json({ ok: false, error: 'Requête invalide.' }, { status: 400 })
	}
	const jeton = body.etape === 2 ? lireJeton(body.jeton) : null
	if (body.etape === 2 && !jeton) return json({ ok: false, error: JETON_INVALIDE }, { status: 400 })

	const i = lireInscription(body)
	if (typeof i === 'string') return json({ ok: false, error: i }, { status: 400 })
	if (jeton && jeton.h !== empreinte(i.email)) {
		return json({ ok: false, error: JETON_INVALIDE }, { status: 400 })
	}

	let tentes = 0
	let reussis = jeton?.c ? 1 : 0
	let c = jeton?.c
	if (!c && civiConfigure()) {
		tentes++
		c = await tenter('CiviCRM', () => enregistrerCivi(i))
		if (c) reussis++
	}
	if (!jeton) return json({ ok: true, jeton: creerJeton({ c, h: empreinte(i.email) }) })

	/* Envoi final. Il n'est pas rejouable : un double clic, une relance réseau
	   ou un jeton renvoyé plus tard créeraient une deuxième ligne Notion — donc
	   un deuxième message dans Discord #bienvenue — et renverraient les deux
	   e-mails. Le premier passage pose un verrou partagé, au nom de l'adresse et
	   du jour ; les suivants répondent succès sans rien refaire. La clé finit
	   par une date, donc elle s'oublie comme les autres. */
	const cleEnvoi = `inscription|${jeton.h}|${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`
	const premier = await prendre(cleEnvoi, { le: new Date().toISOString() }).catch(() => true)
	if (!premier) {
		console.info('[rejoindre] envoi final déjà fait pour cette adresse aujourd’hui')
		return json({ ok: true, jeton: creerJeton({ c, h: jeton.h }) })
	}

	let p: string | undefined
	if (notionConfigure()) {
		tentes++
		p = await tenter('Notion', async () => ecrireNotion(await ficheDe(i)))
		if (p) reussis++
	}
	if (!isMailConfigured()) {
		console.error('[rejoindre] SMTP non configuré : e-mails non envoyés')
	} else {
		for (const m of mailsDe(i)) {
			tentes++
			if (await tenter('d’un e-mail', () => sendMail(m).then(() => true))) reussis++
		}
	}
	if (tentes && !reussis) return json({ ok: false, error: ERREUR }, { status: 503 })
	return json({ ok: true, jeton: creerJeton({ c, h: jeton.h, ...(p ? { p } : {}) }) })
}
