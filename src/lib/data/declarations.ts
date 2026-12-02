/**
 * Déclarations (/fr/declarations) : ce que disent des risques de perte de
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
 * Le test tests/declarations.test.ts vérifie la forme de chaque entrée.
 */
import { portraits, type Citation } from './comprendre-le-risque'

export type CategorieDeclaration = 'scientifiques' | 'labos' | 'personnalites' | 'collectifs'

export const CATEGORIES: { value: CategorieDeclaration; label: string }[] = [
	{ value: 'scientifiques', label: 'Scientifiques' },
	{ value: 'labos', label: 'Dirigeants des labos' },
	{ value: 'personnalites', label: 'Personnalités' },
	{ value: 'collectifs', label: 'Textes collectifs' }
]

export interface Declaration {
	/** Identifiant stable, sert aussi d'ancre : /fr/declarations#hinton-2023. */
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
export function versCitation(d: Declaration): Citation {
	return {
		initiales: initiales(d.auteur),
		nom: d.auteur,
		titre: d.fonction,
		portrait: d.portrait ? portraits[d.portrait] : undefined,
		propos: d.citation,
		source: d.source.titre,
		url: d.source.url,
		lienTexte: d.source.lien,
		date: dateLisible(d.date)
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
export function parPersonne(liste: Declaration[]): { id: string; citation: Citation }[] {
	const recentes = [...liste].sort((a, b) => b.date.localeCompare(a.date))
	const groupes = new Map<string, Declaration[]>()
	for (const d of recentes) groupes.set(d.auteur, [...(groupes.get(d.auteur) ?? []), d])
	return [...groupes.values()].map(([premiere, ...autres]) => ({
		id: premiere.id,
		citation: {
			...versCitation(premiere),
			autres: autres.map((d) => {
				const { propos, source, url, lienTexte, date } = versCitation(d)
				return { propos, source, url, lienTexte, date }
			})
		}
	}))
}

export const declarations: Declaration[] = [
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
		id: 'bengio-2026',
		auteur: 'Yoshua Bengio',
		fonction:
			'Prix Turing 2018, professeur à l’Université de Montréal, fondateur de Mila et de LawZero',
		categorie: 'scientifiques',
		date: '2026-09-15',
		citation:
			'Ce n’est pas pour rien que les compagnies disent que ça va trop vite, on perd le contrôle. […] Oui, un extrême pourrait être la destruction de l’humanité.',
		source: {
			titre: 'Entretien à l’AFP.',
			url: 'https://www.noovo.info/nouvelles/technologie/article/on-perd-le-controle-avec-lintelligence-artificielle-met-en-garde-le-pionnier-yoshua-bengio/',
			lien: 'AFP, repris par Noovo Info'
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
		id: 'musk-2025',
		auteur: 'Elon Musk',
		fonction: 'Cofondateur d’OpenAI, fondateur de xAI',
		categorie: 'labos',
		date: '2025-02-28',
		citation:
			'J’ai toujours pensé que l’IA serait bien plus intelligente que les humains et qu’elle représenterait un risque existentiel. Et c’est en train de se vérifier. […] La probabilité d’une bonne issue est d’environ 80 %.',
		original:
			'I always thought AI was going to be way smarter than humans and an existential risk. And that’s turning out to be true. […] The probability of a good outcome is like 80%.',
		source: {
			titre: 'Podcast The Joe Rogan Experience nº 2281.',
			url: 'https://www.youtube.com/watch?v=sSOxPJD-VNo',
			lien: 'YouTube'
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
		categorie: 'personnalites',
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
		categorie: 'personnalites',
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
		categorie: 'personnalites',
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
			'Nous sommes sur une trajectoire qui nous mène à construire des machines de plus en plus intelligentes. Et un jour, il est très plausible qu’elles soient plus intelligentes que nous, et alors elles auront leur propre capacité d’agir, leurs propres objectifs, qui pourraient ne pas être alignés avec les nôtres. Que nous arrivera-t-il alors ? Pouf ! Nous roulons à l’aveugle dans le brouillard.',
		original:
			'We are on a trajectory to build machines that are smarter and smarter. And one day, it’s very plausible that they will be smarter than us, and then they will have their own agency. Their own goals, which may not be aligned with ours. What happens to us then? Poof! We are blindly driving into a fog.',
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
			'Comment l’IA pourrait-elle provoquer l’extinction de l’humanité ? Eh bien, la réponse, c’est qu’elle va continuer à devenir de plus en plus intelligente. Et ce n’est pas seulement quelque chose qui pourrait arriver, c’est quelque chose que les entreprises cherchent à faire arriver.',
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
			'Nous ne pouvons pas vérifier des systèmes qui font évoluer leur propre code. Nous ne pouvons pas prédire des entités dont l’intelligence dépasse la nôtre. Et nous ne pouvons pas contrôler ce qui dépasse notre compréhension. […] Si nous n’imposons pas dès maintenant des limites strictes au développement d’IA capables de s’améliorer elles-mêmes, nous ne risquons pas seulement un échec catastrophique : nous sommes en train de fabriquer notre propre extinction.',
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
	}
]
