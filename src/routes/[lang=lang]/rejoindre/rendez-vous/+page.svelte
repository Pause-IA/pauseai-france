<script lang="ts">
	/**
	 * Rendez-vous avec l’équipe d’accueil, pour qui veut rejoindre un groupe
	 * local sans groupe actif près de chez lui (écran 4 du formulaire
	 * d’arrivée, e-mail de bienvenue). Page non listée (noindex, hors menu).
	 * Les créneaux viennent de Notion (src/lib/server/permanences.ts) ; le
	 * choix ouvre le widget Calendly officiel de la personne, préréglé sur le
	 * jour : la réservation se confirme dans Calendly, jamais par le site.
	 */
	import { tick } from 'svelte'
	import { Page } from '$components/ui'
	import Button from '$components/Button.svelte'
	import PostMeta from '$components/PostMeta.svelte'
	import { ADRESSE_ACCUEIL } from '$lib/onboarding/parcours'
	import { libelleHeure, libelleJour, type Creneau } from '$lib/onboarding/permanences'
	import type { PageData } from './$types'

	export let data: PageData

	const WIDGET = 'https://assets.calendly.com/assets/external/widget.js'
	let choisi: Creneau | null = null
	let widget: HTMLElement | undefined
	let script: Promise<void> | undefined

	interface Calendly {
		initInlineWidget: (o: { url: string; parentElement: HTMLElement }) => void
	}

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
			// Le lien direct reste affiché sous le widget.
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

<Page title="Prendre rendez-vous avec l’équipe d’accueil" eyebrow="Agir" width="text">
	<svelte:fragment slot="lede">
		Trente minutes avec un ou une bénévole de l’équipe d’accueil, pour faire connaissance et voir
		ensemble ce que vous pouvez faire près de chez vous.
	</svelte:fragment>

	{#if data.creneaux.length}
		<h2>Les prochains créneaux</h2>
		<ul class="creneaux">
			{#each data.creneaux as c (c.debut + c.calendly)}
				<li>
					<Button alt={choisi !== c} on:click={() => choisir(c)}>
						{libelleJour(c.debut)} à {libelleHeure(c.debut)}{c.prenom
							? `, avec ${c.prenom}`
							: ''}{c.telephone ? ' (par téléphone)' : ''}
					</Button>
				</li>
			{/each}
		</ul>

		{#if choisi}
			<p class="consigne" aria-live="polite">
				Confirmez le créneau de {libelleHeure(choisi.debut)} le {libelleJour(choisi.debut)} ci-dessous{choisi.telephone
					? ' : ce rendez-vous se fait par téléphone, indiquez votre numéro'
					: ''}.
				<a href={choisi.calendly} target="_blank" rel="noopener noreferrer">Ouvrir dans Calendly</a>
			</p>
			<div class="widget" bind:this={widget}></div>
		{/if}
	{/if}

	<p class="repli">
		Aucun créneau ne vous correspond&nbsp;? Écrivez à
		<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a>
	</p>
</Page>

<style>
	.creneaux {
		display: grid;
		gap: 0.6rem;
		margin: 1rem 0 1.5rem;
		padding: 0;
		list-style: none;
	}

	.consigne {
		color: var(--text-2);
	}

	.widget {
		min-width: 320px;
		height: 700px;
		scroll-margin-top: 5rem;
	}

	.repli {
		margin: 1.5rem 0 3rem;
		color: var(--text-2);
	}
</style>
