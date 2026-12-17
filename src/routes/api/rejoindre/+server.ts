import { json, type RequestHandler } from '@sveltejs/kit'
import { randomUUID } from 'node:crypto'

import { isMailConfigured, sendMail } from '$lib/server/mailer'
import {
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
 *
 * Chaque service peut tomber seul : les autres sont tentés quand même et
 * l'échec est journalisé. Un service non configuré est sauté (avertissement).
 * Erreur 503 seulement si tout ce qui a été tenté a échoué. Les journaux ne
 * contiennent aucune donnée personnelle.
 */

const ERREUR =
	'L’inscription n’a pas pu être enregistrée. Merci de réessayer dans quelques minutes.'
const JETON_INVALIDE = 'Lien d’inscription invalide ou expiré.'

/** Le résultat, ou undefined si le service a échoué (journalisé). */
async function tenter<T>(nom: string, f: () => Promise<T>): Promise<T | undefined> {
	try {
		return await f()
	} catch (e) {
		console.error(`[rejoindre] échec ${nom} :`, e instanceof Error ? e.message : e)
		return undefined
	}
}

export const POST: RequestHandler = async ({ request }) => {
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

	// Envoi final : la ligne Notion complète, puis les e-mails.
	if (notionConfigure()) {
		tentes++
		if (await tenter('Notion', async () => ecrireNotion(await ficheDe(i)))) reussis++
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
	return json({ ok: true })
}
