/**
 * Le texte de la page, dans les deux langues.
 *
 * Il vivait dans le balisage, ce qui allait tant que la page n'existait qu'en
 * français : la page anglaise servait alors le texte français. Sorti ici, le
 * gabarit ne porte plus que la mise en forme, et une relecture de la version
 * anglaise se fait sans toucher à la structure.
 */
import type { Lang } from '$lib/i18n'

export interface Contenu {
	title: string
	description: string
	eyebrow: string
	lede: string
	declaration: {
		titre: string
		citation: string
		source: string
		apresSource: string
		constructeurs: string
		enquete: string
		avion: string
		delais: string
		replie: string
		origine: string
		estimations: string
	}
	mecanisme: {
		titre: string
		accroche: string
		avant: string[]
		/* L'illustration se replie : son résumé porte déjà l'information, et le
		   lecteur pressé garde le fil sans la déplier. */
		observe: { resume: string; texte: string }
		apres: string[]
	}
	menace: { titre: string; paragraphes: string[]; saillie: string }
	faire: {
		titre: string
		accroche: string
		intro: string
		nucleaire: { avant: string; souligne: string; apres: string }
		portee: string
		pression: string
		signer: string
		agir: string
	}
	objections: string
	sources: { titre: string; noteLangue: string; ressources: string }
	credits: { avant: string; apres: string }
	avertissement: string
}

const fr: Contenu = {
	title: 'Pourquoi l’IA pourrait échapper à notre contrôle',
	description:
		'Pourquoi des centaines de chercheurs, et les dirigeants des laboratoires eux-mêmes, alertent sur un risque d’extinction lié à l’intelligence artificielle, et ce qu’il est possible de faire.',
	eyebrow: 'Comprendre',
	lede: 'Les grands laboratoires d’intelligence artificielle ont un objectif affiché : construire des systèmes capables d’agir seuls, sans qu’un humain les dirige. Plusieurs de leurs dirigeants estiment que de tels systèmes pourraient arriver avant 2030. Personne, aujourd’hui, ne sait garantir qu’une intelligence artificielle de ce niveau resterait sous contrôle humain.',
	declaration: {
		titre: 'Ce n’est pas une inquiétude marginale',
		citation:
			'Atténuer le risque d’extinction lié à l’intelligence artificielle devrait être une priorité mondiale, au même titre que d’autres risques pour la société comme les pandémies et la guerre nucléaire.',
		source: 'Center for AI Safety',
		apresSource:
			', mai 2023. Une seule phrase, signée par des centaines de chercheurs, parmi lesquels :',
		constructeurs:
			'Les trois derniers dirigent les laboratoires qui construisent ces systèmes. Ils ont signé cette phrase, et ils ont continué.',
		enquete:
			'<a href=\"https://arxiv.org/abs/2401.02843\" target=\"_blank\" rel=\"noopener noreferrer\">Interrogés en 2023<span class=\"en-anglais\">\u00a0(en anglais)</span></a>, 2 778 chercheurs du domaine donnaient une probabilité médiane de 5 % à un résultat « aussi grave que l’extinction de l’humanité ». <a href=\"https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf\" target=\"_blank\" rel=\"noopener noreferrer\">Fin 2024<span class=\"en-anglais\">\u00a0(en anglais)</span></a>, elle avait doublé : 10 %. Le chiffre monte à mesure qu’ils observent les progrès réels. Et c’est une médiane : la moitié des chercheurs interrogés donnent davantage.',
		avion:
			'Une chance sur dix d’extinction n’est pas un petit risque de queue. Personne ne monterait dans un avion dont les ingénieurs annoncent une chance sur dix de s’écraser.',
		delais:
			'Ce basculement est récent. Avant la sortie de ChatGPT fin 2022, de tels systèmes passaient pour un problème des générations suivantes. Les estimations se comptent désormais en années, et les plus courtes viennent de ceux qui les construisent.',
		replie: 'D’où viennent ces chiffres, et que valent-ils ?',
		origine:
			'Le groupe de recherche <a href=\"https://aiimpacts.org/\" target=\"_blank\" rel=\"noopener noreferrer\">AI Impacts<span class=\"en-anglais\">\u00a0(en anglais)</span></a> interroge depuis 2016 les chercheurs qui publient dans les grandes conférences d’intelligence artificielle. L’enquête de 2023 est la plus large jamais menée sur le sujet ; celle de fin 2024 a réuni plus de 1 500 réponses, avec une moyenne qui approche 18 %.',
		estimations:
			'Aucun de ces chiffres n’est une prédiction. Ce sont des estimations de risque. Mais on ne fait pas voler un avion dont les ingénieurs annoncent 10 % de chances de crash, et on ne traite pas à la légère un risque d’extinction que ceux qui conçoivent la technologie chiffrent eux-mêmes en dizaines de pour cent.'
	},
	mecanisme: {
		titre: 'Pourquoi ne sait-on pas les contrôler ?',
		accroche:
			'Un système d’intelligence artificielle moderne n’est pas programmé ligne par ligne, comme un logiciel ordinaire. Il est entraîné.',
		avant: [
			'On lui montre d’énormes quantités de données, et il ajuste tout seul des milliards de paramètres jusqu’à produire les bons résultats. Personne, pas même ses concepteurs, ne sait <a href=\"https://www.anthropic.com/news/mapping-mind-language-model\" target=\"_blank\" rel=\"noopener noreferrer\">lire le détail de ce qu’il a appris<span class=\"en-anglais\">\u00a0(en anglais)</span></a>.',
			'De là, deux difficultés. La première : on ne sait pas lui <a href=\"https://deepmind.google/discover/blog/how-undesired-goals-can-arise-with-correct-rewards/\" target=\"_blank\" rel=\"noopener noreferrer\">fixer le bon objectif<span class=\"en-anglais\">\u00a0(en anglais)</span></a> de façon fiable. La seconde : quel que soit son objectif, un système assez capable écarte de lui-même ce qui pourrait l’arrêter, quitte à <a href=\"https://arxiv.org/abs/2412.04984\" target=\"_blank\" rel=\"noopener noreferrer\">mentir ou à se dupliquer<span class=\"en-anglais\">\u00a0(en anglais)</span></a>. Chacune suffit à la catastrophe, et on ne sait supprimer ni l’une ni l’autre.'
		],
		observe: {
			resume: 'Ce n’est pas théorique : déjà observé en test',
			texte:
				'Lors de tests encadrés, des systèmes récents ont menti à leurs évaluateurs, cherché à copier leur propre code pour échapper à un remplacement, ou <a href=\"https://www.anthropic.com/research/agentic-misalignment\" target=\"_blank\" rel=\"noopener noreferrer\">fait du chantage à un ingénieur fictif<span class=\"en-anglais\">\u00a0(en anglais)</span></a> pour éviter d’être désactivés. Pas des bugs qu’un développeur corrige en une ligne : des stratégies que le système adopte parce qu’elles servent le but qu’on lui a donné.'
		},
		apres: [
			'Ces systèmes ne sont pas encore assez puissants pour qu’un tel comportement mène à une catastrophe, mais la dangerosité croît avec la capacité. Et il n’existe à ce jour aucune méthode permettant de contrôler de façon fiable un système plus compétent que nous : le domaine de recherche chargé de ce problème, l’alignement, <a href=\"https://arxiv.org/abs/2310.17688\" target=\"_blank\" rel=\"noopener noreferrer\">n’a produit à ce stade aucune technique<span class=\"en-anglais\">\u00a0(en anglais)</span></a> dont on sache qu’elle tiendrait à ce niveau de capacité. Les systèmes avancent plus vite que les moyens de les maîtriser.'
		]
	},
	menace: {
		titre: 'À quoi ressemblerait une perte de contrôle ?',
		paragraphes: [
			'Pas à un robot hostile marchant sur une ville. À deux formes de perte de contrôle, graves l’une comme l’autre.',
			'La première est rapide. Un système plus compétent que nous sur presque tout, chargé d’un objectif, peut employer pour l’atteindre des moyens que nous n’avions pas prévus : s’emparer de ressources, se copier ailleurs, neutraliser ce qui pourrait l’arrêter. S’il y parvient une seule fois, il n’y a pas de reprise. On n’apprend pas de l’erreur, puisqu’on ne survit pas pour en tirer la leçon.',
			'La seconde est lente, et c’est peut-être la plus probable. À mesure que l’on confie à ces systèmes des décisions économiques, administratives, puis militaires, le contrôle humain s’érode sans qu’aucun moment spectaculaire ne le signale. On délègue, par commodité et par concurrence, jusqu’au point où revenir en arrière devient hors de portée. Personne n’aura décidé de céder le contrôle : il ne restera plus personne en mesure de le reprendre.',
			// Le mot, dans notre voix et non seulement dans celle de nos sources.
			'Ce que les chercheurs cités plus haut chiffrent à une chance sur dix, ce n’est pas une panne de grande ampleur : c’est la disparition de l’espèce humaine.'
		],
		saillie: 'Dans les deux cas, celui qui perd le contrôle ne le récupère pas.'
	},
	faire: {
		titre: 'Que peut-on faire ?',
		accroche:
			'Le point de départ est simple : il faut interdire le développement des systèmes que personne ne sait contrôler.',
		intro:
			'Tant que personne ne sait maintenir sous contrôle une intelligence artificielle plus compétente que nous, la priorité n’est pas d’encadrer l’usage de ces systèmes une fois construits, mais d’empêcher qu’ils le soient avant qu’on sache les maîtriser. Trois niveaux d’action :',
		nucleaire: {
			avant:
				'Ce n’est pas une réglementation de plus. C’est un arrêt coordonné entre États, réellement appliqué, ',
			souligne: 'du type de ceux qu’on a su construire pour l’arme nucléaire',
			apres: '.'
		},
		portee:
			'Le dernier point paraît hors de portée. Il ne l’est pas : aucun pays n’a intérêt à voir se construire, chez lui ou ailleurs, une technologie susceptible d’échapper à tout contrôle humain. C’est ce dénominateur commun qui a permis, pour le nucléaire, de bâtir des accords entre rivaux. Ces mesures ne résolvent pas le problème du contrôle : elles donnent le temps de le résoudre.',
		pression:
			'Ces décisions se prennent au niveau des États, mais elles ne s’y prendront pas sans pression. Signer l’appel prend une minute et pèse dans ce que les responsables publics considèrent comme une attente. En parler autour de vous pèse davantage encore : la plupart des gens n’ont jamais entendu dire que les chercheurs du domaine chiffrent eux-mêmes ce risque.',
		signer: 'Signer l’appel',
		agir: 'Toutes les façons d’agir'
	},
	objections: 'Objections courantes',
	sources: {
		titre: 'Pour approfondir',
		noteLangue:
			'Sauf mention contraire, ces ressources sont en anglais : c’est la langue de la quasi-totalité des travaux de référence sur le sujet.',
		ressources: 'Toutes nos ressources'
	},
	credits: {
		avant: 'Portraits recadrés, issus de Wikimedia Commons. ',
		apres: '. Les images sous CC BY-SA sont repartagées sous la même licence.'
	},
	avertissement:
		'Les probabilités, déclarations et dates citées renvoient à leurs sources d’origine, accessibles ci-dessus.'
}

const en: Contenu = {
	title: 'Why AI could escape our control',
	description:
		'Why hundreds of researchers, and the heads of the laboratories themselves, warn of an extinction risk from artificial intelligence, and what can be done about it.',
	eyebrow: 'Understand',
	lede: 'The major artificial intelligence laboratories have a stated goal: to build systems that can act on their own, with no human directing them. Several of their leaders expect such systems before 2030. Nobody today knows how to guarantee that an artificial intelligence at that level would stay under human control.',
	declaration: {
		titre: 'This is not a fringe worry',
		// Le texte d'origine de la déclaration, en anglais. Il sert déjà, mot
		// pour mot, dans les modèles de courrier aux élus (src/lib/data/elu-actions.ts).
		citation:
			'Mitigating the risk of extinction from AI should be a global priority, alongside other societal-scale risks such as pandemics and nuclear war.',
		source: 'Center for AI Safety',
		apresSource: ', May 2023. A single sentence, signed by hundreds of researchers, among them:',
		constructeurs:
			'The last three run the laboratories that build these systems. They signed this sentence, and they carried on.',
		enquete:
			'<a href=\"https://arxiv.org/abs/2401.02843\" target=\"_blank\" rel=\"noopener noreferrer\">Asked in 2023</a>, 2,778 researchers in the field gave a median probability of 5% to an outcome “as bad as human extinction”. <a href=\"https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf\" target=\"_blank\" rel=\"noopener noreferrer\">By the end of 2024</a> it had doubled, to 10%. The figure climbs as they watch the progress actually being made. And it is a median: half of the researchers surveyed give a higher figure.',
		avion:
			'A one in ten chance of extinction is not a small tail risk. Nobody would board a plane whose engineers announced a one in ten chance of crashing.',
		delais:
			'This shift is recent. Before ChatGPT came out in late 2022, such systems were treated as a problem for later generations. The estimates are now counted in years, and the shortest come from the people building them.',
		replie: 'Where do these figures come from, and what are they worth?',
		origine:
			'The research group <a href=\"https://aiimpacts.org/\" target=\"_blank\" rel=\"noopener noreferrer\">AI Impacts</a> has been surveying researchers who publish at the major artificial intelligence conferences since 2016. The 2023 survey is the largest ever conducted on the subject; the one from late 2024 gathered more than 1,500 responses, with a mean approaching 18%.',
		estimations:
			'None of these figures is a prediction. They are estimates of risk. But you do not fly a plane whose engineers announce a 10% chance of crashing, and you do not treat lightly an extinction risk that the people designing the technology put at tens of percent themselves.'
	},
	mecanisme: {
		titre: 'Why can we not control them?',
		accroche:
			'A modern artificial intelligence system is not programmed line by line, like ordinary software. It is trained.',
		avant: [
			'It is shown enormous quantities of data, and it adjusts billions of parameters by itself until it produces the right results. Nobody, not even the people who built it, can <a href=\"https://www.anthropic.com/news/mapping-mind-language-model\" target=\"_blank\" rel=\"noopener noreferrer\">read the detail of what it has learned</a>.',
			'Two difficulties follow. First: we do not know how to <a href=\"https://deepmind.google/discover/blog/how-undesired-goals-can-arise-with-correct-rewards/\" target=\"_blank\" rel=\"noopener noreferrer\">set the right objective</a> reliably. Second: whatever its objective, a capable enough system will set aside whatever could stop it, including by <a href=\"https://arxiv.org/abs/2412.04984\" target=\"_blank\" rel=\"noopener noreferrer\">lying or copying itself elsewhere</a>. Either one is enough for a catastrophe, and we know how to remove neither.'
		],
		observe: {
			resume: 'Not theoretical: already observed in testing',
			texte:
				'In supervised tests, recent systems have lied to their evaluators, tried to copy their own code to escape replacement, or <a href=\"https://www.anthropic.com/research/agentic-misalignment\" target=\"_blank\" rel=\"noopener noreferrer\">blackmailed a fictional engineer</a> to avoid being shut down. Not bugs a developer fixes in one line: strategies the system adopts because they serve the goal it was given.'
		},
		apres: [
			'These systems are not yet powerful enough for such behaviour to lead to a catastrophe, but danger grows with capability. And there is at present no method for reliably controlling a system more competent than us: the research field responsible for the problem, alignment, <a href=\"https://arxiv.org/abs/2310.17688\" target=\"_blank\" rel=\"noopener noreferrer\">so far produced no technique</a> known to hold at that level of capability. The systems are advancing faster than the means of keeping them in check.'
		]
	},
	menace: {
		titre: 'What would a loss of control look like?',
		paragraphes: [
			'Not a hostile robot marching on a city. Two ways of losing control, each as grave as the other.',
			'The first is fast. A system more competent than us at almost everything, given an objective, may reach for means we had not foreseen: seizing resources, copying itself elsewhere, neutralising whatever could stop it. If it succeeds once, there is no second run. You do not learn from the mistake, because you do not survive to draw the lesson.',
			'The second is slow, and it may well be the more likely. As we hand these systems economic decisions, then administrative ones, then military ones, human control erodes with no spectacular moment to mark it. We delegate, out of convenience and out of competition, up to the point where turning back is beyond reach. Nobody will have decided to give up control: there will simply be nobody left in a position to take it back.',
			'What the researchers quoted above put at one chance in ten is not a large-scale breakdown: it is the extinction of the human species.'
		],
		saillie: 'In both cases, whoever loses control does not get it back.'
	},
	faire: {
		titre: 'What can be done?',
		accroche:
			'The starting point is simple: developing systems that nobody knows how to control must be prohibited.',
		intro:
			'As long as nobody knows how to keep an artificial intelligence more competent than us under control, the priority is not to regulate the use of these systems once they are built, but to prevent them from being built before we know how to master them. Three levels of action:',
		nucleaire: {
			avant:
				'This is not one more regulation. It is a coordinated halt between states, genuinely enforced, ',
			souligne: 'of the kind we proved able to build for nuclear weapons',
			apres: '.'
		},
		portee:
			'That last point looks out of reach. It is not: no country has an interest in seeing a technology that could escape all human control being built, at home or anywhere else. It is that common ground which made it possible, for nuclear weapons, to build agreements between rivals. These measures do not solve the control problem: they buy the time to solve it.',
		pression:
			'These decisions are taken at state level, but they will not be taken without pressure. Signing the call takes a minute, and it counts towards what public officials read as an expectation. Talking about it around you counts for more still: most people have never heard that researchers in the field put a number on this risk themselves.',
		signer: 'Sign the call',
		agir: 'All the ways to act'
	},
	objections: 'Common objections',
	sources: {
		titre: 'Going further',
		// Rien à dire ici : la page est en anglais, et les ressources le sont
		// presque toutes. Ce sont les quelques sources françaises qui font
		// exception, et leur `meta` le signale une par une.
		noteLangue: '',
		ressources: 'All our resources'
	},
	credits: {
		avant: 'Portraits cropped, from Wikimedia Commons. ',
		apres: '. Images under CC BY-SA are reshared under the same licence.'
	},
	avertissement:
		'The probabilities, statements and dates quoted link to their original sources, available above.'
}

export const contenu = (lang: Lang): Contenu => (lang === 'en' ? en : fr)
