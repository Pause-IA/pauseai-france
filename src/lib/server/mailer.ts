import nodemailer from 'nodemailer'
import { env as privateEnv } from '$env/dynamic/private'

// Envoi d'e-mails transactionnels via SMTP (AWS SES). Mêmes variables que le
// bot de relance des adhésions (Romain-Deleglise/bot-relance-hello-asso), pour
// pouvoir reprendre sa configuration telle quelle :
//   SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASSWORD,
//   SMTP_USE_SSL (false : STARTTLS sur 587 ; true : TLS direct, port 465),
//   MAIL_FROM (adresse), MAIL_FROM_NAME (« Pause IA »), MAIL_REPLY_TO,
//   MAIL_BCC (copie cachée d'archivage),
//   MAIL_REDIRECT_TO (mode test : tous les e-mails partent vers cette adresse),
//   MAIL_REDIRECT_EQUIPES_TO (mode test : seuls les e-mails marqués `equipe`,
//   les fiches aux équipes, partent vers cette adresse ; les autres partent ;
//   « off » : fiches aux équipes non envoyées du tout, les autres partent).
//   MAIL_REDIRECT_TO prime sur MAIL_REDIRECT_EQUIPES_TO.

export interface Mail {
	to: string
	replyTo?: string
	subject: string
	text: string
	html: string
	/** Fiche destinée à une équipe : seule concernée par MAIL_REDIRECT_EQUIPES_TO. */
	equipe?: boolean
	/** Invitation calendrier (option icalEvent de nodemailer). */
	icalEvent?: { method: string; filename?: string; content: string }
}

const bool = (v: string | undefined) => /^(1|true|yes|oui|on)$/i.test((v ?? '').trim())

export function isMailConfigured(): boolean {
	return Boolean(
		privateEnv.SMTP_HOST && privateEnv.SMTP_USER && privateEnv.SMTP_PASSWORD && privateEnv.MAIL_FROM
	)
}

export async function sendMail({ equipe, ...mail }: Mail): Promise<void> {
	if (!isMailConfigured()) throw new Error('SMTP non configuré')
	const ssl = bool(privateEnv.SMTP_USE_SSL)
	const transport = nodemailer.createTransport({
		host: privateEnv.SMTP_HOST,
		port: Number(privateEnv.SMTP_PORT || (ssl ? 465 : 587)),
		secure: ssl,
		requireTLS: !ssl, // STARTTLS obligatoire : jamais d’identifiants en clair
		auth: { user: privateEnv.SMTP_USER, pass: privateEnv.SMTP_PASSWORD },
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 15_000
	})
	/* eslint-disable @typescript-eslint/no-unnecessary-condition --
	   $env/dynamic/private type toutes les variables en `string`, mais à
	   l’exécution une variable non définie vaut `undefined`. Retirer le `?.` et
	   le `??` fait planter l’envoi dès qu’une variable manque : vérifié, deux
	   tests de tests/mailer.test.ts tombent. La règle a tort ici. */
	// Selon la nature du mail, pas le domaine : un bénévole en @pauseia.fr reçoit sa bienvenue.
	const equipesOff = privateEnv.MAIL_REDIRECT_EQUIPES_TO?.trim().toLowerCase() === 'off'
	if (equipe && equipesOff && !privateEnv.MAIL_REDIRECT_TO?.trim()) {
		console.info('Fiche équipe non envoyée (MAIL_REDIRECT_EQUIPES_TO=off)')
		return
	}
	const redirect =
		privateEnv.MAIL_REDIRECT_TO?.trim() ||
		(equipe ? privateEnv.MAIL_REDIRECT_EQUIPES_TO?.trim() : '') ||
		''
	await transport.sendMail({
		from: { name: privateEnv.MAIL_FROM_NAME || 'Pause IA', address: privateEnv.MAIL_FROM ?? '' },
		replyTo: privateEnv.MAIL_REPLY_TO || undefined,
		bcc: privateEnv.MAIL_BCC || undefined,
		...mail,
		// Redirigé : « Répondre à tous » ne doit pas atteindre la vraie équipe.
		...(redirect && mail.replyTo ? { replyTo: privateEnv.MAIL_REPLY_TO || undefined } : {}),
		to: redirect || mail.to,
		subject: redirect ? `[TEST → ${mail.to}] ${mail.subject}` : mail.subject
	})
}
