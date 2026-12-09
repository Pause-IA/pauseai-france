<script lang="ts">
	import { jsonLdTag } from '$lib/jsonLd'
	import { onMount, onDestroy, tick } from 'svelte'
	import { afterNavigate, replaceState } from '$app/navigation'
	import { browser } from '$app/environment'
	import PostMeta from '$components/PostMeta.svelte'
	import { Page } from '$components/ui'
	import { url as siteUrl } from '$config'
	import {
		Lightbulb,
		AlertTriangle,
		FileText,
		Book,
		BookOpen,
		Mail,
		MoveUpRight,
		Search,
		X,
		ChevronDown,
		ListFilter
	} from 'lucide-svelte'
	import type { ComponentType } from 'svelte'
	import { getT } from '$lib/i18n'
	import type { PageData } from './$types'
	import {
		resources,
		localized,
		CATEGORY_ORDER,
		RESOURCES_LAST_UPDATED,
		MEDIA_TYPE_ORDER,
		type Category,
		type Lang,
		type Resource,
		type MediaType
	} from '$lib/data/resources'

	export let data: PageData
	$: lang = data.lang
	$: t = getT(lang).liens_utiles_page
	$: nav = getT(lang).nav

	$: title = t.meta_title
	$: description = t.meta_desc

	interface CategoryMeta {
		label: string
		icon: ComponentType
		intro: string
	}
	$: CATEGORIES = {
		'pause-ia': { label: t.cat_pause_ia, icon: BookOpen, intro: t.pause_ia_intro },
		livres: { label: t.cat_livres, icon: Book, intro: t.livres_intro },
		comprendre: { label: t.cat_comprendre, icon: Lightbulb, intro: t.comprendre_intro },
		risques: { label: t.cat_risques, icon: AlertTriangle, intro: t.risques_intro },
		declarations: { label: t.cat_declarations, icon: FileText, intro: t.declarations_intro },
		newsletters: { label: t.cat_newsletters, icon: Mail, intro: t.newsletters_intro }
	} as Record<Category, CategoryMeta>

	$: SUBGROUP_LABELS = {
		essentiels: t.sg_essentiels,
		recommandes: t.sg_recommandes,
		demarrer: t.sg_demarrer,
		'vue-ensemble': t.sg_vue_ensemble,
		'aller-plus-loin': t.sg_aller_plus_loin,
		general: t.sg_general
	} as Record<string, string>

	$: MEDIA_TYPE_LABELS = {
		book: t.mt_book,
		article: t.mt_article,
		video: t.mt_video,
		podcast: t.mt_podcast,
		newsletter: t.mt_newsletter,
		org: t.mt_org,
		declaration: t.mt_declaration,
		tool: t.mt_tool,
		site: t.mt_site
	} as Record<MediaType, string>

	// Subgroup ordering inside each category
	const SUBGROUP_ORDER: Record<string, string[]> = {
		livres: ['essentiels', 'recommandes'],
		comprendre: ['demarrer', 'vue-ensemble', 'aller-plus-loin'],
		risques: ['general']
	}

	// Le menu « Type » ne propose que les types effectivement présents, avec
	// leur nombre : une case qui ne ramène rien n'a rien à faire là.
	const TYPE_COUNTS = resources.reduce<Partial<Record<MediaType, number>>>((acc, r) => {
		acc[r.type] = (acc[r.type] ?? 0) + 1
		return acc
	}, {})
	const AVAILABLE_TYPES = MEDIA_TYPE_ORDER.filter((mt) => (TYPE_COUNTS[mt] ?? 0) > 0)

	const isCategory = (v: string): v is Category => (CATEGORY_ORDER as string[]).includes(v)
	const isMediaType = (v: string): v is MediaType => (MEDIA_TYPE_ORDER as string[]).includes(v)

	// ─── Filtres (synchronisés avec ?q=, ?lang=, ?type=) ────────
	type LangChoice = 'all' | Lang
	let query = ''
	let langChoice: LangChoice = 'all'
	let typeFilter: MediaType[] = []

	// Deux boutons à bascule : recliquer sur la langue active revient à
	// toutes les langues. Pas de troisième bouton « Toutes ».
	const LANG_CHOICES: Lang[] = ['fr', 'en']
	function toggleLang(l: Lang) {
		langChoice = langChoice === l ? 'all' : l
	}

	// ─── Sections repliables ────────────────────────────────────
	// Deux mémoires distinctes, pour que « Réinitialiser » rende la page telle
	// que l'utilisateur l'avait laissée :
	// - userOpen : sections ouvertes à la main, hors filtre ;
	// - filterClosed : sections refermées à la main pendant un filtre (toutes
	//   celles qui ont des résultats s'ouvrent d'office). Oubliée dès que le
	//   filtre s'efface.
	let userOpen: Partial<Record<Category, boolean>> = {}
	let filterClosed: Partial<Record<Category, boolean>> = {}

	$: hasActiveFilter = query.trim() !== '' || langChoice !== 'all' || typeFilter.length > 0
	$: if (!hasActiveFilter) filterClosed = {}

	// Les états sont passés en paramètres pour que Svelte suive la dépendance.
	function isOpen(
		cat: Category,
		active: boolean,
		opened: Partial<Record<Category, boolean>>,
		closed: Partial<Record<Category, boolean>>
	): boolean {
		return active ? !closed[cat] : !!opened[cat]
	}

	function onToggle(cat: Category, e: Event) {
		const el = e.currentTarget as HTMLDetailsElement
		// Un changement venu de Svelte (filtre, lien profond) déclenche aussi
		// « toggle » : s'il correspond déjà à l'état voulu, ce n'est pas un clic.
		if (el.open === isOpen(cat, hasActiveFilter, userOpen, filterClosed)) return
		if (hasActiveFilter) filterClosed = { ...filterClosed, [cat]: !el.open }
		else userOpen = { ...userOpen, [cat]: el.open }
		setHash(el.open ? cat : window.location.hash === `#${cat}` ? '' : null)
	}

	// Comme Accordion.svelte pour la FAQ : la section ouverte est inscrite dans
	// l'adresse, pour qu'un lien partagé l'ouvre directement.
	function setHash(hash: string | null) {
		if (hash === null || !initialized) return
		const target = window.location.pathname + window.location.search + (hash ? `#${hash}` : '')
		replaceUrl(target)
	}

	// replaceState() de SvelteKit refuse de s'exécuter tant que le routeur n'a
	// pas fini de démarrer, ce qui arrive quand l'adresse est réécrite dès le
	// chargement (lien partagé avec ?lang=fr,en ou ?cat=). On retombe alors sur
	// l'API du navigateur, en gardant l'état de SvelteKit.
	function replaceUrl(target: string) {
		try {
			replaceState(target, {})
		} catch {
			history.replaceState(history.state, '', target)
		}
	}

	async function openAndScrollTo(cats: Category[]) {
		if (cats.length === 0) return
		userOpen = { ...userOpen, ...Object.fromEntries(cats.map((c) => [c, true])) }
		await tick()
		document.getElementById(cats[0])?.scrollIntoView({ block: 'start' })
	}

	function onHashChange() {
		const h = decodeURIComponent(window.location.hash.slice(1))
		if (isCategory(h)) void openAndScrollTo([h])
	}

	// ─── URL <-> état ───────────────────────────────────────────
	let initialized = false

	afterNavigate(() => {
		if (initialized) return
		const p = new URLSearchParams(window.location.search)
		query = p.get('q') ?? ''
		// ?lang= n'accepte plus qu'une valeur. Un ancien lien « fr,en » revient
		// à « Toutes », ce qui est bien ce qu'il demandait.
		const l = p.get('lang')
		langChoice = l === 'fr' || l === 'en' ? l : 'all'
		typeFilter = (p.get('type') ?? '').split(',').filter(isMediaType)
		// ?cat= filtrait autrefois ; il ouvre maintenant la ou les sections,
		// pour ne pas casser les liens déjà partagés.
		const toOpen = (p.get('cat') ?? '').split(',').filter(isCategory)
		const h = decodeURIComponent(window.location.hash.slice(1))
		if (isCategory(h) && !toOpen.includes(h)) toOpen.unshift(h)
		initialized = true
		if (toOpen.length > 0 && !window.location.hash) setHash(toOpen[0])
		void openAndScrollTo(toOpen)
	})

	onMount(() => {
		window.addEventListener('hashchange', onHashChange)
	})

	onDestroy(() => {
		if (browser) window.removeEventListener('hashchange', onHashChange)
	})

	// Écrit l'état dans l'adresse (sans historique ni rechargement). Le hash
	// de la section ouverte est conservé.
	$: if (browser && initialized) {
		const params = new URLSearchParams()
		if (query.trim()) params.set('q', query.trim())
		if (langChoice !== 'all') params.set('lang', langChoice)
		if (typeFilter.length) params.set('type', typeFilter.join(','))
		const qs = params.toString()
		const target = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash
		const current = window.location.pathname + window.location.search + window.location.hash
		if (target !== current) replaceUrl(target)
	}

	// Normalize for search: lowercase + strip accents + collapse whitespace.
	// "Bénézet" → "benezet", "à l'écosystème" → "a l ecosysteme"
	function normalize(s: string): string {
		return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['']/g, ' ')
	}

	// Synonyms / aliases so that searches in either language find the
	// same resources. Searching "alignment" surfaces French "alignement"
	// content and vice-versa ; "AGI" finds "IAG", etc.
	const SYNONYMS: Record<string, string[]> = {
		alignement: ['alignment'],
		alignment: ['alignement'],
		agi: ['iag', 'intelligence artificielle generale', 'superintelligence', 'asi'],
		iag: ['agi', 'intelligence artificielle generale'],
		superintelligence: ['asi', 'agi', 'iag'],
		extinction: ['xrisk', 'p(doom)', 'risque existentiel'],
		risque: ['danger', 'risk'],
		llm: ['large language model', 'modele de langage'],
		paper: ['papier', 'article scientifique', 'recherche'],
		livre: ['book'],
		book: ['livre'],
		newsletter: ['lettre', 'infolettre'],
		video: ['videos', 'youtube', 'chaine'],
		podcast: ['podcasts']
	}

	function expandSynonyms(text: string): string {
		// Append the synonyms of any token already in the text. Idempotent.
		const tokens = text.split(/\s+/)
		const extras: string[] = []
		for (const t of tokens) {
			const syns = SYNONYMS[t] as string[] | undefined
			if (syns) extras.push(...syns.map(normalize))
		}
		return extras.length > 0 ? text + ' ' + extras.join(' ') : text
	}

	// Pre-compute searchable haystack for each resource. Includes title,
	// description, category, subgroup, date AND synonym expansion so that
	// "alignment" / "alignement", "AGI" / "IAG", "book" / "livre", etc.
	// all find the same content.
	// Concat the bilingual fields in BOTH languages so users searching
	// "alignement" find resources whose EN description happens to contain
	// "alignment" too, and vice-versa.
	const haystacks = new Map<string, string>()
	for (const r of resources) {
		const parts: string[] = [
			localized(r.title, 'fr'),
			localized(r.title, 'en'),
			localized(r.description, 'fr'),
			localized(r.description, 'en'),
			r.category,
			r.type
		]
		if (r.subgroup) parts.push(r.subgroup)
		if (r.date) parts.push(r.date)
		haystacks.set(r.id, expandSynonyms(normalize(parts.join(' '))))
	}

	// Reactive filtering. IMPORTANT: keep the expression inline so Svelte's
	// compiler picks up `langChoice`, `typeFilter` and `query` as deps.
	// (Wrapping it in a helper function broke reactivity in the previous
	// version.)
	$: filtered = (() => {
		// Expand the query the same way we expanded the haystacks. Searching
		// "livre" still matches haystacks that only contain "book" (and the
		// reverse), without us having to enumerate every variant in both
		// directions in the data.
		const tokens = expandSynonyms(normalize(query.trim()))
			.split(/\s+/)
			.filter((t) => t.length > 0)
		return resources.filter((r) => {
			if (langChoice !== 'all' && !r.langs.includes(langChoice)) return false
			if (typeFilter.length > 0 && !typeFilter.includes(r.type)) return false
			if (tokens.length === 0) return true
			const hay = haystacks.get(r.id) ?? ''
			// Each query token (or its synonym) must appear somewhere in the
			// haystack ; AND semantic across tokens, OR within synonyms.
			return tokens.every((t) => hay.includes(t))
		})
	})()

	$: byCategory = (() => {
		const m: Record<string, Resource[]> = {}
		for (const r of filtered) {
			m[r.category] ??= []
			m[r.category].push(r)
		}
		return m
	})()

	function groupBySubgroup(list: Resource[], category: string) {
		const m: Record<string, Resource[]> = {}
		for (const r of list) {
			const key = r.subgroup ?? '__no_subgroup__'
			m[key] ??= []
			m[key].push(r)
		}
		const order = SUBGROUP_ORDER[category] ?? []
		const keys = Object.keys(m).sort((a, b) => {
			if (a === '__no_subgroup__') return -1
			if (b === '__no_subgroup__') return 1
			return order.indexOf(a) - order.indexOf(b) || a.localeCompare(b)
		})
		return keys.map((k) => ({ key: k, label: SUBGROUP_LABELS[k] ?? '', items: m[k] }))
	}

	// Étiquette de langue d'une carte : rien quand la ressource n'existe que
	// dans la langue du site (le cas courant), sinon les langues disponibles.
	function langTag(r: Resource, siteLang: Lang): string | null {
		if (r.langs.length === 1 && r.langs[0] === siteLang) return null
		return (['fr', 'en'] as Lang[])
			.filter((l) => r.langs.includes(l))
			.map((l) => l.toUpperCase())
			.join(' / ')
	}
	function langTagLabel(r: Resource): string {
		return (['fr', 'en'] as Lang[])
			.filter((l) => r.langs.includes(l))
			.map((l) => (l === 'fr' ? t.lang_in_fr : t.lang_in_en))
			.join(', ')
	}

	// Les dates des ressources sont saisies en français (« avril 2025 »,
	// « nov. 2024 ») : on traduit le mois sur la version anglaise.
	const MONTHS_FR_TO_EN: Record<string, string> = {
		janvier: 'January',
		février: 'February',
		mars: 'March',
		avril: 'April',
		mai: 'May',
		juin: 'June',
		juillet: 'July',
		août: 'August',
		septembre: 'September',
		'sept.': 'Sept.',
		octobre: 'October',
		novembre: 'November',
		'nov.': 'Nov.',
		décembre: 'December',
		'déc.': 'Dec.'
	}
	function displayDate(d: string, l: Lang): string {
		if (l === 'fr') return d
		return d
			.split(' ')
			.map((w) => MONTHS_FR_TO_EN[w] ?? w)
			.join(' ')
	}

	// Format the auto-injected YYYY-MM-DD update date in a human, localised way.
	const MONTHS_FR = [
		'janvier',
		'février',
		'mars',
		'avril',
		'mai',
		'juin',
		'juillet',
		'août',
		'septembre',
		'octobre',
		'novembre',
		'décembre'
	]
	const MONTHS_EN = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	]
	function formatUpdated(iso: string, l: Lang): string {
		const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
		if (!m) return iso
		const [, year, month, day] = m
		const d = parseInt(day, 10)
		const mi = parseInt(month, 10) - 1
		if (l === 'en') {
			return `${MONTHS_EN[mi]} ${d}, ${year}`
		}
		return `${d} ${MONTHS_FR[mi]} ${year}`
	}

	function clearFilters() {
		query = ''
		langChoice = 'all'
		typeFilter = []
	}

	// ─── Menu « Type » ──────────────────────────────────────────
	let typeMenuOpen = false
	let typeMenuEl: HTMLDivElement
	let typeButtonEl: HTMLButtonElement
	let typePopEl: HTMLDivElement | undefined
	// Décalage vertical de la liste, pour qu'elle reste entière à l'écran :
	// centrée sur le bouton, elle passerait sinon sous le header collant
	// quand la page est défilée.
	let popShift = 0

	function placeTypePop() {
		if (!typePopEl) return
		popShift = 0
		typePopEl.style.setProperty('--pop-shift', '0px')
		const r = typePopEl.getBoundingClientRect()
		const header = document.querySelector('.site-header')
		const minTop = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 8
		const maxBottom = window.innerHeight - 8
		if (r.top < minTop) popShift = minTop - r.top
		else if (r.bottom > maxBottom) popShift = Math.max(minTop - r.top, maxBottom - r.bottom)
		typePopEl.style.setProperty('--pop-shift', `${popShift}px`)
	}

	async function toggleTypeMenu() {
		typeMenuOpen = !typeMenuOpen
		if (typeMenuOpen) {
			await tick()
			placeTypePop()
		}
	}
	function onWindowScroll() {
		if (typeMenuOpen) placeTypePop()
	}

	function onWindowClick(e: MouseEvent) {
		if (typeMenuOpen && !typeMenuEl.contains(e.target as Node)) {
			typeMenuOpen = false
		}
	}
	function onWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && typeMenuOpen) {
			typeMenuOpen = false
			typeButtonEl.focus()
		}
	}

	const totalCount = resources.length
	$: visibleCount = filtered.length

	// Map our internal media types to Schema.org @type values for the
	// JSON-LD payload. Kept conservative: when no good fit exists we
	// fall back to CreativeWork.
	const SCHEMA_TYPE: Record<MediaType, string> = {
		book: 'Book',
		article: 'Article',
		video: 'VideoObject',
		podcast: 'PodcastSeries',
		newsletter: 'CreativeWork',
		org: 'Organization',
		declaration: 'CreativeWork',
		tool: 'WebApplication',
		site: 'WebSite'
	}

	// Build a CollectionPage + ItemList JSON-LD payload describing every
	// resource on the page. Helps Google understand this is a curated
	// list (potential rich-results in search) and gives each item a
	// typed entry rather than a generic link.
	$: jsonLd = (() => {
		const pageUrl = `${siteUrl}/${lang}/ressources`
		const items = resources.map((r, i) => {
			const itemUrl = r.internal ? `${siteUrl}${r.url}` : r.url
			const node: Record<string, unknown> = {
				'@type': (SCHEMA_TYPE as Record<string, string | undefined>)[r.type] ?? 'CreativeWork',
				name: localized(r.title, lang),
				description: localized(r.description, lang),
				url: itemUrl,
				inLanguage: r.langs
			}
			if (r.date) node.datePublished = r.date
			return {
				'@type': 'ListItem',
				position: i + 1,
				item: node
			}
		})
		return {
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: t.hero_title,
			description: t.meta_desc,
			url: pageUrl,
			inLanguage: lang,
			isPartOf: {
				'@type': 'WebSite',
				name: 'Pause IA',
				url: siteUrl
			},
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: items.length,
				itemListElement: items
			}
		}
	})()

	// Pre-filled mailto so the user lands in their mail client with a
	// ready-to-send template. Universal and reliable across browsers /
	// extensions ; localized in the active UI language.
	$: SUGGEST_URL =
		'mailto:contact@pauseia.fr' +
		'?subject=' +
		encodeURIComponent(t.mail_subject) +
		'&body=' +
		encodeURIComponent(
			[
				t.mail_body_intro,
				'',
				t.mail_body_line1,
				'',
				t.mail_body_title,
				t.mail_body_url,
				t.mail_body_lang,
				t.mail_body_cat,
				t.mail_body_desc,
				'',
				t.mail_body_why,
				'',
				''
			].join('\n')
		)
	$: jsonLdScript = jsonLdTag(jsonLd)
</script>

<PostMeta {title} {description} />

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html jsonLdScript}
</svelte:head>

<svelte:window
	on:click={onWindowClick}
	on:keydown={onWindowKeydown}
	on:scroll={onWindowScroll}
	on:resize={onWindowScroll}
/>

<!-- Les pastilles de catégorie ont été retirées : les en-têtes de section,
     fermés au chargement, servent eux-mêmes de sommaire. -->
<!-- En-tête volontairement court : en arrivant, on doit voir les sections
     sans faire défiler un paragraphe et des options. -->
<Page title={t.hero_title} eyebrow={nav.comprendre} width="wide" as="article" filet={false}>
	<svelte:fragment slot="lede">
		<span class="lede-compact">
			{t.hero_desc}
			{t.updated}&nbsp;{formatUpdated(RESOURCES_LAST_UPDATED, lang)}
		</span>
	</svelte:fragment>

	<!-- Barre de filtres : recherche, langue, type et compteur sur une ligne -->
	<section class="controls">
		<div class="filter-bar">
			<div class="search">
				<Search size={16} class="search-icon" />
				<input
					type="search"
					placeholder={t.search_placeholder}
					bind:value={query}
					aria-label={t.search_placeholder}
				/>
				{#if query}
					<button class="clear-btn" on:click={() => (query = '')} aria-label={t.search_clear}>
						<X size={14} />
					</button>
				{/if}
			</div>

			<div class="filter-side">
				<div class="segmented" role="group" aria-label={t.filter_lang}>
					{#each LANG_CHOICES as l}
						<button
							type="button"
							class="segment"
							class:active={langChoice === l}
							aria-pressed={langChoice === l}
							on:click={() => {
								toggleLang(l)
							}}
						>
							{l.toUpperCase()}
						</button>
					{/each}
				</div>

				<div class="type-menu" bind:this={typeMenuEl}>
					<button
						type="button"
						class="type-btn"
						class:active={typeFilter.length > 0}
						aria-expanded={typeMenuOpen}
						aria-controls="type-menu-list"
						bind:this={typeButtonEl}
						on:click={toggleTypeMenu}
					>
						<ListFilter size={15} aria-hidden="true" />
						<span>
							{t.type_button}{#if typeFilter.length > 0}&nbsp;({typeFilter.length}){/if}
						</span>
					</button>
					{#if typeMenuOpen}
						<div
							id="type-menu-list"
							class="type-pop"
							role="group"
							aria-label={t.filter_type}
							bind:this={typePopEl}
						>
							{#each AVAILABLE_TYPES as mt}
								<label class="type-opt">
									<input type="checkbox" value={mt} bind:group={typeFilter} />
									<span class="type-opt-label">{MEDIA_TYPE_LABELS[mt]}</span>
									<span class="type-opt-count">{TYPE_COUNTS[mt]}</span>
								</label>
							{/each}
							{#if typeFilter.length > 0}
								<button type="button" class="type-clear" on:click={() => (typeFilter = [])}>
									{t.type_clear}
								</button>
							{/if}
						</div>
					{/if}
				</div>
			</div>

			<!-- Compteur compact : « 21/52 » pendant un filtre, « 52 ressources »
			     au repos. La phrase complète est lue aux lecteurs d'écran. -->
			<div class="count-zone">
				<p class="count" aria-live="polite">
					{#if hasActiveFilter}
						<span aria-hidden="true"><strong>{visibleCount}</strong>/{totalCount}</span>
						<span class="sr-only">
							{visibleCount}
							{visibleCount === 1 ? t.count_singular : t.count_plural}
							{t.count_total}
							{totalCount}
						</span>
					{:else}
						<strong>{totalCount}</strong> {t.count_plural}
					{/if}
				</p>
				{#if hasActiveFilter}
					<button class="reset-btn" on:click={clearFilters}>
						<X size={13} aria-hidden="true" />
						{t.reset}
					</button>
				{/if}
			</div>
		</div>
	</section>

	{#if visibleCount === 0}
		<p class="empty">{t.empty}</p>
	{/if}

	<!-- Sections en <details> natifs : accessibles au clavier sans code,
	     contenu présent dans le HTML (référencement, Ctrl+F). -->
	<div class="sections">
		{#each CATEGORY_ORDER as cat}
			{@const items = byCategory[cat] ?? []}
			{#if !hasActiveFilter || items.length > 0}
				<details
					id={cat}
					class="res-section"
					open={isOpen(cat, hasActiveFilter, userOpen, filterClosed)}
					on:toggle={(e) => {
						onToggle(cat, e)
					}}
				>
					<summary class="res-summary">
						<span class="section-icon" aria-hidden="true">
							<svelte:component this={CATEGORIES[cat].icon} size={22} />
						</span>
						<span class="summary-text">
							<h2>{CATEGORIES[cat].label}</h2>
							<span class="section-intro">{CATEGORIES[cat].intro}</span>
						</span>
						{#if hasActiveFilter}
							<span class="match-badge">
								{items.length}
								{items.length === 1 ? t.section_match_singular : t.section_match_plural}
							</span>
						{/if}
						<span class="chevron" aria-hidden="true"><ChevronDown size={18} /></span>
					</summary>

					<div class="res-section-body">
						{#each groupBySubgroup(items, cat) as group}
							<div class="res-group">
								{#if group.label}
									<h3 class="res-subtitle">{group.label}</h3>
								{/if}
								<ul class="res-list">
									{#each group.items as entry}
										{@const tag = langTag(entry, lang)}
										<li class="res-entry">
											<a
												class="res-card"
												href={entry.url}
												target={entry.internal ? undefined : '_blank'}
												rel={entry.internal ? undefined : 'noopener noreferrer'}
											>
												<span class="res-card-header">
													{#if entry.logo}
														<img
															class="res-logo"
															src={entry.logo}
															alt=""
															width="22"
															height="22"
															loading="lazy"
														/>
													{/if}
													<h3 class="res-name">{localized(entry.title, lang)}</h3>
													{#if !entry.internal}
														<MoveUpRight class="res-arrow" size={16} aria-hidden="true" />
													{/if}
												</span>
												<p class="res-desc">{localized(entry.description, lang)}</p>
												<p class="res-meta">
													<span>{MEDIA_TYPE_LABELS[entry.type]}</span>
													{#if tag}
														<span class="res-lang" title={langTagLabel(entry)}>
															<span aria-hidden="true">{tag}</span>
															<span class="sr-only">{langTagLabel(entry)}</span>
														</span>
													{/if}
													{#if entry.date}<span>{displayDate(entry.date, lang)}</span>{/if}
												</p>
											</a>
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				</details>
			{/if}
		{/each}
	</div>

	<!-- Bottom CTA -->
	<section class="cta-card">
		<h3>{t.cta_title}</h3>
		<p>{t.cta_desc}</p>
		<a class="cta-btn" href={SUGGEST_URL}>
			<Mail size={16} />
			<span>{t.cta_button}</span>
		</a>
	</section>
</Page>

<style>
	/* Palette de la page : le bleu sombre de la marque porte la structure
	   (en-têtes de section, titres, étiquettes), l'orange les états (survol,
	   sélection, section ouverte). Une seule marque de survol par élément. */

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	/* ─── En-tête compact ──────────────────────────────────── */
	.lede-compact {
		display: block;
		font-size: 0.95rem;
		font-style: italic;
		line-height: 1.5;
		color: var(--text-2);
	}

	:global(.ui-page-hero:has(.lede-compact)) {
		margin-bottom: 1.5rem;
	}

	:global(.ui-page-hero:has(.lede-compact) .lede) {
		margin-top: 0.6rem;
	}

	/* ─── Barre de filtres ─────────────────────────────────── */
	.controls {
		margin-bottom: 1.25rem;
	}

	.filter-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.search {
		position: relative;
		flex: 0 1 20rem;
		min-width: 12rem;
	}

	.search :global(.search-icon) {
		position: absolute;
		left: 0.8rem;
		top: 50%;
		transform: translateY(-50%);
		color: var(--text-secondary);
		pointer-events: none;
	}

	.search input,
	.segmented,
	.type-btn {
		height: 2.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg);
	}

	.search input {
		width: 100%;
		padding: 0 2.1rem 0 2.25rem;
		font-family: var(--font-body);
		font-size: 0.95rem;
		color: var(--text);
		transition: border-color 0.15s;
	}

	.search input:hover {
		border-color: rgba(var(--surface-sombre-rgb), 0.35);
	}

	.search input:focus {
		outline: none;
		border-color: var(--brand);
	}

	.clear-btn {
		position: absolute;
		right: 0.5rem;
		top: 50%;
		transform: translateY(-50%);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 50%;
		border: none;
		background: transparent;
		color: var(--text-secondary);
		cursor: pointer;
	}

	.clear-btn:hover {
		color: var(--accent);
	}

	.filter-side {
		display: flex;
		gap: 0.5rem;
	}

	/* Langue : deux boutons à bascule */
	.segmented {
		display: inline-flex;
		align-items: stretch;
		padding: 0.2rem;
		gap: 0.2rem;
	}

	.segment {
		min-width: 2.6rem;
		padding: 0 0.6rem;
		border: none;
		border-radius: 6px;
		background: transparent;
		color: var(--text-secondary);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.82rem;
		letter-spacing: 0.03em;
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s;
	}

	.segment:hover {
		color: var(--text);
		background: rgba(var(--surface-sombre-rgb), 0.08);
	}

	.segment.active {
		background: var(--brand);
		color: var(--on-brand);
	}

	/* Menu « Type » */
	.type-menu {
		position: relative;
		display: flex;
	}

	.type-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0 0.75rem;
		color: var(--text);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.82rem;
		white-space: nowrap;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s;
	}

	.type-btn:hover,
	.type-btn[aria-expanded='true'] {
		border-color: var(--brand);
	}

	.type-btn.active {
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	/* La liste s'ouvre à droite du bouton, centrée sur lui : elle ne
	   recouvre pas les sections et reste dans l'axe du geste. */
	.type-pop {
		position: absolute;
		top: 50%;
		left: calc(100% + 0.5rem);
		transform: translateY(calc(-50% + var(--pop-shift, 0px)));
		z-index: 20;
		min-width: 15rem;
		padding: 0.35rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-raised);
	}

	.type-opt {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.45rem 0.55rem;
		border-radius: 6px;
		font-size: 0.92rem;
		color: var(--text);
		cursor: pointer;
	}

	.type-opt:hover {
		background: rgba(var(--surface-sombre-rgb), 0.07);
	}

	.type-opt input {
		width: 1rem;
		height: 1rem;
		margin: 0;
		accent-color: var(--brand);
	}

	.type-opt-label {
		flex: 1;
	}

	.type-opt-count {
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.type-clear {
		width: 100%;
		margin-top: 0.25rem;
		padding: 0.45rem 0.55rem;
		border: none;
		border-top: 1px solid var(--border);
		background: transparent;
		color: var(--accent);
		font-family: var(--font-heading);
		font-weight: 600;
		font-size: 0.82rem;
		text-align: left;
		cursor: pointer;
	}

	/* Compteur et Réinitialiser, au bout de la même ligne */
	.count-zone {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-left: auto;
	}

	.count {
		margin: 0;
		font-size: 0.85rem;
		color: var(--text-secondary);
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}

	.count strong {
		color: var(--text);
	}

	.reset-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.6rem;
		font-size: 0.78rem;
		font-family: var(--font-heading);
		font-weight: 600;
		background: transparent;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		color: var(--accent);
		cursor: pointer;
		transition: border-color 0.15s;
	}

	.reset-btn:hover {
		border-color: var(--brand);
	}

	.empty {
		text-align: center;
		padding: 3rem 1rem;
		color: var(--text-secondary);
	}

	/* ─── Sections repliables ──────────────────────────────── */
	/* minmax(0, 1fr) : sans cela, l'intro sur une ligne (nowrap) élargit la
	   colonne au lieu d'être coupée par des points de suspension. */
	.sections {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6rem;
	}

	.res-section {
		min-width: 0;
		border-radius: var(--radius-md);
		overflow: hidden;
		scroll-margin-top: 5rem;
	}

	/* En-tête en bleu sombre, dans les deux thèmes : c'est la couleur de
	   structure de la marque. Texte blanc à 15:1, orange à 7:1. */
	.res-summary {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.9rem 1.1rem;
		list-style: none;
		cursor: pointer;
		background: var(--surface-sombre);
		color: var(--on-dark);
		border-radius: var(--radius-md);
		transition: box-shadow 0.15s ease;
	}

	.res-summary::-webkit-details-marker {
		display: none;
	}

	/* Survol : un seul signe, un liseré orange. Ni fond qui change, ni
	   soulignement. */
	.res-summary:hover {
		box-shadow: inset 0 0 0 2px var(--brand);
	}

	.res-section[open] > .res-summary {
		border-end-start-radius: 0;
		border-end-end-radius: 0;
		box-shadow: inset 0 -3px 0 var(--brand);
	}

	.res-section[open] > .res-summary:hover {
		box-shadow:
			inset 0 0 0 2px var(--brand),
			inset 0 -3px 0 var(--brand);
	}

	.res-summary:focus-visible {
		outline: 2px solid var(--brand);
		outline-offset: 2px;
	}

	.section-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.9rem;
		height: 2.9rem;
		border-radius: var(--radius-sm);
		border: 1px solid rgba(var(--brand-rgb), 0.55);
		background: rgba(var(--brand-rgb), 0.14);
		color: var(--brand);
		flex-shrink: 0;
	}

	.summary-text {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		flex: 1;
		min-width: 0;
	}

	.res-summary h2 {
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: var(--pas-titre-carte);
		line-height: 1.25;
		margin: 0;
		color: var(--on-dark);
		letter-spacing: -0.01em;
	}

	/* Le texte d'intro tient sur une ligne : l'en-tête reste une entrée de
	   sommaire, pas un paragraphe. Il est complet une fois la section ouverte. */
	.section-intro {
		font-family: var(--font-body);
		font-size: 0.9rem;
		line-height: 1.45;
		color: rgba(var(--on-dark-rgb), 0.75);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.res-section[open] .section-intro {
		white-space: normal;
	}

	.match-badge {
		flex-shrink: 0;
		padding: 0.15rem 0.55rem;
		border-radius: var(--radius-pill);
		background: rgba(var(--brand-rgb), 0.18);
		color: var(--brand);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.78rem;
		white-space: nowrap;
	}

	.chevron {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		border: 1px solid rgba(var(--on-dark-rgb), 0.3);
		color: var(--on-dark);
		transition:
			transform 0.2s ease,
			background 0.2s ease,
			border-color 0.2s ease;
	}

	.res-section[open] .chevron {
		transform: rotate(180deg);
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	/* Corps de section : un fond légèrement teinté, pour que les cartes
	   blanches s'en détachent et que la section se lise comme un bloc. */
	.res-section-body {
		padding: 1.1rem 1.1rem 1.25rem;
		background: var(--bg-subtle);
		border: 1px solid var(--border);
		border-top: none;
		border-end-start-radius: var(--radius-md);
		border-end-end-radius: var(--radius-md);
	}

	.res-section[open] > .res-section-body {
		animation: section-in 0.22s ease-out;
	}

	@keyframes section-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	.res-group + .res-group {
		margin-top: 1.4rem;
	}

	.res-subtitle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.76rem;
		text-transform: uppercase;
		letter-spacing: 0.09em;
		color: var(--surface-sombre);
		margin: 0 0 0.65rem;
	}

	.res-subtitle::before {
		content: '';
		width: 1rem;
		height: 3px;
		border-radius: var(--radius-pill);
		background: var(--brand);
		flex-shrink: 0;
	}

	/* ─── Cartes ───────────────────────────────────────────── */
	.res-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6rem;
	}

	@media (min-width: 900px) {
		.res-list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	.res-entry {
		margin: 0;
		display: flex;
	}

	.res-card {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		width: 100%;
		padding: 0.9rem 1rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		text-decoration: none;
		color: var(--text);
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease,
			transform 0.15s ease;
	}

	/* Survol : la carte se soulève vers le haut à droite, prend un filet
	   orange épais sur son bord gauche et pose une ombre nette, sans flou, en
	   bleu sombre : un code d'affiche, franc comme le logo. Le padding
	   compense l'épaisseur du filet, pour que le texte ne bouge pas. */
	.res-card:hover {
		border-color: var(--brand);
		border-inline-start: 5px solid var(--brand);
		padding-inline-start: calc(1rem - 4px);
		transform: translate(2px, -3px);
		box-shadow: -4px 4px 0 var(--surface-sombre);
	}

	.res-card-header {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
	}

	.res-logo {
		flex-shrink: 0;
		width: 22px;
		height: 22px;
		margin-top: 0.05rem;
		border-radius: 4px;
		object-fit: contain;
	}

	.res-name {
		flex: 1;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: var(--pas-titre-carte-compact);
		line-height: 1.3;
		margin: 0;
		color: var(--surface-sombre);
	}

	:global(.res-arrow) {
		color: var(--text-secondary);
		flex-shrink: 0;
		margin-top: 0.2rem;
		transition: color 0.15s ease;
	}

	.res-card:hover :global(.res-arrow) {
		color: var(--accent);
	}

	/* Trois lignes au plus : la carte aide à choisir, le texte complet reste
	   dans le HTML (référencement, lecteurs d'écran). */
	.res-desc {
		font-family: var(--font-body);
		font-weight: 400;
		font-size: 1rem;
		line-height: 1.5;
		color: var(--text);
		margin: 0;
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
	}

	.res-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem 0.45rem;
		margin: auto 0 0;
		padding-top: 0.35rem;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.res-meta > span + span::before {
		content: '·';
		margin-right: 0.45rem;
		color: var(--text-secondary);
	}

	/* Étiquette de langue : pastille bleu sombre, lisible d'un coup d'œil. */
	.res-lang {
		padding: 0.05rem 0.45rem;
		border-radius: 4px;
		background: var(--surface-sombre);
		color: var(--on-dark);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.72rem;
		letter-spacing: 0.05em;
	}

	.res-meta > span.res-lang::before {
		content: none;
	}

	/* ─── Thème sombre ─────────────────────────────────────── */
	/* Les surfaces passent au bleu de la marque : elles se détachent du fond
	   gris de la page au lieu de s'y fondre. L'orange marque toujours le
	   survol et la sélection. */
	:global([data-theme='dark']) .search input,
	:global([data-theme='dark']) .segmented,
	:global([data-theme='dark']) .type-btn,
	:global([data-theme='dark']) .type-pop {
		background: var(--surface-sombre-2);
		border-color: rgba(var(--on-dark-rgb), 0.12);
	}

	:global([data-theme='dark']) .search input:hover {
		border-color: rgba(var(--on-dark-rgb), 0.3);
	}

	:global([data-theme='dark']) .search input:focus,
	:global([data-theme='dark']) .type-btn:hover,
	:global([data-theme='dark']) .type-btn[aria-expanded='true'] {
		border-color: var(--brand);
	}

	:global([data-theme='dark']) .type-btn.active {
		background: var(--brand);
		border-color: var(--brand);
	}

	:global([data-theme='dark']) .segment:hover,
	:global([data-theme='dark']) .type-opt:hover {
		background: rgba(var(--brand-rgb), 0.18);
		color: var(--text);
	}

	:global([data-theme='dark']) .segment.active {
		background: var(--brand);
		color: var(--on-brand);
	}

	:global([data-theme='dark']) .res-summary {
		background: var(--surface-sombre-2);
	}

	:global([data-theme='dark']) .res-section-body {
		background: rgba(var(--surface-sombre-rgb), 0.55);
		border-color: rgba(var(--on-dark-rgb), 0.08);
	}

	:global([data-theme='dark']) .res-subtitle {
		color: var(--text);
	}

	:global([data-theme='dark']) .res-card {
		background: var(--surface-sombre-2);
		border-color: rgba(var(--on-dark-rgb), 0.1);
	}

	/* Le bleu sombre ne se verrait pas sur le fond sombre : l'ombre y est noire. */
	:global([data-theme='dark']) .res-card:hover {
		border-color: var(--brand);
		box-shadow: -4px 4px 0 rgba(var(--ink-rgb), 0.6);
	}

	:global([data-theme='dark']) .res-name {
		color: var(--on-dark);
	}

	:global([data-theme='dark']) .res-lang {
		background: rgba(var(--brand-rgb), 0.2);
		color: var(--accent);
	}

	/* ─── CTA ──────────────────────────────────────────────── */
	.cta-card {
		margin-top: 3rem;
		padding: 1.75rem;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		text-align: center;
		box-shadow: 0 4px 6px rgba(var(--ink-rgb), 0.04);
	}

	.cta-card h3 {
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: var(--pas-titre-carte-compact);
		margin: 0 0 0.5rem;
		color: var(--text);
	}

	.cta-card p {
		font-family: var(--font-body);
		font-size: 0.95rem;
		color: var(--text-secondary);
		margin: 0 auto 1.25rem;
		line-height: 1.55;
	}

	.cta-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.6rem 1.15rem;
		border-radius: var(--radius-sm);
		background: var(--brand);
		color: var(--on-brand);
		text-decoration: none;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.95rem;
		transition: background 0.15s;
	}

	.cta-btn:hover {
		background: var(--brand-hover);
	}

	/* ─── Responsive ───────────────────────────────────────── */
	@media (max-width: 640px) {
		.search {
			flex: 1 1 100%;
		}
		/* Pas de place à droite sur un téléphone : la liste repasse dessous. */
		.type-pop {
			top: calc(100% + 0.35rem);
			left: 0;
			transform: none;
		}
		.section-icon {
			display: none;
		}
		.res-summary {
			gap: 0.7rem;
			padding: 0.8rem 0.9rem;
		}
		.section-intro {
			white-space: normal;
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
		}
		.res-section-body {
			padding: 0.9rem 0.75rem 1rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.res-section[open] > .res-section-body {
			animation: none;
		}
		.chevron,
		.res-card {
			transition: none;
		}
		.res-card:hover {
			transform: none;
		}
	}
</style>
