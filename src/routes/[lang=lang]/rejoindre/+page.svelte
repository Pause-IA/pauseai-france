<script lang="ts">
	import { Badge, Page } from '$components/ui'
	import PostMeta from '$components/PostMeta.svelte'
	import UnderlinedTitle from '$components/UnderlinedTitle.svelte'
	import Button from '$components/Button.svelte'
	import Accordion from '$components/Accordion.svelte'
	import Discord from '$components/icons/discord.svelte'
	import OnboardingForm from '$components/onboarding/OnboardingForm.svelte'
	import { MapPin, UserCheck, Users, Zap } from 'lucide-svelte'
	import { getT } from '$lib/i18n'
	import type { PageData } from './$types'

	export let data: PageData

	$: lang = data.lang
	$: t = getT(lang)
</script>

<PostMeta title={t.rejoindre.meta_title} description={t.rejoindre.meta_desc} />

<Page
	title={lang === 'en' ? 'Join Pause AI' : 'Rejoindre Pause IA'}
	eyebrow={t.nav.agir}
	width="content"
	as="article"
>
	<svelte:fragment slot="lede">
		{#if lang === 'en'}
			Faced with a technological race that accelerates every day, <strong
				>collective action is our greatest strength</strong
			>. Every voice, every hour of volunteering, every membership strengthens our ability to
			influence public debate and regain control. Whether you have 10 minutes a week or several
			hours to dedicate to us, there is a place for you at Pause AI.
		{:else}
			Face à une course technologique qui s’accélère chaque jour, <strong
				>l’action collective est notre plus grande force</strong
			>. Chaque voix, chaque heure de bénévolat, chaque adhésion renforce notre capacité à
			influencer le débat public et à reprendre le contrôle. Que vous ayez 10 minutes par semaine ou
			plusieurs heures à nous consacrer, il existe une place pour vous chez Pause IA.
		{/if}
	</svelte:fragment>

	{#if lang === 'en'}
		<section class="engagement-options">
			<div class="engagement-card">
				<h2 class="title-with-icon">
					<span class="icon-and-text">
						<UserCheck size="1em" />
						<span class="title-text">Become a Member</span>
					</span>
					<Badge>Official support</Badge>
				</h2>
				<p>
					Officially support our mission and bylaws. As a member, you strengthen our collective
					weight and participate in the life of the association. It’s the strong signal of your
					commitment.
				</p>
				<Button
					href="https://www.helloasso.com/associations/pause-ia/adhesions/formulaire-d-adhesion-a-pause-ia"
					>Join the association</Button
				>
				<small class="engagement-note"
					>66% of the membership fee is tax-deductible for French taxpayers.</small
				>
			</div>

			<div class="engagement-card">
				<h2 class="title-with-icon">
					<span class="icon-and-text">
						<Users size="1em" />
						<span class="title-text">Join the Community</span>
					</span>
					<Badge variant="neutral">The heart of action</Badge>
				</h2>
				<p>
					Join our Discord community to exchange, stay informed and, if you wish, take action.
					<b>This is the single entry point to become a volunteer</b>, whatever time you can
					dedicate.
				</p>
				<Button href="https://discord.gg/vyXGd7AeGc">Join the community</Button>
				<small class="engagement-note">To exchange or become a volunteer.</small>
			</div>
		</section>

		<section class="difference">
			<h2>What is the difference between a member and a volunteer?</h2>
			<p>
				A <strong>member</strong> formally supports the association through a membership fee and
				participates in its governance (AGM). A <strong>volunteer</strong> gives their time to carry out
				our missions. You can be one, the other, or both!
			</p>
		</section>

		<!-- Deux engagements plus légers que l’adhésion et le bénévolat : cartes
		     discrètes, après la question membre/bénévole, pour que la hiérarchie
		     se voie sans l’écrire. -->
		<section class="options-secondaires">
			<h2>Two other ways to get involved</h2>
			<div class="secondaires-grille">
				<div class="carte-secondaire">
					<h3><Zap size="1em" /> Pause Action</h3>
					<p>
						Little time but a strong desire to act? Join our WhatsApp group: a few clicks, a
						concrete action, often in under ten minutes.
					</p>
					<Button alt href="https://chat.whatsapp.com/LThhghXc0Hk3sTwQMyy1wU">
						Join Pause Action
					</Button>
				</div>
				<div class="carte-secondaire">
					<h3><MapPin size="1em" /> Local groups</h3>
					<p>
						Act near you: meet other volunteers in your city for street actions, talks and stands.
					</p>
					<Button alt href="/{lang}/groupes-locaux">See local groups</Button>
				</div>
			</div>
		</section>

		<section class="faq-section">
			<UnderlinedTitle>Frequently asked questions</UnderlinedTitle>

			<Accordion id="faq-skills" open={false}>
				<svelte:fragment slot="head">I have no particular skills, can I still help?</svelte:fragment
				>
				<svelte:fragment slot="details">
					<p>
						Absolutely. Our Tier 0 and Tier 1 actions are designed to be accessible to everyone. We
						provide guides and coaching. Your motivation is your best skill.
					</p>
				</svelte:fragment>
			</Accordion>
		</section>
	{:else}
		<!-- L’ordre dit la hiérarchie : le formulaire bénévole d’abord, puisque
		     c’est ce que la page est venue chercher, puis les deux autres façons
		     de soutenir, puis ce qui les départage. Les cartes ouvraient la page,
		     si bien qu’on tombait sur une demande de cotisation avant d’avoir vu
		     comment devenir bénévole. Le formulaire porte l’ancre #inscription :
		     les bulles de la carte de /groupes-locaux y mènent, ville
		     présélectionnée. -->
		<p class="explication">
			Chaque bénévole donne le temps qu’il peut, de quelques minutes à quelques heures par semaine.
		</p>

		<OnboardingForm titre="Vos coordonnées" {lang} />

		<!-- Le formulaire demande un nom, une adresse et une ville. Qui veut
		     seulement voir à quoi ressemble l’association n’a plus de porte :
		     ce lien est la marche la plus basse de la page, il reste. -->
		<p class="discord-direct">
			<a href="https://discord.gg/vyXGd7AeGc">
				<Discord />
				Rejoindre le Discord directement
			</a>
		</p>

		<section class="engagement-options" aria-labelledby="autres-soutiens">
			<h2 class="titre-groupe" id="autres-soutiens">Autres façons de soutenir</h2>
			<div class="engagement-card">
				<h2 class="title-with-icon">
					<span class="icon-and-text">
						<UserCheck size="1em" />
						<span class="title-text">Devenir Membre</span>
					</span>
					<Badge>Soutien officiel</Badge>
				</h2>
				<p>
					Soutenez officiellement notre mission et nos statuts. En tant que membre, vous renforcez
					notre poids collectif et participez à la vie de l’association.
				</p>
				<Button
					href="https://www.helloasso.com/associations/pause-ia/adhesions/formulaire-d-adhesion-a-pause-ia"
					>Adhérer à l’association</Button
				>
				<small class="engagement-note">Prix libre, déductible d’impôts à 66&nbsp;%</small>
			</div>

			<div class="engagement-card">
				<h2 class="title-with-icon">
					<span class="icon-and-text">
						<Zap size="1em" />
						<span class="title-text">Pause Action</span>
					</span>
					<Badge variant="neutral">En dix minutes</Badge>
				</h2>
				<p>
					Peu de temps mais l’envie d’agir ? Rejoignez notre groupe WhatsApp : quelques clics, une
					action concrète, souvent en moins de dix minutes.
				</p>
				<Button href="https://chat.whatsapp.com/LThhghXc0Hk3sTwQMyy1wU">
					Rejoindre Pause Action
				</Button>
			</div>
		</section>

		<!-- Ce texte départageait membre et bénévole au fond d’un accordéon, tout
		     en bas de page. Il répond à la question que posent les deux
		     cartes ci-dessus : il les suit, et il est déplié. -->
		<section class="difference">
			<h2>Quelle est la différence entre un membre et un bénévole ?</h2>
			<p>
				Un <strong>membre</strong> soutient formellement l’association via une cotisation. Un
				<strong>bénévole</strong> donne de son temps. Vous pouvez être l’un, l’autre, ou les deux !
			</p>
		</section>

		<section class="autres">
			<h2>Autres manières d’agir</h2>
			<Button alt href="/{lang}/agir">{t.nav.toutes_facons_agir}&nbsp;&rarr;</Button>
		</section>
	{/if}
</Page>

<style>
	/* L'en-tête (étiquette, titre, chapô) était recopié à la main ici. Il
	   vient maintenant de PageHero : une seule définition du modèle, au lieu
	   d'une copie par page qui finit par diverger. */

	.titre-groupe {
		grid-column: 1 / -1;
		margin: 0;
	}

	.engagement-options {
		display: grid;
		gap: 1.5rem;
		margin-bottom: 3rem;
	}

	@media (min-width: 768px) {
		.engagement-options {
			grid-template-columns: 1fr 1fr;
			gap: 2rem;
		}
	}

	.engagement-card {
		background: var(--bg);
		border-radius: var(--radius-md);
		padding: 2rem;
		box-shadow: var(--shadow-raised);
		border: 2px solid transparent;
		transition: all 0.3s ease-out;
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	/* « Autres façons de soutenir » : la note sous le bouton « Adhérer »
	   décalait les deux boutons. Les cartes partagent les rangées de la
	   grille (titre, texte, bouton, note) : les boutons sont sur la même ligne,
	   en bas de leur rangée. Une seule colonne sur mobile : rien ne change. */
	.engagement-options[aria-labelledby='autres-soutiens'] .engagement-card {
		display: grid;
		grid-row: span 4;
		grid-template-rows: subgrid;
		row-gap: 0;
	}

	.engagement-options[aria-labelledby='autres-soutiens'] .engagement-card :global(a) {
		margin-top: auto;
	}

	.engagement-card:hover {
		border-color: var(--brand);
		transform: translateY(-2px);
	}

	.engagement-card h2 {
		font-size: var(--pas-titre-carte);
		margin-top: 0;
		margin-bottom: 1rem;
		color: var(--text);
	}

	.title-with-icon {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
	}

	.icon-and-text {
		display: inline-flex;
		align-items: center;
		gap: 0.5em;
	}

	.icon-and-text :global(svg) {
		display: inline-block;
		line-height: 1;
	}

	.engagement-card p {
		color: var(--text-secondary);
		margin-bottom: 1.5rem;
		flex-grow: 1;
	}

	.engagement-card :global(a) {
		width: 100% !important;
		min-width: 100% !important;
		max-width: 100% !important;
	}

	/* Les pastilles viennent du composant Badge ; seul l'alignement
	   dans la carte reste local. */
	.engagement-card :global(.ui-badge) {
		align-self: flex-start;
	}

	.engagement-note {
		display: flex;
		align-items: center;
		gap: 0.4em;
		margin-top: 1rem;
		color: var(--text-secondary);
		font-size: 0.9rem;
		text-align: left;
	}

	/* Volontairement plus sobre que .engagement-card : pas d'ombre portée, fond
	   discret, titres en h3. L'ancien encadré orange de Pause Action attirait
	   plus l'œil que l'adhésion et le bénévolat, qui sont l'essentiel. */
	.options-secondaires {
		margin: 2rem 0 3rem;
	}

	.options-secondaires > h2 {
		margin-bottom: 1.1rem;
		font-size: var(--pas-titre-carte-compact);
	}

	.secondaires-grille {
		display: grid;
		gap: 1rem;
	}

	/* Filet orange en tête, comme les cartes de la page Newsletters : deux
	   rectangles blancs à liseré gris ne disaient rien, alors que ce sont
	   deux vraies façons de s'engager. */
	.carte-secondaire {
		display: flex;
		flex-direction: column;
		padding: 1.4rem 1.35rem;
		border: 1px solid var(--border);
		border-top: 3px solid var(--brand);
		border-radius: var(--radius-md);
		background: var(--bg-card);
	}

	.carte-secondaire h3 {
		display: flex;
		align-items: center;
		gap: 0.45em;
		margin: 0 0 0.6rem;
		font-size: var(--pas-titre-carte);
		line-height: 1.25;
		letter-spacing: -0.015em;
	}

	/* Le pictogramme n'est pas du texte : l'orange de marque plein. */
	.carte-secondaire h3 :global(svg) {
		color: var(--brand);
	}

	.carte-secondaire p {
		flex: 1;
		margin: 0 0 1.1rem;
		color: var(--text-2);
		font-size: 1rem;
		line-height: 1.6;
	}

	.carte-secondaire :global(a) {
		align-self: flex-start;
		width: auto !important;
		min-width: auto !important;
	}

	@media (min-width: 768px) {
		.secondaires-grille {
			grid-template-columns: 1fr 1fr;
		}
	}

	.faq-section {
		margin-top: 3rem;
	}

	.explication {
		margin: 0 0 1.5rem;
		max-inline-size: var(--width-text);
		line-height: 1.7;
	}

	.autres {
		padding-top: 2rem;
		border-top: 1px solid var(--border);
	}

	.autres h2 {
		margin: 0 0 1rem;
		font-size: var(--pas-titre-carte-compact);
	}

	/* Lien Discord sous le formulaire : une ligne de texte, pas une carte. Il
	   doit rester disponible sans concurrencer le formulaire, qui est l'action
	   principale de la page. */
	.discord-direct {
		margin: 1.25rem 0 0;
	}

	.discord-direct a {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--accent);
	}

	/* Le logo est servi en SVG sans dimension : sans cette règle il prend la
	   largeur du conteneur. */
	.discord-direct a :global(svg) {
		width: 1.15em;
		height: 1.15em;
		fill: currentColor;
	}

	.difference {
		margin: 2rem 0;
	}

	.difference h2 {
		margin: 0 0 0.75rem;
		font-size: var(--pas-titre-bloc);
	}

	.difference p {
		margin: 0;
		max-inline-size: var(--width-text);
		line-height: 1.7;
	}

	@media (max-width: 480px) {
	}
</style>
