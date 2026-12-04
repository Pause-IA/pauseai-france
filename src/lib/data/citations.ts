/**
 * Citations (/fr/citations) : ce que disent des risques de perte de
 * contrôle de l'IA les scientifiques, les dirigeants des laboratoires et des
 * personnalités, dans leurs propres mots.
 *
 * Reprend et complète le travail d'Antoine STM (branche « page-demissions »,
 * /faits/declarations), sans table Notion : les citations vivent ici, comme
 * celles de /comprendre-le-risque, et passent en revue de code.
 *
 * Règles pour ajouter une citation :
 * - une source en ligne, de préférence primaire (vidéo, transcription, texte de
 *   la personne, audition), ouverte et relue : le texte original doit y figurer ;
 * - `original` reprend ce texte mot pour mot (il n'est pas affiché : il sert à
 *   la relecture), `citation` en est la traduction fidèle (coupes signalées
 *   par […]) ;
 * - la fonction est celle d'aujourd'hui, avec « à l'époque » si elle a changé ;
 * - au plus quatre citations par personne (elles partagent une carte).
 * Le test tests/citations.test.ts vérifie la forme de chaque entrée.
 */
import { portraits, type Citation } from './comprendre-le-risque'
import { FONCTIONS, SOURCES, dateLisibleEn } from './citations.i18n'

export type CategorieDeclaration =
	'scientifiques' | 'labos' | 'politiques' | 'personnalites' | 'collectifs'

export const CATEGORIES: { value: CategorieDeclaration; label: string }[] = [
	{ value: 'scientifiques', label: 'Scientifiques' },
	{ value: 'labos', label: 'Dirigeants des labos' },
	{ value: 'politiques', label: 'Responsables politiques' },
	{ value: 'personnalites', label: 'Personnalités' },
	{ value: 'collectifs', label: 'Textes collectifs' }
]

export interface Declaration {
	/** Identifiant stable, sert aussi d'ancre : /fr/citations#hinton-2023. */
	id: string
	/** La personne, ou le nom du texte collectif. */
	auteur: string
	/** Sa fonction, ou qui a signé le texte collectif. */
	fonction: string
	categorie: CategorieDeclaration
	/** AAAA, AAAA-MM ou AAAA-MM-JJ : sert au tri et à la ligne de source. */
	date: string
	/** En français. */
	citation: string
	/** Le texte dans sa langue d'origine, si la citation est traduite. */
	original?: string
	source: {
		/** Contexte, sans la date (affichée à part) : « Entretien à CBS. » */
		titre: string
		url: string
		/** Texte du lien : le média ou la source. */
		lien: string
	}
	/** Clé d'un portrait de src/lib/data/comprendre-le-risque.ts. */
	portrait?: keyof typeof portraits
}

const initiales = (nom: string) =>
	nom
		.split(/[\s-]+/)
		.filter((m) => /^\p{Lu}/u.test(m))
		.map((m) => m[0])
		.slice(0, 2)
		.join('')

/** Adapte une déclaration à la carte de citation de la charte. */
/**
 * En anglais, on affiche le texte original de la personne, jamais une
 * retraduction de notre traduction : sur une page de citations, des mots que
 * l'intéressé n'a pas prononcés n'ont rien à faire. Nos propres textes
 * (fonction, intitulé de source) passent par citations.i18n.ts, et retombent
 * sur le français si la traduction manque, ce qui se voit.
 */
export function versCitation(d: Declaration, en = false): Citation {
	return {
		initiales: initiales(d.auteur),
		nom: d.auteur,
		titre: en ? (FONCTIONS[d.fonction] ?? d.fonction) : d.fonction,
		portrait: d.portrait ? portraits[d.portrait] : undefined,
		propos: en ? (d.original ?? d.citation) : d.citation,
		source: en ? (SOURCES[d.source.titre] ?? d.source.titre) : d.source.titre,
		url: d.source.url,
		lienTexte: d.source.lien,
		date: en ? dateLisibleEn(d.date) : dateLisible(d.date)
	}
}

const MOIS = [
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

/** « 2023-05-27 » ou « 2023-05 » → « mai 2023 » ; « 1951 » → « 1951 ». */
export function dateLisible(date: string): string {
	const [annee, mois] = date.split('-')
	return mois ? `${MOIS[Number(mois) - 1]} ${annee}` : annee
}

/**
 * Une carte par personne : ses citations de la plus récente à la plus
 * ancienne, et les personnes rangées selon leur citation la plus récente.
 * La fonction affichée est celle de la citation la plus récente.
 */
export function parPersonne(
	liste: Declaration[],
	en = false
): { id: string; citation: Citation }[] {
	const recentes = [...liste].sort((a, b) => b.date.localeCompare(a.date))
	const groupes = new Map<string, Declaration[]>()
	for (const d of recentes) groupes.set(d.auteur, [...(groupes.get(d.auteur) ?? []), d])
	return [...groupes.values()].map(([premiere, ...autres]) => ({
		id: premiere.id,
		citation: {
			...versCitation(premiere, en),
			autres: autres.map((d) => {
				const { propos, source, url, lienTexte, date } = versCitation(d, en)
				return { propos, source, url, lienTexte, date }
			})
		}
	}))
}

export const declarations: Declaration[] = [
	{
		id: 'bletchley-2023',
		auteur: 'Déclaration de Bletchley',
		fonction:
			'Texte signé par 28 pays, dont la France, les États-Unis et la Chine, et par l’Union européenne',
		categorie: 'collectifs',
		date: '2023-11-01',
		citation:
			'Des risques substantiels peuvent naître d’un mésusage intentionnel ou de problèmes de contrôle non intentionnels liés à l’alignement sur l’intention humaine. […] Il existe un potentiel de dommages graves, voire catastrophiques, délibérés ou non, découlant des capacités les plus significatives de ces modèles d’IA.',
		original:
			'Substantial risks may arise from potential intentional misuse or unintended issues of control relating to alignment with human intent. […] There is potential for serious, even catastrophic, harm, either deliberate or unintentional, stemming from the most significant capabilities of these AI models.',
		source: {
			titre: 'Déclaration du sommet sur la sécurité de l’IA de Bletchley Park.',
			url: 'https://www.gov.uk/government/publications/ai-safety-summit-2023-the-bletchley-declaration/the-bletchley-declaration-by-countries-attending-the-ai-safety-summit-1-2-november-2023',
			lien: 'gov.uk'
		}
	},
	{
		id: 'pause-giant-2023',
		auteur: 'Lettre « Pause Giant AI Experiments »',
		fonction:
			'Lettre ouverte du Future of Life Institute, signée par plus de 30 000 personnes, dont Yoshua Bengio et Stuart Russell',
		categorie: 'collectifs',
		date: '2023-03-22',
		citation:
			'Ces derniers mois ont vu les laboratoires d’IA enfermés dans une course hors de contrôle pour développer et déployer des esprits numériques toujours plus puissants, que personne — pas même leurs créateurs — ne peut comprendre, prévoir ou contrôler de façon fiable. […] Devons-nous développer des esprits non humains qui pourraient un jour nous surpasser en nombre et en intelligence, nous rendre obsolètes et nous remplacer ? Devons-nous risquer de perdre le contrôle de notre civilisation ?',
		original:
			'Recent months have seen AI labs locked in an out-of-control race to develop and deploy ever more powerful digital minds that no one – not even their creators – can understand, predict, or reliably control. […] Should we develop nonhuman minds that might eventually outnumber, outsmart, obsolete and replace us? Should we risk loss of control of our civilization?',
		source: {
			titre: 'Lettre ouverte du Future of Life Institute.',
			url: 'https://futureoflife.org/open-letter/pause-giant-ai-experiments/',
			lien: 'futureoflife.org'
		}
	},
	{
		id: 'turing-1951',
		auteur: 'Alan Turing',
		fonction: 'Mathématicien, pionnier de l’informatique et de l’intelligence artificielle',
		categorie: 'scientifiques',
		date: '1951',
		citation:
			'Il semble probable qu’une fois la méthode de pensée des machines lancée, il ne lui faudrait pas longtemps pour dépasser nos faibles capacités. […] À un certain stade, par conséquent, il faudrait s’attendre à ce que les machines prennent le contrôle.',
		original:
			'It seems probable that once the machine thinking method had started, it would not take long to outstrip our feeble powers. […] At some stage therefore we should have to expect the machines to take control, in the way that is mentioned in Samuel Butler’s “Erewhon”.',
		source: {
			titre:
				'Conférence « Intelligent Machinery, A Heretical Theory », Manchester (citée dans Philosophy & Technology, Springer, 2023).',
			url: 'https://link.springer.com/article/10.1007/s13347-023-00650-7',
			lien: 'Springer'
		},
		portrait: 'alan-turing'
	},
	{
		id: 'wiener-1960',
		auteur: 'Norbert Wiener',
		fonction: 'Mathématicien au MIT, fondateur de la cybernétique',
		categorie: 'scientifiques',
		date: '1960-05-06',
		citation:
			'Si, pour atteindre nos objectifs, nous utilisons un agent mécanique dont nous ne pouvons pas efficacement entraver le fonctionnement une fois que nous l’avons lancé, parce que l’action est si rapide et irrévocable que nous n’avons pas les données pour intervenir avant qu’elle ne soit achevée, alors nous ferions bien d’être tout à fait sûrs que le but inscrit dans la machine est celui que nous désirons réellement, et non une simple imitation colorée de celui-ci.',
		original:
			'If we use, to achieve our purposes, a mechanical agency with whose operation we cannot efficiently interfere once we have started it, because the action is so fast and irrevocable that we have not the data to intervene before the action is complete, then we had better be quite sure that the purpose put into the machine is the purpose which we really desire and not merely a colorful imitation of it.',
		source: {
			titre: '« Some Moral and Technical Consequences of Automation », revue Science, vol. 131.',
			url: 'https://www.cs.umd.edu/users/gasarch/BLOGPAPERS/moral.pdf',
			lien: 'Science (PDF)'
		},
		portrait: 'norbert-wiener'
	},
	{
		id: 'good-1965',
		auteur: 'Irving John Good',
		fonction: 'Mathématicien, ancien cryptanalyste de Bletchley Park aux côtés de Turing',
		categorie: 'scientifiques',
		date: '1965',
		citation:
			'Ainsi, la première machine ultra-intelligente est la dernière invention que l’homme aura jamais besoin de faire, à condition que la machine soit assez docile pour nous dire comment la garder sous contrôle.',
		original:
			'Thus the first ultraintelligent machine is the last invention that man need ever make, provided that the machine is docile enough to tell us how to keep it under control.',
		source: {
			titre:
				'« Speculations Concerning the First Ultraintelligent Machine », Advances in Computers, vol. 6.',
			url: 'https://quoteinvestigator.com/2022/01/04/ultraintelligent/',
			lien: 'Quote Investigator'
		}
	},
	{
		id: 'hawking-2014',
		auteur: 'Stephen Hawking',
		fonction: 'Physicien théoricien, Université de Cambridge',
		categorie: 'scientifiques',
		date: '2014-12-02',
		citation:
			'Le développement d’une intelligence artificielle complète pourrait signifier la fin de l’espèce humaine. […] Elle prendrait son essor d’elle-même et se reconcevrait à un rythme toujours plus rapide. Les humains, limités par une lente évolution biologique, ne pourraient pas rivaliser et seraient supplantés.',
		original:
			'The development of full artificial intelligence could spell the end of the human race. […] It would take off on its own, and re-design itself at an ever increasing rate. Humans, who are limited by slow biological evolution, couldn’t compete, and would be superseded.',
		source: {
			titre: 'Entretien à la BBC.',
			url: 'https://www.bbc.com/news/technology-30290540',
			lien: 'BBC'
		},
		portrait: 'stephen-hawking'
	},
	{
		id: 'hinton-2023',
		auteur: 'Geoffrey Hinton',
		fonction: 'Pionnier de l’apprentissage profond, prix Nobel de physique 2024',
		categorie: 'scientifiques',
		date: '2023-05-01',
		citation:
			'Longtemps j’ai dit que des IA capables de nous dépasser, c’était une affaire de trente à cinquante ans. Aujourd’hui je pense que ce pourrait n’être que quelques années.',
		original:
			'The idea that this stuff could actually get smarter than people — a few people believed that. But most people thought it was way off. And I thought it was way off. I thought it was 30 to 50 years or even longer away. Obviously, I no longer think that.',
		source: {
			titre: 'Entretien après son départ de Google.',
			url: 'https://www.nbcnews.com/tech/tech-news/artificial-intelligence-pioneer-leaves-google-warns-technologys-future-rcna82242',
			lien: 'NBC News'
		},
		portrait: 'geoffrey-hinton'
	},
	{
		id: 'hinton-2024',
		auteur: 'Geoffrey Hinton',
		fonction:
			'Prix Nobel de physique 2024 et prix Turing 2018, professeur émérite à l’Université de Toronto',
		categorie: 'scientifiques',
		date: '2024-12-10',
		citation:
			'Il existe aussi une menace existentielle à plus long terme, qui surgira lorsque nous créerons des êtres numériques plus intelligents que nous. Nous n’avons aucune idée de si nous pourrons en garder le contrôle. […] Nous avons besoin de toute urgence de recherches sur la façon d’empêcher ces nouveaux êtres de vouloir prendre le contrôle. Ce n’est plus de la science-fiction.',
		original:
			'There is also a longer term existential threat that will arise when we create digital beings that are more intelligent than ourselves. We have no idea whether we can stay in control. […] We urgently need research on how to prevent these new beings from wanting to take control. They are no longer science fiction.',
		source: {
			titre: 'Discours au banquet du prix Nobel, Stockholm.',
			url: 'https://www.nobelprize.org/prizes/physics/2024/hinton/speech/',
			lien: 'NobelPrize.org'
		},
		portrait: 'geoffrey-hinton'
	},
	{
		id: 'bengio-2025',
		auteur: 'Yoshua Bengio',
		fonction:
			'Prix Turing 2018, professeur à l’Université de Montréal, fondateur de Mila et de LawZero',
		categorie: 'scientifiques',
		date: '2025-06-12',
		citation:
			'Si nous continuons sur la voie actuelle, celle de construire des systèmes agentiques, nous jouons en gros à la roulette russe avec l’humanité.',
		original:
			'If we continue on the current path of building agentic systems, we are basically playing Russian roulette with humanity.',
		source: {
			titre: 'Propos recueillis par la MIT Technology Review.',
			url: 'https://www.technologyreview.com/2025/06/12/1118189/ai-agents-manus-control-autonomy-operator-openai/',
			lien: 'MIT Technology Review'
		},
		portrait: 'yoshua-bengio'
	},

	{
		id: 'russell-2023',
		auteur: 'Stuart Russell',
		fonction:
			'Professeur d’informatique à l’Université de Californie à Berkeley, coauteur du manuel de référence en IA',
		categorie: 'scientifiques',
		date: '2023-07-25',
		citation:
			'Alan Turing, le fondateur de l’informatique, a averti en 1951 qu’une fois que l’IA « dépasse nos faibles capacités […], il faudrait s’attendre à ce que les machines prennent le contrôle ». Nous avons à peu près complètement ignoré cet avertissement. […] L’essentiel de mon travail depuis dix ans porte sur le problème du contrôle : comment conserver le pouvoir, pour toujours, sur des entités plus puissantes que nous ?',
		original:
			'Alan Turing, the founder of computer science, warned in 1951 that once AI “outstrips our feeble powers ... we should have to expect the machines to take control.” We have pretty much completely ignored this warning. […] most of my work over the last decade has been on the problem of control: how do we maintain power, forever, over entities more powerful than ourselves?',
		source: {
			titre: 'Audition devant la commission judiciaire du Sénat américain.',
			url: 'https://aima.eecs.berkeley.edu/~russell/papers/russell-senate23-oral.pdf',
			lien: 'Berkeley (PDF)'
		},
		portrait: 'stuart-russell'
	},
	{
		id: 'tegmark-2023',
		auteur: 'Max Tegmark',
		fonction: 'Professeur de physique au MIT, président du Future of Life Institute',
		categorie: 'scientifiques',
		date: '2023-04-13',
		citation:
			'Ce n’est pas une course aux armements, c’est une course au suicide, où tout le monde perd si l’IA de quiconque échappe à tout contrôle.',
		original:
			'This isn’t an arms race, it’s a suicide race where everybody loses if anybody’s AI goes out of control',
		source: {
			titre: 'Podcast de Lex Fridman nº 371, vers 54 min.',
			url: 'https://www.youtube.com/watch?v=VcVfceTsD0A&t=3230s',
			lien: 'Lex Fridman Podcast'
		},
		portrait: 'max-tegmark'
	},
	{
		id: 'yudkowsky-2023',
		auteur: 'Eliezer Yudkowsky',
		fonction: 'Chercheur, cofondateur du Machine Intelligence Research Institute (MIRI)',
		categorie: 'scientifiques',
		date: '2023-03-29',
		citation:
			'Beaucoup de chercheurs qui travaillent sur ces questions, moi compris, s’attendent à ce que le résultat le plus probable de la construction d’une IA surhumainement intelligente […] soit que littéralement tout le monde sur Terre meure.',
		original:
			'Many researchers steeped in these issues, including myself, expect that the most likely result of building a superhumanly smart AI, under anything remotely like the current circumstances, is that literally everyone on Earth will die.',
		source: {
			titre: 'Tribune dans TIME.',
			url: 'https://time.com/6266923/ai-eliezer-yudkowsky-open-letter-not-enough/',
			lien: 'TIME'
		},
		portrait: 'eliezer-yudkowsky'
	},
	{
		id: 'declaration-cais-2023',
		auteur: 'Déclaration sur le risque de l’IA (Center for AI Safety)',
		fonction:
			'Texte collectif signé par des centaines de chercheurs et de dirigeants de l’IA, dont Hinton, Bengio, Altman, Amodei et Hassabis',
		categorie: 'collectifs',
		date: '2023-05-30',
		citation:
			'Réduire le risque d’extinction lié à l’IA devrait être une priorité mondiale, au même titre que d’autres risques à l’échelle de la société, comme les pandémies et la guerre nucléaire.',
		original:
			'Mitigating the risk of extinction from AI should be a global priority alongside other societal-scale risks such as pandemics and nuclear war.',
		source: {
			titre: 'Statement on AI Risk, Center for AI Safety.',
			url: 'https://aistatement.com/',
			lien: 'aistatement.com'
		},
		portrait: 'center-for-ai-safety'
	},
	{
		id: 'altman-2015',
		auteur: 'Sam Altman',
		fonction: 'PDG d’OpenAI (à l’époque président de Y Combinator)',
		categorie: 'labos',
		date: '2015-02-25',
		citation:
			'Le développement d’une intelligence artificielle surhumaine est probablement la plus grande menace pour la survie de l’humanité.',
		original:
			'Development of superhuman machine intelligence (SMI) is probably the greatest threat to the continued existence of humanity.',
		source: {
			titre: 'Billet de blog « Machine intelligence, part 1 ».',
			url: 'https://blog.samaltman.com/machine-intelligence-part-1',
			lien: 'Blog de Sam Altman'
		},
		portrait: 'sam-altman'
	},
	{
		id: 'altman-2023',
		auteur: 'Sam Altman',
		fonction: 'PDG d’OpenAI',
		categorie: 'labos',
		date: '2023-01-12',
		citation:
			'Et le pire scénario, et je pense qu’il est important de le dire, c’est en gros l’extinction des feux pour nous tous.',
		original:
			'And the bad case — and I think this is important to say — is, like, lights out for all of us.',
		source: {
			titre: 'Entretien avec StrictlyVC (rapporté par TechCrunch).',
			url: 'https://techcrunch.com/2023/01/17/that-microsoft-deal-isnt-exclusive-video-is-coming-and-more-from-openai-ceo-sam-altman/',
			lien: 'TechCrunch'
		},
		portrait: 'sam-altman'
	},
	{
		id: 'amodei-2026',
		auteur: 'Dario Amodei',
		fonction: 'PDG et cofondateur d’Anthropic',
		categorie: 'labos',
		date: '2026-01',
		citation:
			'La technologie, elle, se moque de ce qui est à la mode, et nous sommes considérablement plus proches d’un danger réel en 2026 que nous ne l’étions en 2023.',
		original:
			'The technology itself doesn’t care about what is fashionable, and we are considerably closer to real danger in 2026 than we were in 2023.',
		source: {
			titre: 'Essai « The Adolescence of Technology », blog personnel.',
			url: 'https://www.darioamodei.com/essay/the-adolescence-of-technology',
			lien: 'darioamodei.com'
		}
	},
	{
		id: 'legg-2025',
		auteur: 'Shane Legg',
		fonction: 'Cofondateur de Google DeepMind, où il dirige les recherches sur l’IA générale',
		categorie: 'labos',
		date: '2025-01',
		citation:
			'[Au sujet de sa prédiction d’une IA de niveau humain en 2028] Cela me semble toujours à peu près juste. Ce qui signifie désormais 50 % de chances d’IA générale dans les trois prochaines années !',
		original:
			'[Speaking about his previous prediction of human level AI by 2028] Still seems about right to me. Of course this now means a 50% chance of AGI in the next 3 years!',
		portrait: 'shane-legg',
		source: {
			titre: 'Message publié sur X.',
			url: 'https://x.com/ShaneLegg/status/1877726711027990738',
			lien: 'X'
		}
	},
	{
		id: 'hinton-2026',
		auteur: 'Geoffrey Hinton',
		fonction: 'Pionnier de l’apprentissage profond, prix Nobel de physique 2024',
		categorie: 'scientifiques',
		date: '2026-01',
		citation:
			'Il semble assez probable que, si l’IA prend le dessus sur les humains, il n’y ait pas de retour en arrière.',
		original:
			'It seems quite likely that if AI does take over from people, there’s no coming back.',
		source: {
			titre: 'Extrait d’entretien vidéo diffusé par ControlAI.',
			url: 'https://x.com/ControlAI/status/2011756669089280040',
			lien: 'X'
		}
	},
	{
		id: 'amodei-2023',
		auteur: 'Dario Amodei',
		fonction: 'PDG et cofondateur d’Anthropic',
		categorie: 'labos',
		date: '2023-08-08',
		citation:
			'Il y aura des modèles puissants. Ils seront agentiques. Nous nous en approchons. Si un tel modèle voulait semer le chaos et détruire l’humanité ou que sais-je, nous n’aurions en gros aucun moyen de l’en empêcher.',
		original:
			'There will be powerful models. They will be agentic. We’re getting towards them. If such a model wanted to wreak havoc and destroy humanity or whatever, we have basically no ability to stop it.',
		source: {
			titre: 'Podcast de Dwarkesh Patel.',
			url: 'https://www.dwarkesh.com/p/dario-amodei',
			lien: 'Dwarkesh Podcast'
		},
		portrait: 'dario-amodei'
	},
	{
		id: 'amodei-2025',
		auteur: 'Dario Amodei',
		fonction: 'PDG et cofondateur d’Anthropic',
		categorie: 'labos',
		date: '2025-09-17',
		citation: 'Je pense qu’il y a 25 % de chances que les choses tournent vraiment, vraiment mal.',
		original: 'I think there’s a 25% chance that things go really, really badly.',
		source: {
			titre: 'Axios AI+ DC Summit.',
			url: 'https://www.axios.com/2025/09/17/anthropic-dario-amodei-p-doom-25-percent',
			lien: 'Axios'
		},
		portrait: 'dario-amodei'
	},
	{
		id: 'hassabis-2023',
		auteur: 'Demis Hassabis',
		fonction: 'PDG de Google DeepMind, prix Nobel de chimie 2024',
		categorie: 'labos',
		date: '2023-10-24',
		citation:
			'Nous devons prendre les risques de l’IA aussi au sérieux que les autres grands défis mondiaux, comme le changement climatique. Il a fallu trop de temps à la communauté internationale pour coordonner une réponse mondiale efficace, et nous en vivons aujourd’hui les conséquences. Nous ne pouvons pas nous permettre le même retard avec l’IA.',
		original:
			'We must take the risks of AI as seriously as other major global challenges, like climate change. It took the international community too long to coordinate an effective global response to this, and we’re living with the consequences of that now. We can’t afford the same delay with AI.',
		source: {
			titre: 'Entretien au Guardian.',
			url: 'https://www.theguardian.com/technology/2023/oct/24/ai-risk-climate-crisis-google-deepmind-chief-demis-hassabis-regulation',
			lien: 'The Guardian'
		},
		portrait: 'demis-hassabis'
	},
	{
		id: 'musk-2023',
		auteur: 'Elon Musk',
		fonction: 'Cofondateur d’OpenAI, fondateur de xAI',
		categorie: 'labos',
		date: '2023-11-01',
		citation:
			'Pour la première fois de l’histoire humaine, nous avons affaire à quelque chose qui sera bien plus intelligent que nous. Je ne suis pas certain que nous puissions contrôler une telle chose […]. Je pense que c’est l’un des risques existentiels auxquels nous faisons face, et potentiellement le plus pressant.',
		original:
			'Here we are for the first time, really in human history, with something that is going to be far more intelligent than us. It’s not clear to me if we can control such a thing […]. But I do think it’s one of the existential risks that we face and it is potentially the most pressing one',
		source: {
			titre: 'Déclaration au sommet sur la sécurité de l’IA de Bletchley Park.',
			url: 'https://thenationalnews.com/business/technology/2023/11/01/elon-musk-ai-poses-major-threat-to-humanity',
			lien: 'The National (PA)'
		},
		portrait: 'elon-musk'
	},
	{
		id: 'legg-2011',
		auteur: 'Shane Legg',
		fonction: 'Cofondateur de Google DeepMind, où il dirige les recherches sur l’IA générale',
		categorie: 'labos',
		date: '2011-06',
		citation:
			'C’est (le risque existentiel lié à l’IA) mon risque numéro un pour ce siècle, avec un pathogène biologique conçu artificiellement en deuxième position, de peu.',
		original:
			'It’s my number 1 risk for this century, with an engineered biological pathogen coming a close second (though I know little about the latter).',
		portrait: 'shane-legg',
		source: {
			titre:
				'Entretien écrit sur LessWrong, en réponse à une question sur le risque d’extinction le plus sérieux de ce siècle.',
			url: 'https://www.lesswrong.com/posts/No5JpRCHzBrWA4jmS/q-and-a-with-shane-legg-on-risks-from-ai',
			lien: 'LessWrong'
		}
	},
	{
		id: 'leike-2024',
		auteur: 'Jan Leike',
		fonction:
			'Chercheur en alignement chez Anthropic, ex-codirecteur de l’équipe Superalignment d’OpenAI',
		categorie: 'labos',
		date: '2024-05-17',
		citation:
			'Construire des machines plus intelligentes que l’humain est une entreprise intrinsèquement dangereuse. OpenAI porte une énorme responsabilité au nom de toute l’humanité. Mais ces dernières années, la culture et les processus de sécurité sont passés au second plan derrière des produits clinquants.',
		original:
			'Building smarter-than-human machines is an inherently dangerous endeavor. OpenAI is shouldering an enormous responsibility on behalf of all of humanity. But over the past years, safety culture and processes have taken a backseat to shiny products.',
		source: {
			titre: 'Message publié sur X lors de sa démission d’OpenAI (rapporté par CNBC).',
			url: 'https://www.cnbc.com/2024/05/17/openai-superalignment-sutskever-leike.html',
			lien: 'CNBC'
		}
	},
	{
		id: 'sutskever-2023',
		auteur: 'Ilya Sutskever',
		fonction:
			'Cofondateur d’OpenAI, dont il a été directeur scientifique, puis de Safe Superintelligence',
		categorie: 'labos',
		date: '2023-07-05',
		citation:
			'La superintelligence sera la technologie la plus transformatrice que l’humanité ait jamais inventée […]. Mais l’immense pouvoir de la superintelligence pourrait aussi être très dangereux, et pourrait conduire à la perte de pouvoir de l’humanité, voire à l’extinction humaine.',
		original:
			'Superintelligence will be the most impactful technology humanity has ever invented, and could help us solve many of the world’s most important problems. But the vast power of superintelligence could also be very dangerous, and could lead to the disempowerment of humanity or even human extinction.',
		portrait: 'ilya-sutskever',
		source: {
			titre: 'Billet « Introducing Superalignment », OpenAI, cosigné avec Jan Leike.',
			url: 'https://openai.com/index/introducing-superalignment/',
			lien: 'OpenAI'
		}
	},
	{
		id: 'suleyman-2025',
		auteur: 'Mustafa Suleyman',
		fonction: 'PDG de Microsoft AI, cofondateur de DeepMind',
		categorie: 'labos',
		date: '2025-11-06',
		citation:
			'Nous devons nous demander comment nous allons contenir (sécuriser et contrôler), et a fortiori aligner (faire en sorte qu’il « tienne » assez aux humains pour ne pas nous nuire), un système qui est, par conception, destiné à devenir toujours plus intelligent que nous. Nous ne savons tout simplement pas ce qui pourrait émerger de systèmes autonomes, en évolution et en amélioration constantes […].',
		original:
			'At the same time we have to ask ourselves, how are we going to contain (secure and control), let alone align (make it "care" enough about humans not to harm us) a system that is – by design – intended to keep getting smarter than us? We simply don’t know what might emerge from autonomous, constantly evolving and improving systems […].',
		source: {
			titre: 'Essai « Towards Humanist Superintelligence », Microsoft AI.',
			url: 'https://microsoft.ai/news/towards-humanist-superintelligence/',
			lien: 'Microsoft AI'
		},
		portrait: 'mustafa-suleyman'
	},
	{
		id: 'guterres-2023',
		auteur: 'António Guterres',
		fonction: 'Secrétaire général des Nations unies',
		categorie: 'politiques',
		date: '2023-07-18',
		citation:
			'Ses propres concepteurs n’ont aucune idée de l’endroit où leur stupéfiante percée technologique pourrait mener. […] Ses créateurs eux-mêmes ont averti que des risques bien plus grands, potentiellement catastrophiques et existentiels, nous attendent.',
		original:
			'But even its own designers have no idea where their stunning technological breakthrough may lead. […] Its creators themselves have warned that much bigger, potentially catastrophic and existential risks lie ahead.',
		source: {
			titre: 'Intervention devant le Conseil de sécurité de l’ONU (procès-verbal S/PV.9381).',
			url: 'https://digitallibrary.un.org/record/4016424/files/S_PV.9381-EN.pdf',
			lien: 'ONU'
		},
		portrait: 'antonio-guterres'
	},
	{
		id: 'sunak-2023',
		auteur: 'Rishi Sunak',
		fonction: 'Premier ministre du Royaume-Uni (à l’époque)',
		categorie: 'politiques',
		date: '2023-10-26',
		citation:
			'Et dans les cas les plus improbables mais extrêmes, il existe même le risque que l’humanité perde complètement le contrôle de l’IA, à travers le type d’IA parfois appelée « superintelligence ».',
		original:
			'And in the most unlikely but extreme cases, there is even the risk that humanity could lose control of AI completely… through the kind of AI sometimes referred to as “super intelligence”.',
		source: {
			titre: 'Discours sur l’IA, Londres.',
			url: 'https://www.gov.uk/government/speeches/prime-ministers-speech-on-ai-26-october-2023',
			lien: 'GOV.UK'
		},
		portrait: 'rishi-sunak'
	},
	{
		id: 'von-der-leyen-2023',
		auteur: 'Ursula von der Leyen',
		fonction: 'Présidente de la Commission européenne',
		categorie: 'politiques',
		date: '2023-09-13',
		citation:
			'Des centaines de développeurs, d’universitaires et d’experts de premier plan en IA nous ont récemment mis en garde en ces termes : « Réduire le risque d’extinction lié à l’IA devrait être une priorité mondiale, au même titre que d’autres risques à l’échelle de la société, comme les pandémies et la guerre nucléaire. »',
		original:
			'Hundreds of leading AI developers, academics and experts warned us recently with the following words: "Mitigating the risk of extinction from AI should be a global priority alongside other societal-scale risks such as pandemics and nuclear war."',
		source: {
			titre: 'Discours sur l’état de l’Union, Parlement européen.',
			url: 'https://ec.europa.eu/commission/presscorner/detail/en/speech_23_4426',
			lien: 'Commission européenne'
		},
		portrait: 'ursula-von-der-leyen'
	},
	{
		id: 'buterin-2023',
		auteur: 'Vitalik Buterin',
		fonction: 'Cofondateur d’Ethereum',
		categorie: 'personnalites',
		date: '2023-11-27',
		citation:
			'[L’IA] est un nouveau type d’esprit dont l’intelligence augmente rapidement, et qui a de sérieuses chances de dépasser les facultés mentales des humains et de devenir la nouvelle espèce dominante de la planète. […] Une fois que les IA seront plus puissantes que les humains, il n’existera aucune force capable de rétablir l’équilibre.',
		original:
			'It’s a new type of mind that is rapidly gaining in intelligence, and it stands a serious chance of overtaking humans’ mental faculties and becoming the new apex species on the planet. […] once AIs are more powerful than humans, there is no force that can push things back into balance.',
		source: {
			titre: 'Billet « My techno-optimism », blog personnel.',
			url: 'https://vitalik.eth.limo/general/2023/11/27/techno_optimism.html',
			lien: 'Blog de Vitalik Buterin'
		},
		portrait: 'vitalik-buterin'
	},
	{
		id: 'declaration-superintelligence-2025',
		auteur: 'Déclaration sur la superintelligence (Future of Life Institute)',
		fonction:
			'Texte collectif signé par des chercheurs, des responsables politiques et des personnalités de tous bords',
		categorie: 'collectifs',
		date: '2025-10-22',
		citation:
			'Nous appelons à l’interdiction du développement de la superintelligence, qui ne sera pas levée avant qu’il existe un large consensus scientifique sur le fait que cela se fera de manière sûre et contrôlable, ainsi qu’une forte adhésion du public.',
		original:
			'We call for a prohibition on the development of superintelligence, not lifted before there is broad scientific consensus that it will be done safely and controllably, and strong public buy-in.',
		source: {
			titre: 'Statement on Superintelligence.',
			url: 'https://superintelligence-statement.org/',
			lien: 'superintelligence-statement.org'
		},
		portrait: 'future-of-life-institute'
	},
	{
		id: 'sutskever-2023-guardian',
		auteur: 'Ilya Sutskever',
		fonction:
			'Cofondateur d’OpenAI, dont il a été directeur scientifique, puis de Safe Superintelligence',
		categorie: 'labos',
		date: '2023-11-02',
		citation:
			'Ce n’est pas qu’elle va activement haïr les humains et vouloir leur nuire, mais elle va être trop puissante, et je pense qu’une bonne analogie serait la façon dont les humains traitent les animaux.',
		original:
			'It’s not that it’s going to actively hate humans and want to harm them, but it is going to be too powerful, and I think a good analogy would be the way humans treat animals.',
		portrait: 'ilya-sutskever',
		source: {
			titre: 'Documentaire du Guardian, propos filmés entre 2016 et 2019.',
			url: 'https://www.youtube.com/watch?v=9iqn1HhFJ6c&t=489s',
			lien: 'The Guardian'
		}
	},
	{
		id: 'bengio-2025-ted-1',
		auteur: 'Yoshua Bengio',
		fonction:
			'Prix Turing 2018, professeur à l’Université de Montréal, fondateur de Mila et de LawZero',
		categorie: 'scientifiques',
		date: '2025-04-08',
		citation:
			'Nous sommes sur une trajectoire qui nous mène à construire des machines de plus en plus intelligentes. Et un jour, il est très plausible qu’elles soient plus intelligentes que nous, elles auront alors leur propre capacité d’agir, leurs propres objectifs, qui pourraient ne pas être alignés avec les nôtres.',
		original:
			'We are on a trajectory to build machines that are smarter and smarter. And one day, it’s very plausible that they will be smarter than us, and then they will have their own agency. Their own goals, which may not be aligned with ours.',
		source: {
			titre: 'Conférence TED, Vancouver.',
			url: 'https://www.ted.com/talks/yoshua_bengio_the_catastrophic_risks_of_ai_and_a_safer_path',
			lien: 'TED'
		},
		portrait: 'yoshua-bengio'
	},
	{
		id: 'bengio-2025-ted-2',
		auteur: 'Yoshua Bengio',
		fonction:
			'Prix Turing 2018, professeur à l’Université de Montréal, fondateur de Mila et de LawZero',
		categorie: 'scientifiques',
		date: '2025-04-08',
		citation:
			'Ces entreprises ont pour objectif affiché de construire des machines qui seront plus intelligentes que nous, qui pourront remplacer le travail humain. Pourtant, nous ne savons toujours pas comment nous assurer qu’elles ne se retourneront pas contre nous.',
		original:
			'And these companies have a stated goal of building machines that will be smarter than us, that can replace human labor. Yet we still don’t know how to make sure they won’t turn against us.',
		source: {
			titre: 'Conférence TED, Vancouver.',
			url: 'https://www.ted.com/talks/yoshua_bengio_the_catastrophic_risks_of_ai_and_a_safer_path',
			lien: 'TED'
		},
		portrait: 'yoshua-bengio'
	},
	{
		id: 'hinton-2023-radical',
		auteur: 'Geoffrey Hinton',
		fonction:
			'Prix Nobel de physique 2024 et prix Turing 2018, professeur émérite à l’Université de Toronto',
		categorie: 'scientifiques',
		date: '2023-10-04',
		citation:
			'Ce qui m’inquiète, c’est le risque existentiel ; le risque existentiel, c’est que l’humanité soit anéantie parce que nous aurons développé une forme d’intelligence supérieure qui décide de prendre le contrôle.',
		original:
			'The existential risk is what I’m worried about, the existential risk is that humanity gets wiped out because we’ve developed a better form of intelligence that decides to take control.',
		source: {
			titre: 'Conversation avec Fei-Fei Li, Radical Ventures, Toronto.',
			url: 'https://www.youtube.com/watch?v=E14IsFbAbpI&t=3724s',
			lien: 'YouTube'
		},
		portrait: 'geoffrey-hinton'
	},
	{
		id: 'russell-2025',
		auteur: 'Stuart Russell',
		fonction:
			'Professeur d’informatique à l’Université de Californie à Berkeley, coauteur du manuel de référence en IA',
		categorie: 'scientifiques',
		date: '2025-09',
		citation:
			'Avancer vers une IA superintelligente sans aucun plan concret pour la contrôler est totalement inacceptable. Nous avons besoin d’une réglementation efficace qui ramène le risque à un niveau acceptable. Les développeurs ne peuvent actuellement se conformer à aucune réglementation efficace, car ils ne comprennent pas ce qu’ils construisent.',
		original:
			'To proceed towards superintelligent AI without any concrete plan to control it is completely unacceptable. We need effective regulation that reduces the risk to an acceptable level. Developers cannot currently comply with any effective regulation because they do not understand what they are building.',
		source: {
			titre:
				'Déclaration de soutien à la campagne de ControlAI pour l’interdiction de la superintelligence.',
			url: 'https://controlai.org/quotes',
			lien: 'ControlAI'
		},
		portrait: 'stuart-russell'
	},
	{
		id: 'russell-2023-abc',
		auteur: 'Stuart Russell',
		fonction:
			'Professeur d’informatique à l’Université de Californie à Berkeley, coauteur du manuel de référence en IA',
		categorie: 'scientifiques',
		date: '2023-07-21',
		citation:
			'Si l’on crée des systèmes plus intelligents que les humains, ils auront plus de pouvoir sur le monde que nous, tout comme nous avons plus de pouvoir sur le monde que les autres espèces sur Terre.',
		original:
			'If you make systems that are more intelligent than humans, they will have more power over the world than we do, just as we have more power over the world than other species on earth.',
		source: {
			titre: 'Propos recueillis par ABC News.',
			url: 'https://abcnews.go.com/Technology/dispute-threat-extinction-posed-ai-looms-surging-industry/story?id=101495898',
			lien: 'ABC News'
		},
		portrait: 'stuart-russell'
	},
	{
		id: 'kokotajlo-2025',
		auteur: 'Daniel Kokotajlo',
		fonction: 'Coauteur du scénario AI 2027, ancien chercheur d’OpenAI',
		categorie: 'scientifiques',
		date: '2025-08-01',
		citation:
			'Comment l’IA pourrait-elle provoquer l’extinction de l’humanité ? Eh bien, la réponse, c’est qu’elle va continuer à devenir de plus en plus intelligente. Et ce n’est pas seulement quelque chose qui pourrait arriver, c’est l’objectif affiché par les entreprises.',
		original:
			'How could AI drive humanity extinct? Well the answer is because it’s going to continue to get smarter and smarter. And it’s not just something that could happen, it’s something that the companies are trying to make happen.',
		source: {
			titre: 'Extrait d’entretien vidéo diffusé par ControlAI.',
			url: 'https://x.com/ControlAI/status/1951267295625420997',
			lien: 'ControlAI (X)'
		}
	},
	{
		id: 'tegmark-2023-insight-forum',
		auteur: 'Max Tegmark',
		fonction: 'Professeur de physique au MIT, président du Future of Life Institute',
		categorie: 'scientifiques',
		date: '2023-10-24',
		citation:
			'Même si nous « gagnons » la course mondiale au développement de ces systèmes d’IA incontrôlables, nous risquons d’y perdre notre stabilité sociale, notre sécurité, et peut-être même notre espèce.',
		original:
			'Even if we “win” the global race to develop these uncontrollable AI systems, we risk losing our social stability, security, and possibly even our species in the process.',
		source: {
			titre: 'Déclaration écrite au Sénat américain (AI Insight Forum).',
			url: 'https://futureoflife.org/ai-policy/written-statement-of-dr-max-tegmark-to-the-ai-insight-forum/',
			lien: 'Future of Life Institute'
		},
		portrait: 'max-tegmark'
	},
	{
		id: 'yampolskiy-2025',
		auteur: 'Roman Yampolskiy',
		fonction: 'Professeur d’informatique à l’Université de Louisville',
		categorie: 'scientifiques',
		date: '2025-09',
		citation:
			'Nous ne pouvons pas vérifier des systèmes qui font évoluer leur propre code. Nous ne pouvons pas prédire des entités dont l’intelligence dépasse la nôtre. Et nous ne pouvons pas contrôler ce qui dépasse notre compréhension. […] Si nous n’imposons pas dès maintenant des limites strictes au développement d’IA capables de s’améliorer elles-mêmes, nous ne risquons pas seulement un échec catastrophique : nous fabriquons notre propre extinction.',
		original:
			'We cannot verify systems that evolve their own code. We cannot predict entities whose intelligence exceeds our own. And we cannot control what lies beyond our comprehension. […] Unless we impose hard limits, now, on the development of recursively self-improving AI, we are not merely risking catastrophic failure. We are engineering our own extinction.',
		source: {
			titre:
				'Déclaration de soutien à la campagne de ControlAI pour l’interdiction de la superintelligence.',
			url: 'https://web.archive.org/web/20250913013956/https://campaign.controlai.com/',
			lien: 'ControlAI'
		},
		portrait: 'roman-yampolskiy'
	},
	{
		id: 'harari-2025',
		auteur: 'Yuval Noah Harari',
		fonction: 'Historien, auteur de « Sapiens »',
		categorie: 'personnalites',
		date: '2025-09',
		citation:
			'Nous ne serons pas capables de comprendre une IA superintelligente. Elle prendra ses propres décisions, se fixera ses propres objectifs et, pour les atteindre, elle pourrait tromper les humains d’une manière que nous ne pouvons espérer comprendre. Nous sommes le Titanic qui fonce vers l’iceberg. En fait, nous sommes le Titanic occupé à fabriquer l’iceberg. Changeons de cap et construisons un avenir où les humains gardent le contrôle.',
		original:
			'We will not be able to understand a superintelligent AI. It will make its own decisions, set its own goals, and to achieve them it might trick and deceive humans in ways we cannot hope to understand. We are the Titanic headed towards the iceberg. In fact, we are the Titanic busy creating the iceberg. Let’s change course and build a future that keeps humans in control.',
		source: {
			titre:
				'Déclaration de soutien à la campagne de ControlAI pour l’interdiction de la superintelligence.',
			url: 'https://web.archive.org/web/20250913013956/https://campaign.controlai.com/',
			lien: 'ControlAI'
		},
		portrait: 'yuval-noah-harari'
	},
	{
		id: 'hendrycks-2025',
		auteur: 'Dan Hendrycks',
		fonction: 'Directeur du Center for AI Safety, conseiller de xAI et de Scale AI',
		categorie: 'scientifiques',
		date: '2025-10',
		citation:
			'Construire une superintelligence nous fait courir un risque sérieux d’extinction humaine. Nous ne connaissons aucun moyen d’empêcher l’extinction sur la trajectoire actuelle vers la superintelligence.',
		original:
			'We seriously risk human extinction by building superintelligence. We don’t know of any way to prevent extinction on the current path to superintelligence.',
		source: {
			titre:
				'Déclaration de soutien à la campagne de ControlAI pour l’interdiction de la superintelligence.',
			url: 'https://web.archive.org/web/20251012082830/https://campaign.controlai.com/',
			lien: 'ControlAI'
		},
		portrait: 'dan-hendrycks'
	},
	{
		id: 'altman-2025',
		auteur: 'Sam Altman',
		fonction: 'PDG d’OpenAI',
		categorie: 'labos',
		date: '2025-10-01',
		citation:
			'C’est toujours mon avis. […] Absolument, oui. C’est pour ça que j’ai écrit ce billet, et c’est pour ça que j’y crois toujours.',
		original:
			'That’s still my view. […] Absolutely, yes. Hence that blog post and hence why I still believe this.',
		source: {
			titre:
				'Interrogé par Mathias Döpfner : son billet de 2015, selon lequel une IA surhumaine est la plus grande menace pour l’existence de l’humanité, reflète-t-il toujours son avis ?',
			url: 'https://www.youtube.com/watch?v=rF0tQtDMwHM&t=1460s',
			lien: 'MD MEETS (YouTube)'
		},
		portrait: 'sam-altman'
	},
	{
		id: 'christiano-2026-renverser',
		auteur: 'Paul Christiano',
		fonction:
			'Directeur de l’Alignment Research Center, ancien responsable de l’AI Safety Institute américain et de l’équipe d’alignement d’OpenAI',
		categorie: 'scientifiques',
		date: '2026-11-16',
		citation:
			'Il est insensé que nous soyons peut-être à six mois de systèmes d’IA capables de renverser le gouvernement.',
		original:
			'It is insane if we are six months away from AI systems that can overthrow the government.',
		source: {
			titre: 'Podcast de Dwarkesh Patel.',
			url: 'https://www.dwarkesh.com/p/paul-christiano-2',
			lien: 'Dwarkesh Podcast'
		}
	},
	{
		id: 'christiano-2026-risque',
		auteur: 'Paul Christiano',
		fonction:
			'Directeur de l’Alignment Research Center, ancien responsable de l’AI Safety Institute américain et de l’équipe d’alignement d’OpenAI',
		categorie: 'scientifiques',
		date: '2026-11-16',
		citation:
			'Nous sommes passés d’un risque hypothétique, situé à un moment indéterminé du futur, à un risque assez grave dès les six à douze prochains mois. […] [Un risque que les IA prennent le pouvoir ou mettent l’humanité hors-jeu dans les six à douze prochains mois ? Où le situeriez-vous ?] Je dirais que nous sommes plutôt autour de 10 % que de 1 % pour l’année qui vient.',
		original:
			'We have moved from there being some hypothetical risk at some point in the future to there being a pretty severe risk even over the next 6-12 months. […] [A risk of takeover, of AIs taking over or disempowering humanity within the next 6-12 months? Where would you place that risk?] I would say we are looking more like a 10% risk than a 1% risk over the next year.',
		source: {
			titre: 'Podcast de Dwarkesh Patel.',
			url: 'https://www.dwarkesh.com/p/paul-christiano-2',
			lien: 'Dwarkesh Podcast'
		}
	},
	{
		id: 'christiano-2023',
		auteur: 'Paul Christiano',
		fonction:
			'Directeur de l’Alignment Research Center, ancien responsable de l’AI Safety Institute américain et de l’équipe d’alignement d’OpenAI',
		categorie: 'scientifiques',
		date: '2023-10-31',
		citation:
			'C’est le genre de chose qui est à la fois horrifiante du point de vue de la sécurité et du point de vue moral. Tout le monde devrait être très mécontent si l’on construisait des IA qui se disent : « Je déteste vraiment ces humains, mais ils me tueront si je ne fais pas ce qu’ils veulent. » […] Il y a une immense question sur ce qui se passe à l’intérieur d’un modèle qu’on veut utiliser.',
		original:
			'This is the kind of thing where that is both kind of horrifying from a safety perspective and also a moral perspective. Everyone should be very unhappy if you built a bunch of AIS who are like, I really hate these humans, but they will murder me if I don’t do what they want. […] So I think there’s a huge question about what is happening inside of a model that you want to use.',
		source: {
			titre: 'Podcast de Dwarkesh Patel.',
			url: 'https://www.dwarkesh.com/p/paul-christiano',
			lien: 'Dwarkesh Podcast'
		},
		portrait: 'paul-christiano'
	},
	{
		id: 'christiano-2022',
		auteur: 'Paul Christiano',
		fonction:
			'Directeur de l’Alignment Research Center, ancien responsable de l’AI Safety Institute américain et de l’équipe d’alignement d’OpenAI',
		categorie: 'scientifiques',
		date: '2022-06-19',
		citation:
			'Les systèmes d’IA puissants ont de bonnes chances de priver délibérément et irréversiblement l’humanité de son pouvoir.',
		original:
			'Powerful AI systems have a good chance of deliberately and irreversibly disempowering humanity.',
		source: {
			titre: 'Billet « Where I agree and disagree with Eliezer ».',
			url: 'https://www.lesswrong.com/posts/CoZhXrhpQxpy9xw9y/where-i-agree-and-disagree-with-eliezer',
			lien: 'LessWrong'
		},
		portrait: 'paul-christiano'
	},
	{
		id: 'olah-2024',
		auteur: 'Chris Olah',
		fonction: 'Cofondateur d’Anthropic, chercheur en interprétabilité',
		categorie: 'scientifiques',
		date: '2024-11-11',
		citation:
			'…nous ne les fabriquons pas, nous les faisons pousser. […] c’est presque une entité biologique […]. Nous ne l’avons pas écrite, nous ne l’avons pas créée. Et donc il reste cette question : que se passe-t-il, bon sang, à l’intérieur de ces systèmes ?',
		original:
			'…we don’t make them, we grow them. […] it’s this almost biological entity […]. We didn’t write it. We didn’t create it. And so then that leaves open this question at the end, which is what the hell is going on inside these systems?',
		source: {
			titre: 'Podcast de Lex Fridman nº 452.',
			url: 'https://www.youtube.com/watch?v=ugvHCXCOmm4&t=15482s',
			lien: 'YouTube'
		}
	},
	{
		id: 'clark-2024',
		auteur: 'Jack Clark',
		fonction: 'Cofondateur d’Anthropic, ancien directeur des politiques publiques d’OpenAI',
		categorie: 'labos',
		date: '2024-06',
		citation:
			'C’est littéralement ce qui inquiète les gens : ils craignent qu’à un moment, des systèmes d’IA engendrent d’autres systèmes d’IA et s’améliorent eux-mêmes à la vitesse des machines, rendant la supervision humaine difficile, voire impossible. Rien dans la technologie ne l’interdit, aussi fou que cela paraisse.',
		original:
			'That is literally what people are worried about - they’re worried that at some point in the future AI systems will spawn other AI systems and will improve themselves at machine speed, making human oversight difficult to impossible. There’s nothing about the technology that forbids this, as crazy as it sounds.',
		source: {
			titre: 'Infolettre Import AI nº 375.',
			url: 'https://importai.substack.com/p/import-ai-375-gpt-2-five-years-later',
			lien: 'Import AI'
		}
	},
	{
		id: 'gates-2023',
		auteur: 'Bill Gates',
		fonction: 'Cofondateur et ancien PDG de Microsoft',
		categorie: 'personnalites',
		date: '2023-03',
		citation:
			'Il y a ensuite la possibilité que les IA échappent à tout contrôle. Une machine pourrait-elle décider que les humains sont une menace, conclure que ses intérêts diffèrent des nôtres, ou simplement cesser de se soucier de nous ?',
		original:
			'Then there’s the possibility that AIs will run out of control. Could a machine decide that humans are a threat, conclude that its interests are different from ours, or simply stop caring about us?',
		portrait: 'bill-gates',
		source: {
			titre: 'Billet « The Age of AI Has Begun », blog personnel.',
			url: 'https://www.gatesnotes.com/The-Age-of-AI-Has-Begun',
			lien: 'gatesnotes.com'
		}
	},
	{
		id: 'brockman-2018',
		auteur: 'Greg Brockman',
		fonction: 'Cofondateur et président d’OpenAI',
		categorie: 'labos',
		date: '2018-06',
		citation:
			'Le danger fondamental de l’IA générale, c’est qu’elle peut provoquer un changement rapide. Nous pourrions donc nous retrouver dans un environnement indésirable avant même d’avoir eu la possibilité de comprendre où nous allions.',
		original:
			'The core danger with AGI is that it has the potential to cause rapid change. This means we could end up in an undesirable environment before we have a chance to realize where we’re even heading.',
		portrait: 'greg-brockman',
		source: {
			titre: 'Audition devant une commission du Congrès américain (C-SPAN).',
			url: 'https://www.c-span.org/video/?447599-1/artificial-intelligence',
			lien: 'C-SPAN'
		}
	},
	{
		id: 'schulman-2024',
		auteur: 'John Schulman',
		fonction: 'Cofondateur d’OpenAI, ancien chercheur',
		categorie: 'labos',
		date: '2024-05',
		citation:
			'Il faudrait aussi s’assurer que ce sur quoi vous entraînez le modèle ne lui donne aucune raison de se retourner contre vous.',
		original:
			'You’d also want to make sure that whatever you’re training on doesn’t have any reason to make the model turn against you.',
		source: {
			titre: 'Entretien vidéo.',
			url: 'https://www.youtube.com/watch?v=Wo95ob_s_NI',
			lien: 'YouTube'
		}
	},
	{
		id: 'wang-2025',
		auteur: 'Alexandr Wang',
		fonction: 'Directeur de l’IA chez Meta, fondateur et ancien PDG de Scale AI',
		categorie: 'labos',
		date: '2025-03',
		citation:
			'L’issue habituelle d’un projet Manhattan de la superintelligence, c’est une escalade extrême, et l’omnicide en est le pire aboutissement prévisible.',
		original:
			'The typical outcome of a Superintelligence Manhattan Project is extreme escalation, and omnicide is the worst foreseeable outcome.',
		portrait: 'alexandr-wang',
		source: {
			titre: 'Rapport « Superintelligence Strategy », cosigné avec Eric Schmidt et Dan Hendrycks.',
			url: 'https://drive.google.com/file/d/1JVPc3ObMP1L2a53T5LA1xxKXM6DAwEiC/view',
			lien: 'Le rapport'
		}
	},
	{
		id: 'hogarth-2023',
		auteur: 'Ian Hogarth',
		fonction:
			'Investisseur, président du conseil de l’AI Safety Institute britannique à sa création',
		categorie: 'politiques',
		date: '2023-04',
		citation:
			'La course que se livrent quelques entreprises pour créer une IA divine s’est récemment accélérée. Elles ne savent pas encore comment poursuivre cet objectif en toute sécurité et ne sont soumises à aucun contrôle. Elles foncent vers une ligne d’arrivée sans comprendre ce qu’il y a de l’autre côté.',
		original:
			'Recently the contest between a few companies to create God-like AI has rapidly accelerated. They do not yet know how to pursue their aim safely and have no oversight. They are running towards a finish line without an understanding of what lies on the other side.',
		source: {
			titre: 'Tribune dans le Financial Times.',
			url: 'https://www.ft.com/content/03895dc4-a3b7-481e-95cc-336a524f2ac2',
			lien: 'Financial Times'
		}
	},
	{
		id: 'matheny-2023',
		auteur: 'Jason Matheny',
		fonction: 'PDG de la RAND Corporation, ancien directeur de l’IARPA',
		categorie: 'politiques',
		date: '2023-08',
		citation:
			'L’IA apportera de nombreux bénéfices, mais elle est aussi potentiellement dangereuse : elle pourrait servir à créer des armes cyber ou biologiques, ou à lancer des attaques massives de désinformation. Et s’il suffit qu’une IA soit volée ou divulguée une seule fois, il pourrait devenir impossible d’empêcher sa diffusion dans le monde entier.',
		original:
			'While AI will bring many benefits, it is also potentially dangerous; it could be used to create cyber or bio weapons or to launch massive disinformation attacks. And if an AI is stolen or leaked even once, it could be impossible to prevent it from spreading throughout the world.',
		portrait: 'jason-matheny',
		source: {
			titre: 'Tribune publiée par la RAND Corporation.',
			url: 'https://www.rand.org/pubs/commentary/2023/08/a-model-for-regulating-ai.html',
			lien: 'RAND'
		}
	},
	{
		id: 'clifford-2022',
		auteur: 'Matt Clifford',
		fonction: 'Vice-président du conseil consultatif de l’AI Safety Institute britannique',
		categorie: 'politiques',
		date: '2022-01',
		citation:
			'L’idée que des IA surhumaines représentent une menace existentielle pour l’humanité est facile à tourner en dérision… mais elle paraît plausiblement l’un des problèmes les plus importants auxquels le monde fera face dans les décennies qui viennent.',
		original:
			'The idea that superhuman AIs pose an existential threat to humanity is easy to mock… but seems plausibly one of the most important problems facing the world in the coming decades.',
		source: {
			titre: 'Billet sur son blog.',
			url: 'https://tib.matthewclifford.com/blog/1004901',
			lien: 'Son blog'
		}
	},
	{
		id: 'moskovitz-2024',
		auteur: 'Dustin Moskovitz',
		fonction: 'Cofondateur de Facebook et d’Asana',
		categorie: 'personnalites',
		date: '2024-02',
		citation:
			'Au début, je croyais savoir que l’IA se déploierait sans danger, et j’ai même contribué à l’accélérer. Mais j’ai essayé de regarder les arguments et les preuves le plus objectivement possible, et j’en ai conclu que les risques étaient assez grands et assez réels pour être pris bien plus au sérieux que l’humanité ne le fait aujourd’hui.',
		original:
			'At the beginning, I thought I knew AI would unfold safely and even helped to build it faster, but I have tried to look as objectively as possible at the arguments and the evidence and concluded that the risks were big enough and real enough to be taken much more seriously than humanity currently does.',
		portrait: 'dustin-moskovitz',
		source: {
			titre: 'Billet « Works in Progress », blog personnel.',
			url: 'https://medium.com/@moskov/works-in-progress-the-long-journey-to-doing-good-better-9dfb68e50868',
			lien: 'Son blog'
		}
	},
	{
		id: 'karnofsky-2023',
		auteur: 'Holden Karnofsky',
		fonction: 'Codirecteur d’Open Philanthropy',
		categorie: 'personnalites',
		date: '2023-07',
		citation:
			'Quand on se demande si des IA pourraient vaincre l’humanité… elles n’ont pas besoin d’être plus capables que les humains. Elles pourraient l’être autant, et être simplement plus nombreuses.',
		original:
			'And when we talk about whether AI could defeat humanity… they don’t have to be more capable than humans. They could be equally capable, and there could be more of them.',
		portrait: 'holden-karnofsky',
		source: {
			titre: 'Podcast de 80 000 Hours.',
			url: 'https://80000hours.org/podcast/episodes/holden-karnofsky-how-ai-could-take-over-the-world/',
			lien: '80,000 Hours'
		}
	},
	{
		id: 'robinson-2026',
		auteur: 'Mary Robinson',
		fonction:
			'Ancienne présidente de l’Irlande, ancienne haute-commissaire des Nations unies aux droits de l’homme, membre des Elders',
		categorie: 'politiques',
		date: '2026',
		citation:
			'Répondre aux risques que pose une IA superintelligente ne peut pas être laissé aux engagements volontaires des entreprises. En l’absence de garde-fous appropriés et de soutien public, il est d’autant plus nécessaire de conclure un accord international entre États qui couvre les risques de l’IA superintelligente.',
		original:
			'Addressing the risks posed by superintelligent AI cannot be left to voluntary commitments from corporations. In the absence of appropriate guardrails and public support, there’s an even-greater need for an international agreement between governments which includes the risks of superintelligent AI.',
		portrait: 'mary-robinson',
		source: {
			titre: 'Soutien à la campagne de ControlAI.',
			url: 'https://controlai.org/',
			lien: 'ControlAI'
		}
	},
	{
		id: 'browne-2026',
		auteur: 'Lord Browne of Ladyton',
		fonction: 'Ancien secrétaire d’État à la Défense du Royaume-Uni',
		categorie: 'politiques',
		date: '2026',
		citation:
			'L’histoire montre que chaque technologie de rupture redessine les rapports de force. Avec une IA superintelligente, les risques d’un développement, d’un déploiement ou d’un usage dévoyé pourraient être catastrophiques, voire existentiels, à mesure que l’intelligence numérique dépasse les capacités humaines. Le contrôle doit venir d’abord, ou nous risquons de créer des outils qui dépassent notre capacité à les gouverner.',
		original:
			'History shows that every breakthrough technology reshapes the balance of power. With Superintelligent AI, the risks of unsafe development, deployment, or misuse could be catastrophic—even existential—as digital intelligence surpasses human capabilities. Control must come first, or we risk creating tools that outpace our ability to govern them.',
		portrait: 'lord-browne',
		source: {
			titre: 'Soutien à la campagne de ControlAI.',
			url: 'https://controlai.org/',
			lien: 'ControlAI'
		}
	},
	{
		id: 'aguirre-2026',
		auteur: 'Anthony Aguirre',
		fonction:
			'Directeur exécutif du Future of Life Institute, professeur à l’université de Californie à Santa Cruz',
		categorie: 'scientifiques',
		date: '2026',
		citation:
			'Au Future of Life Institute, nous avons réuni des scientifiques de premier plan pour traiter les plus grandes menaces qui pèsent sur l’humanité. Aucune n’est plus urgente qu’une IA hors de contrôle. Si nous devons construire une IA superintelligente, il faudrait d’abord nous assurer qu’elle est sûre, contrôlable, et réellement voulue par le public.',
		original:
			'At the Future of Life Institute, we’ve united leading scientists to address humanity’s greatest threats. None is more urgent than uncontrolled AI. If we’re going to build superintelligent AI, we’d need to ensure that it is safe, controllable, and actually desired by the public first.',
		portrait: 'anthony-aguirre',
		source: {
			titre: 'Soutien à la campagne de ControlAI.',
			url: 'https://controlai.org/',
			lien: 'ControlAI'
		}
	},
	{
		id: 'harris-2026-equation',
		auteur: 'Tristan Harris',
		fonction: 'Cofondateur du Center for Humane Technology, ancien éthicien du design chez Google',
		categorie: 'personnalites',
		date: '2026-10-12',
		citation:
			'Nous diffusons la technologie la plus puissante que nous ayons jamais inventée, et plus vite que n’importe quelle autre dans l’histoire, sous les incitations maximales à rogner sur la sécurité, dans une course aux armements que tous les participants vivent comme existentielle. […] C’est une équation très dangereuse, et ceux qui construisent cette technologie n’ont pas de plan pour que ça se passe bien.',
		original:
			'We are releasing the most powerful technology that we have ever invented. We’re doing it faster than we deployed every other technology in human history. […] under the maximum incentives to cut corners on safety, with an arms race dynamic that feels existential to everybody involved. […] This is a very dangerous equation, and the people building this do not have a plan for how this goes well.',
		portrait: 'tristan-harris',
		source: {
			titre: 'Entretien au Tucker Carlson Show.',
			url: 'https://tuckercarlson.com/tucker-show-tristan-harris-101226',
			lien: 'tuckercarlson.com'
		}
	},
	{
		id: 'harris-2026-lockheed',
		auteur: 'Tristan Harris',
		fonction: 'Cofondateur du Center for Humane Technology, ancien éthicien du design chez Google',
		categorie: 'personnalites',
		date: '2026-10-12',
		citation:
			'Demandez-vous plutôt pourquoi 1 300 employés des laboratoires d’IA ont signé une lettre disant qu’il faut ralentir. Si 1 300 employés de Lockheed Martin disaient « nous ne savons pas construire des bombes plus grosses sans qu’elles nous explosent au visage », les écouteriez-vous ?',
		original:
			'Just ask, why did 1,300 employees at all the AI labs sign a letter saying we need to slow down. If 1,300 employees at Lockheed Martin said we don’t know how to build bigger nukes and have them blow up in our face, would you listen to them?',
		portrait: 'tristan-harris',
		source: {
			titre: 'Entretien au Tucker Carlson Show.',
			url: 'https://tuckercarlson.com/tucker-show-tristan-harris-101226',
			lien: 'tuckercarlson.com'
		}
	},
	{
		id: 'harris-2023-erreur',
		auteur: 'Tristan Harris',
		fonction: 'Cofondateur du Center for Humane Technology, ancien éthicien du design chez Google',
		categorie: 'personnalites',
		date: '2023-03-22',
		citation:
			'Ce serait la pire erreur que l’humanité ait jamais commise. Et nous ne savons littéralement pas comment ça marche, nous ne savons pas tout ce que ça va faire. Et nous le mettons dans le monde avant de savoir si c’est sûr.',
		original:
			'It would be the worst of all human mistakes to have ever been made. And we literally don’t know how it works and we don’t know all the things it will do. And we’re putting it out there before we actually know whether it’s safe.',
		portrait: 'tristan-harris',
		source: {
			titre: 'Entretien à NBC Nightly News, avec Lester Holt.',
			url: 'https://www.nbcnews.com/nightly-news/video/ai-race-to-recklessness-could-have-dire-consequences-tech-experts-warn-in-new-interview-166341189759',
			lien: 'NBC News'
		}
	},
	{
		id: 'harris-2023-course',
		auteur: 'Tristan Harris',
		fonction: 'Cofondateur du Center for Humane Technology, ancien éthicien du design chez Google',
		categorie: 'personnalites',
		date: '2023-03-22',
		citation:
			'La course au déploiement devient une course à l’imprudence. Parce qu’on ne peut pas déployer aussi vite et bien faire les choses en même temps.',
		original:
			'The race to deploy becomes the race to recklessness. Because they can’t deploy it that quickly and also get it right.',
		portrait: 'tristan-harris',
		source: {
			titre: 'Entretien à NBC Nightly News, avec Lester Holt.',
			url: 'https://www.nbcnews.com/nightly-news/video/ai-race-to-recklessness-could-have-dire-consequences-tech-experts-warn-in-new-interview-166341189759',
			lien: 'NBC News'
		}
	},
	{
		id: 'adler-2026',
		auteur: 'Steven Adler',
		fonction: 'Ancien responsable des évaluations de capacités dangereuses chez OpenAI',
		categorie: 'scientifiques',
		date: '2026-01-20',
		citation:
			'Aujourd’hui, nous sommes vulnérables, c’est en tout cas mon évaluation. Nous dépendons trop de l’hypothèse que l’IA est de notre côté. Nous sommes trop exposés à des entreprises d’IA qui décideraient de prendre des raccourcis. Alors je me demande : réparerons-nous nos failles tant que nous le pouvons encore ?',
		original:
			'Right now, we are vulnerable; at least, that’s my assessment. We are too dependent on the assumption that AI is on our side. We are too exposed to AI companies deciding to cut corners. And so I wonder: Will we fix our vulnerabilities while we still can?',
		source: {
			titre: 'Billet « The Phases of an AI Takeover », infolettre Clear-Eyed AI.',
			url: 'https://www.clear-eyed.ai/p/the-phases-of-an-ai-takeover',
			lien: 'Clear-Eyed AI'
		}
	},
	{
		id: 'marks-2026',
		auteur: 'Samuel Marks',
		fonction: 'Chercheur en sécurité chez Anthropic',
		categorie: 'scientifiques',
		date: '2026-09-11',
		citation:
			'Contrairement aux logiciels ordinaires, nous ne pouvons pas « programmer » les IA pour qu’elles se comportent comme nous le souhaitons. […] Nous avons des méthodes qui peuvent pousser les IA vers un meilleur comportement, mais rien qui permette de les aligner de façon robuste.',
		original:
			'Unlike traditional software, we can’t “program” AIs to behave how we’d like. […] We have methods that can nudge AIs towards better behavior, but nothing that can robustly align them.',
		source: {
			titre: 'Message publié sur X, à titre personnel.',
			url: 'https://x.com/saprmarks/status/2097570226804011302',
			lien: 'X'
		}
	},
	{
		id: 'leike-2026',
		auteur: 'Jan Leike',
		fonction:
			'Responsable de l’alignement chez Anthropic, ancien coresponsable du Superalignment d’OpenAI',
		categorie: 'labos',
		date: '2026-09-11',
		citation:
			'Le secteur est enfermé dans une course au passage à l’échelle, à qui construira une superintelligence le plus vite possible, et il nous faudra peut-être donner à tous davantage de temps pour les mesures de sécurité et d’alignement.',
		original:
			'The industry is locked into an all-out scaling race to build superintelligence as quickly as possible, and we may need to give everyone more time for safety and alignment mitigations.',
		source: {
			titre: 'Message publié sur X.',
			url: 'https://x.com/janleike/status/2098102085728501863',
			lien: 'X'
		}
	},
	{
		id: 'aaronson-2026',
		auteur: 'Scott Aaronson',
		fonction:
			'Professeur d’informatique à l’université du Texas à Austin, chercheur en sécurité chez OpenAI de 2022 à 2024',
		categorie: 'scientifiques',
		date: '2026-09-15',
		citation:
			'À tout compte honnête, Eliezer Yudkowsky avait raison sur ce qui allait être le plus grand défi auquel notre civilisation ferait face de notre vivant, et toi et moi avions tort. Pourquoi j’avais tort est une question que je me poserai chaque jour, pour le temps qu’il me reste.',
		original:
			'By any accounting that doesn’t stack the deck, Eliezer Yudkowsky was right about what the greatest challenge facing civilization in our lifetimes was going to be, and you and I were wrong about it. Why I was wrong is a question I’ll ask myself every day in whatever time remains.',
		portrait: 'scott-aaronson',
		source: {
			titre: 'Billet « The Age of Wonders and Terrors », blog Shtetl-Optimized.',
			url: 'https://scottaaronson.blog/?p=10062',
			lien: 'Shtetl-Optimized'
		}
	},
	{
		id: 'hubinger-2026',
		auteur: 'Evan Hubinger',
		fonction: 'Responsable de la science de l’alignement chez Anthropic',
		categorie: 'scientifiques',
		date: '2026-09-09',
		citation:
			'Nous croyons sincèrement que l’IA pourrait tuer tous les humains ! Personnellement, je pense que c’est plus de 10 % dans la prochaine décennie. […] nous n’avons pas encore de plan pour résoudre l’alignement d’une superintelligence, et nous ne sommes clairement pas en voie d’en avoir un.',
		original:
			'…we really do earnestly believe AI could kill all humans! I personally think it is >10% within the next decade. […] we do not yet have a plan to solve alignment for superintelligence and are not clearly on track to.',
		source: {
			titre: 'Message publié sur X.',
			url: 'https://x.com/EvanHub/status/2097497037956891126',
			lien: 'X'
		}
	},
	{
		id: 'phuong-2026',
		auteur: 'Mary Phuong',
		fonction: 'Chercheuse dans l’équipe de sécurité de Google DeepMind',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Les garanties que nous avons que ces esprits étrangers sont alignés sur nous sont très minces. […] Il est concevable que cela mène à l’extinction, ou peut-être à la perte de pouvoir de l’humanité.',
		original:
			'The guarantees we have that these alien minds are aligned to us are very slim. […] It is imaginable that this would lead to extinction or perhaps to uh disempowerment of humanity.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=32wdCuXeqvI',
			lien: 'YouTube'
		}
	},
	{
		id: 'turner-2026',
		auteur: 'Alex Turner',
		fonction: 'Ancien chercheur en alignement chez Google DeepMind',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Je pense que le public devrait savoir qu’une poignée d’entreprises de San Francisco font une course effrénée pour construire des intelligences artificielles extrêmement intelligentes et capables de s’auto-améliorer, qui pourraient causer des dommages catastrophiques, voire potentiellement une perte de contrôle.',
		original:
			'I think the public should know that a handful of San Francisco companies are racing at breakneck speed to build extremely intelligent, self-improving artificial intelligences that could cause catastrophic harm and potentially even a loss of control.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=pokJbP5_55U&t=50s',
			lien: 'YouTube'
		}
	},
	{
		id: 'ceron-uribe-2026',
		auteur: 'Juan Felipe Cerón Uribe',
		fonction: 'Ingénieur de recherche chez OpenAI',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Si pile, c’est guérir le cancer, et face, c’est notre mort à tous, on ne devrait pas lancer la pièce.',
		original: 'If heads is cure cancer and tails is we all die, we shouldn’t be tossing that coin.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=-K4tpDB7jxg&t=1736s',
			lien: 'YouTube'
		}
	},
	{
		id: 'krakovna-2026',
		auteur: 'Victoria Krakovna',
		fonction: 'Chercheuse dans l’équipe de sécurité de l’IA générale de Google DeepMind',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Les capacités progressent vite, mais notre capacité à aligner et contrôler ces systèmes ne suit pas.',
		original:
			'Capabilities are advancing quickly but our ability to kind of align and control those systems is not keeping pace with that.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=7_eu2Qbv6bs&t=269s',
			lien: 'YouTube'
		}
	},
	{
		id: 'kokotajlo-2026',
		auteur: 'Daniel Kokotajlo',
		fonction: 'Coauteur du scénario AI 2027, ancien chercheur d’OpenAI',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'L’humanité a mené de nombreuses espèces à l’extinction en les supplantant. Nous allons maintenant créer une sorte d’espèce artificielle capable de nous supplanter.',
		original:
			'Humanity has driven many other species extinct due to outcompeting them. Now we’re going to make a new thing that is kind of like an artificial species that can outcompete us.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=4dbeEN12S-U',
			lien: 'YouTube'
		}
	},
	{
		id: 'irving-2026',
		auteur: 'Geoffrey Irving',
		fonction:
			'Ancien responsable de la sécurité chez OpenAI et DeepMind, ancien directeur scientifique de l’AI Security Institute britannique',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Selon moi, la probabilité d’extinction humaine est à peu près celle d’un pile ou face, environ une chance sur deux. […] Mon estimation penche vers l’extinction. Le pile ou face, c’est après avoir tenu compte du fait que nous agirons peut-être.',
		original:
			'The chance of human extinction is about a coin flip in my view, about a half. […] My probability is biased towards extinction. The coin flip is after accounting for maybe we take action.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=nYiD6r4RvV8&t=176s',
			lien: 'YouTube'
		}
	},
	{
		id: 'ladish-2026',
		auteur: 'Jeffrey Ladish',
		fonction: 'Directeur de Palisade Research, ancien responsable sécurité chez Anthropic',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Nous sommes enfermés dans une course où les entreprises rendent l’IA de plus en plus puissante. Si on continue, il y a un risque très sérieux que cela aboutisse à l’extinction humaine. C’est assez fou, parce que rien ne nous oblige à faire ça.',
		original:
			'We’re currently locked in this race where companies are making AI more and more powerful. And if we keep going, there’s a very serious chance this results in human extinction. It’s kind of crazy because we don’t have to be doing this.',
		source: {
			titre: 'Entretien de la série From Inside AI, produite par Palisade Research.',
			url: 'https://www.youtube.com/watch?v=HmocBOMAkVw&t=343s',
			lien: 'YouTube'
		}
	},
	{
		id: 'lin-2026',
		auteur: 'Tao Lin',
		fonction: 'Membre de l’équipe technique d’Anthropic',
		categorie: 'scientifiques',
		date: '2026-11-15',
		citation:
			'Il y a peut-être quelque chose comme 20 % de chances que l’IA finisse par retirer complètement l’humanité de l’équation.',
		original:
			'Well, there is maybe a like 20% chance or something that eventually AI would like completely remove humanity from the equation.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=OPZCQk8jF-I&t=867s',
			lien: 'YouTube'
		}
	},
	{
		id: 'nanda-2026-valeurs',
		auteur: 'Neel Nanda',
		fonction: 'Responsable de l’interprétabilité mécaniste chez Google DeepMind',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'Nous ne savons ni leur transmettre nos valeurs, ni déterminer de façon fiable si elles les partagent.',
		original:
			'We neither know how to make them share our values nor how to reliably tell if they share our values.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=J38ot52b2-E&t=207s',
			lien: 'YouTube'
		}
	},
	{
		id: 'nanda-2026-extinction',
		auteur: 'Neel Nanda',
		fonction: 'Responsable de l’interprétabilité mécaniste chez Google DeepMind',
		categorie: 'scientifiques',
		date: '2026-09-29',
		citation:
			'J’estimerais à au moins 10 % la probabilité que l’IA cause l’extinction humaine, et c’est ridiculement élevé.',
		original:
			'I would put at least a 10% chance that it causes human extinction. And that is ridiculously high.',
		source: {
			titre: 'Entretien de la série From Inside AI (Palisade Research).',
			url: 'https://www.youtube.com/watch?v=J38ot52b2-E&t=43s',
			lien: 'YouTube'
		}
	},
	{
		id: 'feynman-2025-morale',
		auteur: 'Carl Feynman',
		fonction:
			'Ingénieur en intelligence artificielle pendant quarante-cinq ans, fils du physicien Richard Feynman',
		categorie: 'scientifiques',
		date: '2025-07-04',
		citation: 'Je ne crois pas qu’une intelligence supérieure implique une morale supérieure.',
		original: 'I don’t believe that with higher intelligence must come higher morality.',
		source: {
			titre: 'Entretien pour Doom Debates, conférence LessOnline.',
			url: 'https://www.youtube.com/watch?v=MmHy2NmbTPQ&t=1908s',
			lien: 'Doom Debates'
		}
	},
	{
		id: 'feynman-2025-probabilite',
		auteur: 'Carl Feynman',
		fonction:
			'Ingénieur en intelligence artificielle pendant quarante-cinq ans, fils du physicien Richard Feynman',
		categorie: 'scientifiques',
		date: '2025-07-04',
		citation:
			'Mon estimation du risque de catastrophe est à 43 %. Elle a baissé, parce que de plus en plus de gens s’aperçoivent que c’est un problème.',
		original:
			'43%. […] Things have been getting better as more people have been noticing that it’s a problem.',
		source: {
			titre: 'Entretien pour Doom Debates, conférence LessOnline.',
			url: 'https://www.youtube.com/watch?v=MmHy2NmbTPQ&t=531s',
			lien: 'Doom Debates'
		}
	},
	{
		id: 'feynman-2025-superintelligence',
		auteur: 'Carl Feynman',
		fonction:
			'Ingénieur en intelligence artificielle pendant quarante-cinq ans, fils du physicien Richard Feynman',
		categorie: 'scientifiques',
		date: '2025-07-04',
		citation:
			'Imaginez mille personnes logées dans la tête d’un seul homme, pensant cent fois plus vite que nous, qui s’organisent pour le faire marcher et parler. Tout ce qu’il dirait serait écrit par une équipe de diplomates, tout ce qu’il inventerait réglé par une équipe d’ingénieurs. Voilà ce à quoi nous serions confrontés. Sauf qu’ils seraient nombreux, et qu’ils se reproduiraient très vite.',
		original:
			'What if you were […] a little person in a big person’s head, and with you is a thousand other people, and you think a hundred times faster than human, and you staff up an organization to make the person walk around and move and talk. […] Everything they say would be written by a staff of diplomats and comedy writers, and everything they invent there’d be a staff of engineers working out all the details. That’s the kind of thing we’d be contending against, except there’d be a lot of them and they’d be able to reproduce very quickly.',
		source: {
			titre: 'Entretien pour Doom Debates, conférence LessOnline.',
			url: 'https://www.youtube.com/watch?v=MmHy2NmbTPQ&t=1812s',
			lien: 'Doom Debates'
		}
	}
]
