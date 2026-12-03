<script lang="ts">
	/**
	 * Renvoi vers « Toutes les façons d'agir », en pied des pages du menu Agir
	 * et des pages qui expliquent le risque.
	 *
	 * Sur les pages Agir, chacune ne propose qu'une action : sans ce renvoi, on
	 * en ressort sans savoir qu'il en existe d'autres. Sur les pages qui
	 * expliquent, le besoin est l'inverse et plus fort encore : on vient de
	 * comprendre pourquoi c'est grave, et la page se terminait sans dire quoi
	 * faire de ce qu'on vient d'apprendre.
	 *
	 * Un seul composant plutôt qu'un bloc recopié sur chaque page : le bouton
	 * « léger » est la variante `alt` de Button, déjà dans la charte.
	 */
	import Button from '$components/Button.svelte'
	import { getT, type Lang } from '$lib/i18n'

	export let lang: Lang

	$: t = getT(lang)
	$: prefix = lang === 'en' ? '/en' : '/fr'
</script>

<p class="retour-agir">
	<Button alt href="{prefix}/agir">{t.nav.toutes_facons_agir} &rarr;</Button>
</p>

<style>
	.retour-agir {
		/* Ce bloc n'est pas du texte courant : sans cette ligne, la règle
		   globale qui plafonne les paragraphes à la mesure de lecture le
		   bornait à 704 px dans une page qui en fait 992, et le filet comme le
		   bouton se retrouvaient décalés vers la gauche. */
		max-inline-size: none;
		margin: 3rem 0 0;
		padding-top: 2rem;
		border-top: 1px solid var(--border);
		text-align: center;
	}
</style>
