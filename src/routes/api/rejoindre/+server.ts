import { json, type RequestHandler } from '@sveltejs/kit'
import { randomUUID } from 'node:crypto'

import { chercherMembre, envoyerBienvenue } from '$lib/server/discord'
import { isMailConfigured, sendMail } from '$lib/server/mailer'
import {
	creerJeton,
	ecrireNotion,
	empreinte,
	enregistrerCivi,
	ficheDe,
	lireInscription,
	lireJeton,
	mailsDe,
	secretConfigure
} from '$lib/server/rejoindre'

/**
 * Formulaire d'arrivée des bénévoles (OnboardingForm, via $lib/onboarding/api).
 *
 * Étape 1 (`etape: 1`) : contact CiviCRM (groupe Bénévoles, ville dans
 * l'adresse) et ligne dans la base Notion des inscriptions ; renvoie le jeton.
 * La création de la ligne déclenche l'automatisation Notion qui poste dans
 * Discord #bienvenue (/api/bienvenue-groupe-local).
 * Étape 2 (`etape: 2`, avec le jeton) : précisions dans Notion, puis e-mails.
 * Étape 3 (`etape: 3`, avec le jeton, facultative) : le bot Discord vérifie le
 * pseudo sur le serveur (404 s'il est introuvable), l'écrit dans Notion avec
 * l'ID, puis envoie un message privé de bienvenue. Bot non configuré ou
 * Discord en panne : le pseudo est écrit non vérifié, la personne n'est pas bloquée.
 *
 * Chaque service peut tomber seul : l'autre est tenté quand même et l'échec
 * est journalisé. Erreur 503 seulement si rien n'a été enregistré. Les
 * journaux ne contiennent aucune donnée personnelle.
 */

const ERREUR =
	'L’inscription n’a pas pu être enregistrée. Merci de réessayer dans quelques minutes.'

const raison = (r: PromiseSettledResult<unknown>) =>
	r.status === 'rejected' ? (r.reason instanceof Error ? r.reason.message : String(r.reason)) : ''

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

	if (body.etape === 3) return etape3(body)

	const jeton = body.etape === 2 ? lireJeton(body.jeton) : null
	if (body.etape !== 1 && !jeton) {
		return json({ ok: false, error: 'Lien d’inscription invalide ou expiré.' }, { status: 400 })
	}

	const i = lireInscription(body)
	if (typeof i === 'string') return json({ ok: false, error: i }, { status: 400 })
	if (jeton && jeton.h !== empreinte(i.email)) {
		return json({ ok: false, error: 'Lien d’inscription invalide ou expiré.' }, { status: 400 })
	}

	// CiviCRM et Notion en parallèle : l'échec de l'un n'empêche pas l'autre.
	const [civi, notion] = await Promise.allSettled([
		jeton?.c ? Promise.resolve(jeton.c) : enregistrerCivi(i),
		ecrireNotion(ficheDe(i, Boolean(jeton)), jeton?.n)
	])
	if (civi.status === 'rejected') console.error('[rejoindre] échec CiviCRM :', raison(civi))
	if (notion.status === 'rejected') console.error('[rejoindre] échec Notion :', raison(notion))
	const c = civi.status === 'fulfilled' ? civi.value : undefined
	const n = notion.status === 'fulfilled' ? notion.value : undefined

	if (!jeton) {
		if (!c && !n) return json({ ok: false, error: ERREUR }, { status: 503 })
		return json({ ok: true, jeton: creerJeton({ c, n, h: empreinte(i.email) }) })
	}

	// Étape 2 : les e-mails, quel que soit le sort de Notion (la fiche part au groupe).
	let envoyes = 0
	if (!isMailConfigured()) {
		console.error('[rejoindre] SMTP non configuré : e-mails non envoyés')
	} else {
		for (const m of mailsDe(i)) {
			try {
				await sendMail(m)
				envoyes++
			} catch (e) {
				console.error('[rejoindre] échec d’un e-mail :', e instanceof Error ? e.message : e)
			}
		}
	}
	if (!n && !envoyes) return json({ ok: false, error: ERREUR }, { status: 503 })
	return json({ ok: true })
}

const INTROUVABLE =
	'Pseudo introuvable sur le serveur Discord Pause IA. Vérifiez l’orthographe ou rejoignez d’abord le serveur.'

async function etape3(body: Record<string, unknown>): Promise<Response> {
	const jeton = lireJeton(body.jeton)
	if (!jeton) {
		return json({ ok: false, error: 'Lien d’inscription invalide ou expiré.' }, { status: 400 })
	}
	const pseudo = typeof body.discord === 'string' ? body.discord.trim().replace(/^@+/, '') : ''
	if (!pseudo || pseudo.length > 100) {
		return json({ ok: false, error: 'Nom d’utilisateur Discord invalide.' }, { status: 400 })
	}

	const r = await chercherMembre(pseudo)
	if (r.statut === 'introuvable') return json({ ok: false, error: INTROUVABLE }, { status: 404 })
	const id = r.statut === 'trouve' ? r.id : undefined

	let ecrit = false
	if (jeton.n) {
		try {
			await ecrireNotion({ titre: '', email: '', discord: pseudo, discordId: id }, jeton.n)
			ecrit = true
		} catch (e) {
			console.error('[rejoindre] échec Notion (Discord) :', e instanceof Error ? e.message : e)
		}
	} else {
		console.error(
			'[rejoindre] pas de ligne Notion pour cette inscription : pseudo Discord non écrit'
		)
	}

	if (id) {
		try {
			await envoyerBienvenue(id)
		} catch (e) {
			console.warn(
				'[rejoindre] message privé Discord non envoyé :',
				e instanceof Error ? e.message : e
			)
		}
	} else if (!ecrit) {
		// Ni vérifié ni enregistré : la personne peut réessayer ou passer l'étape.
		return json({ ok: false, error: ERREUR }, { status: 503 })
	}
	return json({ ok: true, verifie: Boolean(id) })
}
