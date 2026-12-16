<script lang="ts">
	/**
	 * Formulaire unique d’arrivée des bénévoles.
	 *
	 * Quatre écrans dans la même carte, sans rechargement :
	 *   1. l’essentiel en trois lignes (prénom, nom, e-mail, ville) : à ce
	 *      stade, l’inscription est enregistrée ;
	 *   2. des précisions facultatives pour mieux accueillir la personne ;
	 *   3. rejoindre le Discord et donner son nom d’utilisateur ;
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
	import PriseRendezVous from './PriseRendezVous.svelte'
	import TutoVideo from './TutoVideo.svelte'
	import VilleSelect from './VilleSelect.svelte'
	import { enregistrerPrecisions, inscrire, verifierDiscord } from '$lib/onboarding/api'
	import {
		ADHESION,
		DISCORD,
		PRESENTATION_MAX,
		groupeDe,
		suiteDe,
		type VilleChoisie
	} from '$lib/onboarding/parcours'
	import {
		PAGE_RENDEZ_VOUS,
		libelleHeure,
		libelleJour,
		type Mode,
		type RendezVous
	} from '$lib/onboarding/rendezvous'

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
	let appel = false
	let referent = false
	let aideReferent = false // infobulle du rôle de référent·e
	let presentation = ''
	// Rendez-vous d’accueil, pris à l’étape 2 quand l’appel intéresse.
	let jeton = ''
	let modeRdv: Mode | null = null
	let rdv: RendezVous | null = null
	let rdvPlusTard = false
	$: lienRdv = `${PAGE_RENDEZ_VOUS}${jeton ? `?jeton=${encodeURIComponent(jeton)}` : ''}`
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
		const chiffres = telephone.replace(/\D/g, '')
		if (telephone.trim() && (chiffres.length < 9 || chiffres.length > 15))
			e.telephone = 'Ce numéro ne semble pas complet.'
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
					appel: false,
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

	// ── Écran 2 : précisions facultatives ──
	async function completer() {
		erreurGlobale = ''
		erreurs = validerComplements()
		if (Object.keys(erreurs).length) {
			await tick()
			racine?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
			return
		}
		envoi = true
		try {
			await enregistrerPrecisions({
				prenom,
				nom,
				email,
				telephone,
				ville,
				discordDeja,
				appel,
				referent,
				presentation,
				jeton
			})
			etape = 3
			void montrer()
		} catch {
			erreurGlobale = 'Erreur de connexion, merci de réessayer.'
		} finally {
			envoi = false
		}
	}

	// ── Écran 3 : Discord ──
	let pseudo = ''
	let pseudoValide = ''
	let verification = false
	let erreurDiscord = ''

	async function validerDiscord() {
		erreurDiscord = ''
		// Facultatif : sans nom, on passe à la suite sans vérification.
		if (!pseudo.trim()) {
			pseudoValide = ''
			etape = 4
			void montrer()
			return
		}
		verification = true
		try {
			if ((await verifierDiscord(pseudo, jeton)) === 'trouve') {
				pseudoValide = pseudo.trim().replace(/^@/, '')
				etape = 4
				void montrer()
			} else {
				erreurDiscord =
					'Pseudo introuvable sur le serveur Discord Pause IA. Vérifiez l’orthographe ou rejoignez d’abord le serveur.'
			}
		} catch {
			erreurDiscord = 'Erreur de connexion, merci de réessayer.'
		} finally {
			verification = false
		}
	}

	// ── Écran 4 : la suite ──
	$: suite = suiteDe({ ville, appel })
	$: groupe = ville?.groupe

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
									Pas de groupe près de chez vous ? Indiquez quand même votre ville : vous recevrez
									un e-mail avec les premières étapes.
								{:else if groupe && ville.distanceKm !== undefined}
									Il existe un groupe actif à {groupe.name} ({ville.distanceKm}&nbsp;km), nous vous
									recontacterons.
								{:else if groupe && !groupe.forming}
									Le groupe local de cette ville vous contactera.
								{:else if groupe}
									Un groupe est en création ici. L’équipe d’accueil vous mettra en contact.
								{:else}
									Pas encore de groupe ici. Vous recevrez un e-mail avec les premières étapes.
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
					<!-- Pour un appel d’accueil, le numéro est demandé dans le bloc de
					     rendez-vous (même valeur) : pas deux champs à l’écran. -->
					<label hidden={appel && modeRdv === 'telephone' && !rdvPlusTard}>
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

					<label class="check large">
						<input type="checkbox" bind:checked={appel} disabled={Boolean(rdv)} />
						<span>Un appel ou une courte visio m’intéresse</span>
					</label>
					{#if appel || rdv}
						<div class="large rendez-vous">
							{#if rdvPlusTard && !rdv}
								<p class="hint">
									Le lien pour choisir votre créneau sera dans l’e-mail de bienvenue.
									<button type="button" class="lien" on:click={() => (rdvPlusTard = false)}
										>Choisir maintenant</button
									>
								</p>
							{:else}
								{#if !rdv}
									<p class="intro-rdv">
										30&nbsp;minutes avec un ou une bénévole de l’équipe d’accueil, pour faire
										connaissance et voir ensemble par où commencer.
									</p>
								{/if}
								<PriseRendezVous
									{jeton}
									bind:telephone
									bind:mode={modeRdv}
									bind:rdv
									plusTard
									on:plustard={() => (rdvPlusTard = true)}
								/>
							{/if}
						</div>
					{/if}
					<!-- Le bouton d’aide est hors du <label> : le toucher ne coche pas la case. -->
					<div class="check-aide">
						<label class="check large">
							<input type="checkbox" bind:checked={referent} aria-describedby="ob-referent-aide" />
							<span>Je veux bien être référent·e local·e</span>
						</label>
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
					</div>
				</div>

				{#if erreurGlobale}<p class="error" role="alert">{erreurGlobale}</p>{/if}

				<div class="envoi">
					<Button type="submit" disabled={envoi}>
						{envoi ? 'Envoi…' : 'Continuer'}
					</Button>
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
								aria-invalid={Boolean(erreurDiscord)}
								aria-describedby={erreurDiscord ? 'ob-err-discord' : 'ob-discord-aide'}
							/>
							<small class="hint" id="ob-discord-aide">
								Dans Discord, cliquez sur votre photo en bas à gauche. Votre nom d’utilisateur est
								le petit texte sous votre nom.
							</small>
						</label>
						{#if erreurDiscord}
							<p class="error" id="ob-err-discord" role="alert">{erreurDiscord}</p>
						{/if}
						<div class="envoi">
							<Button type="submit" disabled={verification}>
								{verification ? 'Vérification…' : 'Continuer'}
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
				{#if suite === 'groupe' && groupe}
					<p>
						<strong>Le groupe de {groupe.name} va vous écrire</strong> dans les prochains jours, à
						l’adresse {email.trim()}. Ses référents ont reçu votre présentation et vous proposeront
						une première rencontre.
					</p>
				{:else if suite === 'accueil'}
					<p>
						{#if rdv}
							<strong
								>Votre appel d’accueil&nbsp;: {libelleJour(rdv.debut)} à {libelleHeure(rdv.debut)}
								avec {rdv.membrePrenom}.</strong
							>
						{:else}
							<strong>Choisissez le moment de votre appel d’accueil</strong>
							<a href={lienRdv}>sur cette page</a>, ou plus tard grâce au lien de l’e-mail de
							bienvenue.
						{/if}
						{#if groupe?.forming}
							Un groupe est en création à {groupe.name}. Nous vous mettrons en contact avec ses
							bénévoles.
						{:else}
							Il n’y a pas encore de groupe local à {ville?.nom}. Nous verrons ensemble ce que vous
							pouvez faire près de chez vous.
						{/if}
					</p>
				{:else}
					<p>
						<strong>Vous allez recevoir un e-mail de bienvenue</strong> avec les premières étapes.
						{#if groupe?.forming}
							Un groupe est en création à {groupe.name}. Nous vous préviendrons quand il démarre.
						{:else if !groupe}
							Il n’y a pas encore de groupe local à {ville?.nom}. L’équipe d’accueil vous dira ce
							que vous pouvez faire près de chez vous.
						{/if}
					</p>
				{/if}
				{#if suite !== 'accueil' && rdv}
					<p>
						Votre appel d’accueil&nbsp;: <strong
							>{libelleJour(rdv.debut)} à {libelleHeure(rdv.debut)} avec {rdv.membrePrenom}</strong
						>.
					</p>
				{/if}
				{#if referent}
					<p>
						Pour le rôle de référent·e, un membre de l’équipe Initiatives locales vous recontactera.
					</p>
				{/if}
				<p>
					{#if pseudoValide}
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

	/* Case + bouton d’aide sur la même ligne ; la bulle s’ouvre dessous. */
	.check-aide {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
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

	/* ── Écran 2 : rendez-vous d’accueil ── */
	.rendez-vous {
		display: grid;
		gap: 0.6rem;
		margin-block: -0.25rem 0.25rem;
		min-inline-size: 0;
	}

	.intro-rdv,
	.rendez-vous .hint {
		margin: 0;
	}

	.intro-rdv {
		color: var(--text-2);
		font-size: 0.95rem;
	}

	.lien {
		padding: 0;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	label[hidden] {
		display: none;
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
