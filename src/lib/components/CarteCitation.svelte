<script lang="ts">
	/**
	 * Une ou plusieurs citations d'une même personne : portrait, nom, fonction,
	 * puis chaque propos suivi de sa ligne de source.
	 *
	 * Composant partagé : il sert sur /comprendre-le-risque (une citation par
	 * carte) et sur /declarations, qui regroupe dans une carte les citations
	 * d'une même personne (`autres`). Chaque propos garde sa propre source juste
	 * en dessous, et un filet sépare deux propos : on voit d'un coup d'œil quelle
	 * source va avec quelle citation. (Sur la branche d'origine c'était un
	 * snippet Svelte 5 ; le site est en Svelte 4.)
	 */
	import MentionAnglais from '$components/MentionAnglais.svelte'
	import { portraitComplet } from '$lib/data/comprendre-le-risque'
	import type { Citation } from '$lib/data/comprendre-le-risque'

	export let c: Citation
	/** Sans portrait : bulle aux initiales (par défaut) ou rien du tout. */
	export let initiales = true

	$: extraits = [c, ...(c.autres ?? [])]
</script>

<figure class="citation">
	<figcaption class="qui">
		{#if portraitComplet(c.portrait)}
			<img
				class="pastille"
				class:logo={c.portrait.logo}
				src={c.portrait.fichier}
				alt=""
				loading="lazy"
			/>
		{:else if initiales}
			<span class="pastille" aria-hidden="true">{c.initiales}</span>
		{/if}
		<span>
			<span class="nom">{c.nom}</span>
			<span class="fonction">{c.titre}</span>
		</span>
	</figcaption>
	{#each extraits as e, i (i)}
		<div class="extrait" class:suite={i > 0}>
			<blockquote>{e.propos}</blockquote>
			<p class="source">
				<span>
					{e.source}
					{#if e.url}
						<a href={e.url} target="_blank" rel="noopener noreferrer"
							>{e.lienTexte ?? 'Source'}<MentionAnglais href={e.url} /></a
						>
					{/if}
				</span>
				{#if e.date}<span class="date">{e.date}</span>{/if}
			</p>
		</div>
	{/each}
</figure>

<style>
	.citation {
		/* La carte est blanche, y compris posée dans une section sombre : elle
		   doit donc fixer sa couleur de texte et ne pas hériter de celle de la
		   section. Sans cette ligne, le nom du locuteur ressortait en blanc sur
		   blanc, invisible, dans tout le volet des voix. */
		color: var(--text);
		display: flex;
		flex-direction: column;
		margin: 1.25rem 0 0;
		padding: 1.5rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		/* Ombre de la charte plutôt qu'une valeur maison : --shadow-card est le
		   token des encadrés, et il est renforcé en mode sombre, ce que la
		   valeur en dur ne faisait pas. */
		box-shadow: var(--shadow-card);
	}

	.qui {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		margin-bottom: 0.9rem;
	}

	.pastille {
		display: grid;
		place-items: center;
		inline-size: 3rem;
		block-size: 3rem;
		flex-shrink: 0;
		border-radius: 50%;
		background: var(--bg-subtle);
		border: 2px solid var(--brand);
		color: var(--brand-subtle);
		font-size: 0.95rem;
		font-weight: 700;
		object-fit: cover;
	}

	/* Un logo (texte collectif) ne se recadre pas comme un visage : il tient
	   entier dans le rond, sur fond blanc, avec un peu de marge. */
	.pastille.logo {
		padding: 0.35rem;
		background: var(--bg);
		object-fit: contain;
	}

	.nom {
		display: block;
		font-weight: 700;
		line-height: 1.25;
	}

	.fonction {
		display: block;
		margin-top: 0.1rem;
		font-size: 0.82rem;
		line-height: 1.3;
		color: var(--text-2);
	}

	/* app.css pose un fond crème et une barre orange sur blockquote : la carte
	   porte déjà son cadre, la citation n'a pas besoin d'un second encadré. */
	blockquote {
		margin: 0 0 1rem;
		padding: 0;
		background: none;
		border: 0;
		border-radius: 0;
		font-size: 1rem;
		line-height: 1.55;
		letter-spacing: 0;
		font-weight: 400;
		font-style: italic;
		color: var(--text-2);
	}

	/* Chaque propos et sa source forment un bloc. Dans une carte posée en
	   grille (comprendre-le-risque), le dernier bloc s'étire et sa source
	   descend en pied de carte : les sources s'alignent d'une carte à l'autre. */
	.extrait {
		display: flex;
		flex-direction: column;
	}

	.extrait:last-child {
		flex: 1;
	}

	/* Deux propos d'une même personne : un filet les sépare, sous la source du
	   premier. C'est ce filet qui dit à quelle citation la source appartient. */
	.extrait.suite {
		margin-top: 1.1rem;
		padding-top: 1.1rem;
		border-top: 1px solid var(--border);
	}

	/* La date à droite : c'est elle qu'on cherche en parcourant la page. En
	   --accent et non --brand : la charte réserve l'orange de la marque à la
	   décoration, --accent est sa déclinaison lisible en texte. */
	.source {
		display: flex;
		flex-wrap: nowrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin: auto 0 0;
		/* app.css limite la largeur des paragraphes à la colonne de lecture :
		   ici la ligne doit aller jusqu'au bord de la carte. */
		max-inline-size: none;
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--text-2);
	}

	/* Le texte de la source prend la place restante et revient à la ligne ;
	   la date reste sur la première ligne, calée à droite. */
	.source > span:first-child {
		flex: 1 1 auto;
		min-inline-size: 0;
	}

	/* Couleur posée explicitement, pour la même raison que celle de la carte :
	   dans la section sombre, les liens passent en --brand, lisible sur fond
	   sombre mais à 2,21:1 sur le blanc de la carte. La charte réserve --brand
	   à la décoration et jamais au texte. */
	.citation .source a {
		color: var(--accent);
		text-decoration: underline;
	}

	.date {
		margin-left: auto;
		font-weight: 700;
		color: var(--accent);
		white-space: nowrap;
	}

	/* À l'impression, les portraits partent : ils coûtent de l'encre et
	   n'apportent rien sur papier. */
	@media print {
		.pastille {
			display: none;
		}

		/* Une citation ne doit pas être coupée entre deux feuilles. */
		.citation {
			break-inside: avoid;
			page-break-inside: avoid;
			box-shadow: none;
			border: 1px solid var(--filet-impression, rgb(153, 153, 153));
		}

		/* On ne clique pas une feuille imprimée : l'adresse de la source doit
		   y figurer. */
		.source a::after {
			content: ' (' attr(href) ')';
			font-size: 0.78em;
			font-weight: 400;
			word-break: break-all;
		}
	}
</style>
