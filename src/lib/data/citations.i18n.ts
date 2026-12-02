/**
 * Couche anglaise de /citations.
 *
 * Les propos eux-mêmes ne sont pas traduits : chaque entrée de citations.ts
 * garde le texte original (`original`), et la page anglaise l'affiche tel
 * quel. Retraduire vers l'anglais une traduction française produirait des
 * mots que la personne n'a jamais dits, sur une page dont tout l'intérêt est
 * de citer exactement.
 *
 * Ne restent ici que nos propres textes : les fonctions, les intitulés de
 * source et l'habillage de la page. Les clés sont les chaînes françaises
 * elles-mêmes, comme pour comprendre-le-risque.i18n.ts : une fonction
 * modifiée côté français sans son pendant anglais retombe sur le français,
 * ce qui se voit, plutôt que de disparaître en silence.
 */

export const FONCTIONS: Record<string, string> = {
	'Ancien chercheur en alignement chez Google DeepMind':
		'Former alignment researcher at Google DeepMind',
	'Chercheur, cofondateur du Machine Intelligence Research Institute (MIRI)':
		'Researcher, co-founder of the Machine Intelligence Research Institute (MIRI)',
	'Chercheuse dans l’équipe de sécurité de Google DeepMind':
		'Researcher on Google DeepMind’s safety team',
	'Chercheuse dans l’équipe de sécurité de l’IA générale de Google DeepMind':
		'Researcher on Google DeepMind’s AGI safety team',
	'Coauteur du scénario AI 2027, ancien chercheur d’OpenAI':
		'Co-author of the AI 2027 scenario, former OpenAI researcher',
	'Cofondateur de Google DeepMind, où il dirige les recherches sur l’IA générale':
		'Co-founder of Google DeepMind, where he leads AGI research',
	'Cofondateur d’Anthropic, ancien directeur des politiques publiques d’OpenAI':
		'Co-founder of Anthropic, former policy director at OpenAI',
	'Cofondateur d’Anthropic, chercheur en interprétabilité':
		'Co-founder of Anthropic, interpretability researcher',
	'Cofondateur d’Ethereum': 'Co-founder of Ethereum',
	'Cofondateur d’OpenAI, fondateur de xAI': 'Co-founder of OpenAI, founder of xAI',
	'Directeur de Palisade Research, ancien responsable sécurité chez Anthropic':
		'Executive director of Palisade Research, former security lead at Anthropic',
	'Directeur du Center for AI Safety, conseiller de xAI et de Scale AI':
		'Director of the Center for AI Safety, adviser to xAI and Scale AI',
	'Historien, auteur de « Sapiens »': 'Historian, author of “Sapiens”',
	'Ingénieur de recherche chez OpenAI': 'Research engineer at OpenAI',
	'Mathématicien au MIT, fondateur de la cybernétique':
		'Mathematician at MIT, founder of cybernetics',
	'Mathématicien, ancien cryptanalyste de Bletchley Park aux côtés de Turing':
		'Mathematician, former Bletchley Park cryptanalyst alongside Turing',
	'Mathématicien, pionnier de l’informatique et de l’intelligence artificielle':
		'Mathematician, pioneer of computing and artificial intelligence',
	'Membre de l’équipe technique d’Anthropic': 'Member of technical staff at Anthropic',
	'PDG de Google DeepMind, prix Nobel de chimie 2024':
		'CEO of Google DeepMind, 2024 Nobel laureate in chemistry',
	'PDG de Microsoft AI, cofondateur de DeepMind': 'CEO of Microsoft AI, co-founder of DeepMind',
	'PDG d’OpenAI': 'CEO of OpenAI',
	'PDG d’OpenAI (à l’époque président de Y Combinator)':
		'CEO of OpenAI (president of Y Combinator at the time)',
	'PDG et cofondateur d’Anthropic': 'CEO and co-founder of Anthropic',
	'Physicien théoricien, Université de Cambridge': 'Theoretical physicist, University of Cambridge',
	'Pionnier de l’apprentissage profond, prix Nobel de physique 2024':
		'Pioneer of deep learning, 2024 Nobel laureate in physics',
	'Premier ministre du Royaume-Uni (à l’époque)':
		'Prime Minister of the United Kingdom at the time',
	'Professeur de physique au MIT, président du Future of Life Institute':
		'Professor of physics at MIT, president of the Future of Life Institute',
	'Professeur d’informatique à l’Université de Louisville':
		'Professor of computer science at the University of Louisville',
	'Présidente de la Commission européenne': 'President of the European Commission',
	'Responsable de la science de l’alignement chez Anthropic':
		'Head of alignment science at Anthropic',
	'Responsable de l’interprétabilité mécaniste chez Google DeepMind':
		'Head of mechanistic interpretability at Google DeepMind',
	'Secrétaire général des Nations unies': 'Secretary-General of the United Nations',
	'Texte signé par 28 pays, dont la France, les États-Unis et la Chine, et par l’Union européenne':
		'Signed by 28 countries, including France, the United States and China, and by the European Union',
	'Lettre ouverte du Future of Life Institute, signée par plus de 30 000 personnes, dont Yoshua Bengio et Stuart Russell':
		'Open letter from the Future of Life Institute, signed by more than 30,000 people, including Yoshua Bengio and Stuart Russell',
	'Cofondateur et ancien PDG de Microsoft': 'Co-founder and former CEO of Microsoft',
	'Cofondateur et président d’OpenAI': 'Co-founder and president of OpenAI',
	'Cofondateur d’OpenAI, ancien chercheur': 'Co-founder of OpenAI, former researcher',
	'Directeur de l’IA chez Meta, fondateur et ancien PDG de Scale AI':
		'Chief AI officer at Meta, founder and former CEO of Scale AI',
	'Investisseur, président du conseil de l’AI Safety Institute britannique à sa création':
		'Investor, founding chair of the UK AI Safety Institute',
	'PDG de la RAND Corporation, ancien directeur de l’IARPA':
		'CEO of the RAND Corporation, former director of IARPA',
	'Vice-président du conseil consultatif de l’AI Safety Institute britannique':
		'Vice-chair of the UK AI Safety Institute’s external advisory board',
	'Cofondateur de Facebook et d’Asana': 'Co-founder of Facebook and Asana',
	'Codirecteur d’Open Philanthropy': 'Co-CEO of Open Philanthropy',

	'Ancienne présidente de l’Irlande, ancienne haute-commissaire des Nations unies aux droits de l’homme, membre des Elders':
		'Former President of Ireland, former UN High Commissioner for Human Rights, member of The Elders',
	'Ancien secrétaire d’État à la Défense du Royaume-Uni':
		'Former UK Secretary of State for Defence',
	'Directeur exécutif du Future of Life Institute, professeur à l’université de Californie à Santa Cruz':
		'Executive director of the Future of Life Institute, professor at UC Santa Cruz',
	'Directeur de l’Alignment Research Center, ancien responsable de l’AI Safety Institute américain et de l’équipe d’alignement d’OpenAI':
		'Director of the Alignment Research Center, former head of the US AI Safety Institute and of OpenAI’s alignment team',
	'Chercheur en sécurité chez Anthropic': 'Safety researcher at Anthropic',
	'Cofondateur du Center for Humane Technology, ancien éthicien du design chez Google':
		'Co-founder of the Center for Humane Technology, former design ethicist at Google',
	'Ancien responsable des évaluations de capacités dangereuses chez OpenAI':
		'Former dangerous capability evaluations lead at OpenAI',
	'Responsable de l’alignement chez Anthropic, ancien coresponsable du Superalignment d’OpenAI':
		'Head of alignment at Anthropic, former co-lead of OpenAI’s Superalignment team',
	'Professeur d’informatique à l’université du Texas à Austin, chercheur en sécurité chez OpenAI de 2022 à 2024':
		'Professor of computer science at the University of Texas at Austin, safety researcher at OpenAI from 2022 to 2024'
}

export const SOURCES: Record<string, string> = {
	'Audition devant la commission judiciaire du Sénat américain.':
		'Hearing before the US Senate Judiciary Committee.',
	'Axios AI+ DC Summit.': 'Axios AI+ DC Summit.',
	'Billet de blog « Machine intelligence, part 1 ».': 'Blog post “Machine intelligence, part 1”.',
	'Billet « Introducing Superalignment », OpenAI, cosigné avec Jan Leike.':
		'Post “Introducing Superalignment”, OpenAI, co-signed with Jan Leike.',
	'Billet « My techno-optimism », blog personnel.': 'Post “My techno-optimism”, personal blog.',
	'Billet « Where I agree and disagree with Eliezer ».':
		'Post “Where I agree and disagree with Eliezer”.',
	'Conférence TED, Vancouver.': 'TED talk, Vancouver.',
	'Conversation avec Fei-Fei Li, Radical Ventures, Toronto.':
		'In conversation with Fei-Fei Li, Radical Ventures, Toronto.',
	'Discours au banquet du prix Nobel, Stockholm.': 'Speech at the Nobel Prize banquet, Stockholm.',
	'Discours sur l’IA, Londres.': 'Speech on AI, London.',
	'Discours sur l’état de l’Union, Parlement européen.':
		'State of the Union address, European Parliament.',
	'Documentaire du Guardian, propos filmés entre 2016 et 2019.':
		'Guardian documentary, filmed between 2016 and 2019.',
	'Déclaration au sommet sur la sécurité de l’IA de Bletchley Park.':
		'Statement at the Bletchley Park AI Safety Summit.',
	'Déclaration écrite au Sénat américain (AI Insight Forum).':
		'Written statement to the US Senate (AI Insight Forum).',
	'Entretien après son départ de Google.': 'Interview after leaving Google.',
	'Entretien au Guardian.': 'Interview with the Guardian.',
	'Entretien avec StrictlyVC (rapporté par TechCrunch).':
		'Interview with StrictlyVC (reported by TechCrunch).',
	'Entretien de la série From Inside AI (Palisade Research).':
		'Interview in the From Inside AI series (Palisade Research).',
	'Entretien de la série From Inside AI, produite par Palisade Research.':
		'Interview in the From Inside AI series, produced by Palisade Research.',
	'Entretien à la BBC.': 'Interview with the BBC.',
	'Déclaration du sommet sur la sécurité de l’IA de Bletchley Park.':
		'Declaration of the Bletchley Park AI Safety Summit.',
	'Lettre ouverte du Future of Life Institute.': 'Open letter from the Future of Life Institute.',
	'Billet « The Age of AI Has Begun », blog personnel.':
		'Post “The Age of AI Has Begun”, personal blog.',
	'Audition devant une commission du Congrès américain (C-SPAN).':
		'Hearing before a US Congress committee (C-SPAN).',
	'Entretien vidéo.': 'Video interview.',
	'Rapport « Superintelligence Strategy », cosigné avec Eric Schmidt et Dan Hendrycks.':
		'Report “Superintelligence Strategy”, co-signed with Eric Schmidt and Dan Hendrycks.',
	'Tribune dans le Financial Times.': 'Op-ed in the Financial Times.',
	'Tribune publiée par la RAND Corporation.': 'Commentary published by the RAND Corporation.',
	'Billet sur son blog.': 'Post on his blog.',
	'Billet « Works in Progress », blog personnel.': 'Post “Works in Progress”, personal blog.',
	'Podcast de 80 000 Hours.': 'The 80,000 Hours Podcast.',

	'Entretien au Tucker Carlson Show.': 'Interview on the Tucker Carlson Show.',
	'Soutien à la campagne de ControlAI.': 'Endorsement of ControlAI’s campaign.',
	'Entretien à NBC Nightly News, avec Lester Holt.':
		'Interview on NBC Nightly News, with Lester Holt.',
	'Essai « Towards Humanist Superintelligence », Microsoft AI.':
		'Essay “Towards Humanist Superintelligence”, Microsoft AI.',
	'Extrait d’entretien vidéo diffusé par ControlAI.':
		'Excerpt from a video interview released by ControlAI.',
	'Intervention devant le Conseil de sécurité de l’ONU (procès-verbal S/PV.9381).':
		'Address to the UN Security Council (record S/PV.9381).',
	'Message publié sur X lors de sa démission d’OpenAI (rapporté par CNBC).':
		'Post on X on resigning from OpenAI (reported by CNBC).',
	'Message publié sur X.': 'Post on X.',
	'Infolettre Import AI nº 375.': 'Import AI newsletter no. 375.',
	'Essai « The Adolescence of Technology », blog personnel.':
		'Essay “The Adolescence of Technology”, personal blog.',
	'Message publié sur X, à titre personnel.': 'Post on X, in a personal capacity.',
	'Billet « The Phases of an AI Takeover », infolettre Clear-Eyed AI.':
		'Post “The Phases of an AI Takeover”, Clear-Eyed AI newsletter.',
	'Billet « The Age of Wonders and Terrors », blog Shtetl-Optimized.':
		'Post “The Age of Wonders and Terrors”, Shtetl-Optimized blog.',
	'Podcast de Dwarkesh Patel.': 'Dwarkesh Patel’s podcast.',
	'Podcast de Lex Fridman nº 371, vers 54 min.': 'Lex Fridman podcast no. 371, around 54 min.',
	'Podcast de Lex Fridman nº 452.': 'Lex Fridman podcast no. 452.',
	'Propos recueillis par ABC News.': 'Interview with ABC News.',
	'Propos recueillis par la MIT Technology Review.': 'Interview with MIT Technology Review.',
	'Statement on AI Risk, Center for AI Safety.': 'Statement on AI Risk, Center for AI Safety.',
	'Statement on Superintelligence.': 'Statement on Superintelligence.',
	'Tribune dans TIME.': 'Op-ed in TIME.',
	'« Some Moral and Technical Consequences of Automation », revue Science, vol. 131.':
		'“Some Moral and Technical Consequences of Automation”, Science, vol. 131.'
}

export const CATEGORIES_EN: Record<string, string> = {
	scientifiques: 'Scientists',
	labos: 'AI lab leaders',
	politiques: 'Political leaders',
	personnalites: 'Public figures',
	collectifs: 'Collective statements'
}

export const PAGE_EN = {
	title: 'Quotes',
	lede: 'Scientists, AI lab leaders and public figures: what they say about the risk of losing control of AI.',
	description:
		'Hinton, Bengio, Altman, Amodei, Hassabis… What scientists and the heads of the AI labs say about the risk of losing control, sourced quotes.',
	credits: 'Photo credits',
	creditsIntro: 'Portraits from Wikimedia Commons.'
}

const MOIS_EN = [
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

/** « 2026-09 » → « September 2026 » ; une année seule reste telle quelle. */
export function dateLisibleEn(date: string): string {
	const [annee, mois] = date.split('-')
	return mois ? `${MOIS_EN[Number(mois) - 1]} ${annee}` : annee
}
