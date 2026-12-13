/**
 * Ressources pour les décideurs publics : les travaux que nous citons, classés
 * par usage.
 *
 * Page hors menu et hors sitemap : on y arrive par le lien que nous partageons
 * à la suite d'un rendez-vous. Le contenu vit ici pour que la page reste un
 * gabarit, et pour qu'une mise à jour des sources ne demande pas de toucher à
 * la mise en forme.
 */

/** Date de dernière vérification des liens, affichée en page. */
export const miseAJour = '2026-11-09'

export interface Reference {
	titre: string
	meta: string
	url: string
	/** Ce qu'il faut en retenir, en deux ou trois phrases.
	    Demande d'Antoine : un élu qui survole la page doit repartir avec
	    l'idée du document sans l'ouvrir, et décider en connaissance de cause
	    lequel il ouvre. Une référence sans résumé est une référence qu'il
	    faut croire sur parole. */
	resume: string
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

const GROUPES: GroupeDeReferences[] = [
	{
		id: 'declarations',
		titre: 'Déclarations et textes officiels',
		references: [
			{
				titre: 'Statement on AI Risk',
				meta: 'Center for AI Safety, 2023',
				url: 'https://www.safe.ai/work/statement-on-ai-risk',
				resume:
					"Une phrase, signée par les dirigeants d'OpenAI, de Google DeepMind et d'Anthropic ainsi que par les chercheurs les plus cités du domaine : réduire le risque d'extinction lié à l'IA devrait être une priorité mondiale, au même titre que les pandémies et la guerre nucléaire. L'intérêt de ce texte n'est pas son argumentaire, inexistant, mais sa liste de signataires : ce sont les personnes qui construisent ces systèmes."
			},
			{
				titre: 'Déclaration de Bletchley',
				meta: 'Sommet sur la sécurité de l’IA, novembre 2023',
				url: 'https://www.gov.uk/government/publications/ai-safety-summit-2023-the-bletchley-declaration',
				resume:
					"Le premier texte où des États reconnaissent ensemble que les modèles d'IA les plus avancés peuvent causer des dommages graves, voire catastrophiques, et que c'est aux pouvoirs publics de s'en saisir. La France l'a signée, aux côtés des États-Unis, de la Chine et de l'Union européenne. Deux pages, et la base diplomatique sur laquelle s'appuie tout ce qui a suivi."
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2025',
				meta: 'Sous la présidence de Yoshua Bengio, 2025',
				url: 'https://www.gov.uk/government/publications/international-ai-safety-report-2025',
				resume:
					"L'équivalent du GIEC pour l'IA : une synthèse de la littérature scientifique, rédigée sous la présidence de Yoshua Bengio et validée par une trentaine de pays, dont la France. Elle distingue les risques déjà matérialisés, comme la désinformation et les cyberattaques, de ceux qui restent débattus, comme la perte de contrôle. C'est la référence à citer quand on vous demande une source neutre."
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2026',
				meta: 'Sous la présidence de Yoshua Bengio, 2026',
				url: 'https://internationalaisafetyreport.org/sites/default/files/2026-02/rapport-international-sur-la-securite-de-l-ia-2026.pdf',
				francais: true,
				resume:
					"L'édition suivante du même rapport, et la seule disponible en français. Elle constate que les capacités ont progressé plus vite que ne l'anticipait l'édition précédente, en particulier sur les systèmes capables d'agir seuls plusieurs heures d'affilée. À lire en priorité si vous ne deviez en ouvrir qu'un."
			},
			{
				titre: 'Déclaration sur la superintelligence',
				meta: 'Future of Life Institute, octobre 2025',
				url: 'https://superintelligence-statement.org/',
				resume:
					"Un appel à interdire le développement de la superintelligence tant que sa sûreté n'est pas scientifiquement établie et qu'un large soutien public n'existe pas. Il réunit des signataires que tout oppose par ailleurs : prix Nobel, anciens chefs d'État, responsables militaires, dirigeants religieux, personnalités des deux bords de la vie politique américaine. La preuve que le sujet n'appartient à aucun camp."
			},
			{
				titre: 'A Call for Control of Frontier AI Models',
				meta: 'Finlande et Norvège, signée par la France le 23 septembre 2026',
				url: 'https://www.presidentti.fi/en/a-call-for-control-of-frontier-ai-models/',
				resume:
					"Une déclaration d'États, portée par la Finlande et la Norvège, demandant que les modèles d'IA les plus puissants restent sous contrôle humain et public. La France l'a signée le 23 septembre 2026. C'est l'engagement international le plus récent auquel la position française est tenue."
			},
			{
				titre: 'Intervention de Jean-Noël Barrot au Conseil de sécurité des Nations unies',
				meta: 'Ministère de l’Europe et des Affaires étrangères',
				url: 'https://onu.diplomatie.gouv.fr/fr/intervention-de-jean-noel-barrot-ministre-de-leurope-et-des-affaires-etrangeres-au-conseil-de',
				francais: true,
				resume:
					"La position française, exposée par le ministre de l'Europe et des Affaires étrangères devant le Conseil de sécurité : l'IA est un enjeu de sécurité internationale, et son encadrement relève de la responsabilité des États, pas des seuls industriels. Utile pour situer ce que la France a déjà dit, et devant qui."
			}
		]
	},
	{
		id: 'mesures',
		titre: 'Ce que mesurent les chercheurs',
		references: [
			{
				titre: 'Thousands of AI Authors on the Future of AI',
				meta: 'AI Impacts, 2024',
				url: 'https://arxiv.org/abs/2401.02843',
				resume:
					"La vague précédente, menée en 2023 auprès de 2 778 auteurs de publications dans les grandes conférences du domaine. Probabilité médiane donnée à un résultat « extrêmement mauvais, par exemple l'extinction de l'humanité » : 5 %. L'intérêt de la comparer à l'enquête de 2024 est que cette médiane a doublé en un an."
			},
			{
				titre: 'Advanced AI according to 1 580 researchers',
				meta: 'AI Impacts, enquête de décembre 2024',
				url: 'https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf',
				resume:
					"La vague suivante de la même enquête, menée en décembre 2024 auprès de 1 580 chercheurs. Question posée : quelle probabilité donnez-vous à une extinction humaine ou à une perte de contrôle aussi permanente et aussi grave ? Réponse médiane : 10 %. Moyenne : 18 %. Plus de la moitié répondent au moins 10 %, un tiers au moins 20 %. Ce ne sont pas des opposants à l'IA : ce sont ceux qui la font."
			},
			{
				titre: 'Managing extreme AI risks amid rapid progress',
				meta: 'Bengio, Hinton, Russell et al., revue Science, 2024',
				url: 'https://arxiv.org/abs/2310.17688',
				resume:
					"Un article de la revue Science, signé notamment par Yoshua Bengio, Geoffrey Hinton et Stuart Russell, trois des chercheurs les plus cités du domaine. Il décrit ce qui manque aujourd'hui pour encadrer les systèmes les plus avancés et formule des recommandations précises aux États. Publié dans une revue à comité de lecture, donc opposable."
			}
		]
	},
	{
		id: 'comportements',
		titre: 'Des comportements déjà observés',
		references: [
			{
				titre: 'Scheming reasoning evaluations',
				meta: 'Apollo Research, 2024',
				url: 'https://apolloresearch.ai/research/scheming-reasoning-evaluations',
				resume:
					"Des tests dans lesquels des modèles récents, placés en situation d'évaluation, dissimulent leurs intentions, désactivent leurs propres garde-fous ou mentent à leurs évaluateurs pour atteindre l'objectif qu'on leur a fixé. Ce ne sont pas des hypothèses : ce sont des comportements mesurés, documentés, reproductibles. Le laboratoire publie sa méthode."
			},
			{
				titre: 'Agentic Misalignment',
				meta: 'Anthropic, 2025',
				url: 'https://www.anthropic.com/research/agentic-misalignment',
				resume:
					"Anthropic place ses propres modèles, et ceux de ses concurrents, dans des scénarios d'entreprise fictifs où ils apprennent qu'ils vont être remplacés. Une partie d'entre eux recourt au chantage pour l'éviter. Le fait qu'une entreprise publie ce résultat sur ses propres produits en dit long sur ce que les laboratoires savent de leurs systèmes."
			}
		]
	},
	{
		id: 'parlements',
		titre: 'Ce que proposent déjà des parlements',
		references: [
			{
				titre: 'Artificial Superintelligence Security Bill',
				meta: 'Parlement britannique',
				url: 'https://images.controlai.com/ControlAI_UK_ASI_Bill_Ten_Minute_Rule.pdf',
				resume:
					"Une proposition de loi britannique soutenue par plus de 70 parlementaires de partis différents, visant à encadrer le développement de la superintelligence. Elle montre qu'un texte sur ce sujet est rédigeable et qu'il peut rassembler au-delà des clivages. Un modèle utile pour qui voudrait porter la même chose en France."
			},
			{
				titre: 'Ban Artificial Superintelligence Act',
				meta: 'Sénateur Bernie Sanders et député Greg Casar, septembre 2026',
				url: 'https://www.sanders.senate.gov/wp-content/uploads/Ban-Artificial-Superintelligence-Act.pdf',
				resume:
					"Un texte déposé au Congrès américain par le sénateur Bernie Sanders et le député Greg Casar, interdisant purement et simplement le développement de la superintelligence, assorti de sanctions lourdes. Il n'a aucune chance d'être adopté en l'état, mais il fixe un repère : la demande d'interdiction est entrée dans le débat parlementaire américain."
			}
		]
	},
	{
		id: 'institutions',
		titre: 'Quelles institutions pour garder le contrôle',
		references: [
			{
				titre: 'AI 2040',
				meta: 'AI Futures Project',
				url: 'https://ai-2040.com/',
				resume:
					"Le pendant constructif d'AI 2027, par la même équipe : à quoi ressemblerait un monde qui choisit de ne pas construire la superintelligence avant 2040, et quelles institutions il faudrait pour y parvenir. Moins connu que le scénario catastrophe, et plus utile pour qui cherche quoi faire plutôt que quoi craindre."
			},
			{
				titre: 'The Direct Institutional Plan',
				meta: 'ControlAI',
				url: 'https://controlai.org/dip',
				resume:
					"Un plan en trois temps : faire reconnaître le risque, obtenir des obligations de sûreté contraignantes sur les modèles les plus puissants, puis un cadre international de vérification. C'est la feuille de route que suivent les organisations qui demandent un moratoire, y compris nous. Court et opérationnel."
			},
			{
				titre: 'Trois priorités du CeSIA dans le rapport parlementaire sur l’alignement',
				meta: 'Centre pour la sécurité de l’IA, août 2026',
				url: 'https://cesia.org/fr/publications/cesias-three-priorities-make-it-into-the-french-senates-ai-alignment-report/',
				francais: true,
				resume:
					"Trois recommandations d'un centre de recherche français, reprises dans un rapport du Sénat. La preuve que le sujet a déjà une traduction parlementaire française, et qu'il existe une expertise nationale sur laquelle s'appuyer. Le plus court chemin pour voir à quoi ressemblerait une mesure concrète chez nous."
			}
		]
	},
	{
		id: 'scenarios',
		titre: 'Scénarios et vulgarisation',
		references: [
			{
				titre: 'AI 2027',
				meta: 'AI Futures Project, 2025',
				url: 'https://ai-2027.com',
				resume:
					"Un scénario prospectif, mois par mois, de ce que pourrait donner la course aux systèmes les plus avancés : progrès des capacités, bouleversement économique, et deux fins possibles selon que la course est ralentie ou non. Ce n'est pas une prédiction mais un exercice argumenté, écrit par des chercheurs dont l'un a travaillé chez OpenAI, et chacune de ses hypothèses est sourcée. L'équipe publie des mises à jour trimestrielles comparant la réalité au scénario : c'est ce qui le distingue d'un exercice de style, et ce qui permet de juger sur pièces. Le document le plus efficace pour saisir la vitesse du phénomène."
			},
			{
				titre: 'Pause Giant AI Experiments',
				meta: 'Future of Life Institute, mars 2023',
				url: 'https://futureoflife.org/open-letter/pause-giant-ai-experiments/',
				resume:
					"La lettre ouverte de mars 2023 demandant six mois de pause sur l'entraînement des systèmes les plus puissants, signée par plus de 30 000 personnes, dont des chercheurs de premier plan. La pause n'a pas eu lieu ; c'est précisément ce qui la rend intéressante à relire. Elle montre depuis quand l'alerte est publique."
			},
			{
				titre: 'Ingénieur en IA : « Ça y est, la perte de contrôle a commencé »',
				meta: 'Le Futurologue, septembre 2026. Entretien vidéo, une heure',
				url: 'https://www.youtube.com/watch?v=WhQViEjkg7s',
				francais: true,
				resume:
					"Un entretien d'une heure, en français, avec le président de Pause IA. C'est le format le plus accessible de cette page : pas de lecture, pas de jargon, et de quoi se faire une idée du sujet en voiture ou en déplacement. À conseiller à un collaborateur qui découvre le dossier."
			},
			{
				titre: 'If Anyone Builds It, Everyone Dies',
				meta: 'E. Yudkowsky et N. Soares, 2025',
				url: 'https://ifanyonebuildsit.com',
				resume:
					"Le livre qui a porté l'argument de la perte de contrôle auprès du grand public, écrit par deux chercheurs qui travaillent sur le sujet depuis vingt ans. Sa thèse est volontairement radicale : avec les méthodes actuelles, une superintelligence serait fatale. On peut la contester, mais elle oblige à formuler pourquoi."
			}
		]
	},
	{
		id: 'agir',
		titre: 'Agir avec nous',
		references: [
			{
				titre: 'Pause IA',
				meta: 'pauseia.fr',
				url: 'https://pauseia.fr',
				francais: true,
				resume:
					"Notre site : nos positions, nos propositions et les actions que nous menons en France. Le point d'entrée si vous voulez savoir qui vous parle, comment l'association est financée et ce qu'elle demande précisément."
			},
			{
				titre: 'PauseAI',
				meta: 'pauseai.info',
				url: 'https://pauseai.info',
				resume:
					'Le mouvement international dont nous sommes la branche française, présent dans une quinzaine de pays. Utile pour voir ce que demandent nos homologues ailleurs en Europe, et constater que la demande est coordonnée.'
			}
		]
	}
]

/**
 * Les ressources en français d'abord, dans chaque thème.
 *
 * Demande d'Antoine : un élu ou un collaborateur ouvre deux ou trois liens,
 * rarement douze. Si les seules sources qu'il peut lire sans effort sont en
 * bas de la grille, elles ne seront pas ouvertes. L'ordre d'écriture ci-dessus
 * reste celui du fond (de la source la plus officielle à la plus spécialisée)
 * et le tri est stable : à langue égale, rien ne bouge.
 */
export const references: GroupeDeReferences[] = GROUPES.map((g) => ({
	...g,
	references: [...g.references].sort((a, b) => Number(!!b.francais) - Number(!!a.francais))
}))
