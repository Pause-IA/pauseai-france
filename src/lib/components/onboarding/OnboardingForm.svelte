<script lang="ts">
	/**
	 * Formulaire unique d’arrivée des bénévoles.
	 *
	 * Quatre écrans dans la même carte, sans rechargement :
	 *   1. l’essentiel en trois lignes (prénom, nom, e-mail, ville) : à ce
	 *      stade, l’inscription est enregistrée ;
	 *   2. des précisions facultatives pour mieux accueillir la personne ;
	 *   3. rejoindre le Discord et donner son nom d’utilisateur (non vérifié) ;
	 *      l’envoi final part ici : une seule ligne Notion, complète, puis
	 *      les e-mails ;
	 *   4. bienvenue : ce qui va se passer ensuite, puis l’adhésion (facultative).
	 *
	 * Les échanges avec le serveur passent par $lib/onboarding/api.ts. Les
	 * champs, la validation et les messages reprennent le formulaire de la
	 * déclaration (/declaration), seul formulaire maison du site.
	 */
	import { tick } from 'svelte'
	import { afterNavigate } from '$app/navigation'
	import Button from '$components/Button.svelte'
	import { Card, SectionTitle } from '$components/ui'
	import TutoVideo from './TutoVideo.svelte'
	import VilleSelect from './VilleSelect.svelte'
	import { ajouterTelephone, inscrire, terminer } from '$lib/onboarding/api'
	import {
		ADHESION,
		DISCORD,
		PAGE_RENDEZ_VOUS,
		PRESENTATION_MAX,
		demanderTelephone,
		groupeActif,
		groupeDe,
		suiteDe,
		telephoneInvalide,
		type VilleChoisie
	} from '$lib/onboarding/parcours'

	/** Ancre du bloc : les liens « S’inscrire » de la page y mènent. */
	export let id = 'inscription'
	export let titre = 'Devenir bénévole'
	/** Langue de la page : le formulaire n’existe qu’en français pour l’instant. */
	export let lang: 'fr' | 'en' = 'fr'

	$: prefix = `/${lang}`

	// ── Écran 1 : le formulaire ──
	let prenom = ''
	let nom = ''
	let email = ''
	let telephone = ''
	let ville: VilleChoisie | null = null
	let discordDeja: 'oui' | 'non' | '' = ''
	// Hypothèse à valider par Armand : la question de l’écran 2.
	/* La question « voulez-vous rencontrer votre groupe local ? » a été retirée :
	   quelqu'un qui donne son nom, sa ville et une présentation veut être
	   contacté, et chaque question de plus fait perdre des gens. L'écran 2 dit
	   maintenant ce qui va se passer au lieu de le demander. */
	const groupeLocal = 'oui' as const
	let referent = false
	let aideReferent = false // infobulle du rôle de référent·e
	let presentation = ''
	let jeton = ''
	let website = '' // champ piège anti-robots, comme sur /declaration

	let etape: 1 | 2 | 3 | 4 = 1
	let envoi = false
	let erreurs: Record<string, string> = {}
	let erreurGlobale = ''
	let racine: HTMLElement | undefined

	// Une ville passée dans l’adresse (?ville=Nantes, depuis la bulle d’un
	// groupe en création sur la carte) est présélectionnée.
	afterNavigate(({ to }) => {
		const demandee = to?.url.searchParams.get('ville')
		const g = demandee ? groupeDe(demandee) : undefined
		if (g && etape === 1) ville = { nom: g.name, groupe: g }
	})

	const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

	function valider(): Record<string, string> {
		const e: Record<string, string> = {}
		if (!prenom.trim()) e.prenom = 'Merci d’indiquer votre prénom.'
		if (!nom.trim()) e.nom = 'Merci d’indiquer votre nom.'
		if (!email.trim()) e.email = 'Merci d’indiquer votre adresse e-mail.'
		else if (!EMAIL.test(email.trim())) e.email = 'Merci d’indiquer une adresse e-mail valide.'
		if (!ville?.nom.trim()) e.ville = 'Merci d’indiquer votre ville, ou la plus proche.'
		return e
	}

	/** Étape 2 : tout est facultatif, seul un numéro saisi doit être plausible. */
	function validerComplements(): Record<string, string> {
		const e: Record<string, string> = {}
		if (telephoneInvalide(telephone)) e.telephone = 'Ce numéro ne semble pas complet.'
		return e
	}

	// Une erreur s’efface dès que le champ est corrigé, pas seulement au
	// prochain envoi : on ne laisse pas un message rouge sous un champ juste.
	$: if (Object.keys(erreurs).length) {
		void [prenom, nom, email, telephone, ville]
		const maj = etape === 1 ? valider() : validerComplements()
		erreurs = Object.fromEntries(
			Object.keys(erreurs)
				.filter((k) => maj[k])
				.map((k) => [k, maj[k]])
		)
		if (!Object.keys(erreurs).length) erreurGlobale = ''
	}

	// Comme sur /declaration : l’écran suivant remplace le précédent, on
	// ramène donc le haut de la carte à l’écran et on y place le focus.
	async function montrer() {
		await tick()
		if (!racine) return
		const reduire = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		racine.scrollIntoView({ behavior: reduire ? 'auto' : 'smooth', block: 'start' })
		racine.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
	}

	async function envoyer() {
		erreurGlobale = ''
		erreurs = valider()
		if (Object.keys(erreurs).length) {
			erreurGlobale = 'Il manque quelques informations : les champs concernés sont signalés.'
			await tick()
			racine?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
			return
		}
		envoi = true
		try {
			jeton = await inscrire(
				{
					prenom,
					nom,
					email,
					telephone: '',
					ville,
					discordDeja: '',
					groupeLocal: '',
					referent: false,
					presentation: ''
				},
				website
			)
			etape = 2
			void montrer()
		} catch {
			erreurGlobale = 'Erreur de connexion, merci de réessayer.'
		} finally {
			envoi = false
		}
	}

	/* Revenir d'un écran. Rien n'est envoyé avant l'écran 3, donc les retours
	   2 → 1 et 3 → 2 ne défont rien. Seule subtilité : le contact CiviCRM est
	   déjà créé à l'écran 1 ; si la personne revient et change d'adresse,
	   l'ancien contact reste, avec le nom qu'elle avait donné. Mieux vaut un
	   contact de plus qu'une personne bloquée sur une case mal cochée. */
	function revenir() {
		erreurGlobale = ''
		erreurs = {}
		if (etape === 3) etape = 2
		else if (etape === 2) etape = 1
		void montrer()
	}

	// ── Écran 2 : précisions facultatives (envoyées avec le pseudo, à l’écran 3) ──
	async function completer() {
		erreurGlobale = ''
		erreurs = validerComplements()
		if (Object.keys(erreurs).length) {
			await tick()
			racine?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
			return
		}
		etape = 3
		void montrer()
	}

	// ── Écran 3 : Discord, puis l’envoi final ──
	let pseudo = ''

	async function validerDiscord() {
		erreurGlobale = ''
		envoi = true
		try {
			jetonFinal = await terminer({
				prenom,
				nom,
				email,
				telephone,
				ville,
				discordDeja,
				groupeLocal,
				referent,
				presentation,
				// Facultatif et non vérifié : vide, l’étape est simplement sautée.
				discordPseudo: pseudo.trim().replace(/^@+/, ''),
				jeton
			})
			etape = 4
			void montrer()
		} catch {
			erreurGlobale = 'Erreur de connexion, merci de réessayer.'
		} finally {
			envoi = false
		}
	}

	// ── Écran 4 : la suite ──
	let jetonFinal = ''
	// Téléphone facultatif, redemandé près du lien de rendez-vous s’il manque.
	let telRdv = ''
	let telRdvErreur = ''
	let telRdvEnvoi = false
	let telRdvFait = false

	async function enregistrerTelephone() {
		telRdvFait = false
		telRdvErreur = telephoneInvalide(telRdv) ? 'Ce numéro ne semble pas complet.' : ''
		if (telRdvErreur || !telRdv.trim()) return
		telRdvEnvoi = true
		try {
			await ajouterTelephone(jetonFinal, telRdv)
			telRdvFait = true
		} catch {
			telRdvErreur = 'Erreur de connexion, merci de réessayer.'
		} finally {
			telRdvEnvoi = false
		}
	}

	// Numéro tapé sans cliquer « Enregistrer » : on l’envoie au départ vers le
	// rendez-vous, sans retenir la navigation.
	function telephoneAuDepart() {
		// Préremplit la page de rendez-vous (onglet courant seulement, jamais dans l’URL).
		try {
			sessionStorage.setItem(
				'pauseia-rdv',
				JSON.stringify({
					prenom,
					nom,
					email,
					telephone: telephone || telRdv,
					ville: ville?.nom ?? ''
				})
			)
		} catch {
			// Stockage indisponible : la page de rendez-vous demandera les informations.
		}
		if (telRdvFait || telRdvEnvoi || !telRdv.trim() || telephoneInvalide(telRdv)) return
		ajouterTelephone(jetonFinal, telRdv, true).catch(() => undefined)
	}

	$: suite = suiteDe({ ville, groupeLocal })
	$: telADemander = demanderTelephone({ ville, groupeLocal, telephone })
	$: groupe = ville?.groupe
	$: actif = groupeActif(ville)

	const ETAPES = ['Coordonnées', 'Précisions', 'Discord', 'Bienvenue']
</script>

<section class="onboarding" {id} bind:this={racine} aria-label={titre}>
	<Card>
		<div class="entete">
			<ol class="etapes" aria-label="Étapes de l’inscription">
				{#each ETAPES as libelle, i}
					<li
						class:fait={i + 1 < etape}
						class:encours={i + 1 === etape}
						aria-current={i + 1 === etape ? 'step' : undefined}
					>
						<span class="num" aria-hidden="true">{i + 1 < etape ? '✓' : i + 1}</span>
						<span class="libelle">{libelle}</span>
					</li>
				{/each}
			</ol>
		</div>

		{#if etape === 1}
			<SectionTitle>{titre}</SectionTitle>
			<p class="intro">
				Nous vous orientons ensuite vers le groupe local de votre ville, ou vers l’équipe d’accueil.
			</p>

			<form on:submit|preventDefault={envoyer} novalidate>
				<div class="grille">
					<label>
						<span>Prénom *</span>
						<input
							bind:value={prenom}
							autocomplete="given-name"
							maxlength="64"
							required
							aria-invalid={Boolean(erreurs.prenom)}
							aria-describedby={erreurs.prenom ? 'ob-err-prenom' : undefined}
						/>
						{#if erreurs.prenom}<small class="err" id="ob-err-prenom">{erreurs.prenom}</small>{/if}
					</label>
					<label>
						<span>Nom *</span>
						<input
							bind:value={nom}
							autocomplete="family-name"
							maxlength="64"
							required
							aria-invalid={Boolean(erreurs.nom)}
							aria-describedby={erreurs.nom ? 'ob-err-nom' : undefined}
						/>
						{#if erreurs.nom}<small class="err" id="ob-err-nom">{erreurs.nom}</small>{/if}
					</label>
					<label>
						<span>E-mail *</span>
						<input
							type="email"
							bind:value={email}
							autocomplete="email"
							maxlength="254"
							required
							aria-invalid={Boolean(erreurs.email)}
							aria-describedby={erreurs.email ? 'ob-err-email' : undefined}
						/>
						{#if erreurs.email}<small class="err" id="ob-err-email">{erreurs.email}</small>{/if}
					</label>

					<div class="champ">
						<label for="ob-ville"><span>Ville *</span></label>
						<VilleSelect
							bind:value={ville}
							invalid={Boolean(erreurs.ville)}
							describedby={erreurs.ville ? 'ob-err-ville' : 'ob-ville-aide'}
						/>
						{#if erreurs.ville}
							<small class="err" id="ob-err-ville">{erreurs.ville}</small>
						{:else}
							<small class="hint" id="ob-ville-aide" aria-live="polite">
								{#if !ville}
									Pas de groupe près de chez vous ? Indiquez quand même votre ville : l’équipe
									d’accueil vous proposera un rendez-vous.
								{:else if groupe && ville.distanceKm !== undefined}
									Il existe un groupe actif à {groupe.name} ({ville.distanceKm}&nbsp;km), nous vous
									recontacterons.
								{:else if groupe && !groupe.forming}
									Le groupe local de cette ville vous contactera.
								{:else if groupe}
									Un groupe est en création ici. L’équipe d’accueil vous mettra en contact.
								{:else}
									Pas encore de groupe ici : l’équipe d’accueil vous proposera un rendez-vous.
								{/if}
							</small>
						{/if}
					</div>
				</div>

				<!-- Champ piège : invisible pour les humains, rempli par les robots. -->
				<label class="hp" aria-hidden="true">
					Website <input bind:value={website} tabindex="-1" autocomplete="off" />
				</label>

				{#if erreurGlobale}<p class="error" role="alert">{erreurGlobale}</p>{/if}

				<div class="envoi">
					<Button type="submit" disabled={envoi}>
						{envoi ? 'Envoi…' : 'Continuer'}
					</Button>
				</div>
				<!-- PROPOSITION DE MENTION, À VALIDER par le bureau de l’association. -->
				<details class="legal">
					<summary>
						Vos données restent chez Pause IA. <span class="plus">En savoir plus</span><span
							class="chevron petit"
							aria-hidden="true"
						></span>
					</summary>
					<p>
						Seuls le groupe local de votre ville ou l’équipe d’accueil les reçoivent. Pour les
						consulter, les corriger ou les supprimer, écrivez à
						<a href="mailto:contact@pauseia.fr">contact@pauseia.fr</a>.
						<a href="{prefix}/politique-de-confidentialite">Politique de confidentialité</a>.
					</p>
				</details>
			</form>
		{:else if etape === 2}
			<SectionTitle>Pour mieux vous accueillir</SectionTitle>
			<p class="intro hint" tabindex="-1" data-focus>Informations facultatives</p>

			<form on:submit|preventDefault={completer} novalidate>
				<div class="grille">
					<label>
						<span>Téléphone</span>
						<input
							type="tel"
							bind:value={telephone}
							autocomplete="tel"
							maxlength="20"
							aria-invalid={Boolean(erreurs.telephone)}
							aria-describedby={erreurs.telephone ? 'ob-err-tel' : undefined}
						/>
						{#if erreurs.telephone}<small class="err" id="ob-err-tel">{erreurs.telephone}</small
							>{/if}
					</label>

					<fieldset class="champ">
						<legend>J’utilise déjà Discord</legend>
						<div class="oui-non">
							<label class="check">
								<input type="radio" name="ob-discord" value="oui" bind:group={discordDeja} />
								<span>Oui</span>
							</label>
							<label class="check">
								<input type="radio" name="ob-discord" value="non" bind:group={discordDeja} />
								<span>Non</span>
							</label>
						</div>
					</fieldset>

					<label class="large">
						<span>Quelques mots sur vous</span>
						<textarea
							bind:value={presentation}
							maxlength={PRESENTATION_MAX}
							rows="3"
							placeholder="Ce qui vous amène, ce que vous aimeriez faire (vidéo, presse, réseaux sociaux…), le temps dont vous disposez"
							aria-describedby="ob-presentation-compteur"
						></textarea>
						<small class="hint compteur" id="ob-presentation-compteur"
							>{presentation.length}/{PRESENTATION_MAX}</small
						>
					</label>

					<p class="champ large hint suite-contact">
						Vos coordonnées sont transmises aux bénévoles de votre ville, qui vous écrivent. S'il
						n'y a pas encore de groupe chez vous, c'est l'équipe d'accueil qui vous recontacte.
					</p>

					<!-- Le bouton d’aide est hors du <label> : le toucher ne coche rien. -->
					<fieldset class="champ large question-aide">
						<legend>Souhaitez-vous devenir référent·e d’un groupe local&nbsp;?</legend>
						<span class="infobulle">
							<button
								type="button"
								class="aide"
								aria-label="En savoir plus sur le rôle de référent·e"
								aria-describedby="ob-referent-aide"
								aria-expanded={aideReferent}
								on:mouseenter={() => (aideReferent = true)}
								on:mouseleave={() => (aideReferent = false)}
								on:focus={() => (aideReferent = true)}
								on:blur={() => (aideReferent = false)}
								on:click={() => (aideReferent = true)}
								on:keydown={(e) => {
									if (e.key === 'Escape') aideReferent = false
								}}>?</button
							>
							<span role="tooltip" id="ob-referent-aide" class="bulle" hidden={!aideReferent}>
								Vous serez accompagné·e pour organiser des événements près de chez vous.
							</span>
						</span>
						<div class="oui-non">
							<label class="check">
								<input type="radio" name="ob-referent" value={true} bind:group={referent} />
								<span>Oui</span>
							</label>
							<label class="check">
								<input type="radio" name="ob-referent" value={false} bind:group={referent} />
								<span>Non</span>
							</label>
						</div>
					</fieldset>
				</div>

				<div class="envoi">
					<button type="button" class="retour" on:click={revenir}>&larr;&nbsp;Retour</button>
					<Button type="submit">Continuer</Button>
				</div>
			</form>
		{:else if etape === 3}
			<SectionTitle>Rejoignez-nous sur Discord</SectionTitle>
			<p class="cible" tabindex="-1" data-focus>
				Les bénévoles de Pause IA s’organisent principalement sur Discord. Nous vous conseillons
				grandement de nous y rejoindre.
			</p>

			<!-- La vidéo d’un <details> fermé ne démarre pas toujours seule : on la
			     relance à l’ouverture. -->
			<details
				class="depliable compte"
				open={discordDeja === 'non'}
				on:toggle={(e) => {
					if (e.currentTarget.open) void e.currentTarget.querySelector('video')?.play()
				}}
			>
				<summary
					><h3>Pas encore de compte Discord ?</h3>
					<span class="chevron" aria-hidden="true"></span></summary
				>
				<div class="depliable-contenu">
					<div class="tuto-haut">
						<TutoVideo
							src="/onboarding/tuto-creer-compte-discord.mp4?v=3"
							label="Tutoriel vidéo sans son : sur discord.com/register, remplissez le formulaire, cliquez sur « Continuer », cochez « Je suis un humain », puis ouvrez l’e-mail reçu de Discord et cliquez sur « Vérifier l’adresse e-mail »."
						/>
					</div>
					<ol>
						<li>
							Ouvrez <a href="https://discord.com/register" target="_blank" rel="noopener"
								>discord.com/register</a
							>, ou installez l’application sur votre téléphone.
						</li>
						<li>
							Indiquez votre e-mail, un nom d’utilisateur, un mot de passe et votre date de
							naissance, cliquez sur «&nbsp;Continuer&nbsp;» puis cochez «&nbsp;Je suis un
							humain&nbsp;».
						</li>
						<li>
							Ouvrez l’e-mail que Discord vous envoie et cliquez sur «&nbsp;Vérifier l’adresse
							e-mail&nbsp;».
						</li>
						<li>Revenez ici et cliquez sur «&nbsp;Rejoindre le Discord&nbsp;».</li>
					</ol>
				</div>
			</details>

			<ol class="parcours">
				<li>
					<strong>Rejoignez d’abord le serveur Pause IA.</strong>
					<div class="action"><Button href={DISCORD}>Rejoindre le Discord</Button></div>
				</li>
				<li>
					<strong>Puis indiquez-nous votre nom d’utilisateur.</strong>
				</li>
			</ol>

			<!-- Deux colonnes sur ordinateur : la saisie à gauche, le tutoriel à
			     droite ; sur téléphone, le tutoriel passe sous la saisie. -->
			<div class="deux-colonnes">
				<div>
					<form class="discord" on:submit|preventDefault={validerDiscord} novalidate>
						<label>
							<span>Votre nom d’utilisateur Discord</span>
							<input
								bind:value={pseudo}
								autocomplete="off"
								autocapitalize="none"
								spellcheck="false"
								maxlength="40"
								placeholder="ex. : camille_m"
								aria-describedby="ob-discord-aide"
							/>
							<small class="hint" id="ob-discord-aide">
								Dans Discord, cliquez sur votre photo en bas à gauche. Votre nom d’utilisateur est
								le petit texte sous votre nom.
							</small>
						</label>
						{#if erreurGlobale}<p class="error" role="alert">{erreurGlobale}</p>{/if}
						<div class="envoi">
							<button type="button" class="retour" on:click={revenir} disabled={envoi}
								>&larr;&nbsp;Retour</button
							>
							<Button type="submit" disabled={envoi}>
								{envoi ? 'Envoi…' : pseudo.trim() ? 'Continuer' : 'Passer cette étape'}
							</Button>
						</div>
					</form>
				</div>
				<TutoVideo
					src="/onboarding/tuto-identifiant-discord.mp4?v=3"
					label="Tutoriel vidéo sans son : dans Discord, cliquez sur votre photo en bas à gauche ; votre nom d’utilisateur est le petit texte affiché sous votre nom."
				/>
			</div>
		{:else}
			<SectionTitle>Bienvenue chez Pause IA !</SectionTitle>
			<p class="success" role="status" tabindex="-1" data-focus>
				Merci {prenom.trim()}, vous faites maintenant partie des bénévoles.
			</p>

			<div class="suite">
				{#if suite === 'groupe' && actif}
					<p>
						<strong>Le groupe de {actif.name} va vous écrire</strong> dans les prochains jours, à
						l’adresse {email.trim()}. Ses référents ont reçu votre présentation et vous proposeront
						une première rencontre.
					</p>
				{:else if suite === 'accueil'}
					<p>
						{#if groupe?.forming}
							Un groupe est en création à {groupe.name}, mais pas encore de groupe actif près de
							chez vous.
						{:else}
							Il n’y a pas encore de groupe local actif près de {ville?.nom}.
						{/if}
						Prenez 30&nbsp;minutes avec l’équipe d’accueil pour voir ensemble ce que vous pouvez faire
						près de chez vous.
					</p>
					{#if telADemander}
						<form class="tel-rdv" on:submit|preventDefault={enregistrerTelephone} novalidate>
							<label>
								<span>Téléphone (facultatif)</span>
								<input
									type="tel"
									bind:value={telRdv}
									on:input={() => (telRdvFait = false)}
									autocomplete="tel"
									maxlength="20"
									aria-invalid={Boolean(telRdvErreur)}
									aria-describedby="ob-tel-rdv-aide{telRdvErreur ? ' ob-tel-rdv-err' : ''}"
								/>
							</label>
							<Button type="submit" alt disabled={telRdvEnvoi || !telRdv.trim()}>
								{telRdvEnvoi ? 'Envoi…' : 'Enregistrer'}
							</Button>
							<!-- L'aide est hors du label, sur sa propre ligne : à l'intérieur,
							     elle allongeait le label vers le bas et le bouton, aligné sur
							     ce bas, descendait d'une ligne sous le champ. -->
							<small class="hint" id="ob-tel-rdv-aide">
								Utile si l’appel se fait par téléphone.
							</small>
							{#if telRdvErreur}<small class="err" id="ob-tel-rdv-err">{telRdvErreur}</small>{/if}
							{#if telRdvFait}<p class="hint" role="status">Numéro enregistré.</p>{/if}
						</form>
					{/if}
					<div class="rdv">
						<Button href={PAGE_RENDEZ_VOUS} on:click={telephoneAuDepart}
							>Prendre rendez-vous avec l’équipe d’accueil</Button
						>
					</div>
				{:else}
					<p>
						<strong>Vous allez recevoir un e-mail de bienvenue</strong> avec les premières étapes.
						{#if groupe?.forming}
							Un groupe est en création à {groupe.name}. Nous vous préviendrons quand il démarre.
						{:else if !actif}
							Il n’y a pas encore de groupe local actif près de {ville?.nom}. Le Discord est le
							meilleur endroit pour trouver une première action.
						{/if}
					</p>
				{/if}
				{#if referent}
					<p>
						Pour le rôle de référent·e, un membre de l’équipe Initiatives locales vous recontactera.
					</p>
				{/if}
				<p>
					{#if pseudo.trim()}
						En attendant, présentez-vous dans le salon <strong>#présentations</strong> du Discord.
					{:else}
						Pour nous donner votre nom Discord plus tard, répondez à l’e-mail de bienvenue.
					{/if}
				</p>
			</div>

			<!-- Sans condition : l’adhésion est proposée dans tous les parcours, après
			     l’essentiel (l’implication passe avant). -->
			<p class="adhesion">
				Vous avez également la possibilité d’adhérer à l’association pour nous soutenir
				financièrement. <a href={ADHESION} target="_blank" rel="noopener noreferrer">Adhérer</a>
			</p>
		{/if}
	</Card>
</section>

<style>
	.onboarding {
		scroll-margin-top: 5rem;
		margin-block-end: 3rem;
	}

	.entete {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		margin-bottom: 1.5rem;
	}

	/* Indicateur d’étapes : discret, en texte secondaire ; seule l’étape en
	   cours prend l’orange de marque. */
	.etapes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 1.1rem;
		margin: 0;
		padding: 0;
		list-style: none;
		color: var(--text-2);
		font-size: 0.85rem;
		font-weight: 600;
	}

	.etapes li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.etapes .num {
		display: inline-grid;
		place-items: center;
		inline-size: 1.5rem;
		block-size: 1.5rem;
		border: 1px solid var(--border);
		border-radius: 50%;
		font-size: 0.75rem;
	}

	.etapes .encours {
		color: var(--text);
	}

	.etapes .encours .num {
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	.etapes .fait .num {
		border-color: var(--brand);
		color: var(--text);
	}

	.intro {
		margin: -0.5rem 0 1.25rem;
		color: var(--text-2);
		font-size: 1rem;
	}

	form {
		display: grid;
		gap: 1rem;
	}

	/* Deux colonnes sur ordinateur, une sur mobile : la demande était que le
	   formulaire tienne en quelques lignes. */
	.grille {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem 1.25rem;
		align-items: start;
	}

	.large {
		grid-column: 1 / -1;
	}

	label,
	.champ {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.95rem;
		min-inline-size: 0;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0;
		margin-bottom: 0.3rem;
	}

	input:not([type='checkbox'], [type='radio']),
	textarea {
		font: inherit;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
		color: var(--text);
	}

	.champ :global(input[role='combobox']) {
		font: inherit;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
		color: var(--text);
	}

	input[aria-invalid='true'],
	.champ :global(input[aria-invalid='true']) {
		border-color: var(--error);
	}

	textarea {
		resize: vertical;
	}

	.hint {
		color: var(--text-2);
		font-size: 0.8rem;
	}

	.compteur {
		align-self: flex-end;
	}

	.err {
		color: var(--error);
		font-size: 0.85rem;
	}

	label.check {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.6rem;
	}

	label.check input {
		margin-top: 0.25rem;
		accent-color: var(--brand);
	}

	/* Question + bouton d’aide sur la même ligne ; la bulle s’ouvre dessous. */
	.question-aide {
		display: grid;
		grid-template-columns: auto 1fr;
		column-gap: 0.5rem;
		align-items: start;
	}

	/* Légende flottante : rendue comme un élément de la grille, elle reste le nom du groupe. */
	.question-aide > legend {
		float: left;
	}

	.question-aide > .oui-non {
		grid-column: 1 / -1;
	}

	.infobulle {
		position: relative;
	}

	.aide {
		inline-size: 1.4rem;
		block-size: 1.4rem;
		margin-top: 0.05rem;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: var(--bg-subtle);
		color: var(--text-2);
		font-size: 0.8rem;
		font-weight: 700;
		line-height: 1;
		cursor: help;
	}

	.aide:hover,
	.aide[aria-expanded='true'] {
		border-color: var(--brand);
		color: var(--text);
	}

	.bulle {
		position: absolute;
		z-index: 10;
		inset-block-start: calc(100% + 0.4rem);
		inset-inline-end: -0.5rem;
		inline-size: max-content;
		max-inline-size: min(16rem, 70vw);
		padding: 0.5rem 0.7rem;
		border-radius: var(--radius-sm);
		background: rgba(var(--tooltip-dark-rgb), 0.93);
		color: var(--on-dark);
		font-size: 0.85rem;
		box-shadow: var(--shadow-raised);
		line-height: 1.4;
	}

	.bulle[hidden] {
		display: none;
	}

	.oui-non {
		display: flex;
		gap: 1.5rem;
		padding-block: 0.55rem;
	}

	.hp {
		position: absolute;
		left: -9999px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.envoi {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	/* Le retour est un lien, pas un bouton : il ne doit pas entrer en
	   concurrence avec « Continuer », qui est l'action de l'écran. */
	.retour {
		order: -1;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.95rem;
		color: var(--text-2);
		cursor: pointer;
	}

	.retour:hover:not(:disabled) {
		color: var(--accent);
	}

	.retour:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.legal {
		margin: 0;
		color: var(--text-2);
		font-size: 0.8rem;
		line-height: 1.6;
	}

	details.legal summary {
		cursor: pointer;
		list-style: none;
	}

	details.legal summary::-webkit-details-marker {
		display: none;
	}

	details.legal .plus {
		text-decoration: underline;
	}

	details.legal p {
		margin: 0.4rem 0 0;
	}

	.error {
		color: var(--error);
		margin: 0;
	}

	.intro:focus,
	.cible:focus,
	.success:focus {
		outline: none;
	}

	.success {
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--success);
	}

	/* ── Écran 3 : Discord ── */
	.parcours {
		display: grid;
		gap: 1.25rem;
		margin: 1.5rem 0;
		padding-inline-start: 1.25rem;
	}

	.parcours li::marker {
		color: var(--brand);
		font-weight: 700;
	}

	.action {
		margin-top: 0.75rem;
	}

	/* Texte et tutoriel vidéo côte à côte (une colonne sur mobile). */
	.deux-colonnes {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
		gap: 1.5rem;
		align-items: start;
		margin-bottom: 0.5rem;
	}

	/* Dépliant « Pas encore de compte » : la vidéo au-dessus de la liste. */
	.tuto-haut {
		max-inline-size: 560px;
		margin-bottom: 1rem;
	}

	form.discord .error {
		margin: 0;
	}

	/* ── Écran 4 ── */
	.suite {
		margin-top: 1.5rem;
	}

	.suite p {
		margin: 0 0 0.75rem;
	}

	/* Proposée à tous, mais en retrait : une phrase et un lien, après la suite. */
	.adhesion {
		margin: 1.25rem 0 0;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
		color: var(--text-2);
	}

	.adhesion a {
		color: var(--text);
		font-weight: 600;
	}

	/* Écran 4 : le lien de rendez-vous, bien visible. */
	.rdv {
		margin: 1rem 0 1.25rem;
	}

	/* Écran 4 : téléphone facultatif, juste au-dessus du lien de rendez-vous. */
	.tel-rdv {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0.5rem 0.75rem;
		margin: 1rem 0 0;
	}

	.tel-rdv label {
		flex: 0 1 18rem;
	}

	.tel-rdv p,
	.tel-rdv > .hint,
	.tel-rdv > .err {
		flex-basis: 100%;
		margin: 0;
	}

	.depliable h3 {
		font-size: var(--pas-titre-carte-compact);
	}

	/* Dépliants du formulaire : un chevron net, qui tourne à l’ouverture, et
	   une ligne qui se lit comme un bouton léger. Le petit triangle commun
	   aux dépliants du site passait inaperçu ici. */
	.chevron {
		flex: none;
		display: inline-block;
		inline-size: 0.6em;
		block-size: 0.6em;
		border-inline-end: 0.15em solid currentColor;
		border-block-end: 0.15em solid currentColor;
		transform: rotate(45deg);
		transition: transform 0.15s ease;
	}

	details[open] > summary .chevron {
		transform: rotate(-135deg);
	}

	.chevron.petit {
		margin-inline-start: 0.4em;
		vertical-align: 0.15em;
		inline-size: 0.45em;
		block-size: 0.45em;
	}

	details.compte > summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg-subtle);
	}

	details.compte > summary::before {
		display: none;
	}

	details.compte > summary h3 {
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 0.09em;
		text-underline-offset: 0.22em;
	}

	details.compte > summary .chevron {
		color: var(--accent);
		inline-size: 0.75rem;
		block-size: 0.75rem;
		margin-block-start: -0.3rem;
	}

	details.compte[open] > summary .chevron {
		margin-block-start: 0.3rem;
	}

	details.compte > summary:hover {
		border-color: var(--brand);
	}

	@media (max-width: 600px) {
		.grille,
		.deux-colonnes {
			grid-template-columns: 1fr;
		}

		.etapes .libelle {
			display: none;
		}

		.etapes .encours .libelle {
			display: inline;
		}
	}
</style>
