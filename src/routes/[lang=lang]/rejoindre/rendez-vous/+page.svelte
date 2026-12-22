<script lang="ts">
	/**
	 * Rendez-vous avec l’équipe d’accueil, pour qui veut rejoindre un groupe
	 * local sans groupe actif près de chez lui (écran 4 du formulaire
	 * d’arrivée, e-mail de bienvenue). Page non listée (noindex, hors menu).
	 * Les créneaux viennent de Notion (src/lib/server/permanences.ts) ; la
	 * présentation reprend celle de Calendly (infos, calendrier du mois,
	 * heures du jour) aux couleurs du site. Après le choix d’une heure, un
	 * petit formulaire réserve le créneau côté serveur (/api/rendez-vous) :
	 * e-mail au membre et au visiteur, et Calendly si le membre a un jeton.
	 */
	import { onMount, tick } from 'svelte'
	import { invalidateAll } from '$app/navigation'
	import { Page } from '$components/ui'
	import Button from '$components/Button.svelte'
	import PostMeta from '$components/PostMeta.svelte'
	import { ADRESSE_ACCUEIL } from '$lib/onboarding/parcours'
	import { jourParis, libelleHeure, libelleJour, type Creneau } from '$lib/onboarding/permanences'
	import type { PageData } from './$types'

	export let data: PageData

	const SEMAINE = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']
	const nomMois = new Intl.DateTimeFormat('fr-FR', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	})

	let choisi: Creneau | null = null
	let jourChoisi = ''
	let confirme: { prenom: string; debut: string } | null = null

	// Formulaire de réservation, prérempli par /rejoindre (sessionStorage, jamais l’URL).
	let prenom = ''
	let nom = ''
	let email = ''
	let telephone = ''
	let ville = '' // ville choisie sur /rejoindre, pour le mail au membre
	let website = '' // champ piège anti-robots, comme sur /rejoindre
	let envoi = false
	let erreur = ''
	let premierChamp: HTMLInputElement | undefined
	let champTel: HTMLInputElement | undefined
	// Identité déjà donnée à l’étape 1 de /rejoindre : on ne demande plus que le téléphone.
	let connu = false

	onMount(() => {
		try {
			const d = JSON.parse(sessionStorage.getItem('pauseia-rdv') ?? '{}') as Record<string, unknown>
			const lu = (k: string) => (typeof d[k] === 'string' ? d[k] : '')
			prenom = lu('prenom')
			nom = lu('nom')
			email = lu('email')
			telephone = lu('telephone')
			ville = lu('ville')
			connu = Boolean(prenom.trim() && email.trim())
		} catch {
			// Rien de mémorisé : saisie simple.
		}
	})

	/** Créneaux groupés par jour de Paris (AAAA-MM-JJ). */
	$: parJour = data.creneaux.reduce<Record<string, Creneau[] | undefined>>((acc, c) => {
		;(acc[jourParis(c.debut)] ??= []).push(c)
		return acc
	}, {})
	$: jours = Object.keys(parJour).sort()
	$: vide = jours.length === 0
	$: heuresDuJour = parJour[jourChoisi] ?? []

	// Mois affiché (AAAA-MM), borné entre le premier et le dernier mois ayant un créneau.
	/* Un calendrier sans repère se lit mal : on ne sait pas où l'on est dans le
	   mois. La case du jour est donc cernée, et nommée pour les lecteurs
	   d'écran. Calculé à l'affichage, à l'heure de Paris comme les créneaux. */
	const aujourdhui = jourParis(new Date())
	const moisCourant = aujourdhui.slice(0, 7)
	$: moisMin = jours.at(0)?.slice(0, 7) ?? moisCourant
	$: moisMax = jours.at(-1)?.slice(0, 7) ?? moisCourant
	let mois = ''
	$: if (!mois) mois = moisMin

	function decaler(m: string, n: number): string {
		const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1))
		return d.toISOString().slice(0, 7)
	}

	/** Cases du mois, semaines commençant le lundi ; '' pour les cases vides. */
	function grille(m: string): string[] {
		const premier = new Date(`${m}-01T12:00:00Z`)
		const total = new Date(
			Date.UTC(premier.getUTCFullYear(), premier.getUTCMonth() + 1, 0)
		).getUTCDate()
		const avant = (premier.getUTCDay() + 6) % 7
		return [
			...Array<string>(avant).fill(''),
			...Array.from({ length: total }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`)
		]
	}

	const libelleDate = (j: string) => libelleJour(`${j}T12:00:00Z`)
	const nombre = (n: number) =>
		`${n.toString()} créneau${n > 1 ? 'x' : ''} disponible${n > 1 ? 's' : ''}`

	async function choisir(c: Creneau) {
		choisi = c
		erreur = ''
		await tick()
		;(connu ? champTel : premierChamp)?.focus()
	}

	async function confirmer() {
		if (!choisi || envoi) return
		envoi = true
		erreur = ''
		try {
			const res = await fetch('/api/rendez-vous', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					debut: choisi.debut,
					membre: choisi.membre,
					prenom,
					nom,
					email,
					telephone,
					ville,
					website
				})
			})
			const d = (await res.json().catch(() => ({}))) as Record<string, unknown>
			if (res.ok && d.ok === true) {
				confirme = { prenom: String(d.prenom || choisi.prenom), debut: choisi.debut }
				return
			}
			erreur =
				typeof d.error === 'string' ? d.error : 'La réservation n’a pas abouti. Merci de réessayer.'
			// Créneau pris ou personne indisponible : retour à la liste rafraîchie.
			if (res.status !== 400) {
				choisi = null
				await invalidateAll()
			}
		} catch {
			erreur = 'Erreur de connexion, merci de réessayer.'
		} finally {
			envoi = false
		}
	}
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<PostMeta
	title="Prendre rendez-vous avec l’équipe d’accueil"
	description="Choisissez un créneau de 30 minutes avec un ou une bénévole de l’équipe d’accueil de Pause IA."
/>

<Page title="Prendre rendez-vous avec l’équipe d’accueil" eyebrow="Agir" width="wide">
	<svelte:fragment slot="lede">
		Trente minutes avec un ou une bénévole de l’équipe d’accueil, pour faire connaissance et voir
		ensemble ce que vous pouvez faire près de chez vous.
	</svelte:fragment>

	{#if confirme}
		<section class="confirme" role="status">
			<h2>C’est réservé&nbsp;!</h2>
			<p>
				Vous avez rendez-vous avec <strong>{confirme.prenom}</strong> le {libelleJour(
					confirme.debut
				)} à {libelleHeure(confirme.debut)} (heure de Paris). Nous venons de vous envoyer un e-mail de
				confirmation&nbsp;: vérifiez votre boîte de réception (et vos indésirables).
			</p>
		</section>
	{:else}
		<div class="cadre">
			<section class="carte" class:atone={vide} aria-hidden={vide} inert={vide}>
				<div class="infos">
					<img src="/logo.svg" alt="Pause IA" class="logo" />
					<h2>Appel d’accueil</h2>
					<p class="detail">
						<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
							<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2" />
							<path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" />
						</svg>
						30 min
					</p>
					<p class="detail">
						<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
							<rect
								x="3"
								y="6"
								width="13"
								height="12"
								rx="2"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
							/>
							<path d="M16 10l5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="2" />
						</svg>
						Visio ou téléphone
					</p>
					<p class="explication">
						Un ou une bénévole vous présente Pause IA et vous aide à trouver comment agir près de
						chez vous.
					</p>
				</div>

				<div class="calendrier">
					<h3>Choisissez un jour</h3>
					<div class="mois">
						<button
							type="button"
							class="nav"
							aria-label="Mois précédent"
							disabled={mois <= moisMin}
							on:click={() => (mois = decaler(mois, -1))}>‹</button
						>
						<span class="nom-mois" aria-live="polite"
							>{nomMois.format(new Date(`${mois}-01T12:00:00Z`))}</span
						>
						<button
							type="button"
							class="nav"
							aria-label="Mois suivant"
							disabled={mois >= moisMax}
							on:click={() => (mois = decaler(mois, 1))}>›</button
						>
					</div>
					<div class="grille">
						{#each SEMAINE as s (s)}<span class="entete" aria-hidden="true">{s}</span>{/each}
						{#each grille(mois) as j, i (j || i)}
							{#if !j}
								<span></span>
							{:else if parJour[j]}
								<button
									type="button"
									class="jour dispo"
									class:plein={jourChoisi === j}
									class:aujourdhui={j === aujourdhui}
									aria-pressed={jourChoisi === j}
									aria-label="{libelleDate(j)}{j === aujourdhui ? ", aujourd'hui" : ''}, {nombre(
										parJour[j].length
									)}"
									on:click={() => (jourChoisi = j)}>{Number(j.slice(8))}</button
								>
							{:else}
								<span class="jour" class:aujourdhui={j === aujourdhui}
									><span aria-hidden="true">{Number(j.slice(8))}</span><span class="sr"
										>{libelleDate(j)}{j === aujourdhui ? ", aujourd'hui" : ''}, aucun créneau</span
									></span
								>
							{/if}
						{/each}
					</div>
					<p class="fuseau">Heure de Paris</p>
				</div>

				<div class="heures">
					{#if erreur && !choisi}<p class="erreur" role="alert">{erreur}</p>{/if}
					{#if choisi}
						<button
							type="button"
							class="retour"
							on:click={() => {
								choisi = null
								erreur = ''
							}}>← Autres heures</button
						>
						<h3>{libelleHeure(choisi.debut)}, {libelleJour(choisi.debut)}</h3>
						<p class="consigne">
							Avec {choisi.prenom}, {choisi.telephone ? 'par téléphone' : 'en visio'}, 30&nbsp;min
						</p>
						<form class="resa" on:submit|preventDefault={confirmer}>
							{#if connu}
								<p class="au-nom">
									Réservé au nom de {`${prenom} ${nom}`.trim()} ({email})
								</p>
							{:else}
								<!-- Accès direct par lien : rien de mémorisé, saisie complète. -->
								<label>
									Prénom
									<input
										bind:this={premierChamp}
										bind:value={prenom}
										required
										maxlength="80"
										autocomplete="given-name"
									/>
								</label>
								<label>
									Nom
									<input bind:value={nom} maxlength="80" autocomplete="family-name" />
								</label>
								<label>
									E-mail
									<input
										type="email"
										bind:value={email}
										required
										maxlength="200"
										autocomplete="email"
									/>
								</label>
							{/if}
							<label>
								Téléphone{choisi.telephone ? '' : ' (facultatif)'}
								<input
									bind:this={champTel}
									type="tel"
									bind:value={telephone}
									required={choisi.telephone}
									maxlength="20"
									autocomplete="tel"
								/>
							</label>
							<!-- Champ piège : invisible pour les humains, rempli par les robots. -->
							<label class="hp" aria-hidden="true">
								Website <input bind:value={website} tabindex="-1" autocomplete="off" />
							</label>
							{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}
							<Button type="submit" disabled={envoi}>{envoi ? 'Réservation…' : 'Confirmer'}</Button>
						</form>
					{:else if heuresDuJour.length}
						<h3>{libelleDate(jourChoisi)}</h3>
						<!-- Le compte avant la liste : une liste qui défile sur elle-même ne
						     dit pas combien il reste en dessous, et une barre intérieure
						     passe inaperçue. Le nombre le dit avant même de faire défiler. -->
						<p class="compte">{nombre(heuresDuJour.length)}</p>
						<ul>
							{#each heuresDuJour as c (c.debut + c.membre)}
								<li>
									<button type="button" class="heure" on:click={() => choisir(c)}>
										<strong>{libelleHeure(c.debut)}</strong>
										{#if c.prenom}<span>avec {c.prenom}</span>{/if}
										{#if c.telephone}<span>par téléphone</span>{/if}
									</button>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="invite">Sélectionnez un jour en couleur pour voir les heures disponibles.</p>
					{/if}
				</div>
			</section>

			{#if vide}
				<!-- Dire pourquoi la liste est vide : annoncer « tout est pris »
				     quand rien n'a jamais été proposé laisse croire qu'on est
				     débordés, et envoie écrire à l'équipe pour rien. -->
				<div class="encart" role="status">
					<p>
						{#if data.vide === 'complet'}
							Tous les créneaux des deux prochaines semaines sont pris.
						{:else if data.vide === 'panne'}
							Le calendrier est momentanément indisponible.
						{:else}
							Aucun créneau n’est proposé pour le moment.
						{/if}
						Écrivez à <a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a> : l’équipe d’accueil vous
						répond et convient d’un rendez-vous avec vous.
					</p>
				</div>
			{/if}
		</div>
	{/if}

	{#if !vide && !confirme}
		<p class="repli">
			Aucun créneau ne vous correspond&nbsp;? Écrivez à
			<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a>
		</p>
	{/if}
</Page>

<style>
	.cadre {
		position: relative;
		margin: 1.5rem 0 1rem;
	}

	.carte {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1fr);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--bg-card);
		box-shadow: 0 8px 30px rgba(var(--ink-rgb), 0.08);
		overflow: hidden;
	}

	.carte > div {
		padding: 1.5rem;
	}

	.carte > div + div {
		border-left: 1px solid var(--border);
	}

	.atone {
		filter: blur(2px);
		opacity: 0.45;
		user-select: none;
	}

	.infos h2 {
		margin: 0.75rem 0 1rem;
		font-size: var(--pas-titre-carte);
	}

	.logo {
		display: block;
		height: 2.5rem;
		width: auto;
	}

	.detail {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0.4rem 0;
		color: var(--text-2);
		font-weight: 600;
	}

	.explication,
	.invite,
	.consigne,
	.fuseau {
		color: var(--text-2);
	}

	h3 {
		margin: 0 0 1rem;
		font-size: var(--pas-titre-carte-compact);
	}

	.mois {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}

	.nom-mois {
		min-width: 9rem;
		text-align: center;
		text-transform: capitalize;
	}

	.nav {
		width: 2.25rem;
		height: 2.25rem;
		border: none;
		border-radius: 50%;
		background: rgba(var(--brand-rgb), 0.15);
		color: var(--accent);
		font-size: 1.4rem;
		line-height: 1;
		cursor: pointer;
	}

	.nav:disabled {
		background: none;
		color: var(--text-2);
		opacity: 0.4;
		cursor: default;
	}

	.grille {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 0.3rem;
		text-align: center;
	}

	.entete {
		font-size: 0.75rem;
		color: var(--text-2);
		text-transform: uppercase;
	}

	.jour {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		width: 100%;
		max-width: 2.75rem;
		margin: auto;
		border-radius: 50%;
		color: var(--text-2);
		opacity: 0.55;
	}

	/* Le repère du jour : un cerne, qui se superpose au fond d'un jour
	   disponible sans lutter avec lui, et reste visible sur un jour vide. */
	.aujourdhui {
		box-shadow: inset 0 0 0 2px var(--accent);
		opacity: 1;
	}

	.dispo {
		border: none;
		background: rgba(var(--brand-rgb), 0.15);
		color: var(--accent);
		font: inherit;
		font-weight: 700;
		opacity: 1;
		cursor: pointer;
	}

	.dispo:hover {
		background: rgba(var(--brand-rgb), 0.3);
	}

	.dispo.plein {
		background: var(--brand);
		color: var(--on-brand);
	}

	.nav:focus-visible,
	.dispo:focus-visible,
	.heure:focus-visible,
	.retour:focus-visible {
		outline: 3px solid var(--accent);
		outline-offset: 2px;
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.fuseau {
		margin: 1rem 0 0;
		font-size: 0.85rem;
	}

	.heures h3::first-letter {
		text-transform: uppercase;
	}

	.compte {
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
		color: var(--text-2);
	}

	.heures ul {
		display: grid;
		gap: 0.6rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Sur grand écran, la liste reste en regard du calendrier : au-delà, elle
	   défile sur elle-même plutôt que d'étirer la page d'un seul côté. Sur
	   téléphone, les colonnes sont empilées et le défilement de page suffit,
	   donc on ne borne rien. */
	@media (min-width: 60rem) {
		.heures ul {
			max-height: 24rem;
			overflow-y: auto;
			padding-right: 0.35rem;
			scrollbar-gutter: stable;
		}
	}

	.heure {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.15rem 0.5rem;
		width: 100%;
		padding: 0.75rem;
		border: 1px solid var(--accent);
		border-radius: var(--radius-sm);
		background: var(--bg-card);
		color: var(--accent);
		font: inherit;
		cursor: pointer;
	}

	.heure:hover {
		background: rgba(var(--brand-rgb), 0.1);
		box-shadow: inset 0 0 0 1px var(--accent);
	}

	.heure span {
		color: var(--text-2);
		font-size: 0.9rem;
	}

	.retour {
		margin-bottom: 0.75rem;
		padding: 0;
		border: none;
		background: none;
		color: var(--accent);
		font: inherit;
		cursor: pointer;
	}

	.consigne {
		margin: -0.5rem 0 1rem;
	}

	.resa {
		display: grid;
		gap: 0.75rem;
	}

	.resa label {
		display: grid;
		gap: 0.25rem;
		font-weight: 600;
	}

	.resa input {
		box-sizing: border-box;
		width: 100%;
		font: inherit;
		font-weight: 400;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
		color: var(--text);
	}

	.au-nom {
		margin: 0;
		color: var(--text-2);
		font-size: 0.9rem;
	}

	.hp {
		position: absolute;
		left: -9999px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	.erreur {
		margin: 0 0 0.75rem;
		color: var(--error);
	}

	.confirme {
		margin: 1.5rem 0 3rem;
		padding: 2rem;
		border: 1px solid var(--border);
		border-top: 4px solid var(--brand);
		border-radius: var(--radius-lg);
		background: var(--bg-card);
		box-shadow: 0 8px 30px rgba(var(--ink-rgb), 0.08);
	}

	.confirme h2 {
		margin: 0 0 0.75rem;
	}

	.confirme p {
		margin: 0;
	}

	.encart {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: min(32rem, 90%);
		padding: 1.5rem;
		border: 1px solid var(--border);
		border-top: 4px solid var(--brand);
		border-radius: var(--radius-md);
		background: var(--bg-card);
		box-shadow: 0 8px 30px rgba(var(--ink-rgb), 0.15);
		text-align: center;
	}

	.encart p {
		margin: 0;
	}

	.repli {
		margin: 1rem 0 3rem;
		color: var(--text-2);
		text-align: center;
	}

	@media (max-width: 52rem) {
		.carte {
			grid-template-columns: 1fr;
		}

		.carte > div + div {
			border-left: none;
			border-top: 1px solid var(--border);
		}
	}
</style>
