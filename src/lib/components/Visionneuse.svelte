<script lang="ts">
	import { ChevronLeft, ChevronRight, X } from 'lucide-svelte'

	// Visionneuse plein écran, partagée par les pages qui montrent des photos
	// d'action. <dialog> natif plutôt qu'une bibliothèque : le navigateur donne
	// le calque supérieur, le fond modal, le piège de focus et la fermeture par
	// Échap, soit tout ce qu'une visionneuse doit faire et qu'on rate souvent à
	// la main.
	//
	// La page appelle `ouvrir(images, i, titre)`. Les vignettes font 400 px et
	// ne montrent ni une banderole ni le monde présent ; le fichier versionné en
	// fait 2000 et n'est demandé qu'au clic, donc la page ne s'alourdit pas.
	export let isEn = false

	let dialogue: HTMLDialogElement | undefined
	let etat: { images: string[]; i: number; titre: string } | null = null

	export function ouvrir(images: string[], i: number, titre: string) {
		if (!images.length) return
		etat = { images, i, titre }
	}
	$: if (dialogue && etat && !dialogue.open) dialogue.showModal()

	function fermer() {
		etat = null
		dialogue?.close()
	}
	function pas(dir: number) {
		if (!etat) return
		const n = etat.images.length
		etat = { ...etat, i: (etat.i + dir + n) % n }
	}
	function clavier(ev: KeyboardEvent) {
		if (!etat || etat.images.length < 2) return
		if (ev.key === 'ArrowLeft') pas(-1)
		if (ev.key === 'ArrowRight') pas(1)
	}

	// Le CDN d'images de Netlify sert la version redimensionnée ; en cas
	// d'échec, `data-raw` ramène le fichier d'origine.
	function grande(url: string): string {
		if (!url) return url
		if (import.meta.env.DEV && !/^https?:\/\//.test(url)) return url
		return `/.netlify/images?url=${encodeURIComponent(url)}&w=2000&q=72`
	}
	function repli(ev: Event) {
		const img = ev.currentTarget as HTMLImageElement
		if (img.dataset.raw && img.src !== img.dataset.raw) img.src = img.dataset.raw
	}
</script>

<!-- Hors du flux de la page : un <dialog> modal vit dans le calque supérieur
     du navigateur. -->
<dialog
	class="visionneuse"
	bind:this={dialogue}
	on:close={() => (etat = null)}
	on:keydown={clavier}
	on:click={(ev) => {
		if (ev.target === dialogue) fermer()
	}}
>
	{#if etat}
		<img
			src={grande(etat.images[etat.i])}
			data-raw={etat.images[etat.i]}
			on:error={repli}
			alt={etat.images.length > 1
				? `${etat.titre} (${etat.i + 1}/${etat.images.length})`
				: etat.titre}
		/>
		<button class="v-fermer" on:click={fermer} aria-label={isEn ? 'Close' : 'Fermer'}>
			<X size="1.4em" />
		</button>
		{#if etat.images.length > 1}
			<button
				class="v-nav prev"
				on:click={() => pas(-1)}
				aria-label={isEn ? 'Previous photo' : 'Photo précédente'}
			>
				<ChevronLeft size="1.6em" />
			</button>
			<button
				class="v-nav next"
				on:click={() => pas(1)}
				aria-label={isEn ? 'Next photo' : 'Photo suivante'}
			>
				<ChevronRight size="1.6em" />
			</button>
			<span class="v-compteur">{etat.i + 1}/{etat.images.length}</span>
		{/if}
	{/if}
</dialog>

<style>
	/* Le <dialog> occupe tout l'écran et centre la photo lui-même : à la taille
	   de son contenu, il était calé par le navigateur et une photo très large
	   ou très haute se retrouvait décentrée. Le fond vide ferme la visionneuse,
	   ce qui donne au passage une cible de fermeture bien plus grande. */
	.visionneuse {
		position: fixed;
		inset: 0;
		width: 100vw;
		max-width: 100vw;
		height: 100dvh;
		max-height: 100dvh;
		padding: 0;
		overflow: visible;
		border: 0;
		background: none;
	}

	.visionneuse[open] {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.visionneuse::backdrop {
		background: rgba(var(--ink-rgb), 0.92);
	}

	.visionneuse img {
		display: block;
		width: auto;
		max-width: 96vw;
		height: auto;
		max-height: 94dvh;
		border-radius: var(--radius-md);
	}

	.v-fermer,
	.v-nav {
		position: absolute;
		display: grid;
		width: 2.75rem;
		height: 2.75rem;
		border: 0;
		border-radius: var(--radius-pill);
		background: rgba(var(--ink-rgb), 0.55);
		color: var(--on-dark);
		cursor: pointer;
		place-items: center;
	}

	.v-fermer:hover,
	.v-nav:hover {
		background: rgba(var(--ink-rgb), 0.8);
	}

	.v-fermer {
		top: 0.6rem;
		right: 0.6rem;
	}

	.v-nav.prev {
		top: 50%;
		left: 0.6rem;
		transform: translateY(-50%);
	}

	.v-nav.next {
		top: 50%;
		right: 0.6rem;
		transform: translateY(-50%);
	}

	.v-compteur {
		position: absolute;
		bottom: 0.7rem;
		left: 50%;
		padding: 0.15rem 0.6rem;
		transform: translateX(-50%);
		border-radius: var(--radius-pill);
		background: rgba(var(--ink-rgb), 0.6);
		color: var(--on-dark);
		font-size: 0.8rem;
	}
</style>
