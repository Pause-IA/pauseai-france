<script lang="ts">
	/**
	 * Déclarations : ce que disent des risques de perte de contrôle de l'IA
	 * ceux qui la connaissent le mieux, dans leurs propres mots.
	 *
	 * Volontairement épurée : une colonne de citations, un filtre par catégorie
	 * et un ordre chronologique. Pas de recherche. Les données vivent dans
	 * src/lib/data/declarations.ts (vérifiées une à une, source à l'appui) ;
	 * la carte est celle de /comprendre-le-risque.
	 */
	import PostMeta from '$components/PostMeta.svelte'
	import CarteCitation from '$components/CarteCitation.svelte'
	import { FilterChips, Page } from '$components/ui'
	import { CATEGORIES, declarations, miseAJour, versCitation } from '$lib/data/declarations'

	const title = 'Déclarations'
	const lede =
		'Scientifiques, dirigeants des laboratoires d’IA, personnalités : ce qu’ils disent des risques de perte de contrôle de l’IA, dans leurs propres mots.'
	const description =
		'Hinton, Bengio, Altman, Amodei, Hassabis… Ce que les scientifiques et les dirigeants des laboratoires d’IA disent des risques de perte de contrôle, citations sourcées.'

	let categorie = 'toutes'
	let recentes = true

	const options = [
		{ value: 'toutes', label: 'Toutes', count: declarations.length },
		...CATEGORIES.map((c) => ({
			value: c.value,
			label: c.label,
			count: declarations.filter((d) => d.categorie === c.value).length
		})).filter((o) => o.count > 0)
	]

	$: affichees = declarations
		.filter((d) => categorie === 'toutes' || d.categorie === categorie)
		.slice()
		.sort((a, b) => (recentes ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))

	const date = new Date(miseAJour).toLocaleDateString('fr-FR', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	})
</script>

<PostMeta {title} {description} />

<Page {title} {lede} eyebrow="Comprendre">
	<svelte:fragment slot="meta"
		>Chaque citation renvoie à sa source. Les traductions sont les nôtres, le texte original est
		indiqué sous chacune. Vérifiées le {date}.</svelte:fragment
	>

	<div class="outils">
		<FilterChips {options} bind:selected={categorie} />
		<p class="tri">
			<span>Trier :</span>
			<button type="button" aria-pressed={recentes} on:click={() => (recentes = true)}
				>plus récentes</button
			>
			<button type="button" aria-pressed={!recentes} on:click={() => (recentes = false)}
				>plus anciennes</button
			>
		</p>
	</div>

	<ul class="liste">
		{#each affichees as d (d.id)}
			<li id={d.id}><CarteCitation c={versCitation(d)} /></li>
		{/each}
	</ul>
</Page>

<style>
	.outils {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 1.5rem;
	}

	/* Le tri est secondaire : du texte, pas un second rang de pastilles. */
	.tri {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		margin: 0 0 1.5rem;
		font-size: 0.9rem;
		color: var(--text-2);
	}

	.tri button {
		padding: 0;
		border: 0;
		background: none;
		color: var(--text-2);
		font: inherit;
		cursor: pointer;
	}

	.tri button:hover {
		color: var(--text);
	}

	.tri button[aria-pressed='true'] {
		color: var(--text);
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.3em;
	}

	.liste {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* La carte porte sa propre marge haute : on ne l'ajoute pas au premier. */
	.liste li:first-child :global(.citation) {
		margin-top: 0;
	}
</style>
