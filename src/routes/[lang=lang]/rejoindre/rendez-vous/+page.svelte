<script lang="ts">
	/**
	 * Rendez-vous avec l’équipe d’accueil, pour qui veut rejoindre un groupe
	 * local sans groupe actif près de chez lui (écran 4 du formulaire
	 * d’arrivée, e-mail de bienvenue). Page non listée (noindex, hors menu).
	 * Les créneaux viennent de Notion (src/lib/server/permanences.ts) ; la
	 * présentation reprend celle de Calendly (infos, calendrier du mois,
	 * heures du jour) aux couleurs du site. Le choix d’une heure ouvre le
	 * widget Calendly officiel de la personne, préréglé sur le jour : la
	 * réservation se confirme dans Calendly, jamais par le site.
	 */
	import { tick } from 'svelte'
	import { Page } from '$components/ui'
	import Button from '$components/Button.svelte'
	import PostMeta from '$components/PostMeta.svelte'
	import { ADRESSE_ACCUEIL } from '$lib/onboarding/parcours'
	import { jourParis, libelleHeure, libelleJour, type Creneau } from '$lib/onboarding/permanences'
	import type { PageData } from './$types'

	export let data: PageData

	const WIDGET = 'https://assets.calendly.com/assets/external/widget.js'
	const SEMAINE = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']
	const nomMois = new Intl.DateTimeFormat('fr-FR', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	})

	let choisi: Creneau | null = null
	let jourChoisi = ''
	let widget: HTMLElement | undefined
	let script: Promise<void> | undefined

	interface Calendly {
		initInlineWidget: (o: { url: string; parentElement: HTMLElement }) => void
	}

	/** Créneaux groupés par jour de Paris (AAAA-MM-JJ). */
	$: parJour = data.creneaux.reduce<Record<string, Creneau[] | undefined>>((acc, c) => {
		;(acc[jourParis(c.debut)] ??= []).push(c)
		return acc
	}, {})
	$: jours = Object.keys(parJour).sort()
	$: vide = jours.length === 0
	$: heuresDuJour = parJour[jourChoisi] ?? []

	// Mois affiché (AAAA-MM), borné entre le premier et le dernier mois ayant un créneau.
	const moisCourant = jourParis(new Date()).slice(0, 7)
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

	function chargerCalendly(): Promise<void> {
		script ??= new Promise((ok, ko) => {
			const s = document.createElement('script')
			s.src = WIDGET
			s.async = true
			s.onload = () => {
				ok()
			}
			s.onerror = () => {
				ko(new Error('Calendly indisponible'))
			}
			document.head.appendChild(s)
		})
		return script
	}

	async function choisir(c: Creneau) {
		choisi = c
		await tick()
		if (!widget) return
		widget.replaceChildren()
		widget.scrollIntoView({ block: 'start' })
		try {
			await chargerCalendly()
			;(window as unknown as { Calendly: Calendly }).Calendly.initInlineWidget({
				url: c.calendly,
				parentElement: widget
			})
		} catch {
			// Le lien direct reste affiché au-dessus du widget.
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

	<div class="cadre">
		<section
			class="carte"
			class:atone={vide}
			class:confirmation={choisi}
			aria-hidden={vide}
			inert={vide}
		>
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
					Un ou une bénévole vous présente Pause IA et vous aide à trouver comment agir près de chez
					vous.
				</p>
			</div>

			{#if choisi}
				<div class="widget-zone">
					<Button
						alt
						on:click={() => {
							choisi = null
						}}>← Retour</Button
					>
					<p class="consigne" aria-live="polite">
						Confirmez le créneau de {libelleHeure(choisi.debut)} le {libelleJour(
							choisi.debut
						)}{choisi.prenom ? `, avec ${choisi.prenom}` : ''}{choisi.telephone
							? ' : ce rendez-vous se fait par téléphone, indiquez votre numéro'
							: ''}.
						<a href={choisi.calendly} target="_blank" rel="noopener noreferrer"
							>Ouvrir dans Calendly</a
						>
					</p>
					<div class="widget" bind:this={widget}></div>
				</div>
			{:else}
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
									aria-pressed={jourChoisi === j}
									aria-label="{libelleDate(j)}, {nombre(parJour[j].length)}"
									on:click={() => (jourChoisi = j)}>{Number(j.slice(8))}</button
								>
							{:else}
								<span class="jour"
									><span aria-hidden="true">{Number(j.slice(8))}</span><span class="sr"
										>{libelleDate(j)}, aucun créneau</span
									></span
								>
							{/if}
						{/each}
					</div>
					<p class="fuseau">Heure de Paris</p>
				</div>

				<div class="heures">
					{#if heuresDuJour.length}
						<h3>{libelleDate(jourChoisi)}</h3>
						<ul>
							{#each heuresDuJour as c (c.debut + c.calendly)}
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
			{/if}
		</section>

		{#if vide}
			<div class="encart" role="status">
				<p>
					Désolé, mais tous les créneaux prévus ont déjà été pris. Écrivez à
					<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a> pour convenir d’un créneau supplémentaire
					avec l’équipe d’onboarding.
				</p>
			</div>
		{/if}
	</div>

	{#if !vide}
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

	.carte.confirmation {
		grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr);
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
	.heure:focus-visible {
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

	.heures ul {
		display: grid;
		gap: 0.6rem;
		margin: 0;
		padding: 0;
		list-style: none;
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

	.widget {
		min-width: 320px;
		height: 700px;
		scroll-margin-top: 5rem;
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
		.carte,
		.carte.confirmation {
			grid-template-columns: 1fr;
		}

		.carte > div + div {
			border-left: none;
			border-top: 1px solid var(--border);
		}

		.widget {
			min-width: 0;
		}
	}
</style>
