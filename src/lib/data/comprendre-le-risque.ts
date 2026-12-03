/**
 * Espace décideurs : la note de synthèse que nous laissons à un élu, à son
 * équipe ou à une administration.
 *
 * Page hors menu et hors sitemap : on y arrive par le lien que nous
 * partageons. Le contenu vit ici pour que la page reste un gabarit, et pour
 * qu'une mise à jour des sources ne demande pas de toucher à la mise en forme.
 */

/** Date de dernière vérification des chiffres et des liens, affichée en page. */
export const miseAJour = '2026-11-09'

// ── Signataires mis en avant de la déclaration du Center for AI Safety ──────

/**
 * Portrait libre de droits, issu de Wikimedia Commons.
 *
 * L'attribution se fait par le lien `page` : les licences Creative Commons
 * acceptent qu'elle soit satisfaite « par un lien vers une ressource qui porte
 * les informations requises » (CC BY 4.0, article 3.a.2), et la page du fichier
 * sur Commons porte l'auteur, la licence et son texte intégral.
 *
 * `auteur` et `licence` sont facultatifs : renseignés, ils s'affichent dans la
 * ligne de crédits, ce qui est plus courtois pour le photographe que le seul
 * lien. Vides, le crédit nomme Wikimedia Commons et renvoie à la page.
 *
 * `fichier` est un chemin sous /static, par exemple
 * « /comprendre-le-risque/geoffrey-hinton.jpg ».
 */
export interface Portrait {
	fichier: string
	/** Nom du photographe, tel qu'il figure sur la page du fichier. */
	auteur?: string
	/** Nom court de la licence, tel qu'il figure sur la page du fichier. */
	licence?: string
	/** Le texte de la licence, lié depuis le crédit. */
	licenceUrl?: string
	/** La page du fichier sur Commons, où licence et auteur sont vérifiables. */
	page: string
	/** Logo d'organisation (texte collectif) : affiché entier, sans crédit. */
	logo?: boolean
}

export interface Signataire {
	/** Initiales de repli, tant qu'aucun portrait n'est disponible. */
	initiales: string
	nom: string
	titre: string
	portrait?: Portrait
}

/**
 * Les portraits, rassemblés ici pour n'écrire qu'une fois le fichier, la page
 * de référence et, quand on les a, l'auteur et la licence.
 *
 * Les photos sont recadrées au carré et réduites à 256 px. Trois d'entre elles
 * (Hinton, Hassabis, Russell) sont sous CC BY-SA : toute version modifiée se
 * repartage sous la même licence, ce que la ligne de crédits indique.
 */
export const portraits: Record<string, Portrait> = {
	'mary-robinson': {
		fichier: '/comprendre-le-risque/mary-robinson.jpg',
		auteur: 'Embaixada dos EUA — Brasil',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:Mary_Robinson_in_2024_(cropped).jpg'
	},
	'lord-browne': {
		fichier: '/comprendre-le-risque/lord-browne.jpg',
		auteur: 'Roger Harris',
		licence: 'CC BY 3.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Official_portrait_of_Lord_Browne_of_Ladyton_crop_2,_2022.jpg'
	},
	'jason-matheny': {
		fichier: '/comprendre-le-risque/jason-matheny.jpg',
		auteur: 'Office of the Director of National Intelligence',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:Jason_Matheny,_IARPA_Director.jpg'
	},
	'tristan-harris': {
		fichier: '/comprendre-le-risque/tristan-harris.jpg',
		auteur: 'Stephen McCarthy / Collision via Sportsfile',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Tristan_Harris_at_Collision_Conf_2018_(cropped).jpg'
	},
	'holden-karnofsky': {
		fichier: '/comprendre-le-risque/holden-karnofsky.jpg',
		auteur: 'Noah Berger / Open Philanthropy',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Holden_Karnofsky_0.jpg'
	},
	'anthony-aguirre': {
		fichier: '/comprendre-le-risque/anthony-aguirre.jpg',
		auteur: 'Spadeborks',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Anthony_Aguirre_at_FAS_2026.jpg'
	},
	'bill-gates': {
		fichier: '/comprendre-le-risque/bill-gates.jpg',
		auteur: 'Commission européenne — photo : Lukasz Kobus',
		licence: 'CC BY 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Bill_Gates_-_2023_-_P062021-967902_(cropped).jpg'
	},
	'ilya-sutskever': {
		fichier: '/comprendre-le-risque/ilya-sutskever.jpg',
		auteur: 'Eladkarmel',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Ilya_Sutskever_and_Sam_Altman_in_TAU_(cropped).jpg'
	},
	'scott-aaronson': {
		fichier: '/comprendre-le-risque/scott-aaronson.jpg',
		auteur: 'Easy n',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:Scott_Aaronson_retouched.jpg'
	},
	'shane-legg': {
		fichier: '/comprendre-le-risque/shane-legg.jpg',
		auteur: 'Libor.burian',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Shane_Legg.jpg'
	},
	'dustin-moskovitz': {
		fichier: '/comprendre-le-risque/dustin-moskovitz.jpg',
		auteur: 'Dustin Moskovitz',
		licence: 'CC BY-SA 3.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Dustin_Moskovitz_Headshot.jpg'
	},
	'alexandr-wang': {
		fichier: '/comprendre-le-risque/alexandr-wang.jpg',
		auteur: 'Meta Platforms, Inc.',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Alexandr_Wang,_Chief_A.I._Officer,_Meta.jpg'
	},
	'greg-brockman': {
		fichier: '/comprendre-le-risque/greg-brockman.jpg',
		auteur: 'TechCrunch — photo : Steve Jennings',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Disrupt_SF_TechCrunch_Disrupt_San_Francisco_2019_-_Day_2_(48838200316)_(cropped).jpg'
	},
	'geoffrey-hinton': {
		fichier: '/comprendre-le-risque/geoffrey-hinton.jpg',
		auteur: 'Arthur Petron',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Geoffrey_E._Hinton,_2024_Nobel_Prize_Laureate_in_Physics_(cropped1).jpg'
	},
	'yoshua-bengio': {
		fichier: '/comprendre-le-risque/yoshua-bengio.jpg',
		auteur: 'Maryse Boyce',
		licence: 'CC BY 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Yoshua_Bengio_2019_cropped.jpg'
	},
	'demis-hassabis': {
		fichier: '/comprendre-le-risque/demis-hassabis.jpg',
		auteur: 'Arthur Petron',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Demis_Hassabis,_2024_Nobel_Prize_Laureate_in_Chemistry_(cropped).jpg'
	},
	'sam-altman': {
		fichier: '/comprendre-le-risque/sam-altman.jpg',
		auteur: 'TechCrunch',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Sam_Altman_CropEdit_James_Tamim.jpg'
	},
	'dario-amodei': {
		fichier: '/comprendre-le-risque/dario-amodei.jpg',
		auteur: 'TechCrunch',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Dario_Amodei_at_TechCrunch_Disrupt_2023_02_(cropped).jpg'
	},
	'stuart-russell': {
		fichier: '/comprendre-le-risque/stuart-russell.jpg',
		auteur: 'Bengt Oberger',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Stuart_Russell_01.jpg'
	},
	'max-tegmark': {
		fichier: '/comprendre-le-risque/max-tegmark.jpg',
		auteur: 'Web Summit',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Max_Tegmark_2024_(cropped).jpg'
	},
	// Portraits ajoutés pour /declarations (même source, même format).
	'alan-turing': {
		fichier: '/comprendre-le-risque/alan-turing.jpg',
		auteur: 'Elliott & Fry',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:Alan_Turing_(1951).jpg'
	},
	'norbert-wiener': {
		fichier: '/comprendre-le-risque/norbert-wiener.jpg',
		auteur: 'Konrad Jacobs',
		licence: 'CC BY-SA 2.0 DE',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/de/',
		page: 'https://commons.wikimedia.org/wiki/File:Norbert_wiener.jpg'
	},
	'stephen-hawking': {
		fichier: '/comprendre-le-risque/stephen-hawking.jpg',
		auteur: 'Intel Free Press',
		licence: 'CC BY-SA 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Stephen_Hawking_2013.png'
	},
	'eliezer-yudkowsky': {
		fichier: '/comprendre-le-risque/eliezer-yudkowsky.jpg',
		auteur: 'dossier de presse de « If Anyone Builds It, Everyone Dies »',
		licence: 'CC0',
		licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Eliezer_Yudkowsky_headshot,_2025.jpg'
	},
	'elon-musk': {
		fichier: '/comprendre-le-risque/elon-musk.jpg',
		auteur: 'Gage Skidmore',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Elon_Musk_-_54820081119_(3x4_cropped,_Rule_of_thirds).jpg'
	},
	'mustafa-suleyman': {
		fichier: '/comprendre-le-risque/mustafa-suleyman.jpg',
		auteur: 'Christopher Wilson',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Mustafa_Suleyman_photo_(cropped).jpg'
	},
	'antonio-guterres': {
		fichier: '/comprendre-le-risque/antonio-guterres.jpg',
		auteur: 'Département d’État des États-Unis',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:António_Guterres_United_Nations_Secretary-General_in_2024_(cropped).jpg'
	},
	'rishi-sunak': {
		fichier: '/comprendre-le-risque/rishi-sunak.jpg',
		auteur: 'Chris McAndrew',
		licence: 'CC BY 3.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/3.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Official_portrait_of_Rishi_Sunak_crop_2.jpg'
	},
	'ursula-von-der-leyen': {
		fichier: '/comprendre-le-risque/ursula-von-der-leyen.jpg',
		auteur: 'Parti populaire européen',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Ursula_von_der_Leyen_2024.jpg'
	},
	'vitalik-buterin': {
		fichier: '/comprendre-le-risque/vitalik-buterin.jpg',
		auteur: 'John Phillips (TechCrunch)',
		licence: 'CC BY 2.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Vitalik_Buterin_TechCrunch_London_2015_(cropped).jpg'
	},
	'roman-yampolskiy': {
		fichier: '/comprendre-le-risque/roman-yampolskiy.jpg',
		auteur: 'Université de Louisville',
		licence: 'Domaine public',
		page: 'https://commons.wikimedia.org/wiki/File:SCH1473_(52734656870)_(cropped).jpg'
	},
	'dan-hendrycks': {
		fichier: '/comprendre-le-risque/dan-hendrycks.jpg',
		auteur: 'TechCrunch',
		licence: 'CC BY 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Dan_Hendrycks_2025_(cropped).jpg'
	},
	'paul-christiano': {
		fichier: '/comprendre-le-risque/paul-christiano.jpg',
		auteur: 'Institute for Pure & Applied Mathematics (IPAM)',
		licence: 'CC BY 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:Paul_Christiano_-_Mechanistic_Estimation_-_IPAM_at_UCLA_-_0-34-09_(cropped).jpg'
	},
	'yuval-noah-harari': {
		fichier: '/comprendre-le-risque/yuval-noah-harari.jpg',
		auteur: 'Martin Kraft',
		licence: 'CC BY-SA 4.0',
		licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
		page: 'https://commons.wikimedia.org/wiki/File:MKr364751_Yuval_Noah_Harari_(Frankfurter_Buchmesse_2024).jpg'
	},
	// Logos des organisations à l'origine des textes collectifs : marques, pas
	// photos sous licence, d'où l'absence de crédit (page = site de l'organisation).
	'center-for-ai-safety': {
		fichier: '/comprendre-le-risque/center-for-ai-safety.png',
		page: 'https://safe.ai/',
		logo: true
	},
	'future-of-life-institute': {
		fichier: '/comprendre-le-risque/future-of-life-institute.png',
		page: 'https://futureoflife.org/',
		logo: true
	}
}

/** Un portrait est publiable dès qu'on a le fichier et sa page de référence. */
export const portraitComplet = (p?: Portrait): p is Portrait => Boolean(p && p.fichier && p.page)

/**
 * Six signataires : trois scientifiques indépendants, puis les trois
 * dirigeants qui construisent ces systèmes.
 *
 * La page n'en montrait que trois, et disait en prose, juste à côté, que les
 * PDG d'OpenAI, de Google DeepMind et d'Anthropic avaient signé aussi. La
 * crainte était que six portraits à égalité donnent l'image d'un appel porté
 * par ceux qui vendent ces systèmes.
 *
 * Mais la phrase ne faisait pas le travail du visage. Lire que « les
 * dirigeants ont signé » se survole ; voir Sam Altman sous le mot ChatGPT,
 * c'est comprendre d'un coup que l'alerte vient de l'intérieur. L'ordre tient
 * la hiérarchie que défendait la note d'origine : les chercheurs d'abord,
 * l'autorité vient d'eux. Les produits sont nommés parce qu'un lecteur qui
 * découvre le sujet connaît ChatGPT, pas OpenAI.
 */
export const signataires: Signataire[] = [
	{
		initiales: 'GH',
		nom: 'Geoffrey Hinton',
		titre: 'Pionnier de l’IA, prix Nobel 2024',
		portrait: portraits['geoffrey-hinton']
	},
	{
		initiales: 'YB',
		nom: 'Yoshua Bengio',
		titre: 'Chercheur le plus cité au monde',
		portrait: portraits['yoshua-bengio']
	},
	{
		initiales: 'SR',
		nom: 'Stuart Russell',
		titre: 'Auteur du manuel de référence',
		portrait: portraits['stuart-russell']
	},
	{
		initiales: 'SA',
		nom: 'Sam Altman',
		titre: 'PDG d’OpenAI (ChatGPT)',
		portrait: portraits['sam-altman']
	},
	{
		initiales: 'DH',
		nom: 'Demis Hassabis',
		titre: 'PDG de Google DeepMind (Gemini)',
		portrait: portraits['demis-hassabis']
	},
	{
		initiales: 'DA',
		nom: 'Dario Amodei',
		titre: 'PDG d’Anthropic (Claude)',
		portrait: portraits['dario-amodei']
	}
]

// ── Citations ───────────────────────────────────────────────────────────────

export interface Citation {
	initiales: string
	nom: string
	titre: string
	portrait?: Portrait
	propos: string
	/** Contexte de la citation, affiché sous le propos. */
	source: string
	/** Lien vers la source d'origine, quand elle est en ligne. */
	url?: string
	/** Texte du lien, quand il complète la source plutôt que de la remplacer. */
	lienTexte?: string
	/** Date affichée à droite de la source, en évidence (« mai 2023 »). */
	date?: string
	/** Autres propos de la même personne, affichés dans la même carte. */
	autres?: Extrait[]
}

/** Un propos et sa source, sans la personne (voir `Citation.autres`). */
export type Extrait = Pick<Citation, 'propos' | 'source' | 'url' | 'lienTexte' | 'date'>

export const citationHinton: Citation = {
	initiales: 'GH',
	nom: 'Geoffrey Hinton',
	portrait: portraits['geoffrey-hinton'],
	titre: 'Pionnier de l’apprentissage profond, prix Nobel de physique 2024',
	propos:
		'Longtemps j’ai dit que des IA capables de nous dépasser, c’était une affaire de trente à cinquante ans. Aujourd’hui je pense que ce pourrait n’être que quelques années.',
	source: 'Entretien, 2023, après son départ de Google.',
	url: 'https://www.ms.now/katy-tur/watch/godfather-of-ai-on-regulating-artificial-intelligence-things-are-incredibly-uncertain-172780101692',
	lienTexte: 'MSNBC'
}

export const citations: Citation[] = [
	{
		initiales: 'YB',
		nom: 'Yoshua Bengio',
		portrait: portraits['yoshua-bengio'],
		titre: 'Prix Turing, a présidé le Rapport international sur la sécurité de l’IA',
		propos: 'Nous sommes en train de perdre le contrôle.',
		source: 'À propos des derniers tests en laboratoire, propos à l’AFP, septembre 2026.',
		url: 'https://www.ctvnews.ca/sci-tech/article/were-losing-control-canadian-ai-pioneer-yoshua-bengio-warns/',
		lienTexte: 'Repris par CTV News'
	},
	{
		initiales: 'DH',
		nom: 'Demis Hassabis',
		portrait: portraits['demis-hassabis'],
		titre: 'PDG de Google DeepMind, prix Nobel de chimie 2024',
		propos:
			'Il faut prendre les risques de l’IA aussi au sérieux que les autres grands défis mondiaux, comme le changement climatique.',
		source: 'Entretien, octobre 2023.',
		url: 'https://www.theguardian.com/technology/2023/oct/24/ai-risk-climate-crisis-google-deepmind-chief-demis-hassabis-regulation',
		lienTexte: 'The Guardian'
	},
	{
		initiales: 'SA',
		nom: 'Sam Altman',
		portrait: portraits['sam-altman'],
		titre: 'PDG d’OpenAI',
		propos:
			'Ce que je redoute le plus, c’est que nous, le secteur, la technologie, l’industrie, causions un préjudice majeur au monde.',
		source: 'Audition devant le Sénat américain, mai 2023.',
		url: 'https://www.aljazeera.com/news/2023/5/17/five-key-takeaways-from-openais-ceo-sam-altmans-senate-hearing',
		lienTexte: 'Al Jazeera'
	},
	{
		initiales: 'MT',
		nom: 'Max Tegmark',
		portrait: portraits['max-tegmark'],
		titre: 'Physicien au MIT, président du Future of Life Institute',
		propos:
			'Ce n’est pas une course aux armements, c’est une course au suicide, où tout le monde perd si l’IA de quiconque échappe à tout contrôle.',
		source: 'Lex Fridman Podcast nº 371, avril 2023, à 47 min.'
	},
	{
		initiales: 'DA',
		nom: 'Dario Amodei',
		portrait: portraits['dario-amodei'],
		titre: 'PDG d’Anthropic',
		propos:
			'Il y a 25 % de chances que les choses tournent vraiment, vraiment mal. Et 75 % de chances qu’elles tournent vraiment, vraiment bien.',
		source: 'Entretien, septembre 2025.',
		url: 'https://www.axios.com/2025/09/17/anthropic-dario-amodei-p-doom-25-percent',
		lienTexte: 'Axios'
	},
	/* Pas de portrait : il n'a pas de photo sur Wikimedia Commons (vérifié le
	   3 décembre 2026). La carte affiche ses initiales, ce que le gabarit
	   prévoit. */
	{
		initiales: 'CF',
		nom: 'Carl Feynman',
		titre: 'Ingénieur en IA pendant quarante-cinq ans, fils du physicien Richard Feynman',
		propos:
			'Je pense que toute personne raisonnable finira par se ranger à l’idée que le risque de catastrophe est élevé.',
		source: 'Entretien pour Doom Debates, conférence LessOnline, 4 juillet 2025.',
		url: 'https://www.youtube.com/watch?v=MmHy2NmbTPQ',
		lienTexte: 'Doom Debates'
	}
]

// ── Ce qu'il faut faire ─────────────────────────────────────────────────────

export const etapes: { titre: string; texte: string }[] = [
	{
		titre: 'Interdire la course à la superintelligence incontrôlable',
		texte:
			'Poser une limite claire : tant qu’il n’existe pas de preuve qu’un système très au-dessus des capacités humaines resterait sous contrôle, son développement délibéré doit être interdit, comme on interdit certaines armes avant même d’en avoir une.'
	},
	{
		titre: 'Encadrer les capacités précurseurs les plus dangereuses',
		texte:
			'Certaines briques mènent directement à la perte de contrôle : une IA qui automatise la recherche en IA, qui mène seule des cyberattaques, ou qui aide à concevoir des armes biologiques. Ces capacités précises peuvent être restreintes sans freiner les usages bénéfiques de l’IA.'
	},
	{
		titre: 'Vérifier, à l’échelle internationale',
		texte:
			'Le calcul nécessaire aux modèles les plus puissants est concentré dans quelques pays et repose sur des puces identifiables. Cela rend possible un régime de surveillance et d’inspection entre États, sur le modèle de ce qui existe pour le nucléaire et les armes biologiques.'
	}
]

// ── Objections courantes ────────────────────────────────────────────────────

export interface Objection {
	id: string
	question: string
	reponse: string[]
}

export const objections: Objection[] = [
	{
		id: 'science-fiction',
		question: 'N’est-ce pas de la science-fiction ? Une IA n’a ni volonté ni conscience.',
		reponse: [
			'Le risque ne suppose ni conscience ni hostilité. Il suffit qu’un système très compétent poursuive efficacement un objectif mal spécifié. Un programme qui joue aux échecs ne « déteste » pas son adversaire ; il le bat. Le danger tient à la compétence dirigée vers un but, pas à une quelconque méchanceté de la machine.'
		]
	},
	{
		id: 'debrancher',
		question: 'Si un système devient dangereux, ne suffit-il pas de le débrancher ?',
		reponse: [
			'Un système suffisamment capable anticipe qu’on pourrait l’arrêter, et un objectif, quel qu’il soit, se poursuit mieux si l’on reste en fonctionnement. En test, des modèles ont déjà tenté de copier leur propre code ou de tromper leurs évaluateurs pour éviter d’être remplacés. Une fois un système répandu dans de nombreux serveurs et intégré à des processus utiles, « débrancher » cesse d’être un geste simple.'
		]
	},
	{
		id: 'un-autre-le-fera',
		question: 'Si notre pays s’abstient, un autre le fera. À quoi bon agir ?',
		reponse: [
			'Le développement de pointe est aujourd’hui concentré dans un très petit nombre de pays et d’entreprises. Quand l’un d’eux pose une règle exigeante, cela pèse réellement, et cela crée un précédent que d’autres peuvent suivre. L’argument du « de toute façon un autre le fera » a longtemps servi à ne rien faire sur les armes chimiques ou biologiques ; des interdictions internationales ont pourtant fini par tenir.'
		]
	},
	{
		id: 'innovation',
		question: 'Ne va-t-on pas freiner l’innovation et se priver des bénéfices de l’IA ?',
		reponse: [
			'Les mesures visées ne portent pas sur l’IA en général, mais sur une frange précise : la construction délibérée de systèmes plus compétents que l’humain que personne ne sait contrôler, et une poignée de capacités précurseurs dangereuses. L’immense majorité des usages, en médecine, dans l’industrie, dans les services publics, n’est pas concernée. Encadrer le nucléaire militaire n’a pas empêché le nucléaire civil.'
		]
	},
	{
		id: 'gouvernements',
		question: 'Pourquoi les gouvernements ne font-ils rien si le risque est réel ?',
		reponse: [
			'Pour une large part, parce qu’ils ne connaissent pas l’ampleur du risque, ou parce qu’ils se concentrent sur les retombées économiques et stratégiques de l’IA. S’y ajoute un problème de coordination : aucun État ne veut sembler prendre du retard. La première marche consiste donc à informer les responsables publics et à faire du sujet une question connue de tous, condition de toute action commune.'
		]
	}
]

// ── Pour approfondir ────────────────────────────────────────────────────────

export interface Reference {
	titre: string
	meta: string
	url: string
	/** Ressource en français. La quasi-totalité des sources de fond sont
	    anglophones : la page le dit une fois, et signale les exceptions
	    plutôt que de répéter « en anglais » sur douze entrées sur treize. */
	francais?: boolean
}

export interface GroupeDeReferences {
	id: string
	titre: string
	references: Reference[]
}

export const references: GroupeDeReferences[] = [
	{
		id: 'declarations',
		titre: 'Déclarations et textes officiels',
		references: [
			{
				titre: 'Statement on AI Risk',
				meta: 'Center for AI Safety, 2023. La déclaration et la liste de ses signataires.',
				url: 'https://www.safe.ai/work/statement-on-ai-risk'
			},
			{
				titre: 'Déclaration de Bletchley',
				meta: 'Sommet sur la sécurité de l’IA, novembre 2023. Signée par une trentaine de pays, dont la France.',
				url: 'https://www.gov.uk/government/publications/ai-safety-summit-2023-the-bletchley-declaration'
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2025',
				meta: 'Sous la présidence de Yoshua Bengio. L’état des lieux validé par une trentaine de pays.',
				url: 'https://www.gov.uk/government/publications/international-ai-safety-report-2025'
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2026',
				meta: 'L’édition suivante, et la seule disponible en français.',
				url: 'https://internationalaisafetyreport.org/sites/default/files/2026-02/rapport-international-sur-la-securite-de-l-ia-2026.pdf',
				francais: true
			},
			{
				titre: 'Déclaration sur la superintelligence',
				meta: 'Future of Life Institute, octobre 2025. Appel à interdire le développement de la superintelligence tant que sa sûreté n’est pas établie.',
				url: 'https://superintelligence-statement.org/'
			},
			{
				titre: 'A Call for Control of Frontier AI Models',
				meta: 'Appel porté par la Finlande et la Norvège, septembre 2026. La France en est signataire.',
				url: 'https://www.presidentti.fi/en/a-call-for-control-of-frontier-ai-models/'
			},
			{
				titre: 'Intervention de Jean-Noël Barrot au Conseil de sécurité des Nations unies',
				meta: 'Le ministre de l’Europe et des Affaires étrangères sur l’IA et la sécurité internationale. La position française, par la France.',
				url: 'https://onu.diplomatie.gouv.fr/fr/intervention-de-jean-noel-barrot-ministre-de-leurope-et-des-affaires-etrangeres-au-conseil-de',
				francais: true
			}
		]
	},
	{
		id: 'mesures',
		titre: 'Ce que mesurent les chercheurs',
		references: [
			{
				titre: 'Thousands of AI Authors on the Future of AI',
				meta: 'AI Impacts, enquête auprès de 2 778 chercheurs. La source des probabilités citées.',
				url: 'https://arxiv.org/abs/2401.02843'
			},
			{
				titre: 'Advanced AI according to 1 580 researchers',
				meta: 'AI Impacts, vague de décembre 2024. C’est l’enquête d’où vient la probabilité médiane de 10 % citée plus haut.',
				url: 'https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf'
			},
			{
				titre: 'Managing extreme AI risks amid rapid progress',
				meta: 'Bengio, Hinton, Russell et al., revue Science, 2024. Le consensus scientifique sur les risques extrêmes.',
				url: 'https://arxiv.org/abs/2310.17688'
			}
		]
	},
	{
		id: 'comportements',
		titre: 'Des comportements déjà observés',
		references: [
			{
				titre: 'Frontier Models are Capable of In-Context Scheming',
				meta: 'Apollo Research, 2024. Des modèles qui trompent délibérément leurs évaluateurs en test, et tentent de se copier ailleurs.',
				url: 'https://arxiv.org/abs/2412.04984'
			},
			{
				titre: 'Agentic Misalignment',
				meta: 'Anthropic, 2025. Des systèmes qui recourent au chantage en situation de test pour éviter d’être remplacés.',
				url: 'https://www.anthropic.com/research/agentic-misalignment'
			}
		]
	},
	{
		id: 'parlements',
		titre: 'Ce que proposent déjà des parlements',
		references: [
			{
				titre: 'Artificial Superintelligence Security Bill',
				meta: 'Proposition de loi britannique, septembre 2026, soutenue par plus de 70 parlementaires de plusieurs partis.',
				url: 'https://images.controlai.com/ControlAI_UK_ASI_Bill_Ten_Minute_Rule.pdf'
			},
			{
				titre: 'Ban Artificial Superintelligence Act',
				meta: 'Texte déposé par le sénateur Bernie Sanders et le représentant Greg Casar, septembre 2026.',
				url: 'https://www.sanders.senate.gov/wp-content/uploads/Ban-Artificial-Superintelligence-Act.pdf'
			}
		]
	},
	{
		id: 'institutions',
		titre: 'Quelles institutions pour garder le contrôle',
		references: [
			{
				titre: 'The Direct Institutional Plan',
				meta: 'ControlAI. Un plan institutionnel pour empêcher le risque d’extinction.',
				url: 'https://controlai.org/dip'
			},
			{
				titre: 'Trois priorités du CeSIA dans le rapport parlementaire sur l’alignement',
				meta: 'Centre pour la sécurité de l’IA, août 2026. Des recommandations reprises par le Sénat français.',
				url: 'https://cesia.org/fr/publications/cesias-three-priorities-make-it-into-the-french-senates-ai-alignment-report/',
				francais: true
			}
		]
	},
	{
		id: 'scenarios',
		titre: 'Scénarios et vulgarisation',
		references: [
			{
				titre: 'AI 2027',
				meta: 'Scénario détaillé, par d’anciens chercheurs des laboratoires, d’un emballement possible des capacités.',
				url: 'https://ai-2027.com'
			},
			{
				titre: 'Pause Giant AI Experiments',
				meta: 'Lettre ouverte du Future of Life Institute, 2023, signée par plus de 30 000 personnes.',
				url: 'https://futureoflife.org/open-letter/pause-giant-ai-experiments/'
			},
			{
				titre: 'Ingénieur en IA : « Ça y est, la perte de contrôle a commencé »',
				meta: 'Entretien avec Maxime Fournes, président et cofondateur de Pause IA, dans Le Futurologue, septembre 2026. Une heure pour entrer dans le sujet, en français.',
				url: 'https://www.youtube.com/watch?v=WhQViEjkg7s',
				francais: true
			},
			{
				titre: 'If Anyone Builds It, Everyone Dies',
				meta: 'E. Yudkowsky et N. Soares, 2025. L’argument de la perte de contrôle, en langage accessible.',
				url: 'https://ifanyonebuildsit.com'
			}
		]
	},
	{
		id: 'agir',
		titre: 'Agir avec nous',
		references: [
			{
				titre: 'Pause IA',
				meta: 'L’antenne française de PauseAI : nos positions, nos ressources et nos actions.',
				url: 'https://pauseia.fr',
				francais: true
			},
			{
				titre: 'PauseAI',
				meta: 'Le mouvement international dont Pause IA est la branche française.',
				url: 'https://pauseai.info'
			}
		]
	}
]

/**
 * Tous les portraits de la page, dans l'ordre d'apparition, sans doublon :
 * c'est la liste des crédits à afficher en bas de page.
 */
export const creditsPortraits: { nom: string; portrait: Portrait }[] = [
	...signataires.map((s) => ({ nom: s.nom, portrait: s.portrait })),
	{ nom: citationHinton.nom, portrait: citationHinton.portrait },
	...citations.map((c) => ({ nom: c.nom, portrait: c.portrait }))
]
	.filter((e): e is { nom: string; portrait: Portrait } => portraitComplet(e.portrait))
	.filter((e, i, tous) => tous.findIndex((x) => x.nom === e.nom) === i)
