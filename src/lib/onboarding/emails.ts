/**
 * Les trois e-mails du parcours d’arrivée des bénévoles, envoyés à la fin du
 * formulaire par /api/rejoindre (choix dans src/lib/server/rejoindre.ts). Le
 * gabarit
 * est celui de src/lib/server/declarationEmail.ts (lui-même calqué sur les
 * e-mails CiviCRM de Pause IA) : logo, colonne de 700 px, Arial 15 px, gros
 * bouton orange, tout en styles en ligne et en tableaux.
 *
 * 1. à la personne inscrite, non référente — texte PROPOSÉ ;
 * 2. à la personne inscrite, intéressée pour être référente — texte PROPOSÉ ;
 * 3. la fiche : au groupe local actif à 35 km au plus (ville@pauseia.fr),
 *    sinon à l’équipe d’accueil (onboarding@pauseia.fr).
 * 4. le rendez-vous d’accueil réservé sur /fr/rejoindre/rendez-vous : au
 *    membre de permanence et au visiteur (src/lib/server/permanences.ts).
 */
import {
	ADHESION,
	ADRESSE_ACCUEIL,
	ADRESSE_INITIATIVES,
	DISCORD,
	PAGE_RENDEZ_VOUS,
	groupeActif,
	suiteDe,
	type Inscription
} from './parcours'
import { libelleHeure, libelleJour } from './permanences'

export interface MailApercu {
	to: string
	replyTo?: string
	subject: string
	text: string
	html: string
	/** Adresse interne : respecte MAIL_REDIRECT_EQUIPES_TO en test. */
	equipe?: boolean
	/** Invitation ou annulation jointe, telle que nodemailer l'attend. */
	icalEvent?: { method: string; filename: string; content: string }
}

/* « de Angers » se lit mal : on élide devant une voyelle, et devant le h des
   villes où il est muet (Hyères, Honfleur). Les quelques villes à h aspiré
   (Le Havre s'écrit « du Havre » de toute façon) ne passent pas par ici. */
const deVille = (nom: string) => (/^[aeiouyàâäéèêëîïôöùûüh]/i.test(nom) ? `d’${nom}` : `de ${nom}`)

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const P = 'margin:0 0 15px;line-height:1.6;color:#555555;font-size:15px;'
const ORANGE = '#ff9416'

/* Deux boutons orange côte à côte se valent visuellement : on ne sait plus
   lequel est l'action attendue. Le second passe en bouton clair. */
function bouton(href: string, libelle: string, second = false): string {
	const fond = second
		? `background-color:#ffffff;border:2px solid ${ORANGE};color:#1a1a1a;padding:16px 42px;`
		: `background-color:${ORANGE};color:#1a1a1a;padding:18px 44px;`
	return `<table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:${second ? '20px' : '30px'} 0;">
			<tr><td align="center">
				<a href="${esc(href)}" target="_top" style="display:inline-block;${fond}text-decoration:none;border-radius:6px;font-weight:bold;font-size:${second ? '16px' : '18px'};">${esc(libelle)}</a>
			</td></tr>
		</table>`
}

/**
 * Un lien discret, centré, sous le reste. Pour une action qu'on ne veut pas
 * encourager : trois boutons orange de même poids laissent croire qu'annuler
 * vaut rejoindre, et le regard ne sait plus où aller.
 */
function lienDiscret(href: string, libelle: string): string {
	return `<p style="margin:24px 0 0;text-align:center;font-size:14px;"><a href="${esc(href)}" style="color:#7f8c8d;">${esc(libelle)}</a></p>`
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
const signatureDe = (formule: string) =>
	`<p style="margin:30px 0 0;line-height:1.6;color:#555555;text-align:center;font-size:15px;">${esc(formule)}<br /><strong>L’équipe Pause IA</strong></p>`
const signature = `<p style="margin:30px 0 0;line-height:1.6;color:#555555;text-align:center;font-size:15px;">Merci pour votre engagement,<br /><strong>L’équipe Pause IA</strong></p>`

const PIED_BENEVOLE =
	'Vous recevez cet e-mail car cette adresse a été utilisée pour s’inscrire comme bénévole sur pauseia.fr. Pour ne plus rien recevoir, répondez simplement à ce message.'
const PIED_RENDEZ_VOUS =
	'Message automatique au sujet d’un rendez-vous pris sur pauseia.fr. Une question ? Répondez simplement à ce message.'
/* Les messages de rendez-vous partent aussi à une adresse interne, mais ils ne
   suivent pas une inscription : dire le contraire fait douter de ce qu'on lit. */
const PIED_RDV_INTERNE =
	'E-mail interne envoyé automatiquement à la suite d’une réservation sur pauseia.fr. Ces coordonnées ne servent qu’à ce rendez-vous : ne les transférez pas hors de l’association.'
const PIED_INTERNE =
	'E-mail interne envoyé automatiquement à la suite d’une inscription sur pauseia.fr. Ces coordonnées ne servent qu’à accueillir la personne : ne les transférez pas hors de l’association.'

/** Page de prise de rendez-vous avec l’équipe d’accueil. */
export const LIEN_RENDEZ_VOUS = `https://pauseia.fr${PAGE_RENDEZ_VOUS}`

/** Page d'annulation, à qui l'on donne le jeton du rendez-vous. */
export const lienAnnulation = (jeton: string) =>
	`${LIEN_RENDEZ_VOUS}/annuler?t=${encodeURIComponent(jeton)}`

/** Ce que l’e-mail de bienvenue annonce, selon le groupe et le souhait d’en rejoindre un. */
/*
 * Le message de bienvenue part à la fin de l'inscription, donc AVANT que la
 * personne ait pu réserver : l'écran suivant lui propose justement de le faire.
 * Beaucoup réservent dans la minute et reçoivent alors deux messages à la
 * suite, dont le premier demande ce que le second confirme. On ne peut pas
 * retarder l'envoi sans file d'attente ; la phrase couvre donc les deux cas.
 */
function phraseSuite(i: Inscription): string {
	const g = groupeActif(i.ville)
	if (g) {
		return `Le groupe local ${deVille(g.name)} a reçu votre présentation : ses référents vont vous écrire dans les prochains jours pour vous proposer une première rencontre.`
	}
	if (suiteDe(i) === 'accueil') {
		return `Il n’y a pas encore de groupe local actif ${i.ville?.nom ? `près ${deVille(i.ville.nom)}` : 'près de chez vous'} : l’équipe d’accueil vous propose un appel ou une courte visio de 30 minutes pour voir ensemble ce que vous pouvez faire. Si vous venez d’en réserver un en quittant le site, tout est déjà réglé et vous avez reçu la confirmation. Sinon, le lien ci-dessous reste ouvert.`
	}
	return `Il n’y a pas encore de groupe local actif ${i.ville?.nom ? `près ${deVille(i.ville.nom)}` : 'près de chez vous'} : le serveur Discord est le meilleur endroit pour rencontrer les autres bénévoles et trouver une première action.`
}

/** Le lien de rendez-vous accompagne la phrase « accueil » de phraseSuite. */
const rdvAProposer = (i: Inscription) => suiteDe(i) === 'accueil'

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
			...(rdvAProposer(i)
				? [bouton(LIEN_RENDEZ_VOUS, 'Choisir un créneau avec l’équipe d’accueil')]
				: []),
			p(discord),
			bouton(DISCORD, 'Rejoindre le Discord', true),
			`<p style="${P}">${esc(adhesion)} <a href="${ADHESION}" style="color:#a85400;">Adhérer à l’association</a>.</p>`,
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
		`Et maintenant ? ${suite}`,
		...(rdvAProposer(i)
			? [`Choisir un créneau avec l’équipe d’accueil : ${LIEN_RENDEZ_VOUS}`]
			: []),
		'',
		discord,
		`Rejoindre le Discord : ${DISCORD}`,
		'',
		adhesion,
		`Adhérer à l’association : ${ADHESION}`,
		'',
		'Une question ? Répondez simplement à cet e-mail : il arrive à l’équipe d’accueil.',
		'',
		'Merci pour votre engagement,',
		'L’équipe Pause IA'
	].join('\n')
	return { to: i.email, replyTo: ADRESSE_ACCUEIL, subject, text, html }
}

// ── 2. À la personne inscrite, intéressée pour être référente (PROPOSITION) ──
export function mailBienvenueReferent(i: Inscription): MailApercu {
	/* Un groupe actif existe, ou pas : « référent·e du groupe local d'Angers »
	   quand Angers n'a pas de groupe donnait à croire qu'il existait déjà,
	   alors que la personne se propose justement d'en lancer un. */
	const g = groupeActif(i.ville)
	const ville = i.ville?.nom
	const lieu = g
		? `du groupe local ${deVille(g.name)}`
		: ville
			? `d’un groupe local à ${ville}`
			: 'd’un groupe local près de chez vous'
	const subject = g
		? `Bienvenue chez Pause IA, ${i.prenom} : merci de vouloir animer votre groupe local`
		: `Bienvenue chez Pause IA, ${i.prenom} : merci de vouloir lancer un groupe local`
	const intro = `Merci pour votre inscription comme bénévole, et merci tout particulièrement d’être prêt·e à devenir référent·e ${lieu}.`
	const role =
		'Les référents sont le cœur des groupes locaux : ils accueillent les nouveaux bénévoles, proposent et organisent les actions, et font le lien avec l’équipe nationale. Personne ne le fait seul : les référents sont accompagnés, et se retrouvent entre eux sur Discord.'
	const suite =
		'Concrètement : un membre de l’équipe Initiatives locales va vous contacter pour un premier échange, sans engagement, pour vous présenter le rôle, le temps qu’il demande et l’accompagnement proposé.'
	/* Le site propose un rendez-vous à qui n'a pas de groupe actif près de
	   chez soi : l'e-mail doit porter le même lien, sinon la personne se voit
	   offrir un créneau à l'écran et promettre un rappel par courriel. */
	const rdv = rdvAProposer(i)
	const sansAttendre =
		'Vous pouvez aussi, sans attendre cet échange, choisir un créneau avec l’équipe d’accueil : elle répond aux premières questions et vous oriente.'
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
			...(rdv
				? [p(sansAttendre), bouton(LIEN_RENDEZ_VOUS, 'Choisir un créneau avec l’équipe d’accueil')]
				: []),
			p(discord),
			bouton(DISCORD, 'Rejoindre le Discord', true),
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
		...(rdv
			? ['', sansAttendre, `Choisir un créneau avec l’équipe d’accueil : ${LIEN_RENDEZ_VOUS}`]
			: []),
		'',
		discord,
		`Rejoindre le Discord : ${DISCORD}`,
		'',
		`Adhérer à l’association (66 % de la cotisation déductible de vos impôts, reçu fiscal à l’appui) : ${ADHESION}`,
		'',
		'Merci pour votre engagement,',
		'L’équipe Pause IA'
	].join('\n')
	return { to: i.email, replyTo: ADRESSE_ACCUEIL, subject, text, html }
}

/** Tableau des réponses de l’e-mail au groupe local. */
function fiche(i: Inscription): { html: string; text: string[] } {
	const lignes: [string, string][] = [
		[
			'Ville',
			i.ville ? `${i.ville.nom}${i.ville.departement ? ` (${i.ville.departement})` : ''}` : '—'
		],
		['Discord', i.discordPseudo ? i.discordPseudo : 'non renseigné'],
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

// ── 3. La fiche : au groupe local actif à 35 km au plus, sinon à l’équipe d’accueil ──
/**
 * Ce que la personne a lu de son côté. Sans cette ligne, l'équipe qui reçoit la
 * fiche ne sait pas si quelqu'un a promis de la recontacter, si un rendez-vous
 * lui a été proposé, ou si on l'a simplement renvoyée vers le Discord : les
 * deux messages partent ensemble et doivent se répondre.
 */
function promesse(i: Inscription): string {
	const s = suiteDe(i)
	if (s === 'groupe') {
		return 'Message reçu de son côté : « les référents vont vous écrire dans les prochains jours ».'
	}
	if (s === 'accueil') {
		return 'Message reçu de son côté : un créneau de 30 minutes avec l’équipe d’accueil lui a été proposé. Si rien n’est réservé d’ici quelques jours, un mot de votre part fera la différence.'
	}
	return 'Message reçu de son côté : pas de groupe actif près de chez elle, et le Discord comme premier pas. Personne n’a promis de la recontacter.'
}

export function mailGroupe(i: Inscription): MailApercu {
	const g = groupeActif(i.ville)
	// Groupe actif à 35 km ou moins, sinon l’accueil ; un·e futur·e référent·e
	// est en plus signalé·e à l’équipe Initiatives locales.
	const adresse = [g?.email ?? ADRESSE_ACCUEIL, ...(i.referent ? [ADRESSE_INITIATIVES] : [])].join(
		', '
	)
	const ville = i.ville?.nom ?? ''
	const subject = g
		? `Nouvelle inscription au groupe local ${deVille(g.name)} : ${i.prenom} ${i.nom}`
		: `Nouvelle inscription bénévole (${ville}, sans groupe local) : ${i.prenom} ${i.nom}`
	const phrase = g
		? `${i.prenom} ${i.nom} souhaite rejoindre le groupe local ${deVille(g.name)}.`
		: `${i.prenom} ${i.nom} vient de s’inscrire comme bénévole (${ville}). Il n’y a pas de groupe local actif à 35 km ou moins.`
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
			p(promesse(i)),
			p('Pour répondre, utilisez simplement « Répondre à tous ».')
		].join('\n\t\t'),
		PIED_INTERNE
	)
	const text = [
		phrase,
		promesse(i),
		'',
		`Présentation : ${i.presentation || '(pas de présentation)'}`,
		'',
		`Contact : ${contact(i)}`,
		'',
		...f.text,
		'',
		'Pour répondre, utilisez simplement « Répondre à tous ».'
	].join('\n')
	return { to: adresse, replyTo: `${i.email}, ${adresse}`, subject, text, html }
}

// ── 4. Rendez-vous d’accueil réservé sur /fr/rejoindre/rendez-vous ──

/** Un rendez-vous réservé sur le site (src/lib/server/permanences.ts, reserver). */
export interface RendezVous {
	debut: string
	membre: { prenom: string; email: string }
	/** « Visio impossible » : rendez-vous par téléphone. */
	parTelephone: boolean
	/** Salle de visio créée pour ce rendez-vous, absente si par téléphone. */
	visio?: string
	/** Jeton du lien « Annuler ce rendez-vous », absent si rien ne le signe. */
	annulation?: string
	visiteur: { prenom: string; nom: string; email: string; telephone: string; ville: string }
}

const quand = (r: RendezVous) =>
	`${libelleJour(r.debut)} à ${libelleHeure(r.debut)} (heure de Paris)`.replace(/\u00a0/g, ' ')
const qui = (r: RendezVous) => r.membre.prenom || 'Un ou une bénévole de l’accueil'

/** Au membre de permanence : fiche équipe (non envoyée en maquette, MAIL_REDIRECT_EQUIPES_TO=off). */
export function mailRdvMembre(r: RendezVous): MailApercu {
	const v = r.visiteur
	const lignes: [string, string][] = [
		['Date', quand(r)],
		['Nom', `${v.prenom} ${v.nom}`.trim()],
		['E-mail', v.email],
		['Téléphone', v.telephone || 'non renseigné'],
		['Ville', v.ville || 'non renseignée'],
		...(r.visio ? ([['Visio', r.visio]] as [string, string][]) : [])
	]
	const subject = `Rendez-vous d’accueil : ${`${v.prenom} ${v.nom}`.trim()}, ${quand(r)}`
	const consigne = r.parTelephone
		? 'Le rendez-vous se fait par téléphone : appelez la personne à l’heure dite.'
		: r.visio
			? 'La salle de visio est déjà créée et la personne a reçu le même lien : vous n’avez rien à lui envoyer.'
			: 'Envoyez-lui le lien de visio en répondant à cet e-mail.'
	const tableau = lignes
		.map(
			([k, x]) =>
				`<tr><td width="30%" style="padding:6px 12px 6px 0;color:#7f8c8d;border-bottom:1px solid #ecf0f1;">${esc(k)}</td><td style="padding:6px 0;border-bottom:1px solid #ecf0f1;">${esc(x)}</td></tr>`
		)
		.join('')
	const html = gabarit(
		subject,
		`${bonjour(r.membre.prenom)}${p('Un rendez-vous d’accueil vient d’être pris sur pauseia.fr pendant votre permanence.')}<table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 20px;font-size:14px;color:#2c3e50;border-collapse:collapse;">${tableau}</table>${r.visio ? bouton(r.visio, 'Rejoindre la visio') : ''}${bouton(lienAgenda(r, 'membre'), 'Ajouter à votre agenda')}${p(consigne)}${r.annulation ? lienDiscret(lienAnnulation(r.annulation), 'Annuler ce rendez-vous') : ''}`,
		PIED_RDV_INTERNE
	)
	const text = [
		`Bonjour ${r.membre.prenom},`,
		'',
		'Un rendez-vous d’accueil vient d’être pris sur pauseia.fr pendant votre permanence.',
		'',
		...lignes.map(([k, x]) => `${k} : ${x}`),
		'',
		`Ajouter à votre agenda : ${lienAgenda(r, 'membre')}`,
		'',
		consigne,
		...(r.annulation ? ['', `Annuler ce rendez-vous : ${lienAnnulation(r.annulation)}`] : [])
	].join('\n')
	return { to: r.membre.email, replyTo: v.email, subject, text, html }
}

/** Au visiteur : confirmation, réponse au membre. */
export function mailRdvVisiteur(r: RendezVous): MailApercu {
	const subject = `Votre rendez-vous avec ${qui(r)}, ${quand(r)}`
	const suite = r.parTelephone
		? `${qui(r)} vous appellera à l’heure dite.`
		: r.visio
			? 'La visio se tient à cette adresse, à ouvrir dans votre navigateur le moment venu. Rien à installer.'
			: `${qui(r)} vous contactera pour vous envoyer le lien de la visio.`
	const agenda = lienAgenda(r)
	const html = gabarit(
		subject,
		`${bonjour(r.visiteur.prenom)}${p(`Vous avez rendez-vous avec ${qui(r)} le ${quand(r)}, pour 30 minutes.`)}${p(suite)}${r.visio ? bouton(r.visio, 'Rejoindre la visio') : ''}${bouton(agenda, 'Ajouter à votre agenda')}${signatureDe('À très bientôt,')}${r.annulation ? lienDiscret(lienAnnulation(r.annulation), 'Un empêchement ? Annuler ce rendez-vous') : p('Un empêchement ? Répondez simplement à cet e-mail.')}`,
		PIED_RENDEZ_VOUS
	)
	const text = [
		`Bonjour ${r.visiteur.prenom},`,
		'',
		`Vous avez rendez-vous avec ${qui(r)} le ${quand(r)}, pour 30 minutes.`,
		suite,
		...(r.visio ? ['', `Lien de la visio : ${r.visio}`] : []),
		'',
		`Ajouter à votre agenda : ${agenda}`,
		'',
		r.annulation
			? `Un empêchement ? Annulez ici : ${lienAnnulation(r.annulation)}`
			: 'Un empêchement ? Répondez simplement à cet e-mail.',
		'',
		'À très bientôt,',
		'L’équipe Pause IA'
	].join('\n')
	return { to: r.visiteur.email, replyTo: r.membre.email, subject, text, html }
}

/**
 * L'événement annulé. Même UID et séquence supérieure : c'est ainsi qu'un
 * agenda retire le rendez-vous au lieu d'en ajouter un second. Sans cela, le
 * créneau resterait inscrit chez les deux après l'annulation.
 */
export function annulationRdv(r: RendezVous, pour: 'visiteur' | 'membre' = 'visiteur'): string {
	return invitationRdv(r, pour)
		.replace('METHOD:REQUEST', 'METHOD:CANCEL')
		.replace('STATUS:CONFIRMED', 'STATUS:CANCELLED')
		.replace('SEQUENCE:0', 'SEQUENCE:1')
}

/**
 * Lien d'ajout à un agenda, pour les clients qui ne font rien du fichier joint.
 * Google Agenda sert de passerelle : la plupart des autres agendas acceptent
 * ensuite l'invitation reçue.
 */
/**
 * Le titre tel qu'il apparaît dans l'agenda : le prénom de l'autre, pas le
 * sien. Le bénévole voit « avec Ada », la personne accueillie « avec Romain ».
 */
export const titreRdv = (r: RendezVous, pour: 'visiteur' | 'membre' = 'visiteur') =>
	`Rendez-vous d’accueil Pause IA avec ${pour === 'membre' ? r.visiteur.prenom : qui(r)}`

/** Ce que l'agenda affiche sous le rendez-vous. */
export const descriptionRdv = (r: RendezVous) =>
	r.parTelephone
		? 'Par téléphone.'
		: r.visio
			? `En visio : ${r.visio}`
			: 'En visio : le lien vous sera envoyé.'

export function lienAgenda(r: RendezVous, pour: 'visiteur' | 'membre' = 'visiteur'): string {
	const t = (d: Date) =>
		d
			.toISOString()
			.replace(/[-:]/g, '')
			.replace(/\.\d{3}/, '')
	const debut = new Date(r.debut)
	const q = new URLSearchParams({
		action: 'TEMPLATE',
		text: titreRdv(r, pour),
		dates: `${t(debut)}/${t(new Date(debut.getTime() + 30 * 60_000))}`,
		details: descriptionRdv(r),
		...(r.visio ? { location: r.visio } : {})
	})
	return `https://calendar.google.com/calendar/render?${q.toString()}`
}

/** Au bénévole : le créneau s'est libéré. */
export function mailAnnulationMembre(r: RendezVous): MailApercu {
	const subject = `Rendez-vous annulé : ${r.visiteur.prenom}, ${quand(r)}`
	const corps = `Le rendez-vous d’accueil du ${quand(r)} avec ${r.visiteur.prenom} a été annulé. Votre créneau est de nouveau proposé sur le site, vous n’avez rien à faire.`
	return {
		to: r.membre.email,
		equipe: true,
		subject,
		text: [`Bonjour ${r.membre.prenom},`, '', corps].join('\n'),
		html: gabarit(subject, `${bonjour(r.membre.prenom)}${p(corps)}`, PIED_RDV_INTERNE),
		icalEvent: {
			method: 'CANCEL',
			filename: 'annulation.ics',
			content: annulationRdv(r, 'membre')
		}
	}
}

/** À la personne accueillie : c'est bien annulé, et voici comment en reprendre un. */
export function mailAnnulationVisiteur(r: RendezVous): MailApercu {
	const subject = `Votre rendez-vous du ${quand(r)} est annulé`
	const corps = `Votre rendez-vous avec ${qui(r)} le ${quand(r)} est annulé.`
	const suite = 'Vous pouvez en reprendre un autre quand vous voulez :'
	return {
		to: r.visiteur.email,
		replyTo: r.membre.email,
		subject,
		text: [
			`Bonjour ${r.visiteur.prenom},`,
			'',
			corps,
			'',
			`${suite} ${LIEN_RENDEZ_VOUS}`,
			'',
			'À bientôt,',
			'L’équipe Pause IA'
		].join('\n'),
		html: gabarit(
			subject,
			`${bonjour(r.visiteur.prenom)}${p(corps)}${p(suite)}${bouton(LIEN_RENDEZ_VOUS, 'Prendre un autre rendez-vous')}${signatureDe('À bientôt,')}`,
			PIED_RENDEZ_VOUS
		),
		icalEvent: { method: 'CANCEL', filename: 'annulation.ics', content: annulationRdv(r) }
	}
}

/**
 * Invitation .ics (30 min), jointe aux deux e-mails. En METHOD:REQUEST avec un
 * organisateur et un invité : c'est ce qui fait apparaître le rendez-vous dans
 * Google Agenda et le bandeau d'invitation dans Gmail. En PUBLISH, le fichier
 * est joint mais rien ne se passe, et il faut l'ouvrir à la main.
 */
/**
 * Une ligne de fichier .ics ne doit pas dépasser 75 octets : au-delà, la norme
 * veut qu'on la poursuive sur la ligne suivante, précédée d'une espace. Nos
 * adresses de visio et nos titres dépassent largement, et les agendas les plus
 * stricts tronquent au lieu de deviner. On compte en octets, pas en
 * caractères : un « é » en pèse deux, et couper au milieu le rendrait illisible.
 */
function plier(ligne: string): string[] {
	const octets = Buffer.from(ligne, 'utf8')
	if (octets.length <= 75) return [ligne]
	const morceaux: string[] = []
	let debut = 0
	let max = 75
	while (debut < octets.length) {
		let fin = Math.min(debut + max, octets.length)
		// Ne pas couper au milieu d'un caractère UTF-8.
		while (fin > debut && fin < octets.length && (octets[fin] & 0xc0) === 0x80) fin--
		morceaux.push((morceaux.length ? ' ' : '') + octets.subarray(debut, fin).toString('utf8'))
		debut = fin
		max = 74
	}
	return morceaux
}

const rappel = (avant: string, texte: string) => [
	'BEGIN:VALARM',
	`TRIGGER:${avant}`,
	'ACTION:DISPLAY',
	`DESCRIPTION:${texte}`,
	'END:VALARM'
]

export function invitationRdv(r: RendezVous, pour: 'visiteur' | 'membre' = 'visiteur'): string {
	const t = (d: Date) =>
		d
			.toISOString()
			.replace(/[-:]/g, '')
			.replace(/\.\d{3}/, '')
	const txt = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
	const debut = new Date(r.debut)
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Pause IA//Rendez-vous d’accueil//FR',
		'METHOD:REQUEST',
		'BEGIN:VEVENT',
		`UID:${t(debut)}-${r.visiteur.email.replace(/[^a-z0-9]/gi, '')}@pauseia.fr`,
		`DTSTAMP:${t(new Date())}`,
		`DTSTART:${t(debut)}`,
		`DTEND:${t(new Date(debut.getTime() + 30 * 60_000))}`,
		`SUMMARY:${txt(titreRdv(r, pour))}`,
		`DESCRIPTION:${txt(descriptionRdv(r))}`,
		...(r.visio ? [`LOCATION:${txt(r.visio)}`, `URL:${txt(r.visio)}`] : []),
		`ORGANIZER;CN=${txt(qui(r))}:mailto:${r.membre.email}`,
		`ATTENDEE;CN=${txt(pour === 'membre' ? qui(r) : r.visiteur.prenom)};RSVP=FALSE;PARTSTAT=ACCEPTED:mailto:${pour === 'membre' ? r.membre.email : r.visiteur.email}`,
		'STATUS:CONFIRMED',
		'SEQUENCE:0',
		/* Deux rappels : la veille, pour qu'on s'organise, et un quart d'heure
		   avant, parce qu'un rendez-vous de trente minutes se rate vite. */
		...rappel('-P1D', 'Rendez-vous d’accueil Pause IA demain'),
		...rappel('-PT15M', 'Rendez-vous d’accueil Pause IA dans 15 minutes'),
		'END:VEVENT',
		'END:VCALENDAR'
	]
		.flatMap(plier)
		.join('\r\n')
}
