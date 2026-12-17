<script lang="ts">
	/**
	 * Sélecteur de ville du formulaire d’arrivée.
	 *
	 * À l’ouverture, il montre d’abord les groupes locaux (actifs, puis en
	 * création) : un clic suffit. Si la ville n’y est pas, la saisie interroge
	 * l’API Géo de l’État (geo.api.gouv.fr, publique et sans clé) avec un délai
	 * anti-rebond. Si l’API ne répond pas, la saisie libre est gardée telle
	 * quelle : personne ne reste bloqué par un service tiers.
	 */
	import { createEventDispatcher, onDestroy } from 'svelte'
	import {
		chercherCommunes,
		groupeDe,
		groupesFiltres,
		normaliser,
		procheDeCommune,
		villeDeCommune,
		villeDepuisSaisie,
		type Commune,
		type VilleChoisie
	} from '$lib/onboarding/parcours'

	export let value: VilleChoisie | null = null
	export let id = 'ob-ville'
	export let invalid = false
	export let describedby: string | undefined = undefined

	const dispatch = createEventDispatcher<{ change: VilleChoisie | null }>()

	// Remplie par la ligne réactive ci-dessous quand une valeur est fournie.
	let saisie = ''
	let ouvert = false
	let actif = -1
	let communes: Commune[] = []
	let recherche: 'repos' | 'encours' | 'panne' = 'repos'
	let minuteur: ReturnType<typeof setTimeout> | undefined
	let controleur: AbortController | undefined
	let racine: HTMLDivElement

	// Une valeur posée de l’extérieur (bulle de la carte, ?ville=) remplace la
	// saisie. Seul `value` doit déclencher cette ligne : si `saisie` en était
	// une dépendance, chaque frappe la relancerait avant `surSaisie`, contre
	// une `value` en retard d’une frappe, et la saisie serait réécrite.
	$: synchroniser(value)
	function synchroniser(v: VilleChoisie | null) {
		if (v && normaliser(v.nom) !== normaliser(saisie)) saisie = v.nom
	}

	$: groupes = groupesFiltres(saisie)
	// Une commune homonyme d’un groupe n’apparaît qu’une fois : sous le groupe.
	$: autres = autresDe(communes)
	function autresDe(cs: Commune[]) {
		return cs.filter((c) => !groupeDe(c.nom))
	}
	// Saisie libre proposée en dernier quand aucune suggestion ne porte
	// exactement ce nom : une ville sans groupe ni réponse de l’API reste choisissable.
	$: libre =
		saisie.trim() &&
		![...groupes.map((g) => g.name), ...autres.map((c) => c.nom)].some(
			(n) => normaliser(n) === normaliser(saisie)
		)
			? saisie.trim()
			: ''
	$: options = [
		...groupes.map((g) => ({ type: 'groupe' as const, g })),
		...autres.map((c) => ({ type: 'commune' as const, c })),
		...(libre ? [{ type: 'libre' as const, nom: libre }] : [])
	]

	function choisir(v: VilleChoisie) {
		value = v
		saisie = v.nom
		ouvert = false
		actif = -1
		dispatch('change', v)
	}

	function surSaisie() {
		ouvert = true
		actif = -1
		// La saisie libre reste valable tant que rien n’est choisi dans la liste.
		value = villeDepuisSaisie(saisie)
		dispatch('change', value)

		clearTimeout(minuteur)
		controleur?.abort()
		if (saisie.trim().length < 2) {
			communes = []
			recherche = 'repos'
			return
		}
		recherche = 'encours'
		minuteur = setTimeout(() => {
			void chercher(saisie.trim())
		}, 300)
	}

	async function chercher(nom: string) {
		controleur = new AbortController()
		try {
			communes = await chercherCommunes(nom, controleur.signal)
			recherche = 'repos'
			// Saisie tapée en entier sans clic dans la liste : la commune du même
			// nom (la plus peuplée) la remplace, pour la rattacher au groupe voisin.
			const meme = autresDe(communes).find((c) => normaliser(c.nom) === normaliser(saisie))
			if (meme && value && !value.groupe && normaliser(value.nom) === normaliser(meme.nom)) {
				value = villeDeCommune(meme)
				dispatch('change', value)
			}
		} catch (e) {
			if ((e as Error).name === 'AbortError') return
			communes = []
			recherche = 'panne'
		}
	}

	function clavier(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') {
			e.preventDefault()
			ouvert = true
			actif = Math.min(actif + 1, options.length - 1)
		} else if (e.key === 'ArrowUp') {
			e.preventDefault()
			actif = Math.max(actif - 1, 0)
		} else if (e.key === 'Enter' && ouvert && actif >= 0) {
			e.preventDefault()
			const o = options[actif]
			if (o.type === 'groupe') choisir({ nom: o.g.name, groupe: o.g })
			else if (o.type === 'commune') choisir(villeDeCommune(o.c))
			else choisir({ nom: o.nom })
		} else if (e.key === 'Escape') {
			ouvert = false
		}
	}

	function sortie(e: FocusEvent) {
		if (!racine.contains(e.relatedTarget as Node | null)) ouvert = false
	}

	onDestroy(() => {
		clearTimeout(minuteur)
		controleur?.abort()
	})
</script>

<div class="ville" bind:this={racine} on:focusout={sortie}>
	<input
		{id}
		type="text"
		role="combobox"
		aria-expanded={ouvert}
		aria-controls="{id}-liste"
		aria-autocomplete="list"
		aria-activedescendant={actif >= 0 ? `${id}-opt-${actif}` : undefined}
		aria-invalid={invalid}
		aria-describedby={describedby}
		autocomplete="off"
		placeholder="Choisissez ou tapez votre ville"
		maxlength="80"
		bind:value={saisie}
		on:input={surSaisie}
		on:focus={() => (ouvert = true)}
		on:click={() => (ouvert = true)}
		on:keydown={clavier}
	/>

	{#if ouvert}
		<ul id="{id}-liste" class="liste" role="listbox" aria-label="Villes proposées">
			{#if groupes.length}
				<li class="rubrique" role="presentation">Nos groupes locaux</li>
				{#each groupes as g, i (g.name)}
					<li
						id="{id}-opt-{i}"
						role="option"
						aria-selected={actif === i}
						class="option"
						class:actif={actif === i}
						on:mousedown|preventDefault={() => {
							choisir({ nom: g.name, groupe: g })
						}}
					>
						<span class="point" class:forming={g.forming} aria-hidden="true"></span>
						<span class="nom">{g.name}</span>
						<span class="statut" class:forming={g.forming}>
							{g.forming ? 'en création' : 'groupe actif'}
						</span>
					</li>
				{/each}
			{/if}

			{#if autres.length}
				<li class="rubrique" role="presentation">Autres communes</li>
				{#each autres as c, j (c.nom + c.codeDepartement)}
					{@const i = groupes.length + j}
					{@const proche = procheDeCommune(c)}
					<li
						id="{id}-opt-{i}"
						role="option"
						aria-selected={actif === i}
						class="option"
						class:actif={actif === i}
						on:mousedown|preventDefault={() => {
							choisir(villeDeCommune(c))
						}}
					>
						<span class="point vide" aria-hidden="true"></span>
						<span class="nom">{c.nom}</span>
						<span class="statut">
							{c.codesPostaux[0] ?? c.codeDepartement} ·
							<span class="sans-groupe">
								{proche
									? `groupe à ${proche.km} km (${proche.groupe.name})`
									: 'pas encore de groupe ici'}
							</span>
						</span>
					</li>
				{/each}
			{/if}

			{#if recherche === 'encours'}
				<li class="etat" role="presentation">Recherche des communes…</li>
			{:else if recherche === 'panne'}
				<li class="etat" role="presentation">Recherche des communes indisponible.</li>
			{:else if !groupes.length && !autres.length && saisie.trim().length >= 2}
				<li class="etat" role="presentation">Aucune commune trouvée.</li>
			{/if}

			{#if libre}
				{@const i = options.length - 1}
				<li
					id="{id}-opt-{i}"
					role="option"
					aria-selected={actif === i}
					class="option"
					class:actif={actif === i}
					on:mousedown|preventDefault={() => {
						choisir({ nom: libre })
					}}
				>
					<span class="point vide" aria-hidden="true"></span>
					<span class="nom">Utiliser « {libre} »</span>
					<span class="statut"><span class="sans-groupe">pas encore de groupe ici</span></span>
				</li>
			{/if}
		</ul>
	{/if}
</div>

<style>
	.ville {
		position: relative;
	}

	input {
		box-sizing: border-box;
		inline-size: 100%;
	}

	.liste {
		position: absolute;
		inset-inline: 0;
		inset-block-start: calc(100% + 0.25rem);
		z-index: 20;
		max-block-size: 18rem;
		overflow-y: auto;
		margin: 0;
		padding: 0.35rem 0;
		list-style: none;
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		box-shadow: var(--shadow-raised);
	}

	.rubrique {
		padding: 0.45rem 0.8rem 0.25rem;
		color: var(--text-2);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	/* Le statut passe sous le nom quand la ligne est trop courte, plutôt que
	   de couper un nom de commune sur trois lignes. */
	.option {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem 0.55rem;
		padding: 0.45rem 0.8rem;
		cursor: pointer;
		font-size: 0.95rem;
	}

	.option:hover,
	.option.actif {
		background: var(--bg-subtle);
	}

	.nom {
		flex: 1 1 auto;
		color: var(--text);
	}

	/* Même codage que la liste des villes de /groupes-locaux : point plein
	   orange pour un groupe actif, cerclé pour un groupe en création. */
	.point {
		flex: none;
		inline-size: 0.6rem;
		block-size: 0.6rem;
		border-radius: 50%;
		background: var(--brand);
		border: 2px solid var(--brand);
		box-sizing: border-box;
	}

	.point.forming {
		background: transparent;
	}

	.point.vide {
		background: transparent;
		border-color: var(--border);
	}

	.statut {
		margin-inline-start: auto;
		color: var(--text-2);
		font-size: 0.8rem;
		white-space: nowrap;
	}

	/* Lisible comme le nom de la ville (même couleur, même taille), sans
	   gras : l’information compte, mais elle ne doit pas crier. */
	.sans-groupe {
		color: var(--text);
		font-size: 0.95rem;
	}

	.statut.forming {
		font-style: italic;
	}

	.etat {
		padding: 0.5rem 0.8rem;
		color: var(--text-2);
		font-size: 0.85rem;
	}
</style>
