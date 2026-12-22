<script lang="ts">
	/**
	 * Annulation d'un rendez-vous d'accueil, depuis le lien reçu par e-mail.
	 *
	 * Rien n'est annulé à l'ouverture de la page : les antivirus de messagerie
	 * ouvrent les liens des messages qu'ils inspectent, et un rendez-vous annulé
	 * par un scanner serait perdu sans que personne le sache. Il faut un clic.
	 */
	import { page } from '$app/stores'
	import { Page } from '$components/ui'
	import Button from '$components/Button.svelte'
	import PostMeta from '$components/PostMeta.svelte'
	import { ADRESSE_ACCUEIL, PAGE_RENDEZ_VOUS } from '$lib/onboarding/parcours'

	let etat: 'depart' | 'envoi' | 'fait' | 'erreur' = 'depart'
	$: jeton = $page.url.searchParams.get('t') ?? ''

	async function annuler() {
		if (etat === 'envoi') return
		etat = 'envoi'
		try {
			const r = await fetch('/api/rendez-vous/annuler', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ t: jeton })
			})
			etat = r.ok ? 'fait' : 'erreur'
		} catch {
			etat = 'erreur'
		}
	}
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<PostMeta
	title="Annuler votre rendez-vous"
	description="Annulez votre rendez-vous avec l’équipe d’accueil de Pause IA."
/>

<Page title="Annuler votre rendez-vous" eyebrow="Agir">
	{#if etat === 'fait'}
		<p role="status">
			C’est annulé. Le créneau est de nouveau proposé à quelqu’un d’autre, et les deux personnes
			concernées viennent d’être prévenues.
		</p>
		<p>
			<Button href={PAGE_RENDEZ_VOUS}>Prendre un autre rendez-vous</Button>
		</p>
	{:else if !jeton || etat === 'erreur'}
		<p role="alert">
			Ce lien n’est plus valable. Si votre rendez-vous tient toujours, écrivez à
			<a href="mailto:{ADRESSE_ACCUEIL}">{ADRESSE_ACCUEIL}</a> et l’équipe d’accueil s’en occupe.
		</p>
	{:else}
		<p>
			Vous vous apprêtez à annuler votre rendez-vous avec l’équipe d’accueil. Le créneau repartira
			aussitôt à quelqu’un d’autre.
		</p>
		<p>
			<Button on:click={annuler} disabled={etat === 'envoi'}>
				{etat === 'envoi' ? 'Annulation…' : 'Annuler ce rendez-vous'}
			</Button>
		</p>
	{/if}
</Page>
