<script lang="ts">
	/**
	 * Prise de rendez-vous d’accueil pour qui l’a remise à plus tard : on y
	 * arrive par le lien de l’e-mail de bienvenue (?jeton=…, qui identifie
	 * l’inscription). Même composant que l’étape 2 du formulaire d’arrivée.
	 * Comme le formulaire, la page n’existe qu’en français. Page prérendue :
	 * le jeton est lu dans le navigateur.
	 */
	import { onMount } from 'svelte'
	import { Page } from '$components/ui'
	import PostMeta from '$components/PostMeta.svelte'
	import PriseRendezVous from '$components/onboarding/PriseRendezVous.svelte'
	import type { RendezVous } from '$lib/onboarding/rendezvous'

	let jeton = ''
	let rdv: RendezVous | null = null

	onMount(() => {
		jeton = new URLSearchParams(location.search).get('jeton') ?? ''
	})
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<PostMeta
	title="Votre appel d’accueil"
	description="Choisissez le moment de votre appel ou de votre visio d’accueil avec un ou une bénévole de Pause IA."
/>

<Page title="Votre appel d’accueil" eyebrow="Agir" width="text">
	<svelte:fragment slot="lede">
		Trente minutes avec un ou une bénévole de l’équipe d’accueil, pour faire connaissance et voir
		ensemble par où commencer. Choisissez le moment qui vous arrange.
	</svelte:fragment>

	<PriseRendezVous {jeton} bind:rdv lienDiscord />

	<p class="retour">
		Une question, un empêchement&nbsp;? Répondez à l’e-mail de bienvenue&nbsp;: il arrive à l’équipe
		d’accueil.
	</p>
</Page>

<style>
	.retour {
		margin: 1.5rem 0 3rem;
		color: var(--text-2);
		font-size: 0.95rem;
	}
</style>
