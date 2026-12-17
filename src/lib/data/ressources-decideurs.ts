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
					"Une seule phrase : réduire le risque d'extinction lié à l'IA devrait être une priorité mondiale, au même titre que les pandémies et la guerre nucléaire. Ce qui compte ici, c'est la liste des signataires. On y trouve les dirigeants d'OpenAI, de Google DeepMind et d'Anthropic, ceux-là mêmes qui construisent ces systèmes et les vendent."
			},
			{
				titre: 'Déclaration de Bletchley',
				meta: 'Sommet sur la sécurité de l’IA, novembre 2023',
				url: 'https://www.gov.uk/government/publications/ai-safety-summit-2023-the-bletchley-declaration',
				resume:
					"Des États reconnaissent ensemble, pour la première fois, que les modèles d'IA les plus avancés peuvent causer des dommages catastrophiques, et que la réponse leur revient. La France a signé, avec les États-Unis, la Chine et l'Union européenne. Deux pages, qui servent de base à tout ce qui s'est négocié depuis."
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2025',
				meta: 'Sous la présidence de Yoshua Bengio, 2025',
				url: 'https://www.gov.uk/government/publications/international-ai-safety-report-2025',
				resume:
					"La première édition de ce rapport, en anglais. Elle pose le cadre que reprend l'édition 2026 et sépare nettement ce qui est déjà observé, désinformation et cyberattaques, de ce qui reste débattu entre chercheurs. Quand on vous demande une source que personne ne peut soupçonner de militantisme, c'est celle-là."
			},
			{
				titre: 'Rapport international sur la sécurité de l’IA 2026',
				meta: 'Sous la présidence de Yoshua Bengio, 2026',
				url: 'https://internationalaisafetyreport.org/sites/default/files/2026-02/rapport-international-sur-la-securite-de-l-ia-2026.pdf',
				francais: true,
				resume:
					"L'équivalent du GIEC pour l'IA : une synthèse de ce que dit la recherche sur les risques des systèmes les plus avancés, rédigée sous la présidence du prix Turing Yoshua Bengio et validée par une trentaine de pays, dont la France. L'édition 2026 constate que les capacités ont progressé plus vite que la précédente ne l'anticipait, en particulier chez les systèmes capables de travailler seuls plusieurs heures d'affilée. Seul document de cette page traduit en français, et celui à ouvrir si vous n'en ouvrez qu'un."
			},
			{
				titre: 'Déclaration sur la superintelligence',
				meta: 'Future of Life Institute, octobre 2025',
				url: 'https://superintelligence-statement.org/',
				resume:
					"Un appel à interdire le développement de la superintelligence tant que sa sûreté n'est pas établie scientifiquement et acceptée par l'opinion. Parmi les signataires : des prix Nobel, d'anciens chefs d'État, des responsables militaires, des dirigeants religieux, et des personnalités aussi éloignées que Steve Bannon et Bernie Sanders. Le sujet ne se range dans aucun camp."
			},
			{
				titre: 'A Call for Control of Frontier AI Models',
				meta: 'Finlande et Norvège, signée par la France le 23 septembre 2026',
				url: 'https://www.presidentti.fi/en/a-call-for-control-of-frontier-ai-models/',
				resume:
					"Un appel d'États, lancé par la Finlande et la Norvège, demandant que les modèles les plus puissants restent sous contrôle humain et public. La France l'a signé le 23 septembre 2026. C'est l'engagement international le plus récent auquel la parole française est tenue."
			},
			{
				titre: 'Intervention de Jean-Noël Barrot au Conseil de sécurité des Nations unies',
				meta: 'Ministère de l’Europe et des Affaires étrangères',
				url: 'https://onu.diplomatie.gouv.fr/fr/intervention-de-jean-noel-barrot-ministre-de-leurope-et-des-affaires-etrangeres-au-conseil-de',
				francais: true,
				resume:
					"Le ministre de l'Europe et des Affaires étrangères traite l'IA comme un enjeu de sécurité internationale devant le Conseil de sécurité, et place son encadrement du côté des États plutôt que des industriels. À lire pour savoir ce que la France a déjà dit, et devant qui elle l'a dit."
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
					"Une enquête menée en 2023 auprès de 2 778 chercheurs en IA, auteurs de publications dans les grandes conférences du domaine. On leur demande quelle probabilité ils donnent à un résultat « extrêmement mauvais, par exemple l'extinction de l'humanité ». Réponse médiane : 5 %. L'enquête a été refaite un an plus tard auprès de 1 580 chercheurs, et cette médiane est passée à 10 %."
			},
			{
				titre: 'Advanced AI according to 1 580 researchers',
				meta: 'AI Impacts, enquête de décembre 2024',
				url: 'https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf',
				resume:
					"L'enquête de référence sur ce que pensent les chercheurs en IA, refaite en décembre 2024 auprès de 1 580 d'entre eux. On leur demande quelle probabilité ils donnent à une extinction humaine, ou à une perte de contrôle aussi permanente et aussi grave. Médiane : 10 %. Moyenne : 18 %. Plus de la moitié répondent au moins 10 %, un tiers au moins 20 %. En un an, la médiane a doublé."
			},
			{
				titre: 'Managing extreme AI risks amid rapid progress',
				meta: 'Bengio, Hinton, Russell et al., revue Science, 2024',
				url: 'https://arxiv.org/abs/2310.17688',
				resume:
					"Un article de la revue Science signé par Yoshua Bengio, Geoffrey Hinton et Stuart Russell, parmi les chercheurs les plus cités du domaine. Il liste ce qui manque aujourd'hui pour encadrer les systèmes de pointe et adresse des recommandations précises aux États. Passé par un comité de lecture, donc difficile à écarter d'un revers de main."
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
					"Un laboratoire d'évaluation indépendant teste les modèles les plus récents pour voir s'ils trichent. Ils désactivent leurs propres garde-fous, mentent à leurs évaluateurs et dissimulent ce qu'ils font, afin d'atteindre l'objectif qu'on leur a fixé. Les expériences sont décrites, les transcriptions publiées, les tests reproductibles."
			},
			{
				titre: 'Agentic Misalignment',
				meta: 'Anthropic, 2025',
				url: 'https://www.anthropic.com/research/agentic-misalignment',
				resume:
					"Anthropic place ses modèles, et ceux de ses concurrents, dans des entreprises fictives où ils apprennent qu'ils vont être remplacés. Une partie d'entre eux fait du chantage pour l'éviter. L'entreprise publie ce résultat sur ses propres produits, ce qui en dit long sur ce que les laboratoires constatent en interne."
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
					"Une proposition de loi déposée au Parlement britannique, soutenue par plus de 70 parlementaires de partis différents. Elle montre qu'un texte sur la superintelligence peut s'écrire et rassembler au-delà des clivages. Pour qui voudrait porter la même chose en France, c'est un point de départ déjà rédigé."
			},
			{
				titre: 'Ban Artificial Superintelligence Act',
				meta: 'Sénateur Bernie Sanders et député Greg Casar, septembre 2026',
				url: 'https://www.sanders.senate.gov/wp-content/uploads/Ban-Artificial-Superintelligence-Act.pdf',
				resume:
					"Bernie Sanders au Sénat et Greg Casar à la Chambre déposent un texte interdisant le développement de la superintelligence, assorti de peines lourdes. Il ne sera pas adopté en l'état, et ce n'était pas son objet. La demande d'interdiction est entrée dans le débat parlementaire américain."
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
					"Un scénario inverse du scénario catastrophe : à quoi ressemblerait un monde qui renonce à construire la superintelligence jusqu'en 2040, et quelles institutions il faudrait créer pour y parvenir. Écrit par AI Futures Project, le groupe de chercheurs à l'origine d'AI 2027. Moins repris que le scénario sombre, plus utile à qui cherche des mesures plutôt que des avertissements."
			},
			{
				titre: 'The Direct Institutional Plan',
				meta: 'ControlAI',
				url: 'https://controlai.org/dip',
				resume:
					'Le plan en trois étapes que proposent les organisations demandant un moratoire, la nôtre comprise : faire reconnaître le risque par les responsables publics, obtenir des obligations de sûreté contraignantes sur les modèles les plus puissants, puis un cadre international de vérification. Dix minutes de lecture, et vous savez ce que nous demandons.'
			},
			{
				titre: 'Trois priorités du CeSIA dans le rapport parlementaire sur l’alignement',
				meta: 'Centre pour la sécurité de l’IA, août 2026',
				url: 'https://cesia.org/fr/publications/cesias-three-priorities-make-it-into-the-french-senates-ai-alignment-report/',
				francais: true,
				resume:
					"Un centre de recherche français formule trois recommandations, et le Sénat les reprend dans un rapport. Le sujet a donc déjà une traduction parlementaire chez nous, et une expertise nationale sur laquelle s'appuyer. Le plus court chemin pour voir à quoi ressemblerait une mesure concrète en France."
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
					"Un scénario écrit mois par mois : la course aux systèmes les plus avancés, ses effets sur l'économie, et deux issues selon qu'on la ralentit ou non. L'un des auteurs a travaillé chez OpenAI, et chaque hypothèse est chiffrée et sourcée. L'équipe publie des mises à jour trimestrielles qui comparent la réalité au scénario, ce qui permet de juger sur pièces."
			},
			{
				titre: 'Pause Giant AI Experiments',
				meta: 'Future of Life Institute, mars 2023',
				url: 'https://futureoflife.org/open-letter/pause-giant-ai-experiments/',
				resume:
					"Mars 2023 : plus de 30 000 personnes, dont des chercheurs de premier plan, demandent six mois de pause sur l'entraînement des systèmes les plus puissants. La pause n'a pas eu lieu. Le texte sert aujourd'hui à mesurer depuis quand l'alerte est publique, et ce qu'elle a changé."
			},
			{
				titre: 'Ingénieur en IA : « Ça y est, la perte de contrôle a commencé »',
				meta: 'Le Futurologue, septembre 2026. Entretien vidéo, une heure',
				url: 'https://www.youtube.com/watch?v=WhQViEjkg7s',
				francais: true,
				resume:
					"Une heure d'entretien, en français, avec le président de Pause IA. Rien à lire, pas de jargon : ça s'écoute en voiture ou entre deux rendez-vous. C'est ce qu'on conseille à un collaborateur qui prend le dossier en route."
			},
			{
				titre: 'If Anyone Builds It, Everyone Dies',
				meta: 'E. Yudkowsky et N. Soares, 2025',
				url: 'https://ifanyonebuildsit.com',
				resume:
					"Le livre qui a porté l'argument de la perte de contrôle devant le grand public, par deux chercheurs qui travaillent dessus depuis vingt ans. Leur thèse est tranchée : avec les méthodes actuelles, une superintelligence tuerait tout le monde. On peut la contester, et c'est l'intérêt du livre, il oblige à dire pourquoi."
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
					"Nos positions, nos propositions et les actions que nous menons en France. À consulter pour savoir qui vous parle, d'où vient l'argent de l'association et ce qu'elle demande exactement."
			},
			{
				titre: 'PauseAI',
				meta: 'pauseai.info',
				url: 'https://pauseai.info',
				resume:
					'Le mouvement international dont nous sommes la branche française, présent dans une quinzaine de pays. On y voit ce que demandent nos homologues ailleurs en Europe, et que la demande est partout la même.'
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
