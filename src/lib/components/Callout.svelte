<script lang="ts">
	export let title = ''
	/** Emoji affiché devant le titre (repris des encadrés Notion, ex. « ℹ️ »). */
	export let icon = ''
</script>

<div class="callout">
	{#if title || icon}
		<div class="callout-title">
			{#if icon}<span class="callout-icon" aria-hidden="true">{icon}</span>{/if}
			{title}
		</div>
	{/if}
	<div class="callout-content">
		<slot />
	</div>
</div>

<style>
	.callout {
		/* Blanc et filet orange, comme tous les panneaux du site : un panneau
		   se détache par sa bordure, pas par sa teinte. */
		background-color: var(--panneau-bg);
		border: 2px solid var(--brand);
		border-radius: 0.3125rem;
		padding: 1.5rem;
		margin: 2rem 0;
		font-size: 1rem;
		line-height: 1.5;
	}

	.callout-title {
		font-weight: 700;
		font-family: var(--font-heading);
		color: var(--text);
		margin-bottom: 1rem;
		font-size: 1.1rem;
	}

	.callout-icon {
		margin-inline-end: 0.5rem;
		font-weight: 400;
	}

	.callout-content {
		color: var(--text);
	}

	/* Le contenu arrive par un slot : il porte la portée du composant parent,
	   donc une règle non globale ne l'atteint jamais. Les deux règles de marge
	   qui étaient écrites ici ne s'appliquaient pas, et le build le signalait.
	   Les marges sont tenues par les règles :global ci-dessous. */

	/* Handle nested lists with brand-colored bullets */
	.callout-content :global(ul) {
		padding-left: 1.2rem;
	}

	.callout-content :global(li) {
		margin: 0.3rem 0;
		padding-left: 0.5rem;
	}

	/* Handle paragraphs within callout */
	.callout-content :global(p) {
		margin-bottom: 1rem;
	}

	.callout-content :global(p:last-child) {
		margin-bottom: 0;
	}

	@media (min-width: 640px) {
		.callout {
			padding: 2rem;
		}
	}
</style>
