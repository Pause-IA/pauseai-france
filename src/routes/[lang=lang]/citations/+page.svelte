<script lang="ts">
	/**
	 * Citations : ce que disent des risques de perte de contrôle de l'IA ceux
	 * qui la connaissent le mieux, dans leurs propres mots.
	 *
	 * Adresse /citations et non /declarations : le site a déjà /declaration,
	 * la page qui fait signer l'appel. Un « s » de différence entre une page de
	 * lecture et une page de signature, c'est un lien mal recopié dans un
	 * e-mail et un lecteur envoyé au mauvais endroit. Le titre suit l'adresse,
	 * pour que les deux s'accordent.
	 *
	 * Volontairement épurée : une carte par personne (ses citations de la plus
	 * récente à la plus ancienne), un filtre par catégorie, pas de recherche ni
	 * de tri. Les données vivent dans src/lib/data/citations.ts (vérifiées
	 * une à une, source à l'appui) ; la carte est celle de /comprendre-le-risque.
	 */
	import PostMeta from '$components/PostMeta.svelte'
	import CarteCitation from '$components/CarteCitation.svelte'
	import { FilterChips, Page } from '$components/ui'
	import { portraitComplet, type Portrait } from '$lib/data/comprendre-le-risque'
	import { CATEGORIES, declarations, parPersonne } from '$lib/data/citations'
	import { CATEGORIES_EN, PAGE_EN } from '$lib/data/citations.i18n'
	import { page } from '$app/stores'

	$: en = $page.params.lang === 'en'

	// Titre « Citations » : voir l'en-tête du fichier. Chapô raccourci par
	// Antoine, on garde sa version.
	const titleFr = 'Citations'
	const ledeFr =
		'Scientifiques, dirigeants des laboratoires d’IA, personnalités : ce qu’ils disent des risques de perte de contrôle de l’IA.'
	const descriptionFr =
		'Hinton, Bengio, Altman, Amodei, Hassabis… Ce que les scientifiques et les dirigeants des laboratoires d’IA disent des risques de perte de contrôle, citations sourcées.'

	$: title = en ? PAGE_EN.title : titleFr
	$: lede = en ? PAGE_EN.lede : ledeFr
	$: description = en ? PAGE_EN.description : descriptionFr

	// Aucun filtre au départ : tout s'affiche. Un clic sur une catégorie la
	// sélectionne, un second clic sur la même la désélectionne (pas de bouton
	// « Toutes », qui ne faisait que revenir à l'état de départ).
	let categorie = ''

	function basculer(e: CustomEvent<string>) {
		categorie = e.detail === categorie ? '' : e.detail
	}

	// Les compteurs comptent des cartes, donc des personnes.
	$: options = CATEGORIES.map((c) => ({
		value: c.value,
		label: en ? (CATEGORIES_EN[c.value] ?? c.label) : c.label,
		count: parPersonne(declarations.filter((d) => d.categorie === c.value)).length
	})).filter((o) => o.count > 0)

	// La liste est groupée par catégorie, avec un intertitre : quarante cartes à
	// la suite, on ne sait plus où l'on en est, et un repère de structure vaut
	// mieux qu'un code couleur, qu'il faudrait rendre lisible en thème sombre et
	// distinguable par un daltonien pour une information secondaire. Les
	// intertitres donnent au passage un sommaire, et sont lus par les lecteurs
	// d'écran. Un filtre actif ne laisse qu'un groupe, dont le titre reste utile.
	$: groupes = CATEGORIES.filter((c) => !categorie || c.value === categorie)
		.map((c) => ({
			cle: c.value,
			titre: en ? (CATEGORIES_EN[c.value] ?? c.label) : c.label,
			cartes: parPersonne(
				declarations.filter((d) => d.categorie === c.value),
				en
			)
		}))
		.filter((g) => g.cartes.length > 0)

	// Crédits des portraits (licences Creative Commons : l'attribution est due).
	$: credits = parPersonne(declarations)
		.map(({ citation: c }) => ({ nom: c.nom, portrait: c.portrait }))
		.filter((e): e is { nom: string; portrait: Portrait } => portraitComplet(e.portrait))
		.filter((e) => !e.portrait.logo)
		.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
</script>

<PostMeta {title} {description} />

<Page {title} {lede} eyebrow="Comprendre">
	<FilterChips {options} selected={categorie} on:select={basculer} />

	{#each groupes as g (g.cle)}
		<h2 class="groupe" id="cat-{g.cle}">{g.titre}</h2>
		<ul class="liste">
			{#each g.cartes as { id, citation } (id)}
				<li {id}><CarteCitation c={citation} initiales={false} /></li>
			{/each}
		</ul>
	{/each}

	<!-- Les licences CC BY et CC BY-SA imposent de créditer l'auteur ; un lien
	     replié suffit (« de toute manière raisonnable compte tenu du support »). -->
	{#if credits.length}
		<details class="credits">
			<summary>{en ? PAGE_EN.credits : 'Crédits photos'}</summary>
			<p>
				{en ? PAGE_EN.creditsIntro : 'Portraits issus de Wikimedia Commons.'}
				{#each credits as c, i (c.nom)}{i > 0 ? ' · ' : ''}<a
						href={c.portrait.page}
						target="_blank"
						rel="noopener noreferrer">{c.nom}</a
					>{#if c.portrait.auteur}, {c.portrait.auteur}{/if}{#if c.portrait.licence},
						{#if c.portrait.licenceUrl}<a
								href={c.portrait.licenceUrl}
								target="_blank"
								rel="noopener noreferrer">{c.portrait.licence}</a
							>{:else}{c.portrait.licence}{/if}{/if}{/each}.
			</p>
		</details>
	{/if}
</Page>

<style>
	.groupe {
		margin: 2.75rem 0 0;
		padding-bottom: 0.4rem;
		border-bottom: 2px solid var(--brand);
		font-size: var(--pas-titre-bloc);
	}

	/* Le premier intertitre suit les filtres : pas besoin d'un grand blanc. */
	.groupe:first-of-type {
		margin-top: 1.5rem;
	}

	.liste {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Trente-huit cartes blanches sur fond blanc, séparées par un filet à
	   1,15:1 de contraste : l'œil ne voit plus où finit une citation et où
	   commence la suivante. Ici seulement, la carte prend le fond crème de la
	   charte et respire un peu plus. Le composant garde son fond blanc pour
	   /comprendre-le-risque, où les cartes sont posées sur un bloc sombre et
	   ressortent déjà. */
	.liste :global(.citation) {
		margin-top: 1.75rem;
		background: var(--bg-subtle);
	}

	/* La carte porte sa propre marge haute : on ne l'ajoute pas au premier. */
	.liste li:first-child :global(.citation) {
		margin-top: 0;
	}

	/* Pied de page replié : petit et gris, hors du fil de lecture. */
	.credits {
		margin-top: 2.5rem;
		font-size: 0.8rem;
		line-height: 1.6;
		color: var(--text-2);
	}

	.credits summary {
		inline-size: fit-content;
		cursor: pointer;
	}

	.credits summary:hover {
		color: var(--text);
	}

	.credits p {
		margin: 0.5rem 0 0;
	}

	.credits a {
		color: var(--text-2);
		text-decoration: underline;
	}
</style>
