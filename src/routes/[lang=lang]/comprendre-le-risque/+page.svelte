<script lang="ts">
	/**
	 * Introduction publique au risque de perte de contrôle de l'IA.
	 *
	 * La page a d'abord été écrite comme note de synthèse pour les élus. Son
	 * rôle a changé : c'est maintenant une introduction générale, pour qui
	 * découvre le sujet. Elle a donc été ramenée de dix sections à six, et les
	 * passages qui ne parlaient qu'à un responsable public (chronologie
	 * diplomatique, demande de briefing) ont été retirés. Un texte qu'on ne
	 * lit pas jusqu'au bout n'informe personne.
	 *
	 * Elle est indexée : une introduction destinée au public n'a aucune raison
	 * d'être cachée des moteurs de recherche, contrairement à la note de
	 * plaidoyer qu'elle était.
	 *
	 * Le texte est sorti du balisage et vit dans ./contenu.ts, en français et
	 * en anglais ; les données (signataires, citations, étapes, objections,
	 * références) sont traduites par $lib/data/comprendre-le-risque.i18n.
	 * Ce fichier ne porte plus que la mise en forme.
	 */
	import PostMeta from '$components/PostMeta.svelte'
	import CarteCitation from '$components/CarteCitation.svelte'
	import MentionAnglais from '$components/MentionAnglais.svelte'
	import Accordion from '$components/Accordion.svelte'
	import Button from '$components/Button.svelte'
	import Mark from '$components/Mark.svelte'
	import { Page, SectionTitle } from '$components/ui'
	import { creditsPortraits, portraitComplet } from '$lib/data/comprendre-le-risque'
	import {
		citationHintonPour,
		citationsPour,
		etapesPour,
		objectionsPour,
		referencesPour,
		signatairesPour
	} from '$lib/data/comprendre-le-risque.i18n'
	import { contenu } from './contenu'
	import type { PageData } from './$types'

	export let data: PageData
	$: prefix = data.lang === 'en' ? '/en' : '/fr'
	$: t = contenu(data.lang)

	$: signataires = signatairesPour(data.lang)
	// Les six voix, et non trois : le volet est replié par défaut, donc les
	// afficher toutes n'allonge pas la page. En anglais, seules paraissent
	// celles dont on tient la formulation d'origine : traduire une traduction
	// mettrait sous leur nom des phrases qu'elles n'ont jamais prononcées.
	$: voix = citationsPour(data.lang)
	$: hinton = citationHintonPour(data.lang)
	$: etapes = etapesPour(data.lang)
	$: objections = objectionsPour(data.lang)
	// La bibliographie complète (sept groupes, trente entrées) était celle
	// d'une note de plaidoyer. On en garde quatre groupes : les déclarations
	// citées plus haut, la vulgarisation qui se lit sans bagage, et surtout la
	// recherche qui fonde les affirmations de la page. Sans elle, le chiffre le
	// plus attaquable, les 10 %, n'était renvoyé à aucune source en bas de page.
	$: pourApprofondir = referencesPour(data.lang).filter((g) =>
		['declarations', 'mesures', 'comportements', 'scenarios'].includes(g.id)
	)
</script>

<PostMeta title={t.title} description={t.description} />

<Page title={t.title} eyebrow={t.eyebrow} width="content" as="article">
	<svelte:fragment slot="lede">{t.lede}</svelte:fragment>

	<!-- ── Ce que dit la communauté scientifique ──────────────────────────
	     La crédibilité d'abord : c'est la question que se pose quelqu'un qui
	     découvre le sujet. -->
	<section class="sombre" aria-labelledby="t-declaration">
		<span class="filet-marque" aria-hidden="true"></span>
		<SectionTitle id="t-declaration">{t.declaration.titre}</SectionTitle>
		<span class="barres" aria-hidden="true"><span></span><span></span></span>
		<blockquote>{t.declaration.citation}</blockquote>
		<p class="attribution">
			<a
				href="https://www.safe.ai/work/statement-on-ai-risk"
				target="_blank"
				rel="noopener noreferrer"
				>{t.declaration.source}<MentionAnglais
					href="https://www.safe.ai/work/statement-on-ai-risk"
				/></a
			>{t.declaration.apresSource}
		</p>
		<ul class="signataires">
			{#each signataires as s (s.initiales + s.nom)}
				<li>
					{#if portraitComplet(s.portrait)}
						<img class="pastille" src={s.portrait?.fichier} alt="" loading="lazy" />
					{:else}
						<span class="pastille" aria-hidden="true">{s.initiales}</span>
					{/if}
					<span class="nom">{s.nom}</span>
					<span class="fonction">{s.titre}</span>
				</li>
			{/each}
		</ul>
		<p class="apres-signataires">{t.declaration.constructeurs}</p>
		<p class="apres-signataires">{@html t.declaration.enquete}</p>
		<p class="apres-signataires">{t.declaration.avion}</p>
		<details class="depliable">
			<summary><h3>{t.declaration.replie}</h3></summary>

			<div class="depliable-contenu">
				<p>{@html t.declaration.origine}</p>
				<p>{t.declaration.estimations}</p>
				{#if voix.length}
					<div class="grille-citations">
						{#each voix as c (c.nom)}
							<CarteCitation {c} />
						{/each}
					</div>
				{/if}
			</div>
		</details>
	</section>

	<!-- Le calendrier, et la voix qui l'illustre. Les deux étaient séparés par
	     la frontière de l'aplat sombre : le paragraphe le fermait, la carte
	     ouvrait la suite. Hinton parle de délais et non de contrôlabilité, d'où
	     sa place ici plutôt qu'en clôture du mécanisme. -->
	<p class="delais">{t.declaration.delais}</p>
	{#if hinton}
		<CarteCitation c={hinton} />
	{/if}

	<!-- ── Le mécanisme ── -->
	<section aria-labelledby="t-incontrolable">
		<SectionTitle id="t-incontrolable">{t.mecanisme.titre}</SectionTitle>
		<p class="accroche">{t.mecanisme.accroche}</p>
		{#each t.mecanisme.avant as p}<p>{@html p}</p>{/each}
		<!-- L'illustration se replie, pas le raisonnement : la section répond à la
		     question du titre, la cacher entièrement reviendrait à ce que personne
		     ne la lise. Le résumé porte l'information même fermé. -->
		<details class="depliable observe">
			<summary><h3>{t.mecanisme.observe.resume}</h3></summary>

			<div class="depliable-contenu">
				<p>{@html t.mecanisme.observe.texte}</p>
			</div>
		</details>
		{#each t.mecanisme.apres as p}<p>{@html p}</p>{/each}
	</section>

	<!-- ── À quoi ça ressemblerait ── -->
	<section aria-labelledby="t-menace">
		<SectionTitle id="t-menace">{t.menace.titre}</SectionTitle>
		{#each t.menace.paragraphes as p}<p>{p}</p>{/each}
		<p class="saillie">{t.menace.saillie}</p>
	</section>

	<!-- ── Que faire ── -->
	<section id="faire" aria-labelledby="t-faire">
		<SectionTitle id="t-faire">{t.faire.titre}</SectionTitle>
		<p class="accroche">{t.faire.accroche}</p>
		<p>{t.faire.intro}</p>
		<ol class="etapes">
			{#each etapes as e, i (e.titre)}
				<li>
					<span class="numero" aria-hidden="true">{i + 1}</span>
					<div>
						<h3>{e.titre}</h3>
						<p>{e.texte}</p>
					</div>
				</li>
			{/each}
		</ol>
		<p>
			{t.faire.nucleaire.avant}<Mark>{t.faire.nucleaire.souligne}</Mark>{t.faire.nucleaire.apres}
		</p>
		<p>{t.faire.portee}</p>
		<p>{t.faire.pression}</p>
		<p class="action">
			<Button href="{prefix}/declaration">{t.faire.signer}</Button>
			<Button alt href="{prefix}/agir">{t.faire.agir}</Button>
		</p>
	</section>

	<!-- ── Objections ──────────────────────────────────────────────────────
	     Gardées : repliées, elles ne coûtent presque rien en longueur, et ce
	     sont les questions que se pose quelqu'un qui découvre le sujet. -->
	<section class="sombre" aria-labelledby="t-objections">
		<span class="filet-marque" aria-hidden="true"></span>
		<SectionTitle id="t-objections">{t.objections}</SectionTitle>
		<div class="inView questions">
			{#each objections as o (o.id)}
				<Accordion id={o.id} open={false}>
					<span slot="head">{o.question}</span>
					<div slot="details">
						{#each o.reponse as p}<p>{p}</p>{/each}
					</div>
				</Accordion>
			{/each}
		</div>
		<!-- Accordion monte son panneau avec {#if open} : replié, la réponse
		     n'existe pas dans le DOM, et aucune règle d'impression ne peut la
		     révéler. D'où cette copie dépliée, masquée à l'écran et seule
		     visible sur papier. -->
		<div class="questions-impression" aria-hidden="true">
			{#each objections as o (o.id)}
				<div class="objection-imprimee">
					<h3>{o.question}</h3>
					{#each o.reponse as p}<p>{p}</p>{/each}
				</div>
			{/each}
		</div>
	</section>

	<!-- ── Pour approfondir ── -->
	<section aria-labelledby="t-sources">
		<details class="depliable">
			<summary><h2 id="t-sources" class="ui-section-title">{t.sources.titre}</h2></summary>

			{#if t.sources.noteLangue}
				<p class="note-langue">{t.sources.noteLangue}</p>
			{/if}
			{#each pourApprofondir as groupe (groupe.id)}
				<div class="groupe">
					<h3>{groupe.titre}</h3>
					<ul class="refs">
						{#each groupe.references as r (r.url)}
							<li>
								<a href={r.url} target="_blank" rel="noopener noreferrer">
									<span class="ref-titre"
										>{r.titre}{#if r.francais}<span class="ref-langue">en français</span>{/if}</span
									>
									<span class="ref-meta">{r.meta}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</details>
		<p class="action">
			<Button alt href="{prefix}/ressources">{t.sources.ressources}</Button>
		</p>
	</section>

	<!-- Crédits et avertissement : un pied d'article, pas du texte courant. Le
	     conteneur le dit, ce qui justifie leur petite taille et les sort du fil
	     que vérifie scripts/verifier-typographie.mjs. -->
	<footer class="notes">
		{#if creditsPortraits.length}
			<p class="credits">
				{t.credits.avant}{#each creditsPortraits as c, i (c.nom)}{i > 0 ? ' · ' : ''}<a
						href={c.portrait.page}
						target="_blank"
						rel="noopener noreferrer">{c.nom}</a
					>{#if c.portrait.auteur}, {c.portrait.auteur}{/if}{#if c.portrait.licence},
						<a href={c.portrait.licenceUrl} target="_blank" rel="noopener noreferrer"
							>{c.portrait.licence}</a
						>{/if}{/each}{t.credits.apres}
			</p>
		{/if}

		<p class="avertissement">{t.avertissement}</p>
	</footer>
</Page>

<style>
	/* La page se compose avec les briques de $components/ui : PageHero,
	   SectionTitle, Accordion, Button. Les styles ci-dessous ne font que
	   ce qu'aucune brique ne couvre : la grille des signataires, l'échelle
	   d'action, la liste de sources et les crédits. */
	/* Colonne de lecture étroite : 44 rem, soit environ 66 caractères par ligne,
	   la longueur sur laquelle l'œil revient à la ligne sans se perdre. En
	   54 rem (la largeur « éditoriale » par défaut), les lignes approchent 90
	   caractères et la page paraît aussitôt moins tenue. */

	/* L'en-tête du site est collant : sans cette marge, une ancre (#faire,
	   #ecrire) amène le titre de section juste sous l'en-tête, qui le cache. */

	/* Hiérarchie : le titre de page est nettement plus grand et plus gras que
	   les titres de section, qui le sont eux-mêmes nettement plus que le texte.
	   Sans cet écart, tout se vaut et la page paraît plate. */

	/* ── Bandeaux ardoise ──
	   Deux aplats rythment la page : la déclaration, puis les objections. Ils
	   débordent des gouttières de la colonne de lecture, donc sans calcul sur
	   100vw (qui ferait apparaître une barre de défilement horizontale selon
	   le navigateur). L'ardoise est fixe dans les deux thèmes : le texte passe
	   en --on-dark et l'orange de marque n'y sert que d'accent. */
	.sombre {
		margin-inline: calc(-1 * var(--marge-note));
		padding: clamp(2rem, 5vw, 3rem) 1.25rem;
		/* Valeur de repli : --surface-sombre vient de la refonte de la charte,
		   qui fait l'objet d'une branche distincte. Sans elle, le fond tombait à
		   transparent et le texte blanc du bandeau devenait illisible sur le
		   crème du site. Quand la charte est mergée, sa définition l'emporte. */
		background: var(--surface-sombre, rgb(14, 36, 51));
		color: var(--on-dark);
		border: 0;
	}

	@media (min-width: 40rem) {
		.sombre {
			padding-inline: 2rem;
		}
	}

	@media (min-width: 52rem) {
		.sombre {
			margin-inline: -3rem;
			padding-inline: 3rem;
			border-radius: 2px;
		}
	}

	.sombre :global(.ui-section-title) {
		color: var(--on-dark);
	}

	/* Le filet court orange au-dessus du titre est le signe d'ouverture de la
	   charte : c'est déjà celui de PageHero. On le reprend ici plutôt que de
	   souligner le titre, pour que les deux ouvertures de la page se
	   répondent. */
	.filet-marque {
		display: block;
		inline-size: 3rem;
		block-size: 4px;
		border-radius: var(--radius-pill);
		background: var(--brand);
		margin-bottom: 1.1rem;
	}

	.sombre :global(p) {
		color: var(--on-dark);
	}

	.sombre .attribution,
	.sombre .signataires .fonction {
		color: rgba(var(--on-dark-rgb), 0.68);
	}

	/* Les liens du site prennent --brand-subtle (#a85400), l'orange foncé
	   calculé pour rester lisible sur un fond clair. Sur l'aplat sombre il
	   tombe à 2,98:1, sous le minimum WCAG de 4,5:1 : le lien disparaît. On
	   repasse à l'orange de marque, qui donne 7,20:1 sur cette surface. */
	.sombre :global(a) {
		color: var(--brand);
	}

	/* Le survol d'un dépliable passe en --accent, pensé pour le fond clair.
	   Sur l'aplat sombre il tombe à 2,98:1 ; --brand y donne 7,20. */
	.sombre :global(details.depliable > summary:hover),
	.sombre :global(details.depliable > summary:hover > h3) {
		color: var(--brand);
	}

	.sombre blockquote {
		margin: 0.5rem 0 1.25rem;
		padding: 0;
		background: none;
		border: 0;
		font-size: clamp(1.25rem, 2.8vw, 1.55rem);
		line-height: 1.34;
		font-style: italic;
		font-weight: 400;
		color: var(--on-dark);
	}

	/* Les deux barres du logo ouvrent la citation. C'est notre signe, pas un
	   guillemet typographique repris ailleurs. */
	.barres {
		display: flex;
		gap: 5px;
		margin-top: 2rem;
	}

	.barres span {
		inline-size: 7px;
		block-size: 30px;
		border-radius: 2px;
		background: var(--brand);
	}

	.sombre .pastille {
		background: rgba(var(--on-dark-rgb), 0.08);
		color: var(--on-dark);
	}

	/* L'accordéon est dessiné pour un fond clair : on rhabille ses filets, son
	   texte et son panneau dépliant pour l'ardoise. */
	.sombre :global(div.inView:not(:last-child) > .accordion) {
		border-bottom-color: rgba(var(--on-dark-rgb), 0.18);
		border-bottom-width: 1px;
	}

	.sombre :global(.accordion h3),
	.sombre :global(.accordion .chevron) {
		color: var(--on-dark);
	}

	/* Ouvert, le panneau prenait un aplat plus clair, sans marge intérieure ni
	   rayon : un rectangle posé là, dont le texte touchait les bords. Or
	   l'accordéon est justement dessiné plat, « des filets fins, pas de carte »
	   (voir Accordion.svelte). On retire donc l'aplat : la réponse coule sous
	   la question, et une barre orange sur sa hauteur dit à quelle question
	   elle répond. */
	.sombre :global(.accordion .details) {
		background: none;
		border: 0;
		box-shadow: none;
		padding-inline-start: 1rem;
		border-inline-start: 2px solid rgba(var(--brand-rgb), 0.55);
	}

	.sombre :global(.accordion .details p) {
		color: rgba(var(--on-dark-rgb), 0.85);
	}

	/* --accent (#a85400) tombe à 2,98:1 sur l'ardoise : au survol, la question
	   devenait moins lisible qu'au repos. Même correction que pour les liens. */
	.sombre :global(.accordion .header:hover .title),
	.sombre :global(.accordion .header:focus-visible .title) {
		color: var(--brand);
	}

	/* Le filet sous le titre ouvre la page : un chapô en plus gros corps
	   ajouterait un troisième niveau de taille dans les quatre premiers
	   centimètres. Il garde donc le corps du texte courant. */
	/* Attachée au bloc-titre, au-dessus du filet : on sait de quand date le
	   document avant d'en lire une ligne. Sous le filet, elle flottait entre
	   le titre et le texte sans appartenir à l'un ni à l'autre. */

	/* Le surtitre en étiquette plutôt qu'en texte coloré.
	   Aucun orange n'est lisible en texte sur blanc : --brand donne 2,21:1 et
	   --brand-deep 2,84:1, pour un seuil de 4,5:1. On tournait donc autour
	   d'oranges rabattus, de plus en plus marron à mesure qu'ils devenaient
	   lisibles. En inversant, le problème disparaît : texte foncé SUR l'orange
	   de marque, à pleine saturation, 7,87:1.
	   Le filet court orange de PageHero est masqué : deux marques orange
	   superposées en deux centimètres, c'est une de trop. */

	/* Respiration : les sections sont espacées d'un cran fixe et séparées d'un
	   filet d'un pixel, au lieu de marges choisies au cas par cas. Mesuré :
	   48 px de marge + 40 px de retrait + la marge basse du dernier paragraphe
	   font environ 110 px entre deux sections. À 64 + 64 on dépassait 160 px,
	   et la page se lisait comme une suite de blocs sans lien entre eux. */
	section {
		padding-block: clamp(2rem, 4.5vw, 2.5rem) 0;
		border-top: 1px solid var(--filet-note);
		margin-top: clamp(2rem, 4.5vw, 3rem);
	}

	section > :last-child {
		margin-bottom: 0;
	}

	/* app.css pose « section:not(:last-child) { margin-bottom: 10rem } » au
	   delà d'une certaine largeur : 160 px entre chaque section, sur tout le
	   site. C'est beaucoup trop, et c'est une des raisons pour lesquelles nos
	   pages se lisent comme une suite de blocs sans lien. On la neutralise
	   ici ; à reprendre globalement lors de la refonte. */
	section:not(:last-child) {
		margin-bottom: 0;
	}

	/* Les constructeurs signent aussi : dit en texte, après les portraits des
	   chercheurs, plutôt qu'en vitrine. */
	/* Pas de taille ici : ces paragraphes portent le cœur de la section, les
	   chiffres d'enquête et la comparaison avec l'avion. À 0,95 rem ils
	   tombaient à 15,2 px, soit le plus petit texte courant de la page, alors
	   que la ligne d'attribution au-dessus et le volet en dessous sont à 18.
	   La règle datait du temps où c'était un aparte d'une phrase. */
	.apres-signataires {
		margin-top: 1.5rem;
	}

	.attribution {
		color: var(--text-2);
	}

	.accroche {
		font-weight: 700;
	}

	h3 {
		margin: 2rem 0 0.4rem;
	}

	/* Les citations ne sont pas des encadrés : pas d'aplat, pas d'ombre, pas de
	   coin arrondi. Un filet d'un pixel à gauche suffit à les détacher, et le
	   poids vient de la taille du texte. Un aplat crème derrière un bloc de
	   texte, sur une page déjà claire, ajoute du bruit sans ajouter de
	   hiérarchie. */
	blockquote {
		margin: 1.75rem 0 1rem;
		padding: 0 0 0 1.5rem;
		background: none;
		border-radius: 0;
		border-left: 1px solid var(--brand);
		font-size: clamp(1.3rem, 2.6vw, 1.6rem);
		line-height: 1.32;
		letter-spacing: -0.015em;
		font-weight: 500;
	}

	/* Phrase de chute d'une section. Elle était encadrée de deux filets, qui
	   venaient buter sur le filet de séparation de la section suivante : trois
	   traits en quinze lignes. Le poids du texte suffit à la détacher. */
	.saillie {
		margin: 2.25rem 0 0;
		font-size: clamp(1.1rem, 2.2vw, 1.25rem);
		line-height: 1.4;
		letter-spacing: -0.01em;
		font-weight: 700;
	}

	/* ── Signataires ── */
	.signataires {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(5rem, 1fr));
		gap: 1.5rem 1rem;
		margin: 1.75rem 0 0;
		padding: 0;
		list-style: none;
	}

	.signataires li {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		margin: 0;
	}

	/* Médaillon rond cerclé de marque : c'est l'anneau qui tient les visages
	   ensemble sur le fond sombre, et c'est le seul endroit où l'orange sert
	   de contour. */
	.pastille {
		display: grid;
		place-items: center;
		inline-size: 3.6rem;
		block-size: 3.6rem;
		border-radius: 50%;
		margin-bottom: 0.65rem;
		background: var(--bg-subtle);
		border: 2px solid var(--brand);
		color: var(--brand-subtle);
		font-size: 0.9rem;
		font-weight: 700;
		object-fit: cover;
	}

	.signataires .nom {
		font-size: 0.85rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.signataires .fonction {
		font-size: 0.72rem;
		line-height: 1.3;
		margin-top: 0.2rem;
		color: var(--text-2);
	}

	/* Le dépliable du mécanisme est une pièce à conviction au milieu du texte,
	   pas une sous-partie : au pas des titres de section, il coupait la lecture
	   comme un intertitre. Au pas de carte, il se lit comme une commande. */
	.observe :global(summary > h3) {
		font-size: var(--pas-titre-carte);
	}

	.delais {
		margin-top: clamp(2rem, 4.5vw, 3rem);
	}

	/* ── Citations ── */
	/* Carte blanche, filet d'un pixel, ombre presque invisible : elle se
	   détache du fond sans peser. Le relief vient du filet, pas de l'ombre. */

	.grille-citations {
		display: grid;
		gap: 1.25rem;
		margin-top: 0.5rem;
	}

	@media (min-width: 48rem) {
		.grille-citations {
			grid-template-columns: 1fr 1fr;
		}
	}

	/* ── Les trois niveaux d'action ── */
	.etapes {
		list-style: none;
		margin: 1.5rem 0;
		padding: 0;
	}

	.etapes li {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr);
		gap: 1rem;
		padding: 1.4rem 0;
		margin: 0;
		border-top: 1px solid var(--filet-note);
	}

	.etapes li:last-child {
		border-bottom: 1px solid var(--filet-note);
	}

	.numero {
		font-size: 1.5rem;
		line-height: 1.1;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		color: var(--brand-subtle);
		letter-spacing: -0.02em;
	}

	.etapes h3 {
		margin: 0 0 0.3rem;
	}

	/* Sur un écran étroit, la colonne du chiffre et sa gouttière prenaient
	   48 px sur 358 : le titre de l'étape tombait sur trois lignes. Le chiffre
	   passe au-dessus et le titre récupère toute la largeur. */
	@media (max-width: 30rem) {
		.etapes li {
			grid-template-columns: 1fr;
			gap: 0.3rem;
		}

		/* Sur 390 px, le libellé passe sur deux lignes et l'étiquette devient
		   un pavé. On resserre le corps et les marges intérieures pour qu'elle
		   reste une étiquette. */
	}

	.etapes p {
		margin: 0;
		color: var(--text-2);
	}

	.action {
		margin-top: 2rem;
	}

	/* ── Contact ── */
	/* Le seul bloc encadré de la page, parce que c'est le seul endroit où l'on
	   demande une action. Un filet d'un pixel et un trait de marque de deux
	   pixels en tête, pas une carte posée en relief. */

	/* ── Pour approfondir ── */
	.groupe {
		margin-top: 1.75rem;
	}

	/* Pas de taille ici : le h3 suit l'échelle de la charte (app.css). Il a
	   longtemps été fixé à 1 rem, soit plus petit que le texte qu'il coiffe. */
	.groupe h3 {
		margin-bottom: 0.5rem;
	}

	.refs {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.refs li {
		margin: 0;
		border-top: 1px solid var(--filet-note);
	}

	.refs li:last-child {
		border-bottom: 1px solid var(--filet-note);
	}

	/* Le soulignement du lien se propage à tous ses descendants en ligne :
	   sans cette remise à zéro, la ligne de contexte est soulignée elle aussi
	   et la liste devient un pavé de traits. On ne souligne que le titre. */
	.refs a {
		display: block;
		padding: 0.7rem 0;
		text-decoration: none;
		color: var(--text);
	}

	.ref-titre {
		display: block;
		font-weight: 600;
		line-height: 1.35;
	}

	/* Répété sur douze entrées sur treize, « en anglais » cessait d'informer.
	   La règle est annoncée une fois en tête de section, et seule l'exception
	   porte une étiquette. */
	.note-langue {
		margin: -0.5rem 0 1.5rem;
		font-size: 0.9rem;
		color: var(--text-2);
	}

	.ref-langue {
		display: inline-block;
		margin-left: 0.5rem;
		padding: 0.08rem 0.4rem;
		border: 1px solid var(--border);
		border-radius: 3px;
		font-size: 0.7rem;
		font-weight: 500;
		letter-spacing: 0.02em;
		color: var(--text-2);
		vertical-align: 0.1em;
		white-space: nowrap;
	}

	.refs a:hover .ref-titre,
	.refs a:focus-visible .ref-titre {
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.ref-meta {
		display: block;
		font-size: 0.85rem;
		color: var(--text-2);
		line-height: 1.45;
		margin-top: 0.1rem;
		text-decoration: none;
	}

	.credits,
	.avertissement {
		font-size: 0.85rem;
		color: var(--text-2);
		line-height: 1.6;
	}

	.credits {
		margin-top: 3rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--filet-note);
	}

	.avertissement {
		padding-block: 0.75rem 4rem;
	}

	/* La copie imprimée des objections n'existe que pour le papier. Déclarée
	   avant le bloc @media print : à spécificité égale, c'est la dernière
	   règle écrite qui gagne, quel que soit le média. */
	.questions-impression {
		display: none;
	}

	/* ── Impression ───────────────────────────────────────────────────────
	   Cette note est faite pour être glissée dans un dossier de rendez-vous.
	   Sur papier : pas d'aplat, pas de photo, les objections dépliées, et
	   l'adresse des sources écrite en toutes lettres puisqu'on ne peut pas
	   cliquer une feuille. */
	@media print {
		/* L'étiquette deviendrait un pavé d'encre orange. Sur papier, le
		   surtitre redevient du texte. */

		/* L'aplat deviendrait un rectangle d'encre pleine page. Un filet
		   suffit à montrer que le bloc se détache. */
		.sombre {
			margin-inline: 0;
			padding: 1.2rem 0 0;
			background: none;
			color: var(--encre-impression, rgb(0, 0, 0));
			border-top: 2px solid var(--encre-impression, rgb(0, 0, 0));
		}

		.sombre :global(.ui-section-title),
		.sombre :global(p),
		.sombre blockquote,
		.sombre .attribution,
		.sombre .signataires .fonction,
		.sombre :global(a) {
			color: var(--encre-impression, rgb(0, 0, 0));
		}

		/* Huit portraits en quadrichromie pour une information que les noms
		   portent déjà. */
		.pastille {
			display: none;
		}

		.signataires {
			grid-template-columns: repeat(3, 1fr);
			gap: 0.5rem 1rem;
		}

		.signataires li {
			align-items: start;
			text-align: left;
		}

		/* L'accordéon replié n'a pas de contenu : on imprime la copie. */
		.questions {
			display: none;
		}

		.questions-impression {
			display: block;
		}

		.objection-imprimee {
			margin-top: 1.1rem;
			break-inside: avoid;
			page-break-inside: avoid;
		}

		.objection-imprimee h3 {
			margin: 0 0 0.3rem;
			font-size: 1.05rem;
			line-height: 1.25;
		}

		.objection-imprimee p {
			margin: 0 0 0.4rem;
		}

		/* Les boutons d'appel n'ont pas d'équivalent papier. */
		.action {
			display: none;
		}

		.etapes li,
		.groupe {
			break-inside: avoid;
			page-break-inside: avoid;
			box-shadow: none;
		}

		.barres span {
			background: var(--encre-impression, rgb(0, 0, 0));
		}

		.filet-marque {
			background: var(--encre-impression, rgb(0, 0, 0));
		}

		/* On ne clique pas une feuille imprimée : l'adresse des sources doit
		   y figurer. Limité aux liens qui documentent, pas à ceux du corps du
		   texte, qui rendraient la lecture illisible. */
		.refs a::after,
		.attribution :global(a)::after {
			content: ' (' attr(href) ')';
			font-size: 0.78em;
			font-weight: 400;
			word-break: break-all;
		}
	}
</style>
