/**
 * Les quatre e-mails du parcours d’arrivée des bénévoles.
 *
 * Gabarits pour l’équipe tech : rien ne les envoie encore (l’envoi sera
 * branché côté serveur, avec ./api.ts). Le gabarit
 * est celui de src/lib/server/declarationEmail.ts (lui-même calqué sur les
 * e-mails CiviCRM de Pause IA) : logo, colonne de 700 px, Arial 15 px, gros
 * bouton orange, tout en styles en ligne et en tableaux.
 *
 * 1. à la personne inscrite, non référente — texte PROPOSÉ ;
 * 2. à la personne inscrite, intéressée pour être référente — texte PROPOSÉ ;
 * 3. au groupe local (ville@pauseia.fr) — texte du cahier des charges ;
 * 4. à l’équipe d’accueil (onboarding@pauseia.fr), quand il n’y a pas de
 *    groupe — texte du cahier des charges, corrigé.
 */
import { ADHESION, DISCORD, type Inscription } from './parcours'
import { ADRESSE_ACCUEIL, PAGE_RENDEZ_VOUS } from './rendezvous'

export interface MailApercu {
	to: string
	replyTo?: string
	subject: string
	text: string
	html: string
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const P = 'margin:0 0 15px;line-height:1.6;color:#555555;font-size:15px;'
const ORANGE = '#ff9416'

function bouton(href: string, libelle: string, note?: string): string {
	return `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:30px 0;">
			<tr><td align="center">
				<a href="${esc(href)}" target="_top" style="display:inline-block;background-color:${ORANGE};color:#1a1a1a;padding:18px 44px;text-decoration:none;border-radius:6px;font-weight:bold;font-size:18px;">${esc(libelle)}</a>
				${note ? `<p style="font-size:13px;color:#7f8c8d;margin:12px 0 0;font-style:italic;">${esc(note)}</p>` : ''}
			</td></tr>
		</table>`
}

/** Encadré crème à filet orange : la citation des e-mails de la déclaration. */
function encadre(html: string): string {
	return `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#fff5e8;border-left:4px solid ${ORANGE};margin:20px 0 30px;">
			<tr><td style="padding:20px;">${html}</td></tr>
		</table>`
}

function gabarit(subject: string, corps: string, pied: string): string {
	return `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table border="0" cellpadding="0" cellspacing="0" width="100%">
	<tr><td align="center" style="padding:20px 0;">
		<img alt="Pause IA" src="https://civicrm.pauseia.fr/public/media/images/Pause%20IA%20Fond%20Blanc.png" width="150" style="width:150px;max-width:100%;height:auto;border:0;" />
	</td></tr>
</table>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:700px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;">
	<tr><td style="padding:15px;">
		${corps}
		<hr style="border:none;border-top:1px solid #ecf0f1;margin:30px 0;" />
		<p style="font-size:11px;color:#7f8c8d;line-height:1.6;margin:0;"><strong>Pause IA</strong><br />Site web : <a href="https://pauseia.fr/" style="color:#a85400;">https://pauseia.fr/</a><br />${esc(pied)}</p>
	</td></tr>
</table>
</body>
</html>`
}

const p = (t: string) => `<p style="${P}">${esc(t)}</p>`
const bonjour = (prenom: string) =>
	`<p style="margin:0 0 10px;font-size:15px;color:#1a1a1a;">${esc(`Bonjour ${prenom},`)}</p>`
const signature = `<p style="margin:30px 0 0;line-height:1.6;color:#555555;text-align:center;font-size:15px;">Merci pour votre engagement,<br /><strong>L’équipe Pause IA</strong></p>`

const PIED_BENEVOLE =
	'Vous recevez cet e-mail car cette adresse a été utilisée pour s’inscrire comme bénévole sur pauseia.fr. Pour ne plus rien recevoir, répondez simplement à ce message.'
const PIED_INTERNE =
	'E-mail interne envoyé automatiquement à la suite d’une inscription sur pauseia.fr. Ces coordonnées ne servent qu’à accueillir la personne : ne les transférez pas hors de l’association.'

/**
 * Page de prise de rendez-vous d’accueil, avec le jeton de l’inscription :
 * la personne n’y ressaisit ni son nom ni son e-mail.
 */
export function lienRendezVous(i: Pick<Inscription, 'jeton'>): string {
	return `https://pauseia.fr${PAGE_RENDEZ_VOUS}${i.jeton ? `?jeton=${encodeURIComponent(i.jeton)}` : ''}`
}

/** Ce que l’e-mail de bienvenue annonce, selon le groupe et la demande d’appel. */
function phraseSuite(i: Inscription): string {
	const g = i.ville?.groupe
	if (g && !g.forming) {
		return `Le groupe local de ${g.name} a reçu votre présentation : ses référents vont vous écrire dans les prochains jours pour vous proposer une première rencontre.`
	}
	if (i.appel) {
		return `Il n’y a pas encore de groupe local actif à ${i.ville?.nom ?? 'votre ville'} : l’équipe d’accueil vous propose un appel ou une courte visio de 30 minutes. Choisissez le moment qui vous arrange avec le lien ci-dessous.`
	}
	return `Il n’y a pas encore de groupe local actif à ${i.ville?.nom ?? 'votre ville'} : l’équipe d’accueil a bien reçu votre inscription et reviendra vers vous.`
}

/** Le lien de rendez-vous accompagne la phrase « appel » de phraseSuite. */
const rdvAProposer = (i: Inscription) => i.appel && !(i.ville?.groupe && !i.ville.groupe.forming)

// ── 1. À la personne inscrite, non référente (PROPOSITION) ──
export function mailBienvenue(i: Inscription): MailApercu {
	const subject = `Bienvenue chez Pause IA, ${i.prenom}`
	const intro =
		'Merci pour votre inscription comme bénévole. Nous sommes très heureux de vous compter parmi nous.'
	const suite = phraseSuite(i)
	const discord =
		'En attendant, rejoignez le serveur Discord de l’association : c’est là que s’organisent les groupes locaux et les équipes. Présentez-vous dans le salon #présentations, quelqu’un vous répondra.'
	const adhesion =
		'Bénévole et membre, ce n’est pas la même chose : si vous souhaitez aussi soutenir formellement l’association, vous pouvez adhérer. 66 % de la cotisation est déductible de vos impôts (une adhésion de 30 € ne vous coûte réellement que 10,20 € si vous êtes imposable), et HelloAsso vous envoie votre reçu fiscal.'
	const html = gabarit(
		subject,
		[
			bonjour(i.prenom),
			p(intro),
			encadre(
				`<p style="margin:0 0 6px;color:#2c3e50;font-size:15px;font-weight:bold;">Et maintenant ?</p><p style="margin:0;line-height:1.7;color:#2c3e50;font-size:15px;">${esc(suite)}</p>`
			),
			...(rdvAProposer(i) ? [bouton(lienRendezVous(i), 'Choisir mon créneau')] : []),
			p(discord),
			bouton(DISCORD, 'Rejoindre le Discord'),
			`<p style="${P}">${esc(adhesion)} <a href="${ADHESION}" style="color:#a85400;">Adhérer à l’association</a>.</p>`,
			p(
				'Une question, un empêchement ? Répondez simplement à cet e-mail : il arrive à l’équipe d’accueil.'
			),
			signature
		].join('\n\t\t'),
		PIED_BENEVOLE
	)
	const text = [
		`Bonjour ${i.prenom},`,
		'',
		intro,
		'',
		`Et maintenant ? ${suite}`,
		...(rdvAProposer(i) ? [`Choisir mon créneau : ${lienRendezVous(i)}`] : []),
		'',
		discord,
		`Rejoindre le Discord : ${DISCORD}`,
		'',
		adhesion,
		`Adhérer à l’association : ${ADHESION}`,
		'',
		'Une question, un empêchement ? Répondez simplement à cet e-mail : il arrive à l’équipe d’accueil.',
		'',
		'Merci pour votre engagement,',
		'L’équipe Pause IA'
	].join('\n')
	return { to: i.email, subject, text, html }
}

// ── 2. À la personne inscrite, intéressée pour être référente (PROPOSITION) ──
export function mailBienvenueReferent(i: Inscription): MailApercu {
	const lieu = i.ville?.groupe
		? `du groupe local de ${i.ville.groupe.name}`
		: 'de votre groupe local'
	const subject = `Bienvenue chez Pause IA, ${i.prenom} : merci de vouloir animer votre groupe local`
	const intro = `Merci pour votre inscription comme bénévole, et merci tout particulièrement d’être prêt·e à devenir référent·e ${lieu}.`
	const role =
		'Les référents sont le cœur des groupes locaux : ils accueillent les nouveaux bénévoles, proposent et organisent les actions, et font le lien avec l’équipe nationale. Personne ne le fait seul : les référents sont accompagnés, et se retrouvent entre eux sur Discord.'
	const suite =
		'Concrètement : un membre de l’équipe Initiatives locales va vous contacter pour un premier échange, sans engagement, pour vous présenter le rôle, le temps qu’il demande et l’accompagnement proposé.'
	const discord =
		'D’ici là, rejoignez le serveur Discord et présentez-vous dans le salon #présentations en précisant votre ville.'
	const html = gabarit(
		subject,
		[
			bonjour(i.prenom),
			p(intro),
			p(role),
			encadre(
				`<p style="margin:0 0 6px;color:#2c3e50;font-size:15px;font-weight:bold;">Et maintenant ?</p><p style="margin:0;line-height:1.7;color:#2c3e50;font-size:15px;">${esc(suite)}</p>`
			),
			p(discord),
			bouton(DISCORD, 'Rejoindre le Discord'),
			`<p style="${P}">Si ce n’est pas déjà fait, vous pouvez aussi soutenir formellement l’association en adhérant ; 66 % de la cotisation est déductible de vos impôts, reçu fiscal à l’appui : <a href="${ADHESION}" style="color:#a85400;">Adhérer à l’association</a>.</p>`,
			p('Une question ? Répondez simplement à cet e-mail : il arrive à l’équipe d’accueil.'),
			signature
		].join('\n\t\t'),
		PIED_BENEVOLE
	)
	const text = [
		`Bonjour ${i.prenom},`,
		'',
		intro,
		'',
		role,
		'',
		`Et maintenant ? ${suite}`,
		'',
		discord,
		`Rejoindre le Discord : ${DISCORD}`,
		'',
		`Adhérer à l’association (66 % de la cotisation déductible de vos impôts, reçu fiscal à l’appui) : ${ADHESION}`,
		'',
		'Merci pour votre engagement,',
		'L’équipe Pause IA'
	].join('\n')
	return { to: i.email, subject, text, html }
}

/** Tableau des réponses, commun aux deux e-mails internes. */
function fiche(i: Inscription): { html: string; text: string[] } {
	const lignes: [string, string][] = [
		[
			'Ville',
			i.ville ? `${i.ville.nom}${i.ville.departement ? ` (${i.ville.departement})` : ''}` : '—'
		],
		['Discord', i.discordPseudo ? i.discordPseudo : 'pas encore donné'],
		['Visio ou appel souhaité', i.appel ? 'oui' : 'non'],
		['Intéressé·e pour être référent·e', i.referent ? 'oui' : 'non']
	]
	const html = `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 20px;font-size:14px;color:#2c3e50;border-collapse:collapse;">
			${lignes
				.map(
					([k, v]) =>
						`<tr><td width="38%" style="padding:6px 12px 6px 0;color:#7f8c8d;vertical-align:top;border-bottom:1px solid #ecf0f1;">${esc(k)}</td><td style="padding:6px 0;border-bottom:1px solid #ecf0f1;">${esc(v)}</td></tr>`
				)
				.join('\n\t\t\t')}
		</table>`
	return { html, text: lignes.map(([k, v]) => `${k} : ${v}`) }
}

function contact(i: Inscription): string {
	return [i.email, i.telephone].filter(Boolean).join(' · ')
}

/**
 * Lien du bouton « J’ai pris contact ». À BRANCHER : un lien signé vers une
 * page serveur qui marque la ligne Notion « contactée » (page à créer).
 */
export function lienContact(i: Inscription, site = ''): string {
	return `${site}/fr/rejoindre/contact-confirme?personne=${encodeURIComponent(`${i.prenom} ${i.nom}`)}`
}

const NOTE_CONTACT =
	'Un clic suffit : la fiche est marquée « contactée » dans Notion, pour que personne ne la relance en double.'

// ── 3. Au groupe local (texte du cahier des charges) ──
export function mailGroupe(i: Inscription, site = ''): MailApercu {
	const g = i.ville?.groupe
	const adresse = g?.email ?? 'ville@pauseia.fr'
	const gl = g?.name ?? i.ville?.nom ?? ''
	const subject = `Nouvelle inscription au groupe local de ${gl} : ${i.prenom} ${i.nom}`
	const phrase = `${i.prenom} ${i.nom} souhaite rejoindre le groupe local de ${gl}.`
	const f = fiche(i)
	const html = gabarit(
		subject,
		[
			`<p style="margin:0 0 15px;font-size:17px;color:#1a1a1a;line-height:1.5;"><strong>${esc(phrase)}</strong></p>`,
			encadre(
				`<p style="margin:0 0 6px;color:#2c3e50;font-size:15px;font-weight:bold;">Présentation</p><p style="margin:0;line-height:1.7;color:#2c3e50;font-size:15px;font-style:italic;">${esc(i.presentation || '(pas de présentation)')}</p>`
			),
			`<p style="${P}"><strong>Contact :</strong> ${esc(contact(i))}</p>`,
			f.html,
			p('Pour répondre, utilisez simplement « Répondre à tous ».'),
			bouton(lienContact(i, site), 'J’ai pris contact', NOTE_CONTACT)
		].join('\n\t\t'),
		PIED_INTERNE
	)
	const text = [
		phrase,
		'',
		`Présentation : ${i.presentation || '(pas de présentation)'}`,
		'',
		`Contact : ${contact(i)}`,
		'',
		...f.text,
		'',
		'Pour répondre, utilisez simplement « Répondre à tous ».',
		'',
		`J’ai pris contact : ${lienContact(i, site)}`
	].join('\n')
	return { to: adresse, replyTo: `${i.email}, ${adresse}`, subject, text, html }
}

// ── 4. À l’équipe d’accueil, quand il n’y a pas de groupe (texte du cahier des charges, corrigé) ──
export function mailAccueil(i: Inscription, site = ''): MailApercu {
	const adresse = ADRESSE_ACCUEIL
	const ville = i.ville?.nom ?? ''
	const subject = `Nouvelle inscription à ${ville} (pas de groupe local) : ${i.prenom} ${i.nom}`
	const phrase = `${i.prenom} ${i.nom} souhaite s’impliquer à ${ville} (aucun groupe local pour l’instant).`
	const f = fiche(i)
	const html = gabarit(
		subject,
		[
			`<p style="margin:0 0 15px;font-size:17px;color:#1a1a1a;line-height:1.5;"><strong>${esc(phrase)}</strong></p>`,
			encadre(
				`<p style="margin:0 0 6px;color:#2c3e50;font-size:15px;font-weight:bold;">Présentation</p><p style="margin:0;line-height:1.7;color:#2c3e50;font-size:15px;font-style:italic;">${esc(i.presentation || '(pas de présentation)')}</p>`
			),
			`<p style="${P}"><strong>Contact :</strong> ${esc(contact(i))}</p>`,
			f.html,
			`<p style="${P}"><strong>Pensez à prendre contact !</strong> Pour répondre, utilisez simplement « Répondre à tous ».</p>`,
			bouton(lienContact(i, site), 'J’ai pris contact', NOTE_CONTACT)
		].join('\n\t\t'),
		PIED_INTERNE
	)
	const text = [
		phrase,
		'',
		`Présentation : ${i.presentation || '(pas de présentation)'}`,
		'',
		`Contact : ${contact(i)}`,
		'',
		...f.text,
		'',
		'Pensez à prendre contact ! Pour répondre, utilisez simplement « Répondre à tous ».',
		'',
		`J’ai pris contact : ${lienContact(i, site)}`
	].join('\n')
	return { to: adresse, replyTo: `${i.email}, ${adresse}`, subject, text, html }
}
