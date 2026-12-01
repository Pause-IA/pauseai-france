<script lang="ts">
	import { ArrowLeft, Download } from 'lucide-svelte'
	import Visionneuse from '$components/Visionneuse.svelte'
	import PostMeta from '$components/PostMeta.svelte'
	import { Card, Page } from '$components/ui'
	import { getT } from '$lib/i18n'
	import type { PageData } from './$types'

	export let data: PageData & {
		actions: {
			id: string
			title: string
			city: string
			date: string
			images: string[]
		}[]
	}

	$: lang = data.lang
	$: t = getT(lang)
	$: isEn = lang === 'en'
	$: prefix = `/${lang}`

	// Vignette servie par le CDN d'images de Netlify : les photos font 2000 px
	// de large, inutile de les envoyer entières pour une case de 200.
	function vignette(url: string): string {
		if (!url) return url
		if (import.meta.env.DEV && !/^https?:\/\//.test(url)) return url
		return `/.netlify/images?url=${encodeURIComponent(url)}&w=400&q=72&fit=cover`
	}

	function quand(d: string): string {
		if (!d) return ''
		const date = new Date(d)
		// Une date mal saisie dans Notion afficherait « Invalid Date » à côté du
		// titre de l'action : mieux vaut ne rien afficher.
		if (Number.isNaN(date.getTime())) return ''
		return date.toLocaleDateString(isEn ? 'en-GB' : 'fr-FR', {
			month: 'long',
			year: 'numeric'
		})
	}

	// Toutes les photos de la page à la suite : la visionneuse fait défiler
	// l'ensemble, et non la seule action sur laquelle on a cliqué. Un
	// journaliste parcourt la photothèque, il ne reste pas dans un dossier.
	$: toutes = data.actions.flatMap((a) => a.images)
	let visionneuse: Visionneuse

	const logos = [
		{ base: 'pause-ia-logo-couleur', cle: 'kit_usage_couleur', sombre: false },
		{ base: 'pause-ia-logo-fond-sombre', cle: 'kit_usage_sombre', sombre: true },
		{ base: 'pause-ia-symbole', cle: 'kit_usage_symbole', sombre: false }
	] as const
</script>

<PostMeta title={t.presse.ressources_title} description={t.presse.ressources_meta} />

<Page title={t.presse.ressources_title}>
	<p class="retour">
		<a href="{prefix}/presse"><ArrowLeft size="0.95em" />{t.presse.back_to_press}</a>
	</p>

	<p class="chapo">{t.presse.ressources_lede}</p>

	<section aria-labelledby="titre-logos">
		<Card>
			<h2 id="titre-logos">{t.presse.kit_title}</h2>
			<p class="note">{t.presse.kit_note}</p>
			<ul class="logos">
				{#each logos as l (l.base)}
					<li>
						<div class="apercu" class:sombre={l.sombre}>
							<img src="/presse/logos/{l.base}-600.png" alt="Pause IA" loading="lazy" />
						</div>
						<p class="usage">{t.presse[l.cle]}</p>
						<p class="liens">
							<a href="/presse/logos/{l.base}.png" download>{t.presse.kit_full}</a>
							<a href="/presse/logos/{l.base}-600.png" download>{t.presse.kit_small}</a>
						</p>
					</li>
				{/each}
			</ul>
			<p class="note regles">{t.presse.kit_rules}</p>
		</Card>
	</section>

	<section aria-labelledby="titre-photos">
		<Card>
			<h2 id="titre-photos">{t.presse.photos_title}</h2>
			<p class="note">{t.presse.photos_note}</p>
			{#if data.actions.length === 0}
				<p class="note">{t.presse.photos_empty}</p>
			{:else}
				{#each data.actions as a (a.id)}
					<h3 class="action">
						{a.title}<span class="action-meta"
							>{[a.city, quand(a.date)].filter(Boolean).join(' · ')}</span
						>
					</h3>
					<ul class="photos">
						{#each a.images as src (src)}
							<li>
								<button
									type="button"
									class="agrandir"
									on:click={() => visionneuse.ouvrir(toutes, toutes.indexOf(src), a.title)}
									aria-label="{t.presse.photos_zoom} : {a.title}"
								>
									<img
										src={vignette(src)}
										alt="{a.title}{a.city ? ` (${a.city})` : ''}"
										loading="lazy"
										decoding="async"
									/>
								</button>
								<a
									class="telecharger"
									href={src}
									download
									aria-label="{t.presse.photos_download} : {a.title}"
								>
									<Download size="1rem" />
								</a>
							</li>
						{/each}
					</ul>
				{/each}
			{/if}
			<p class="note regles">{t.presse.photos_rules}</p>
		</Card>
	</section>
</Page>

<Visionneuse bind:this={visionneuse} {isEn} />

<style>
	.retour {
		margin: 0 0 1.25rem;
		font-size: 0.9rem;
		font-weight: 700;
	}

	.retour a {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--accent);
	}

	.retour a:hover {
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 0.09em;
		text-underline-offset: 0.18em;
	}

	.chapo {
		max-width: var(--width-texte, 42rem);
		margin: 0 0 2rem;
		color: var(--text-2);
	}

	section + section {
		margin-top: 2rem;
	}

	.note {
		margin: 0 0 1.1rem;
		color: var(--text-2);
	}

	.regles {
		margin: 1.1rem 0 0;
		font-size: 0.9rem;
	}

	.logos {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.apercu {
		display: flex;
		height: 4.5rem;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--fond-logo);
	}

	.apercu.sombre {
		border-color: var(--surface-sombre);
		background: var(--surface-sombre);
	}

	.apercu img {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
	}

	.usage {
		margin: 0.5rem 0 0.15rem;
		font-size: 0.82rem;
		color: var(--text-2);
	}

	.liens {
		display: flex;
		gap: 0.75rem;
		margin: 0;
		font-size: 0.82rem;
		font-weight: 700;
	}

	.liens a,
	.photos a {
		color: var(--accent);
	}

	.liens a {
		text-decoration: underline;
		text-decoration-color: var(--brand);
		text-decoration-thickness: 0.09em;
		text-underline-offset: 0.18em;
	}

	.action {
		margin: 1.75rem 0 0.6rem;
		font-size: var(--pas-titre-carte-compact);
	}

	.action-meta {
		margin-left: 0.6rem;
		font-size: 0.85rem;
		font-weight: 400;
		color: var(--text-2);
	}

	.photos {
		display: grid;
		gap: 0.5rem;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.photos li {
		position: relative;
	}

	.agrandir {
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}

	.photos img {
		display: block;
		width: 100%;
		height: 6rem;
		border-radius: var(--radius-sm);
		object-fit: cover;
	}

	/* Bouton de téléchargement posé sur la vignette : la pastille sombre le
	   tient lisible aussi bien sur un ciel clair que sur une foule. */
	.telecharger {
		position: absolute;
		right: 0.3rem;
		bottom: 0.3rem;
		display: flex;
		width: 1.85rem;
		height: 1.85rem;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: rgba(var(--surface-sombre-rgb), 0.78);
		color: var(--on-dark);
	}

	.telecharger:hover {
		background: var(--brand);
		color: var(--surface-sombre);
	}

	.telecharger:focus-visible {
		outline: 2px solid var(--on-dark);
		outline-offset: 2px;
	}
</style>
