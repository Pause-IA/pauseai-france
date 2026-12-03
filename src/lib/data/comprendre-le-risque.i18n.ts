/**
 * Textes anglais de la page, et sélection selon la langue « Pourquoi l'IA pourrait échapper à notre
 * contrôle ».
 *
 * Pourquoi une surcouche et non un second jeu de données : les portraits, les
 * URL, les licences et l'ordre d'affichage ne changent pas d'une langue à
 * l'autre. Les dupliquer, c'est se condamner à les corriger deux fois. Ne sont
 * donc écrits ici que les textes, rapprochés des données françaises par une
 * clé stable (le nom, l'identifiant, l'adresse).
 *
 * Les citations sont le cas particulier. Hinton, Bengio, Russell, Hassabis,
 * Altman, Tegmark et Amodei ont parlé EN ANGLAIS : la page française donne une
 * traduction. Retraduire cette traduction vers l'anglais fabriquerait des
 * phrases qu'ils n'ont jamais prononcées, sous leur nom. Tant que la
 * formulation d'origine n'est pas retrouvée et vérifiée, la citation n'a pas
 * d'entrée ici, et la version anglaise ne l'affiche pas. Mieux vaut une page
 * anglaise avec moins de voix qu'une page anglaise avec des propos inventés.
 */
import type { Lang } from '$lib/i18n'
import {
	citationHinton,
	citations,
	etapes,
	objections,
	references,
	signataires,
	type Citation,
	type GroupeDeReferences,
	type Objection,
	type Signataire
} from './comprendre-le-risque'

/** Fonctions des signataires mis en avant, par nom. */
const FONCTIONS: Record<string, string> = {
	'Geoffrey Hinton': 'AI pioneer, Nobel Prize 2024',
	'Yoshua Bengio': 'Most cited researcher in the world',
	'Stuart Russell': 'Author of the standard textbook',
	'Sam Altman': 'CEO of OpenAI (ChatGPT)',
	'Demis Hassabis': 'CEO of Google DeepMind (Gemini)',
	'Dario Amodei': 'CEO of Anthropic (Claude)'
}

/**
 * Citations dont la formulation d'origine en anglais est établie.
 *
 * Vide pour l'instant : les sept sources sont hors du réseau autorisé de
 * l'environnement de développement, et aucune n'a pu être vérifiée. Une entrée
 * s'ajoute ici le jour où l'on tient le verbatim, avec sa source.
 */
const PROPOS: Record<
	string,
	{ titre: string; propos: string; source: string; url?: string; lienTexte?: string }
> = {
	// Verbatim relevé sur la page publique de ControlAI, qui le source à un
	// entretien MSNBC. À noter : la carte française attribue la même idée au
	// MIT Technology Review. Les deux entretiens datent de 2023 ; la version
	// anglaise pointe la source où ces mots exacts ont été relevés, plutôt que
	// celle d'une formulation voisine.
	'Geoffrey Hinton': {
		titre: 'Deep learning pioneer, Nobel Prize in Physics 2024',
		propos:
			'The idea that they might overtake us quite soon suddenly became much more plausible. For a long time I’d said that would be 30 to 50 years but now I think it may only be a few years.',
		source: 'Interview, 2023, after leaving Google.',
		url: 'https://www.ms.now/katy-tur/watch/godfather-of-ai-on-regulating-artificial-intelligence-things-are-incredibly-uncertain-172780101692',
		lienTexte: 'MSNBC'
	},
	'Yoshua Bengio': {
		titre: 'Turing Award, chaired the International AI Safety Report',
		propos:
			'There’s a reason that companies are saying this is going too fast, that we’re losing control.',
		source: 'On the latest laboratory tests, speaking to AFP, September 2026.',
		url: 'https://www.ctvnews.ca/sci-tech/article/were-losing-control-canadian-ai-pioneer-yoshua-bengio-warns/',
		lienTexte: 'Reported by CTV News'
	},
	'Sam Altman': {
		titre: 'CEO of OpenAI',
		propos:
			'My worst fears are that we cause, we the field, the technology, the industry, cause significant harm to the world.',
		source: 'US Senate judiciary subcommittee hearing, May 2023.',
		url: 'https://www.aljazeera.com/news/2023/5/17/five-key-takeaways-from-openais-ceo-sam-altmans-senate-hearing',
		lienTexte: 'Al Jazeera'
	},
	'Demis Hassabis': {
		titre: 'CEO of Google DeepMind, Nobel Prize in Chemistry 2024',
		propos:
			'We must take the risks of AI as seriously as other major global challenges, like climate change.',
		source: 'Interview, October 2023.',
		url: 'https://www.theguardian.com/technology/2023/oct/24/ai-risk-climate-crisis-google-deepmind-chief-demis-hassabis-regulation',
		lienTexte: 'The Guardian'
	},
	'Max Tegmark': {
		titre: 'Physicist at MIT, president of the Future of Life Institute',
		propos:
			'It’s not an arms race, it’s a suicide race where everybody loses if anybody’s AI goes out of control.',
		source: 'Lex Fridman Podcast #371, April 2023, at 47 min.'
	},
	'Dario Amodei': {
		titre: 'CEO of Anthropic',
		propos:
			'There’s a 25% chance that things go really, really badly. 75% chance that things go really, really well.',
		source: 'Interview, September 2025.',
		url: 'https://www.axios.com/2025/09/17/anthropic-dario-amodei-p-doom-25-percent',
		lienTexte: 'Axios'
	},
	/* L'anglais est ici l'original : la citation française en est la traduction.
	   Relevé sur la transcription automatique de la vidéo, à 0 min 13 s. */
	'Carl Feynman': {
		titre: 'Forty-five years an AI engineer, son of the physicist Richard Feynman',
		propos:
			'I think any reasonable person will eventually be talked into the position that P(doom) is pretty high.',
		source: 'Doom Debates interview, LessOnline conference, 4 July 2025.',
		url: 'https://www.youtube.com/watch?v=MmHy2NmbTPQ',
		lienTexte: 'Doom Debates'
	}
}

/** Les trois niveaux d'action, par titre français. */
const ETAPES: Record<string, { titre: string; texte: string }> = {
	'Interdire la course à la superintelligence incontrôlable': {
		titre: 'Ban the race to uncontrollable superintelligence',
		texte:
			'Draw a clear line: as long as there is no evidence that a system far above human capability would stay under control, building one deliberately must be prohibited, the way certain weapons are banned before anyone owns one.'
	},
	'Encadrer les capacités précurseurs les plus dangereuses': {
		titre: 'Restrict the most dangerous precursor capabilities',
		texte:
			'Some building blocks lead straight to loss of control: an AI that automates AI research, that runs cyberattacks on its own, or that helps design biological weapons. These specific capabilities can be restricted without holding back the beneficial uses of AI.'
	},
	'Vérifier, à l’échelle internationale': {
		titre: 'Verify, internationally',
		texte:
			'The computing power the most capable models need is concentrated in a few countries and rests on identifiable chips. That makes a regime of monitoring and inspection between states possible, on the model of what exists for nuclear and biological weapons.'
	}
}

/** Les objections courantes, par identifiant. */
const OBJECTIONS: Record<string, { question: string; reponse: string[] }> = {
	'science-fiction': {
		question: 'Is this not science fiction? An AI has neither will nor consciousness.',
		reponse: [
			'The risk requires neither consciousness nor hostility. It is enough for a highly competent system to pursue a badly specified objective effectively. A chess program does not “hate” its opponent; it beats it. The danger lies in competence aimed at a goal, not in any malice on the machine’s part.'
		]
	},
	debrancher: {
		question: 'If a system becomes dangerous, can we not simply unplug it?',
		reponse: [
			'A sufficiently capable system anticipates that it could be stopped, and any objective, whatever it is, is better pursued while still running. In testing, models have already tried to copy their own code or to deceive their evaluators in order to avoid replacement. Once a system is spread across many servers and built into useful processes, “unplugging” stops being a simple gesture.'
		]
	},
	'un-autre-le-fera': {
		question: 'If our country holds back, another will go ahead. What is the point?',
		reponse: [
			'Frontier development is concentrated today in a very small number of countries and companies. When one of them sets a demanding rule, it carries real weight, and it sets a precedent others can follow. The argument that someone else will do it anyway long served as a reason to do nothing about chemical and biological weapons; international bans ended up holding all the same.'
		]
	},
	innovation: {
		question: 'Will this not slow innovation and cost us the benefits of AI?',
		reponse: [
			'The measures in question do not target AI in general, but a narrow band: the deliberate construction of systems more competent than humans that nobody knows how to control, and a handful of dangerous precursor capabilities. The vast majority of uses, in medicine, in industry, in public services, is untouched. Regulating military nuclear technology did not prevent civil nuclear power.'
		]
	},
	gouvernements: {
		question: 'Why are governments doing nothing, if the risk is real?',
		reponse: [
			'Largely because they do not know the scale of the risk, or because they are focused on the economic and strategic upside of AI. On top of that comes a coordination problem: no state wants to look as though it is falling behind. The first step is therefore to inform public officials and to make the subject one that everybody knows about, which is the condition for any common action.'
		]
	}
}

/** Titres des groupes de références, par identifiant. */
const GROUPES: Record<string, string> = {
	declarations: 'Statements and official texts',
	mesures: 'What researchers measure',
	comportements: 'Behaviour already observed',
	parlements: 'What parliaments are already proposing',
	institutions: 'Institutions that could keep us in control',
	scenarios: 'Scenarios and explainers',
	agir: 'Act with us'
}

/** Présentation de chaque référence, par URL. */
const REFERENCES: Record<string, { titre?: string; meta: string }> = {
	'https://www.safe.ai/work/statement-on-ai-risk': {
		meta: 'Center for AI Safety, 2023. The statement and the list of its signatories.'
	},
	'https://www.gov.uk/government/publications/ai-safety-summit-2023-the-bletchley-declaration': {
		titre: 'The Bletchley Declaration',
		meta: 'AI Safety Summit, November 2023. Signed by some thirty countries, France among them.'
	},
	'https://www.gov.uk/government/publications/international-ai-safety-report-2025': {
		titre: 'International AI Safety Report 2025',
		meta: 'Chaired by Yoshua Bengio. The assessment endorsed by some thirty countries.'
	},
	'https://internationalaisafetyreport.org/sites/default/files/2026-02/rapport-international-sur-la-securite-de-l-ia-2026.pdf':
		{
			titre: 'International AI Safety Report 2026',
			meta: 'The next edition. This link is the French translation.'
		},
	'https://superintelligence-statement.org/': {
		titre: 'Statement on Superintelligence',
		meta: 'Future of Life Institute, October 2025. A call to prohibit the development of superintelligence until its safety is established.'
	},
	'https://www.presidentti.fi/en/a-call-for-control-of-frontier-ai-models/': {
		meta: 'A call led by Finland and Norway, September 2026. France is a signatory.'
	},
	'https://onu.diplomatie.gouv.fr/fr/intervention-de-jean-noel-barrot-ministre-de-leurope-et-des-affaires-etrangeres-au-conseil-de':
		{
			titre: 'Jean-Noël Barrot at the United Nations Security Council',
			meta: 'The French Minister for Europe and Foreign Affairs on AI and international security. The French position, in French.'
		},
	'https://arxiv.org/abs/2401.02843': {
		meta: 'AI Impacts, a survey of 2,778 researchers. The source of the probabilities quoted here.'
	},
	'https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf': {
		meta: 'AI Impacts, December 2024 wave. This is the survey the median probability of 10% comes from.'
	},
	'https://arxiv.org/abs/2310.17688': {
		meta: 'Bengio, Hinton, Russell et al., Science, 2024. The scientific consensus on extreme risks.'
	},
	'https://arxiv.org/abs/2412.04984': {
		meta: 'Apollo Research, 2024. Models that deliberately deceive their evaluators under test, and attempt to copy themselves elsewhere.'
	},
	'https://www.anthropic.com/research/agentic-misalignment': {
		meta: 'Anthropic, 2025. Systems that resort to blackmail under test to avoid being replaced.'
	},
	'https://images.controlai.com/ControlAI_UK_ASI_Bill_Ten_Minute_Rule.pdf': {
		meta: 'A British bill, September 2026, backed by more than 70 parliamentarians across parties.'
	},
	'https://www.sanders.senate.gov/wp-content/uploads/Ban-Artificial-Superintelligence-Act.pdf': {
		meta: 'Introduced by Senator Bernie Sanders and Representative Greg Casar, September 2026.'
	},
	'https://controlai.org/dip': {
		meta: 'ControlAI. An institutional plan to prevent the risk of extinction.'
	},
	'https://cesia.org/fr/publications/cesias-three-priorities-make-it-into-the-french-senates-ai-alignment-report/':
		{
			titre: 'Three CeSIA priorities in the French Senate report on alignment',
			meta: 'Centre pour la sécurité de l’IA, August 2026. Recommendations taken up by the French Senate. In French.'
		},
	'https://ai-2027.com': {
		meta: 'A detailed scenario, by former lab researchers, of a possible runaway in capabilities.'
	},
	'https://futureoflife.org/open-letter/pause-giant-ai-experiments/': {
		meta: 'Open letter from the Future of Life Institute, 2023, signed by more than 30,000 people.'
	},
	'https://www.youtube.com/watch?v=WhQViEjkg7s': {
		titre: 'An AI engineer: “This is it, the loss of control has begun”',
		meta: 'Interview with Maxime Fournes, president and co-founder of Pause IA, Le Futurologue, September 2026. An hour to get into the subject. In French.'
	},
	'https://ifanyonebuildsit.com': {
		meta: 'E. Yudkowsky and N. Soares, 2025. The case for loss of control, in plain language.'
	},
	'https://pauseia.fr': {
		meta: 'The French branch of PauseAI: our positions, our resources and our actions. In French.'
	},
	'https://pauseai.info': {
		meta: 'The international movement of which Pause IA is the French branch.'
	}
}

const anglais = (lang: Lang) => lang === 'en'

export const signatairesPour = (lang: Lang): Signataire[] =>
	anglais(lang)
		? signataires.map((s) => ({ ...s, titre: FONCTIONS[s.nom] ?? s.titre }))
		: signataires

/** Une citation traduite, ou `undefined` tant que l'original n'est pas établi. */
const citationPour = (c: Citation, lang: Lang): Citation | undefined => {
	if (!anglais(lang)) return c
	const en = PROPOS[c.nom]
	return en ? { ...c, ...en } : undefined
}

export const citationsPour = (lang: Lang): Citation[] =>
	citations.map((c) => citationPour(c, lang)).filter((c): c is Citation => Boolean(c))

export const citationHintonPour = (lang: Lang): Citation | undefined =>
	citationPour(citationHinton, lang)

export const etapesPour = (lang: Lang): { titre: string; texte: string }[] =>
	anglais(lang) ? etapes.map((e) => ETAPES[e.titre] ?? e) : etapes

export const objectionsPour = (lang: Lang): Objection[] =>
	anglais(lang) ? objections.map((o) => ({ ...o, ...(OBJECTIONS[o.id] ?? {}) })) : objections

export const referencesPour = (lang: Lang): GroupeDeReferences[] =>
	anglais(lang)
		? references.map((g) => ({
				...g,
				titre: GROUPES[g.id] ?? g.titre,
				references: g.references.map((r) => {
					const en = REFERENCES[r.url]
					// `francais` signale une ressource à part dans la langue de la page.
					// Sur la page française, l'exception est le français ; sur la page
					// anglaise, c'est l'inverse, et la mention est portée par `meta`.
					const { francais: _francais, ...reste } = r
					return en ? { ...reste, ...en } : reste
				})
			}))
		: references
