<script lang="ts">
	/** Lien vers l’adhésion, affiché sous chaque formulaire bénévole (OnboardingForm). */
	import { ADHESION } from '$lib/onboarding/parcours'
</script>

<p class="lien-membre">
	Vous préférez soutenir l’association financièrement ?
	<a href={ADHESION}>Devenir membre&nbsp;&rarr;</a>
	<span>66&nbsp;% de la cotisation est déductible de vos impôts.</span>
</p>

<style>
	.lien-membre {
		margin: 0 0 2.5rem;
		line-height: 1.7;
	}

	.lien-membre a {
		font-weight: 600;
		white-space: nowrap;
	}

	.lien-membre span {
		display: block;
		color: var(--text-2);
		font-size: 0.9rem;
	}
</style>
