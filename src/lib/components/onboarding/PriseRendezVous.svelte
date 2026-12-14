<script lang="ts">
	/**
	 * Prise de rendez-vous d’accueil, en ligne (pas de fenêtre) : visio ou
	 * téléphone, un jour, une heure, puis « Réserver ». Le nom et l’e-mail
	 * sont déjà connus (via `jeton`) : seul le numéro est demandé, pour un
	 * appel, s’il n’a pas déjà été donné.
	 *
	 * Utilisé à l’étape 2 du formulaire d’arrivée (OnboardingForm) et sur la
	 * page /fr/rejoindre/rendez-vous (lien de l’e-mail de bienvenue). Les
	 * échanges passent par $lib/onboarding/rendezvous.ts.
	 */
	import { createEventDispatcher, onDestroy, tick } from 'svelte'
	import Button from '$components/Button.svelte'
	import { DISCORD } from '$lib/onboarding/parcours'
	import {
		ADRESSE_ACCUEIL,
		annuler,
		creneaux,
		fichierIcs,
		libelleHeure,
		libelleJour,
		libelleJourCourt,
		reserver,
		type Creneau,
		type JourCreneaux,
		type Mode,
		type RendezVous
	} from '$lib/onboarding/rendezvous'

	/** Identifie l’inscription : le serveur connaît déjà le nom et l’e-mail. */
	export let jeton = ''
	export let telephone = ''
	export let mode: Mode | null = null
	export let rdv: RendezVous | null = null
	/** Propose « Choisir plus tard » (dans le parcours, pas sur la page dédiée). */
	export let plusTard = false
	/** Lien Discord dans l’état « aucun créneau » (inutile dans le parcours : l’étape suivante y mène). */
	export let lienDiscord = false
	/** Préfixe des identifiants, si le composant apparaît deux fois sur une page. */
	export let id = 'rdv'

	const dispatch = createEventDispatcher<{ plustard: null }>()

	let jours: JourCreneaux[] | null = null
	let jourChoisi = ''
	let choisi: Creneau | null = null
	let chargement = false
	let reservation = false
	let erreur = ''
	let erreurTel = ''
	let annonce = ''
	let confirmerAnnulation = false
	let annulation = false
	let racine: HTMLElement | undefined
	let demande = 0

	const MODES: { valeur: Mode; libelle: string; detail: string }[] = [
		{ valeur: 'visio', libelle: 'Visio', detail: 'Lien par e-mail' },
		{ valeur: 'telephone', libelle: 'Téléphone', detail: 'On vous appelle' }
	]

	$: jour = jours?.find((j) => j.jour === jourChoisi)
	$: chiffres = telephone.replace(/\D/g, '')
	$: telValide = chiffres.length >= 9 && chiffres.length <= 15

	async function charger(garderJour = false) {
		if (!mode) return
		const n = ++demande
		chargement = true
		choisi = null
		try {
			const liste = await creneaux(mode)
			if (n !== demande) return
			jours = liste
			if (!(garderJour && liste.some((j) => j.jour === jourChoisi)))
				jourChoisi = liste[0]?.jour ?? ''
		} catch {
			if (n === demande)
				erreur = 'Les créneaux n’ont pas pu être chargés. Réessayez dans un instant.'
		} finally {
			if (n === demande) chargement = false
		}
	}

	function choisirMode(m: Mode) {
		if (m === mode && jours) return
		mode = m
		erreur = ''
		erreurTel = ''
		void charger(true)
	}

	function choisirJour(j: string) {
		jourChoisi = j
		choisi = null
		erreur = ''
	}

	async function reserverCreneau() {
		if (!mode || !choisi) return
		erreur = ''
		erreurTel = ''
		if (mode === 'telephone' && !telValide) {
			erreurTel = telephone.trim()
				? 'Ce numéro ne semble pas complet.'
				: 'Indiquez le numéro auquel vous joindre.'
			await tick()
			racine?.querySelector<HTMLElement>(`#${id}-tel`)?.focus()
			return
		}
		reservation = true
		try {
			const r = await reserver(
				jeton,
				choisi.debut,
				mode,
				mode === 'telephone' ? telephone.trim() : undefined
			)
			if (r.ok) {
				rdv = r
				annonce = ''
				await tick()
				racine?.querySelector<HTMLElement>('[data-confirmation]')?.focus()
			} else if (r.erreur === 'creneau_pris') {
				erreur = 'Ce créneau vient d’être pris par quelqu’un d’autre. Choisissez-en un autre.'
				await charger(true)
			} else {
				erreur = 'La réservation n’a pas abouti. Réessayez dans un instant.'
			}
		} catch {
			erreur = 'Erreur de connexion, merci de réessayer.'
		} finally {
			reservation = false
		}
	}

	async function annulerRdv() {
		if (!rdv) return
		annulation = true
		try {
			await annuler(jeton, rdv.idRdv)
			rdv = null
			confirmerAnnulation = false
			annonce = 'Rendez-vous annulé. Vous pouvez choisir un autre créneau.'
			await charger(true)
		} catch {
			erreur = 'L’annulation n’a pas abouti. Réessayez dans un instant.'
		} finally {
			annulation = false
		}
	}

	// Fichier .ics du rendez-vous, préparé dans le navigateur.
	let ics = ''
	$: {
		if (ics) URL.revokeObjectURL(ics)
		ics = rdv ? URL.createObjectURL(new Blob([fichierIcs(rdv)], { type: 'text/calendar' })) : ''
	}
	onDestroy(() => {
		if (ics) URL.revokeObjectURL(ics)
	})

	const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
	const quand = (iso: string) => `${majuscule(libelleJour(iso))} à ${libelleHeure(iso)}`
	const nbCreneaux = (n: number) => `${n} créneau${n > 1 ? 'x' : ''}`
</script>

<div class="rdv" bind:this={racine}>
	{#if rdv}
		<div class="confirmation" role="status">
			<p class="rdv-pris" tabindex="-1" data-confirmation>
				<span class="coche" aria-hidden="true">✓</span>
				{quand(rdv.debut)} avec {rdv.membrePrenom}
			</p>
			<p>
				{#if rdv.mode === 'visio'}
					Visio de 30&nbsp;minutes. Le lien vous arrive par e-mail.
				{:else}
					{rdv.membrePrenom} vous appellera au <span class="numero">{rdv.telephone}</span>, pour
					30&nbsp;minutes environ.
				{/if}
			</p>
			<div class="actions">
				<a class="lien" href={ics} download="pause-ia-rendez-vous.ics">Ajouter à mon agenda</a>
				{#if !confirmerAnnulation}
					<button type="button" class="lien discret" on:click={() => (confirmerAnnulation = true)}>
						Annuler ce rendez-vous
					</button>
				{/if}
			</div>
			{#if confirmerAnnulation}
				<div class="annulation" role="group" aria-labelledby="{id}-annuler">
					<p id="{id}-annuler">
						Annuler le rendez-vous avec {rdv.membrePrenom}&nbsp;? Vous pourrez ensuite en choisir un
						autre.
					</p>
					<div class="actions">
						<Button alt disabled={annulation} on:click={annulerRdv}>
							{annulation ? 'Annulation…' : 'Oui, annuler'}
						</Button>
						<button type="button" class="lien" on:click={() => (confirmerAnnulation = false)}>
							Non, le garder
						</button>
					</div>
				</div>
			{/if}
			<p class="hint">Pour changer d’horaire, annulez puis choisissez un autre créneau.</p>
		</div>
	{:else}
		<div class="bloc" role="group" aria-labelledby="{id}-mode">
			<p class="question" id="{id}-mode">Comment préférez-vous échanger&nbsp;?</p>
			<div class="modes">
				{#each MODES as m (m.valeur)}
					<button
						type="button"
						class="choix mode"
						aria-pressed={mode === m.valeur}
						on:click={() => {
							choisirMode(m.valeur)
						}}
					>
						<span class="nom">{m.libelle}</span>
						<span class="detail">{m.detail}</span>
					</button>
				{/each}
			</div>
		</div>

		<div aria-live="polite" class="annonce">
			{#if chargement}
				<p class="hint chargement">Recherche des créneaux libres…</p>
			{:else if annonce}
				<p class="hint">{annonce}</p>
			{/if}
		</div>
		{#if erreur && !jours?.length}<p class="error" role="alert">{erreur}</p>{/if}

		{#if mode && jours && jours.length === 0 && !chargement}
			<div class="vide">
				<p>
					<strong>Aucun créneau libre pour l’instant.</strong> Les bénévoles de l’accueil en ouvrent
					chaque semaine : nous vous écrivons dès qu’il y en a un. Vous pouvez aussi nous envoyer un
					mail à
					<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a>.
				</p>
				{#if lienDiscord}
					<p>
						En attendant, vous pouvez poser vos questions sur le <a
							href={DISCORD}
							target="_blank"
							rel="noopener noreferrer">Discord de Pause IA</a
						>.
					</p>
				{/if}
				{#if mode === 'visio'}
					<button
						type="button"
						class="lien"
						on:click={() => {
							choisirMode('telephone')
						}}
					>
						Voir les créneaux par téléphone
					</button>
				{/if}
			</div>
		{:else if mode && jours?.length}
			<div class="bloc" role="group" aria-labelledby="{id}-jours" aria-busy={chargement}>
				<p class="question" id="{id}-jours">Quel jour&nbsp;?</p>
				<div class="jours">
					{#each jours as j (j.jour)}
						{@const l = libelleJourCourt(j.jour)}
						<button
							type="button"
							class="choix jour"
							aria-pressed={j.jour === jourChoisi}
							aria-label="{libelleJour(j.creneaux[0].debut)}, {nbCreneaux(j.creneaux.length)}"
							on:click={(e) => {
								choisirJour(j.jour)
								e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
							}}
						>
							<span class="semaine">{l.semaine}</span>
							<span class="date">{l.date}</span>
						</button>
					{/each}
				</div>
			</div>

			{#if erreur}<p class="error" role="alert">{erreur}</p>{/if}

			{#if jour}
				<div class="bloc" role="group" aria-labelledby="{id}-heures">
					<p class="question" id="{id}-heures">
						{majuscule(libelleJour(jour.creneaux[0].debut))}, à quelle heure&nbsp;?
					</p>
					<div class="heures">
						{#each jour.creneaux as c (c.debut)}
							<button
								type="button"
								class="choix heure"
								aria-pressed={choisi?.debut === c.debut}
								on:click={() => {
									choisi = c
									erreur = ''
								}}
							>
								{libelleHeure(c.debut)}
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if choisi}
				<div class="resume">
					<p class="recap">
						<strong>{quand(choisi.debut)}</strong>,
						{mode === 'visio' ? 'en visio' : 'par téléphone'}, 30&nbsp;minutes.
					</p>
					{#if mode === 'telephone'}
						<label class="tel">
							<span>Numéro auquel vous appeler *</span>
							<input
								id="{id}-tel"
								type="tel"
								bind:value={telephone}
								autocomplete="tel"
								maxlength="20"
								required
								aria-invalid={Boolean(erreurTel)}
								aria-describedby={erreurTel ? `${id}-err-tel` : undefined}
								on:keydown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault()
										void reserverCreneau()
									}
								}}
							/>
							{#if erreurTel}<small class="err" id="{id}-err-tel">{erreurTel}</small>{/if}
						</label>
					{/if}
					<div class="actions">
						<Button disabled={reservation} on:click={reserverCreneau}>
							{reservation ? 'Réservation…' : 'Réserver'}
						</Button>
					</div>
				</div>
			{/if}

			<p class="hint autre-creneau">
				Aucun créneau ne vous correspond&nbsp;? Envoyez un mail à
				<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a>
			</p>
		{/if}

		{#if plusTard}
			<p class="plus-tard">
				<button type="button" class="lien discret" on:click={() => dispatch('plustard', null)}>
					Choisir plus tard
				</button>
				<span class="hint">Le lien sera aussi dans l’e-mail de bienvenue.</span>
			</p>
		{/if}
	{/if}
</div>

<style>
	.rdv {
		display: grid;
		gap: 1rem;
		font-size: 1rem;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg-subtle);
		min-inline-size: 0;
	}

	.bloc {
		display: grid;
		gap: 0.5rem;
		min-inline-size: 0;
	}

	.question {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 600;
	}

	/* Boutons de choix : la pastille des filtres du site (FilterChips),
	   orange quand elle est choisie. */
	.choix {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.1rem;
		min-block-size: 44px;
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		background: var(--bg-card);
		color: var(--text);
		font-family: inherit;
		font-size: 0.95rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.choix:hover {
		border-color: var(--brand);
	}

	.choix[aria-pressed='true'] {
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	.modes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.5rem;
	}

	.mode {
		border-radius: var(--radius-sm);
		padding-block: 0.6rem;
	}

	.mode .detail {
		font-size: 0.8rem;
		font-weight: 400;
		color: var(--text-2);
	}

	.mode[aria-pressed='true'] .detail {
		color: inherit;
	}

	/* Les jours défilent à l’horizontale, sur mobile comme sur ordinateur. */
	.jours {
		display: flex;
		gap: 0.5rem;
		overflow-x: auto;
		padding-block: 0.15rem 0.5rem;
		scroll-snap-type: x proximity;
		overscroll-behavior-x: contain;
	}

	/* Assez étroits pour qu’un jour coupé au bord signale qu’on peut faire défiler. */
	.jour {
		flex: none;
		min-inline-size: 3.9rem;
		padding-inline: 0.6rem;
		border-radius: var(--radius-sm);
		scroll-snap-align: start;
	}

	.jour .semaine {
		font-size: 0.8rem;
		font-weight: 400;
	}

	.heures {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.heure {
		min-inline-size: 5.5rem;
	}

	.resume {
		display: grid;
		gap: 0.75rem;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
	}

	.recap {
		margin: 0;
	}

	.tel {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.95rem;
		max-inline-size: 20rem;
	}

	.tel input {
		font: inherit;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
		color: var(--text);
	}

	.tel input[aria-invalid='true'] {
		border-color: var(--error);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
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

	.lien.discret {
		font-weight: 400;
		color: var(--text-2);
		text-decoration-color: currentColor;
	}

	.plus-tard {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		align-items: baseline;
		margin: 0;
		font-size: 0.9rem;
	}

	.annonce:empty {
		display: none;
	}

	.annonce p,
	.autre-creneau,
	.vide p,
	.confirmation p {
		margin: 0;
	}

	.vide {
		display: grid;
		gap: 0.6rem;
		justify-items: start;
		text-align: start;
	}

	.numero {
		white-space: nowrap;
	}

	.confirmation {
		display: grid;
		gap: 0.75rem;
	}

	.rdv-pris {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: 1.1rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.rdv-pris:focus {
		outline: none;
	}

	.coche {
		color: var(--success);
	}

	.annulation {
		display: grid;
		gap: 0.6rem;
		padding: 0.75rem;
		border-inline-start: 3px solid var(--brand);
		background: var(--bg-card);
	}

	.hint {
		color: var(--text-2);
		font-size: 0.85rem;
	}

	.err,
	.error {
		color: var(--error);
		font-size: 0.9rem;
		margin: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.choix {
			transition: none;
		}
	}
</style>
