<script lang="ts">
	/** Tutoriel vidéo muet en boucle (pas de son : l'aria-label décrit ce qu'il montre). */
	export let src: string
	export let label: string
</script>

<video
	class="tuto"
	{src}
	autoplay
	muted
	loop
	playsinline
	preload="auto"
	width="1920"
	height="1080"
	aria-label={label}
></video>

<style>
	.tuto {
		display: block;
		inline-size: 100%;
		height: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--bg-subtle);
	}
</style>
