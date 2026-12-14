<script lang="ts">
	import { jsonLdTag } from '$lib/jsonLd'
	import { onMount, tick } from 'svelte'
	import { afterNavigate, replaceState } from '$app/navigation'
	import PostMeta from '$components/PostMeta.svelte'
	import { Badge, Page } from '$components/ui'
	import { url as siteUrl } from '$config'
	import {
		Lightbulb,
		AlertTriangle,
		FileText,
		Book,
		BookOpen,
		Mail,
		Search,
		X,
		ChevronDown,
		Newspaper,
		CirclePlay,
		Mic,
		Building2,
		PenLine,
		LineChart,
		Globe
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

	// Une pastille par type présent dans les données : un filtre qui ne
	// ramène jamais rien n'a rien à faire là.
	const AVAILABLE_TYPES = MEDIA_TYPE_ORDER.filter((mt) =>
		resources.some((r) => typesOf(r).includes(mt))
	)

	// Une icône par type : la rangée de filtres se lit d'un coup d'œil.
	const TYPE_ICONS: Record<MediaType, ComponentType> = {
		book: Book,
		article: Newspaper,
		video: CirclePlay,
		podcast: Mic,
		newsletter: Mail,
		org: Building2,
		declaration: PenLine,
		tool: LineChart,
		site: Globe
	}

	function toggleType(mt: MediaType) {
		typeFilter = typeFilter.includes(mt) ? typeFilter.filter((x) => x !== mt) : [...typeFilter, mt]
	}

	// Type principal, puis types secondaires (une organisation qui publie
	// aussi une newsletter apparaît sous les deux filtres).
	function typesOf(r: Resource): MediaType[] {
		return r.extraTypes ? [r.type, ...r.extraTypes] : [r.type]
	}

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
		// à toutes les langues, ce qui est bien ce qu'il demandait.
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
		return () => {
			window.removeEventListener('hashchange', onHashChange)
		}
	})

	// Écrit l'état dans l'adresse (sans historique ni rechargement). Le hash
	// de la section ouverte est conservé.
	$: if (initialized) {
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
		return s
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/['’]/g, ' ')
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
			...typesOf(r)
		]
		if (r.subgroup) parts.push(r.subgroup)
		if (r.date) parts.push(r.date)
		haystacks.set(r.id, expandSynonyms(normalize(parts.join(' '))))
	}

	// Filtrage en deux temps. D'abord la recherche et la langue, qui donnent
	// aussi le nombre de ressources de chaque type : la pastille d'un type
	// annonce combien de résultats elle donnera, et s'éteint à zéro. Puis le
	// type. Les expressions restent dans des déclarations réactives pour que
	// Svelte suive `query`, `langChoice` et `typeFilter`.
	//
	// The query is expanded the same way as the haystacks: searching "livre"
	// still matches haystacks that only contain "book", and the reverse.
	$: queryTokens = expandSynonyms(normalize(query.trim()))
		.split(/\s+/)
		.filter((tok) => tok.length > 0)

	$: baseFiltered = resources.filter((r) => {
		if (langChoice !== 'all' && !r.langs.includes(langChoice)) return false
		if (queryTokens.length === 0) return true
		const hay = haystacks.get(r.id) ?? ''
		// Each query token (or its synonym) must appear somewhere in the
		// haystack ; AND semantic across tokens, OR within synonyms.
		return queryTokens.every((tok) => hay.includes(tok))
	})

	$: filtered =
		typeFilter.length > 0
			? baseFiltered.filter((r) => typesOf(r).some((ty) => typeFilter.includes(ty)))
			: baseFiltered

	$: typeCounts = baseFiltered.reduce<Partial<Record<MediaType, number>>>((acc, r) => {
		for (const ty of typesOf(r)) acc[ty] = (acc[ty] ?? 0) + 1
		return acc
	}, {})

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

	// Date de mise à jour (AAAA-MM-JJ, injectée au build), au format de la
	// langue : « 9 décembre 2026 », « December 9, 2026 ».
	function formatUpdated(iso: string, l: Lang): string {
		const d = new Date(`${iso}T00:00:00Z`)
		if (Number.isNaN(d.getTime())) return iso
		return new Intl.DateTimeFormat(l === 'en' ? 'en-US' : 'fr-FR', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		}).format(d)
	}

	function clearFilters() {
		query = ''
		langChoice = 'all'
		typeFilter = []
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

	<!-- Filtres : recherche, langue et compteur sur une ligne, puis les types
	     en pastilles directes (un clic, sans menu à ouvrir ni à fermer). -->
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

		<div class="type-row" role="group" aria-label={t.filter_type}>
			{#each AVAILABLE_TYPES as mt}
				{@const n = typeCounts[mt] ?? 0}
				{@const on = typeFilter.includes(mt)}
				<button
					type="button"
					class="type-chip"
					class:active={on}
					aria-pressed={on}
					disabled={n === 0 && !on}
					on:click={() => {
						toggleType(mt)
					}}
				>
					<svelte:component this={TYPE_ICONS[mt]} size={14} aria-hidden="true" />
					<span>{MEDIA_TYPE_LABELS[mt]}</span>
					<span class="type-chip-count">{n}</span>
				</button>
			{/each}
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
							<Badge size="sm">
								{items.length}
								{items.length === 1 ? t.section_match_singular : t.section_match_plural}
							</Badge>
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
															width="36"
															height="36"
															loading="lazy"
														/>
													{/if}
													<h3 class="res-name">{localized(entry.title, lang)}</h3>
												</span>
												<p class="res-desc">{localized(entry.description, lang)}</p>
												<p class="res-meta">
													{#each typesOf(entry) as ty}<span>{MEDIA_TYPE_LABELS[ty]}</span>{/each}
													{#if tag}
														<span class="res-lang" title={langTagLabel(entry)}>
															<span aria-hidden="true"
																><Badge variant="neutral" size="sm">{tag}</Badge></span
															>
															<span class="sr-only">{langTagLabel(entry)}</span>
														</span>
													{/if}
													{#if entry.date}<span>{displayDate(entry.date, lang)}</span>{/if}
													<span class="res-type-icon" aria-hidden="true">
														{#each typesOf(entry) as ty}
															<svelte:component this={TYPE_ICONS[ty]} size={16} />
														{/each}
													</span>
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
	/* Styles alignés sur la charte (docs/charte-graphique.md) : uniquement des
	   tokens d'app.css, les mêmes formes que les briques partagées (Card,
	   FilterChips, Badge, Bandeau), et aucune règle propre au mode sombre —
	   les tokens s'en chargent. L'orange porte les états (survol, sélection,
	   section ouverte) ; le bleu sombre, couleur des bandeaux, ne sert qu'à
	   l'en-tête de la section ouverte. */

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
		container-type: inline-size;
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

	/* Champ : rayon --radius-sm, comme tous les champs du site. */
	.search input {
		width: 100%;
		height: 2.5rem;
		padding: 0 2.1rem 0 2.25rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--bg-card);
		font-family: var(--font-body);
		font-size: 0.95rem;
		color: var(--text);
		transition: border-color 0.15s;
	}

	.search input:focus {
		outline: none;
		border-color: var(--brand);
	}

	/* Chrome et Safari ajoutent leur propre croix aux champs de recherche :
	   elle doublait celle de la page. */
	.search input::-webkit-search-cancel-button {
		-webkit-appearance: none;
		appearance: none;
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

	/* Langue et types : la pastille de FilterChips (fond --bg-card, texte
	   --text-2, survol au filet orange, sélection en aplat --brand). */
	.segmented {
		display: inline-flex;
		gap: 0.25rem;
	}

	.segment,
	.type-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		flex-shrink: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-pill);
		background: var(--bg-card);
		color: var(--text-2);
		font-family: inherit;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background 0.15s ease,
			color 0.15s ease,
			border-color 0.15s ease;
	}

	.segment {
		height: 2.5rem;
		padding: 0 0.9rem;
		font-size: 0.85rem;
	}

	.segment:hover,
	.type-chip:hover:not(:disabled) {
		border-color: var(--brand);
		color: var(--text);
	}

	.segment.active,
	.type-chip.active {
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	/* Types : choix multiple, d'où des boutons à bascule plutôt que les
	   onglets de FilterChips. Chaque pastille annonce combien de ressources
	   elle montrera avec la recherche et la langue en cours ; à zéro, elle
	   s'éteint sans disparaître, pour que la rangée ne bouge pas. */
	.type-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 0.75rem;
	}

	.type-chip {
		height: 2.25rem;
		padding: 0 0.85rem 0 0.7rem;
		font-size: 0.85rem;
	}

	.type-chip :global(svg) {
		color: var(--accent);
	}

	.type-chip.active :global(svg) {
		color: var(--on-brand);
	}

	.type-chip:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.type-chip-count {
		font-size: 0.75rem;
		opacity: 0.8;
		font-variant-numeric: tabular-nums;
	}

	/* Compteur et Réinitialiser, au bout de la ligne */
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
		gap: 0.75rem;
	}

	/* Section fermée : une Card de la charte (fond --bg-card, bordure,
	   --radius-lg, --shadow-card ; au survol, filet orange et --shadow-raised). */
	.res-section {
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--bg-card);
		box-shadow: var(--shadow-card);
		overflow: hidden;
		scroll-margin-top: 5rem;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.res-section:hover {
		border-color: var(--brand);
		box-shadow: var(--shadow-raised);
	}

	.res-summary {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.9rem 1.1rem;
		list-style: none;
		cursor: pointer;
		transition: background 0.15s ease;
	}

	.res-summary::-webkit-details-marker {
		display: none;
	}

	.res-summary:focus-visible {
		outline: 2px solid var(--brand);
		outline-offset: -2px;
	}

	/* Section ouverte : son en-tête devient un bandeau de la charte
	   (--surface-sombre, texte --on-dark, filet orange). Fixe dans les deux
	   thèmes, comme Bandeau. */
	.res-section[open] {
		border-color: var(--surface-sombre);
	}

	.res-section[open] > .res-summary {
		background: var(--surface-sombre);
		color: var(--on-dark);
		box-shadow: inset 0 -3px 0 var(--brand);
	}

	.section-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: var(--radius-sm);
		border: 1px solid rgba(var(--brand-rgb), 0.45);
		background: rgba(var(--brand-rgb), 0.12);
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
		color: var(--text);
		letter-spacing: -0.01em;
	}

	.res-section[open] > .res-summary h2 {
		color: var(--on-dark);
	}

	/* Le texte d'intro tient sur une ligne : l'en-tête reste une entrée de
	   sommaire, pas un paragraphe. Il est complet une fois la section ouverte. */
	.section-intro {
		font-family: var(--font-body);
		font-size: 0.9rem;
		line-height: 1.45;
		color: var(--text-2);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.res-section[open] .section-intro {
		white-space: normal;
		color: rgba(var(--on-dark-rgb), 0.78);
	}

	.chevron {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		border: 1px solid var(--border);
		color: var(--text-2);
		transition:
			transform 0.2s ease,
			background 0.2s ease,
			border-color 0.2s ease;
	}

	.res-summary:hover .chevron {
		border-color: var(--brand);
	}

	.res-section[open] .chevron {
		transform: rotate(180deg);
		background: var(--brand);
		border-color: var(--brand);
		color: var(--on-brand);
	}

	/* Corps : --bg-subtle, la teinte des listes ; les cartes --bg-card s'en
	   détachent. */
	.res-section-body {
		padding: 1.1rem 1.1rem 1.25rem;
		background: var(--bg-subtle);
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
		color: var(--text-2);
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

	/* Carte dense : fond --bg-card, rayon --radius-md (cartes). */
	.res-card {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		width: 100%;
		padding: 0.9rem 1rem;
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		text-decoration: none;
		color: var(--text);
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease,
			transform 0.15s ease;
	}

	/* Survol : celui de Card (soulèvement, --shadow-raised, bordure orange),
	   plus la barre gauche de 4 px des citations de la charte. Le padding
	   compense l'épaisseur, pour que le texte ne bouge pas. */
	.res-card:hover {
		border-color: var(--brand);
		border-inline-start: 4px solid var(--brand);
		padding-inline-start: calc(1rem - 3px);
		transform: translateY(-2px);
		box-shadow: var(--shadow-raised);
	}

	.res-card-header {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
	}

	/* Logo à 36 px, plus haut que la ligne de titre (23,4 px). Les marges
	   négatives le font déborder dans le padding du haut et dans l'espace sous
	   le titre : dans le flux, il ne compte que pour la hauteur d'une ligne
	   (36 − 8,4 − 4,2 = 23,4), donc la description ne descend pas. Il reste
	   ~4 px entre le bas du logo et les lettres de la description.
	   align-self: center le place au milieu du titre quand celui-ci tient
	   sur plusieurs lignes (titre sur 3 lignes : logo face à la 2e). */
	.res-logo {
		align-self: center;
		flex-shrink: 0;
		width: 36px;
		height: 36px;
		margin: -8.4px 0 -4.2px;
		border-radius: 6px;
		object-fit: contain;
	}

	.res-name {
		flex: 1;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: var(--pas-titre-carte-compact);
		line-height: 1.3;
		margin: 0;
		color: var(--text);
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
		flex-wrap: nowrap;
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

	/* Étiquette de langue : Badge neutre de la charte, sans séparateur. */
	.res-meta > span.res-lang::before {
		content: none;
	}

	.res-lang {
		display: inline-flex;
	}

	/* Icône du type, calée en bas à droite : la même que sur la pastille de
	   filtre, pour que l'œil fasse le lien. Elle tient dans la hauteur de la
	   ligne, la carte ne grandit pas. */
	.res-meta > span.res-type-icon {
		display: inline-flex;
		gap: 0.3rem;
		margin-left: auto;
		line-height: 0;
		color: var(--accent);
		transition: color 0.15s ease;
	}

	.res-meta > span.res-type-icon::before {
		content: none;
	}

	.res-card:hover .res-type-icon {
		color: var(--brand);
	}

	/* ─── CTA ──────────────────────────────────────────────── */
	.cta-card {
		margin-top: 3rem;
		padding: 1.75rem;
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		text-align: center;
		box-shadow: var(--shadow-card);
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
		border-radius: var(--radius-btn);
		background: var(--brand);
		color: var(--on-brand);
		text-decoration: none;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.95rem;
		transition: background 0.15s;
	}

	.cta-btn:hover {
		background: var(--btn-hover-bg);
	}

	.cta-btn:active {
		background: var(--btn-active-bg);
	}

	/* ─── Responsive ───────────────────────────────────────── */
	/* Quand les pastilles ne tiennent pas sur une ligne (elles demandent
	   ~950 px), elles défilent au doigt sur une seule ligne plutôt que de
	   passer à la ligne et repousser les sections. Requête de conteneur : c'est
	   la largeur de la barre qui compte, pas celle de l'écran. Le fondu à
	   droite signale qu'il y a une suite. */
	@container (max-width: 960px) {
		.type-row {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
			mask-image: linear-gradient(to right, var(--black) 88%, transparent);
		}
		.type-row::-webkit-scrollbar {
			display: none;
		}
	}

	@media (max-width: 640px) {
		.search {
			flex: 1 1 100%;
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
