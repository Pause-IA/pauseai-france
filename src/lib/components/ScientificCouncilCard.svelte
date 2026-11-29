<script lang="ts">
	export let name: string
	export let job: string
	export let image: string | null = null
</script>

<article class="scientist-card">
	<div class="scientist-image">
		{#if image}
			<img src={image} alt={name} loading="lazy" width="208" height="208" />
		{:else}
			<div class="placeholder">
				<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
					<path
						d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
					/>
				</svg>
			</div>
		{/if}
	</div>
	<div class="scientist-info">
		<h3>{name}</h3>
		<p class="job">{job}</p>
	</div>
</article>

<style>
	.scientist-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		width: 13rem;
	}

	.scientist-image {
		width: 10rem;
		height: 10rem;
		transition: transform 0.2s ease;
	}

	.scientist-card:hover .scientist-image {
		transform: scale(1.05);
	}

	.scientist-image img {
		width: 100%;
		height: 100%;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: var(--shadow-raised);
		border: 3px solid var(--brand);
	}

	.placeholder {
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: var(--bg-secondary);
		display: flex;
		align-items: center;
		justify-content: center;
		border: 3px solid var(--border);
	}

	.placeholder svg {
		width: 40%;
		height: 40%;
		color: var(--text-secondary);
	}

	.scientist-info {
		max-width: 13rem;
		text-align: center;
	}

	h3 {
		margin: 0;
		font-weight: 700;
		font-size: var(--pas-titre-carte-compact);
	}

	.job {
		margin: 0.2rem 0 0 0;
		font-weight: 400;
		font-size: 0.9rem;
		color: var(--text-secondary);
		line-height: 1.3;
	}
</style>
