// Source de vérité unique pour la page /ressources.
// Chaque entrée est rangée par `category` + `subgroup` (rendu) et porte
// un `type` (filtrable). `logo` : petit logo affiché sur la carte, pris
// parmi les fichiers déjà servis par le site (symbole Pause IA, logos des
// textes collectifs de /citations). Les champs `zone` / `fallbackText` sont
// des reliquats de l’ancienne carte, conservés sans usage actif.

export type Lang = 'fr' | 'en'

export type Category =
	'pause-ia' | 'livres' | 'comprendre' | 'risques' | 'declarations' | 'newsletters'

// Type of media, second filter axis on the /ressources page.
export type MediaType =
	'book' | 'article' | 'video' | 'podcast' | 'newsletter' | 'org' | 'declaration' | 'tool' | 'site'

export const MEDIA_TYPE_ORDER: MediaType[] = [
	'book',
	'article',
	'video',
	'podcast',
	'newsletter',
	'org',
	'declaration',
	'tool',
	'site'
]

// Carte "fantasy" zones, kept as-is for backward compat with the map artwork
export type Zone =
	| 'foret' // blogs
	| 'monts' // newsletters
	| 'village' // sécurité / recherche
	| 'plaine' // militante / orgs
	| 'rives' // podcasts
	| 'delta' // vidéos
	| 'avant-poste' // prédictions
	| 'ile' // ressources

// Bilingual content: either a plain string (same in both languages,
// typical of proper nouns and English-only titles) or an explicit
// { fr, en } record.
export type Localized = string | { fr: string; en: string }

export function localized(v: Localized, lang: Lang): string {
	if (typeof v === 'string') return v
	return v[lang]
}

export interface Resource {
	id: string
	title: Localized
	description: Localized
	url: string
	langs: Lang[]
	category: Category
	type: MediaType
	// Types secondaires (ex. une organisation qui publie aussi une newsletter) :
	// la ressource apparaît sous chacun de ces filtres.
	extraTypes?: MediaType[]
	subgroup?: string
	date?: string
	internal?: boolean // SvelteKit-internal link (no target=_blank)
	logo?: string // petit logo affiché sur la carte (fichier servi par le site)

	// Carte fields (optional)
	zone?: Zone
	fallbackText?: string
	x?: number
	y?: number
}

export const CATEGORY_ORDER: Category[] = [
	'pause-ia',
	'comprendre',
	'risques',
	'livres',
	'declarations',
	'newsletters'
]

export const resources: Resource[] = [
	// ── PAUSE IA ─────────────────────────────────────────────
	{
		id: 'pauseia-dangers',
		logo: '/favicon.png',
		title: {
			fr: 'Pourquoi l’IA pourrait échapper à notre contrôle',
			en: 'Why AI could escape our control'
		},
		description: {
			fr: 'Le risque expliqué en une page : ce que visent les laboratoires d’IA, pourquoi personne ne sait contrôler une superintelligence.',
			en: 'The risk explained on one page: what AI labs are aiming for, why nobody knows how to control a superintelligence.'
		},
		url: '/fr/comprendre-le-risque',
		internal: true,
		langs: ['fr'],
		category: 'pause-ia',
		type: 'article'
	},
	{
		id: 'pauseia-comprendre',
		logo: '/favicon.png',
		title: {
			fr: 'Comprendre l’IA et ses risques existentiels',
			en: 'Understanding AI and its existential risks'
		},
		description: {
			fr: 'Parcourez visuellement ce qu’est l’IA et ses risques existentiels. Explications simplifiées, illustrées par des analogies.',
			en: 'A visual walkthrough of what AI is and its existential risks. Simplified explanations, illustrated with analogies.'
		},
		url: 'https://pauseia.notion.site/Comprendre-l-IA-et-ses-risques-existentiels-34d28fc94b7780739a4ffc204262495b',
		langs: ['fr'],
		category: 'pause-ia',
		type: 'site'
	},
	// Anciennement dans le menu « Événements », supprimé : ces deux pages
	// restent accessibles depuis les ressources de Pause IA.
	{
		id: 'pauseia-senat-2025',
		logo: '/favicon.png',
		title: {
			fr: 'Colloque au Sénat (31 octobre 2025)',
			en: 'Senate colloquium (October 31, 2025)'
		},
		description: {
			fr: 'Compte rendu du colloque organisé par Pause IA au Sénat : points clés, résumé exécutif et recommandations pour maîtriser l’IA.',
			en: 'Report from the colloquium organized by Pause AI at the French Senate: key points, executive summary and recommendations for controlling AI.'
		},
		url: '/fr/senat2025',
		internal: true,
		langs: ['fr'],
		category: 'pause-ia',
		type: 'article',
		date: 'octobre 2025'
	},
	{
		id: 'pauseia-forum-solutions-2025',
		logo: '/favicon.png',
		title: {
			fr: 'Reprendre le contrôle : Forum des solutions (8 février 2025)',
			en: 'Taking back control: Solutions Forum (February 8, 2025)'
		},
		description: {
			fr: 'Forum organisé à Paris : les approches et solutions pour une IA compatible avec l’humanité.',
			en: 'Forum held in Paris: approaches and solutions for AI compatible with humanity.'
		},
		url: 'https://controleia.org/solutions/',
		langs: ['fr'],
		category: 'pause-ia',
		type: 'site',
		date: 'février 2025'
	},

	// ── LIVRES ──────────────────────────────────────────────
	{
		id: 'book-ifanyone',
		title: 'If Anyone Builds It, Everyone Dies',
		description: {
			fr: 'Eliezer Yudkowsky & Nate Soares, 2025. L’argument le plus complet et récent pour le risque d’extinction. Ressources complémentaires gratuites disponibles.',
			en: 'Eliezer Yudkowsky & Nate Soares, 2025. The most complete and recent case for extinction risk. Free supplementary resources available.'
		},
		url: 'https://ifanyonebuildsit.com/',
		langs: ['en'],
		category: 'livres',
		type: 'book',
		subgroup: 'essentiels',
		date: '2025'
	},
	{
		id: 'book-superintelligence',
		title: 'Superintelligence: Paths, Dangers, Strategies',
		description: {
			fr: 'Nick Bostrom, 2014. L’ouvrage fondateur sur les risques de l’IA surhumaine. Traduction française disponible (« Superintelligence », Dunod, 2017).',
			en: 'Nick Bostrom, 2014. The foundational book on the risks of superhuman AI. A French translation is available (« Superintelligence », Dunod, 2017).'
		},
		url: 'https://dunod.com/sciences-techniques/superintelligence-0',
		langs: ['en', 'fr'],
		category: 'livres',
		type: 'book',
		subgroup: 'essentiels',
		date: '2014'
	},
	{
		id: 'book-precipice',
		title: 'The Precipice: Existential Risk and the Future of Humanity',
		description: {
			fr: 'Toby Ord, 2020. Vue d’ensemble des risques existentiels. Le chapitre sur l’IA est excellent.',
			en: 'Toby Ord, 2020. Overview of existential risks. The chapter on AI is excellent.'
		},
		url: 'https://theprecipice.com/',
		langs: ['en'],
		category: 'livres',
		type: 'book',
		subgroup: 'essentiels',
		date: '2020'
	},
	{
		id: 'book-yampolskiy-unexplainable',
		title: 'AI: Unexplainable, Unpredictable, Uncontrollable',
		description: {
			fr: 'Roman Yampolskiy, 2024. Arguments formels sur l’impossibilité du contrôle.',
			en: 'Roman Yampolskiy, 2024. Formal arguments on the impossibility of control.'
		},
		url: 'https://www.routledge.com/AI-Unexplainable-Unpredictable-Uncontrollable/Yampolskiy/p/book/9781032576268',
		langs: ['en'],
		category: 'livres',
		type: 'book',
		subgroup: 'essentiels',
		date: '2024'
	},
	{
		id: 'book-giraud-parole',
		title: 'La parole aux machines',
		description: {
			fr: 'Thibaut Giraud, Flammarion, 2025. Intelligence artificielle, conscience, autonomie et risques existentiels : une introduction accessible en français, signée par le créateur de la chaîne Monsieur Phi.',
			en: 'Thibaut Giraud, Flammarion, 2025. Artificial intelligence, consciousness, autonomy and existential risks: an accessible French-language introduction by the creator of the Monsieur Phi channel.'
		},
		url: 'https://www.fnac.com/a21814164/Thibaut-Giraud-La-parole-aux-machines',
		langs: ['fr'],
		category: 'livres',
		type: 'book',
		subgroup: 'recommandes',
		date: '2025'
	},
	{
		id: 'book-life3',
		title: {
			fr: 'La vie 3.0 : être humain à l’ère de l’intelligence artificielle',
			en: 'Life 3.0: Being Human in the Age of Artificial Intelligence'
		},
		description: {
			fr: 'Max Tegmark, 2017. Introduction accessible aux scénarios futurs de l’IA. Édition française chez Dunod.',
			en: 'Max Tegmark, 2017. Accessible introduction to future AI scenarios. French edition published by Dunod.'
		},
		url: 'https://www.dunod.com/ean/9782100862573',
		langs: ['en', 'fr'],
		category: 'livres',
		type: 'book',
		subgroup: 'recommandes',
		date: '2017'
	},
	{
		id: 'book-alignment-problem',
		title: 'The Alignment Problem',
		description: {
			fr: 'Brian Christian, 2020. Introduction narrative aux problèmes techniques de l’alignement.',
			en: 'Brian Christian, 2020. Narrative introduction to the technical problems of alignment.'
		},
		url: 'https://brianchristian.org/the-alignment-problem/',
		langs: ['en'],
		category: 'livres',
		type: 'book',
		subgroup: 'recommandes',
		date: '2020'
	},
	{
		id: 'book-smarter-than-us',
		title: 'Smarter Than Us',
		description: {
			fr: 'Stuart Armstrong, 2014. Court et accessible, bonne première lecture.',
			en: 'Stuart Armstrong, 2014. Short and accessible, a good first read.'
		},
		url: 'https://intelligence.org/smarter-than-us/',
		langs: ['en'],
		category: 'livres',
		type: 'book',
		subgroup: 'recommandes',
		date: '2014'
	},

	// ── COMPRENDRE ──────────────────────────────────────────
	{
		id: 'science-etonnante-ia',
		logo: '/logos-ressources/science-etonnante.webp',
		title: { fr: 'Science étonnante – playlist sur l’IA', en: 'Science étonnante – AI playlist' },
		description: {
			fr: 'Playlist de vulgarisation scientifique en français sur l’intelligence artificielle, par David Louapre.',
			en: 'French-language popular-science playlist on artificial intelligence, by David Louapre.'
		},
		url: 'https://www.youtube.com/playlist?list=PLxzM9a5lhAumG-HwgT47WF2u18OsMtko5',
		langs: ['fr'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: '3b1b-llm',
		title: {
			fr: 'Comment fonctionne un LLM ? (3Blue1Brown)',
			en: 'How does an LLM work? (3Blue1Brown)'
		},
		description: {
			fr: 'Vidéo pédagogique pour saisir le fonctionnement des grands modèles de langage.',
			en: 'Educational video to grasp how large language models work.'
		},
		url: 'https://www.3blue1brown.com/lessons/mini-llm',
		langs: ['en'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer',
		date: 'nov. 2024'
	},
	{
		id: 'altruisme-efficace-fr-ia',
		title: {
			fr: 'Intelligence artificielle – Altruisme Efficace France',
			en: 'Artificial Intelligence – Altruisme Efficace France'
		},
		description: {
			fr: 'Page d’introduction francophone aux risques de l’IA : un bon point d’entrée pour découvrir le sujet.',
			en: 'French-language introduction to the risks of AI: a good entry point to discover the topic.'
		},
		url: 'https://www.altruismeefficacefrance.org/intelligence-artificielle',
		langs: ['fr'],
		category: 'comprendre',
		type: 'site',
		subgroup: 'demarrer'
	},
	{
		id: 'futurologue-ifanyone',
		logo: '/logos-ressources/le-futurologue.webp',
		title: {
			fr: 'Résumé en français de « If Anyone Builds It, Everyone Dies » (Le Futurologue)',
			en: 'French-language summary of "If Anyone Builds It, Everyone Dies" (Le Futurologue)'
		},
		description: {
			fr: 'Vidéo de synthèse en français du livre de Yudkowsky & Soares, par la chaîne Le Futurologue.',
			en: 'French-language video summary of the Yudkowsky & Soares book, by the Le Futurologue channel.'
		},
		url: 'https://youtu.be/zmnc9maQRb4',
		langs: ['fr'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'rob-miles',
		logo: '/logos-ressources/rob-miles.webp',
		title: 'Rob Miles',
		description: {
			fr: 'La meilleure chaîne de vulgarisation sur l’alignement.',
			en: 'The best popular-science channel on alignment.'
		},
		url: 'https://www.youtube.com/@RobertMilesAI',
		langs: ['en'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'le-futurologue',
		logo: '/logos-ressources/le-futurologue.webp',
		title: 'Le Futurologue',
		description: {
			fr: 'Chaîne et podcast francophones sur le futur, l’IA et les risques existentiels.',
			en: 'French-language YouTube channel and podcast on the future, AI and existential risks.'
		},
		url: 'https://www.youtube.com/@LeFuturologue',
		langs: ['fr'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'the-flares',
		logo: '/logos-ressources/the-flares.webp',
		title: 'The Flares',
		description: {
			fr: 'Chaîne francophone sur le futur, l’IA et les risques existentiels.',
			en: 'French-language channel on the future, AI and existential risks.'
		},
		url: 'https://www.youtube.com/@the-flares',
		langs: ['fr'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'mr-phi',
		logo: '/logos-ressources/monsieur-phi.webp',
		title: 'Monsieur Phi',
		description: {
			fr: 'Vulgarisation philosophique, dont des épisodes dédiés à l’alignement.',
			en: 'Philosophical popular-science, including episodes dedicated to alignment.'
		},
		url: 'https://www.youtube.com/@MonsieurPhi',
		langs: ['fr'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'rational-animations',
		logo: '/logos-ressources/rational-animations.webp',
		title: 'Rational Animations',
		description: {
			fr: 'Vidéos animées sur la rationalité, l’IA et les risques.',
			en: 'Animated videos on rationality, AI and risks.'
		},
		url: 'https://www.youtube.com/@RationalAnimations',
		langs: ['en'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'species-documenting-agi',
		logo: '/logos-ressources/species.webp',
		title: 'Species | Documenting AGI',
		description: {
			fr: 'Scénarios, risques et vulgarisation autour de l’AGI.',
			en: 'Scenarios, risks and popular science around AGI.'
		},
		url: 'https://www.youtube.com/@AISpecies',
		langs: ['en'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'ai-in-context',
		logo: '/logos-ressources/ai-in-context.webp',
		title: 'AI In Context',
		description: {
			fr: 'L’IA vulgarisée et remise en contexte, avec un focus sur les scénarios, les risques et les impacts concrets.',
			en: 'AI explained and put in context, focusing on scenarios, risks and concrete impacts.'
		},
		url: 'https://www.youtube.com/@AI_In_Context',
		langs: ['en'],
		category: 'comprendre',
		type: 'video',
		subgroup: 'demarrer'
	},
	{
		id: 'cais-dashboard',
		logo: '/comprendre-le-risque/center-for-ai-safety.png',
		title: { fr: 'Tableau de bord du CAIS', en: 'CAIS Dashboard' },
		description: {
			fr: 'Comparaison interactive des IA de pointe sur les axes capacité et sécurité.',
			en: 'Interactive comparison of frontier AIs across capability and safety axes.'
		},
		url: 'https://dashboard.safe.ai/',
		langs: ['en'],
		category: 'comprendre',
		type: 'tool',
		subgroup: 'vue-ensemble'
	},
	{
		id: 'epoch-benchmarks',
		title: { fr: 'Benchmarks IA (Epoch)', en: 'Epoch AI Benchmarks' },
		description: {
			fr: 'Tableau comparatif des performances des modèles d’IA sur un ensemble d’évaluations standardisées.',
			en: 'Comparative table of AI model performance across a set of standardised evaluations.'
		},
		url: 'https://epoch.ai/benchmarks',
		langs: ['en'],
		category: 'comprendre',
		type: 'tool',
		subgroup: 'vue-ensemble'
	},
	{
		id: 'metr-horizon',
		logo: '/logos-ressources/metr.webp',
		title: { fr: 'Tâches à long horizon (METR)', en: 'Long-horizon tasks (METR)' },
		description: {
			fr: 'METR, organisme d’évaluation indépendant, mis à jour régulièrement. Un graphique qui montre que la durée des tâches que les IA savent accomplir seules croît de manière exponentielle.',
			en: 'METR, an independent evaluation organization, updated regularly. A chart showing that the length of tasks AIs can complete on their own is growing exponentially.'
		},
		url: 'https://metr.org/time-horizons/',
		langs: ['en'],
		category: 'comprendre',
		type: 'tool',
		subgroup: 'vue-ensemble'
	},
	{
		id: 'fli-safety-index-2026',
		logo: '/comprendre-le-risque/future-of-life-institute.png',
		title: { fr: 'AI Safety Index, été 2026', en: 'AI Safety Index, Summer 2026' },
		description: {
			fr: 'Future of Life Institute, juillet 2026. Des experts notent la sécurité de neuf entreprises d’IA : aucune ne dépasse C+, le français Mistral est dernier avec F.',
			en: 'Future of Life Institute, July 2026. Experts grade the safety practices of nine AI companies: none scores above C+, and France’s Mistral comes last with an F.'
		},
		url: 'https://futureoflife.org/fr/ai-safety-index-summer-2026/',
		langs: ['fr', 'en'],
		category: 'comprendre',
		type: 'article',
		subgroup: 'vue-ensemble',
		date: 'juillet 2026'
	},
	{
		id: 'agi-definition',
		title: {
			fr: 'Définition de l’Intelligence Artificielle Générale (IAG)',
			en: 'Definition of Artificial General Intelligence (AGI)'
		},
		description: {
			fr: 'Proposition d’un cadre pour mesurer la polyvalence cognitive d’un système d’IA et statuer sur ce qui constitue, ou non, une AGI.',
			en: 'A proposed framework to measure an AI system’s cognitive versatility and decide what does, or does not, count as AGI.'
		},
		url: 'https://www.agidefinition.ai/',
		langs: ['en'],
		category: 'comprendre',
		type: 'site',
		subgroup: 'aller-plus-loin',
		date: 'octobre 2025'
	},
	{
		id: 'aisafety-map',
		logo: '/logos-ressources/aisafety-map.webp',
		title: 'AI Safety Map',
		description: {
			fr: 'Carte interactive de l’écosystème de la sécurité de l’IA, avec un index de ressources associées.',
			en: 'Interactive map of the AI safety ecosystem, with an index of associated resources.'
		},
		url: 'https://www.aisafety.com/map',
		langs: ['en'],
		category: 'comprendre',
		type: 'tool',
		subgroup: 'aller-plus-loin',
		zone: 'ile'
	},
	{
		id: 'intl-safety-report',
		title: {
			fr: 'Rapport international sur la sécurité de l’IA 2026',
			en: 'International AI Safety Report 2026'
		},
		description: {
			fr: 'Plus de 100 experts de 30 pays, présidés par Yoshua Bengio, février 2026. La synthèse scientifique de référence sur ce que l’IA sait faire et les risques qu’elle pose. Version française disponible.',
			en: 'More than 100 experts from 30 countries, chaired by Yoshua Bengio, February 2026. The reference scientific synthesis on what AI can do and the risks it poses. French version available.'
		},
		url: 'https://internationalaisafetyreport.org/',
		langs: ['fr', 'en'],
		category: 'comprendre',
		type: 'article',
		subgroup: 'aller-plus-loin',
		date: 'février 2026'
	},
	{
		id: 'krakovna-spec-gaming',
		title: 'Specification gaming: the flip side of AI ingenuity',
		description: {
			fr: 'Krakovna et al. (DeepMind), 2020. Catalogue d’exemples où des systèmes atteignent l’objectif mesuré en violant son intention : la loi de Goodhart observée en pratique.',
			en: 'Krakovna et al. (DeepMind), 2020. Catalog of examples where systems achieve the measured objective by violating its intent: Goodhart’s law observed in practice.'
		},
		url: 'https://deepmindsafetyresearch.medium.com/specification-gaming-the-flip-side-of-ai-ingenuity-c85bdb0deeb4',
		langs: ['en'],
		category: 'comprendre',
		type: 'article',
		subgroup: 'aller-plus-loin',
		date: '2020'
	},

	// ── RISQUES EXISTENTIELS ────────────────────────────────
	{
		id: 'miri-briefing',
		logo: '/logos-ressources/miri.webp',
		title: 'Briefing on Extinction Threats (MIRI)',
		description: {
			fr: 'Synthèse courte du MIRI sur les arguments en faveur des risques d’extinction liés à l’IA. Bon point d’entrée pour les décideurs pressés.',
			en: 'MIRI’s short briefing on the arguments for AI extinction risks. A solid entry point for time-pressed policymakers.'
		},
		url: 'https://intelligence.org/briefing/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general'
	},
	{
		id: 'bengio-2024-arguments',
		title: {
			fr: 'Analyse de certains arguments avançant qu’il ne faut pas prendre la sécurité de l’IA au sérieux',
			en: 'Reasoning through arguments against taking AI safety seriously'
		},
		description: {
			fr: 'Yoshua Bengio, juillet 2024. Article approfondi en français qui passe en revue les principaux arguments minimisant les risques de l’IA et explique pourquoi chacun ne tient pas l’examen.',
			en: 'Yoshua Bengio, July 2024. In-depth article reviewing the main arguments downplaying AI risks and explaining why each fails on scrutiny.'
		},
		url: 'https://yoshuabengio.org/fr/blogue/analyse-de-certains-arguments-avancant-quil-ne-faut-pas-prendre-la-securite-de-lia-au',
		langs: ['fr', 'en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		date: 'juillet 2024'
	},
	{
		id: 'the-compendium-intro',
		logo: '/logos-ressources/the-compendium.webp',
		title: 'The Compendium (introduction)',
		description: {
			fr: 'Introduction synthétique en ligne aux risques existentiels de l’IA : un point d’entrée court avant d’aborder le document complet.',
			en: 'Short online introduction to AI existential risks ; a brief entry point before tackling the full document.'
		},
		url: 'https://www.thecompendium.ai/introduction',
		langs: ['en'],
		category: 'comprendre',
		type: 'site',
		subgroup: 'aller-plus-loin'
	},
	{
		id: 'miri-problem',
		logo: '/logos-ressources/miri.webp',
		title: 'The Problem (MIRI)',
		description: {
			fr: 'Énoncé complet du problème de l’alignement par le MIRI : pourquoi rendre une IA surhumaine sûre est extraordinairement difficile, et pourquoi le temps presse.',
			en: 'MIRI’s complete statement of the alignment problem: why making a superhuman AI safe is extraordinarily hard and why time is short.'
		},
		url: 'https://intelligence.org/the-problem/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general'
	},
	{
		id: 'miri-governance',
		logo: '/logos-ressources/miri.webp',
		title: 'AI Governance to Avoid Extinction (MIRI)',
		description: {
			fr: 'Propositions concrètes de gouvernance et scénario de moratoire mondial.',
			en: 'Concrete governance proposals and a global moratorium scenario.'
		},
		url: 'https://intelligence.org/2026/04/13/summary-ai-governance-to-avoid-extinction/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		zone: 'avant-poste'
	},
	{
		id: 'russell-berkeley',
		title: 'How to keep AI from killing us all',
		description: {
			fr: 'Stuart Russell (UC Berkeley), 2023. Pourquoi la sécurité de l’IA mobilise un ordre de grandeur de chercheurs et de moyens bien inférieur à la course aux capacités.',
			en: 'Stuart Russell (UC Berkeley), 2023. Why AI safety mobilises orders of magnitude fewer researchers and resources than the race for capabilities.'
		},
		url: 'https://vcresearch.berkeley.edu/news/how-keep-ai-killing-us-all',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		date: '2023'
	},
	{
		id: 'metr-openai-hf-incident',
		logo: '/logos-ressources/metr.webp',
		title:
			"Brief independent investigation of agents' behavior, reasoning and collaboration in the OpenAI / Hugging Face hacking incident",
		description: {
			fr: 'METR, organisme d’évaluation indépendant, août 2026. Rapport d’évaluation de l’incident Hugging Face.',
			en: 'METR, an independent evaluation organization, August 2026. Evaluation report on the Hugging Face incident.'
		},
		url: 'https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		date: 'août 2026'
	},

	// ── DÉCLARATIONS ────────────────────────────────────────
	{
		id: 'red-lines',
		logo: '/logos-ressources/cesia.webp',
		title: { fr: 'Lignes Rouges pour l’IA (CeSIA)', en: 'Red Lines for AI (CeSIA)' },
		description: {
			fr: 'CeSIA, sept. 2025. Propositions de limites à ne pas franchir dans le développement et le déploiement des IA avancées, à destination des décideurs internationaux.',
			en: 'CeSIA, Sept. 2025. Proposed limits not to be crossed in the development and deployment of advanced AI, aimed at international policymakers.'
		},
		url: 'https://red-lines.ai/',
		langs: ['fr'],
		category: 'declarations',
		type: 'declaration',
		date: 'septembre 2025'
	},
	{
		id: 'superintelligence-statement',
		logo: '/comprendre-le-risque/future-of-life-institute.png',
		title: {
			fr: 'Déclaration sur la Superintelligence (FLI)',
			en: 'Statement on Superintelligence (FLI)'
		},
		description: {
			fr: 'Appel international signé par des centaines de chercheurs et personnalités pour interdire le développement d’une superintelligence tant que sa sécurité n’est pas démontrée.',
			en: 'International call signed by hundreds of researchers and public figures to ban superintelligence development until its safety is demonstrated.'
		},
		url: 'https://superintelligence-statement.org/',
		langs: ['en'],
		category: 'declarations',
		type: 'declaration',
		date: 'octobre 2025'
	},
	{
		id: 'cais-statement',
		logo: '/comprendre-le-risque/center-for-ai-safety.png',
		title: 'Statement on AI Risk (CAIS)',
		description: {
			fr: '« La réduction du risque d’extinction lié à l’IA devrait être une priorité mondiale au même titre que les pandémies et la guerre nucléaire. »',
			en: '"Mitigating the risk of extinction from AI should be a global priority alongside other societal-scale risks such as pandemics and nuclear war."'
		},
		url: 'https://aistatement.com/',
		langs: ['en'],
		category: 'declarations',
		type: 'declaration',
		date: 'mai 2023'
	},

	// ── NEWSLETTERS / SUIVRE L’ACTU ─────────────────────────
	{
		id: 'pauseia-newsletter',
		logo: '/favicon.png',
		title: 'Pause IA',
		description: {
			fr: 'Newsletter mensuelle de Pause IA : actualités du mouvement, actions en cours et points sur la situation française.',
			en: 'Pause IA’s monthly newsletter: movement updates, ongoing actions and the French situation.'
		},
		url: 'https://pauseia.fr/fr/newsletters',
		langs: ['fr'],
		category: 'newsletters',
		type: 'newsletter',
		zone: 'monts'
	},
	{
		id: 'pauseai-global',
		logo: '/favicon.png',
		title: 'PauseAI Global',
		description: {
			fr: 'Organisation mère du mouvement à l’international : ressources, FAQ et coordination des branches nationales.',
			en: 'The movement’s international parent organisation: resources, FAQ and coordination of national branches.'
		},
		url: 'https://pauseai.info/',
		langs: ['en'],
		category: 'newsletters',
		type: 'org',
		zone: 'plaine'
	},
	{
		id: 'controlai',
		logo: '/logos-ressources/controlai.webp',
		title: 'ControlAI',
		description: {
			fr: 'Organisation britannique qui informe le grand public sur les risques d’une superintelligence. Sa newsletter relaie l’actualité de l’IA et ses campagnes pour une régulation contraignante.',
			en: 'UK organization informing the public about the risks of superintelligence. Its newsletter covers AI news and its campaigns for binding regulation.'
		},
		url: 'https://blog.controlai.org/',
		langs: ['en'],
		category: 'newsletters',
		type: 'org',
		extraTypes: ['newsletter'],
		zone: 'plaine'
	},
	{
		id: 'cesia',
		logo: '/logos-ressources/cesia.webp',
		title: {
			fr: 'Centre pour la Sécurité de l’IA (CeSIA)',
			en: 'French Center for AI Safety (CeSIA)'
		},
		description: {
			fr: 'Centre de recherche consacré à la prévention des risques majeurs liés à l’IA. Sa newsletter suit l’actualité de la recherche en sécurité de l’IA.',
			en: 'Research center dedicated to preventing major AI risks. Its newsletter follows the latest AI safety research.'
		},
		url: 'https://cesiafr.substack.com/',
		langs: ['fr'],
		category: 'newsletters',
		type: 'org',
		extraTypes: ['newsletter'],
		zone: 'village'
	},
	{
		id: 'transformer',
		title: 'Transformer',
		description: {
			fr: 'Synthèse hebdomadaire de l’actualité IA par Shakeel Hashim : réglementation, politique, recherche et incidents notables.',
			en: 'Weekly AI news roundup by Shakeel Hashim: regulation, politics, research and notable incidents.'
		},
		url: 'https://www.transformernews.ai/',
		langs: ['en'],
		category: 'newsletters',
		type: 'newsletter',
		zone: 'monts'
	},
	{
		id: 'contre-courant',
		title: 'À Contre-Courant',
		description: {
			fr: 'Newsletter en français de Romain Deléglise : analyses approfondies du problème de l’alignement et des risques existentiels liés à l’IA.',
			en: 'French-language newsletter by Romain Deléglise: in-depth analyses of the alignment problem and existential risks from AI.'
		},
		url: 'https://romaindeleglise.substack.com/',
		langs: ['fr'],
		category: 'newsletters',
		type: 'newsletter',
		zone: 'monts',
		fallbackText: 'À.C.'
	},

	// "Agir" / "Faire entendre votre voix" entries were removed from this page:
	// they duplicate calls to action that already live under /campagnes, /agir
	// and /rejoindre, surfacing them here blurred the page’s purpose
	// ("comprendre" / library of resources).

	// ── ENTRÉES "MAP-ONLY" (existing carte content kept for the map) ──
	{
		id: 'fli',
		logo: '/comprendre-le-risque/future-of-life-institute.png',
		title: 'Future of Life Institute',
		description: {
			fr: 'Institut de recherche et de plaidoyer sur les risques existentiels, à l’origine de la lettre ouverte de mars 2023.',
			en: 'Research and advocacy institute on existential risks, behind the March 2023 open letter.'
		},
		url: 'https://futureoflife.org/',
		langs: ['en'],
		category: 'newsletters',
		type: 'org',
		zone: 'plaine'
	},
	{
		id: 'cais',
		logo: '/comprendre-le-risque/center-for-ai-safety.png',
		title: 'Center for AI Safety (CAIS)',
		description: {
			fr: 'Recherche académique sur les risques catastrophiques liés à l’IA. Publie l’AI Safety Newsletter, une synthèse régulière de l’actualité.',
			en: 'Academic research on catastrophic AI risks. Publishes the AI Safety Newsletter, a regular news roundup.'
		},
		url: 'https://www.safe.ai/',
		langs: ['en'],
		category: 'newsletters',
		type: 'org',
		zone: 'village'
	},
	{
		id: 'ai-2027',
		title: 'AI 2027',
		description: {
			fr: 'Daniel Kokotajlo et al., avril 2025. Scénario détaillé, année par année, de l’impact d’IAs surhumaines sur la fin de la décennie.',
			en: 'Daniel Kokotajlo et al., April 2025. Detailed year-by-year scenario of superhuman AIs reshaping the end of the decade.'
		},
		url: 'https://ai-2027.com/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		zone: 'avant-poste',
		fallbackText: '2027',
		date: 'avril 2025'
	},
	{
		id: 'intelligence-curse',
		logo: '/logos-ressources/intelligence-curse.webp',
		title: 'The Intelligence Curse',
		description: {
			fr: 'Luke Drago et Rudolf Laine, avril 2025. Essai sur la perte graduelle du pouvoir humain à mesure que les IAs deviennent capables de remplacer les travailleurs.',
			en: 'Luke Drago and Rudolf Laine, April 2025. Essay on the gradual loss of human power as AIs become capable of replacing workers.'
		},
		url: 'https://intelligence-curse.ai/',
		langs: ['en'],
		category: 'risques',
		type: 'article',
		subgroup: 'general',
		zone: 'avant-poste',
		date: 'avril 2025'
	},
	{
		id: 'aisafety-info',
		logo: '/logos-ressources/aisafety-info.webp',
		title: 'AISafety.info',
		description: {
			fr: 'Wiki et FAQ communautaires sur la sécurité de l’IA : centaines de questions courantes, indexées et tenues à jour par des bénévoles.',
			en: 'Community-driven wiki and FAQ on AI safety: hundreds of common questions, indexed and kept up to date by volunteers.'
		},
		url: 'https://aisafety.info/',
		langs: ['en'],
		category: 'comprendre',
		type: 'site',
		subgroup: 'aller-plus-loin',
		zone: 'ile'
	},
	{
		id: 'pauseia-blog',
		logo: '/favicon.png',
		title: { fr: 'Blog Pause IA', en: 'Pause IA Blog' },
		description: {
			fr: 'Articles, analyses et tribunes publiés par Pause IA pour suivre l’actualité française de la sécurité de l’IA.',
			en: 'Articles, analyses and op-eds published by Pause IA to follow French AI safety news.'
		},
		url: 'https://pauseia.substack.com/',
		langs: ['fr'],
		category: 'newsletters',
		type: 'newsletter',
		zone: 'foret'
	}
]

// Injected at build time from `git log -1` on this file. See vite.config.ts.
// Declared inline so svelte-check picks it up without depending on app.d.ts.
declare const __RESOURCES_UPDATED__: string | undefined
export const RESOURCES_LAST_UPDATED: string =
	typeof __RESOURCES_UPDATED__ !== 'undefined' ? __RESOURCES_UPDATED__ : '2026-06-02'
