import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/* L'échelle typographique est écrite dans docs/charte-graphique.md et
   appliquée une seule fois, dans src/app.css : h1 et h2 à 700 (1,7 rem, puis
   2 rem au-delà de 640 px), h3 à 600 et 1,5 rem, corps à 1,125 rem.

   Une charte que rien ne vérifie se périme. Celle-ci l'avait fait : quatre
   pages avaient refixé leurs titres en dur, dont deux sous la taille du texte
   qu'ils coiffaient (un h3 à 16 px au-dessus d'un paragraphe à 18 px), et un
   titre de bande d'accueil avait rejoint la taille du h1. Rien ne l'avait
   signalé, parce que rien ne regardait.

   D'où ce test : une feuille de style de composant ou de page ne fixe pas la
   taille d'un titre. Les exceptions sont nommées ci-dessous, une par une,
   avec leur raison. En ajouter une est un choix, qui se lit dans la revue ;
   l'oubli, lui, n'est plus possible.

   Ce que le test ne couvre pas : une taille posée par une variable CSS ou en
   ligne dans le balisage. Il attrape la forme de loin la plus courante, et la
   seule par laquelle les quatre dérives sont arrivées. */

/** Sélecteurs qui désignent un titre : h1 à h4, ou une classe de titre connue. */
const SELECTEUR_DE_TITRE =
	/(^|[\s,>+~(])h[1-4]\b|\.(titre|title|tool-heading|ui-section-title|section-title)\b/

/** Exceptions, chacune avec sa raison. Clé : chemin du fichier, valeur : sélecteurs. */
const EXCEPTIONS: Record<string, { selecteur: string; raison: string }[]> = {
	'src/lib/components/ui/PageHero.svelte': [
		{
			selecteur: '.hero h1',
			raison:
				"Titre de page : la charte lui donne son propre pas (clamp), plus grand que l'échelle courante."
		}
	],
	'src/lib/components/ui/SectionTitle.svelte': [
		{
			selecteur: '.ui-section-title',
			raison: 'Titre de section : pas dédié de la charte, appliqué une seule fois, ici.'
		}
	],
	'src/lib/components/home/hero.svelte': [
		{
			selecteur: '.content h1',
			raison:
				"Hero d'accueil : le titre est posé sur une image et sa taille suit la place disponible, palier par palier."
		}
	],
	'src/lib/components/home/Bande.svelte': [
		{
			selecteur: '.bande > h2',
			raison:
				"Titre de bande : découpe la page d'accueil, donc au-dessus des titres de bloc et sous le h1."
		}
	],
	'src/lib/components/EcrireOutil.svelte': [
		{
			selecteur: '.elu-group h3',
			raison:
				"Sur-titre : capitales espacées en couleur secondaire, c'est une étiquette de groupe et non un titre de lecture."
		}
	],
	'src/routes/[lang=lang]/guide-court/+page.svelte': [
		{
			selecteur: '.guide-content h4',
			raison:
				"Les paragraphes du guide sont à 1,2 rem et la charte n'a pas de pas pour h4 : la taille est posée au-dessus du corps de cette page."
		}
	],
	'src/lib/layouts/waitbutwhy.svelte': [
		{ selecteur: 'h1, h2, h3', raison: 'Gabarit Wait But Why : typographie propre, assumée.' }
	]
}

function fichiers(dossier: string, suffixes: string[]): string[] {
	const out: string[] = []
	for (const nom of readdirSync(dossier)) {
		const chemin = join(dossier, nom)
		if (statSync(chemin).isDirectory()) out.push(...fichiers(chemin, suffixes))
		else if (suffixes.some((s) => nom.endsWith(s))) out.push(chemin)
	}
	return out
}

/** La feuille de style d'un fichier : le contenu des blocs <style> pour un
    composant Svelte, le fichier entier pour un .css. Sans cela, le balisage
    qui précède <style> se retrouve collé au premier sélecteur. Les commentaires
    sont retirés : ils contiennent des accolades et des deux-points. */
function feuilleDeStyle(fichier: string, contenu: string): string {
	const brut = fichier.endsWith('.css')
		? contenu
		: [...contenu.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
	return brut.replace(/\/\*[\s\S]*?\*\//g, '')
}

/** Les déclarations `font-size` dont le sélecteur désigne un titre. */
function taillesDeTitre(contenu: string): { selecteur: string; valeur: string }[] {
	const trouvees: { selecteur: string; valeur: string }[] = []
	// Un bloc CSS : son sélecteur, puis ses déclarations jusqu'à l'accolade fermante.
	for (const bloc of contenu.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
		const selecteur = bloc[1].replace(/\s+/g, ' ').trim()
		const corps = bloc[2]
		if (!/font-size\s*:/.test(corps)) continue
		if (!SELECTEUR_DE_TITRE.test(selecteur)) continue
		const valeur = corps.match(/font-size\s*:\s*([^;]+)/)?.[1].trim() ?? '?'
		trouvees.push({ selecteur, valeur })
	}
	return trouvees
}

/** Un sélecteur est-il couvert par une exception du fichier ? */
function admis(fichier: string, selecteur: string): boolean {
	const nu = selecteur.replace(/:global\(([^)]*)\)/g, '$1').replace(/\s+/g, ' ')
	return (EXCEPTIONS[fichier] ?? []).some((e) =>
		nu.includes(e.selecteur.replace(/\s+/g, ' '))
	)
}

/* Les surcharges déjà en place au 29 novembre 2026, relevées par ce test le
   jour où il a été écrit. Elles ne sont pas approuvées : elles sont constatées.
   Beaucoup sont des titres de carte, légitimes puisque le texte de la carte est
   lui aussi plus petit ; d'autres sont de vraies dérives, à reprendre page par
   page.

   La liste est épinglée dans les deux sens. Une surcharge nouvelle n'y est pas,
   donc la CI la refuse : la charte devient contraignante à partir d'aujourd'hui.
   Et une ligne qui ne correspond plus à rien fait échouer le test : qui corrige
   une page retire sa ligne, et le reliquat ne peut que décroître. Il ne peut pas
   rester là en se périmant. */
const ANCIENNES: string[] = [
	'src/lib/components/ArticleCard.svelte :: h3 :: 1.125rem',
	'src/lib/components/ArticleTeaserCard.svelte :: .title :: 1.05rem',
	'src/lib/components/ArticleTeaserCard.svelte :: .title :: 1rem',
	'src/lib/components/EcrireOutil.svelte :: .card :global(.tool-heading) :: 1.25rem',
	'src/lib/components/EcrireOutil.svelte :: .prose :global(.tool-heading), .faq :global(.tool-heading) :: 1.3rem',
	'src/lib/components/Footer.svelte :: h2 :: 1.25rem',
	'src/lib/components/LeadershipCard.svelte :: h3 :: 1.05rem',
	'src/lib/components/ScientificCouncilCard.svelte :: h3 :: 1.05rem',
	'src/lib/components/TestimonialCarousel.svelte :: h3 :: 1.2rem',
	'src/lib/components/TestimonialCarousel.svelte :: h3 :: 1.35rem',
	'src/lib/components/UnderlinedTitle.svelte :: h3 :: clamp(1.15rem, 2.2vw, 1.35rem)',
	'src/lib/components/WhoCard.svelte :: h3 :: 0.95rem',
	'src/lib/components/campaign/CampaignActions.svelte :: .action h3 :: 1.15rem',
	'src/lib/components/campaign/CampaignHero.svelte :: h1 :: clamp(2rem, 5.5vw, 3rem)',
	'src/lib/components/campaign/CampaignSection.svelte :: .section h2 :: clamp(1.4rem, 3vw, 1.75rem)',
	'src/lib/components/campaign/CampaignTimeline.svelte :: .phase-head h3 :: 1.15rem',
	'src/lib/components/home/campaigns.svelte :: .card-featured h3 :: 1.45rem',
	'src/lib/components/home/campaigns.svelte :: .card-featured h3 :: 1.6rem',
	'src/lib/components/home/campaigns.svelte :: h3 :: 1.15rem',
	'src/lib/components/home/local-groups.svelte :: .title :: 1.4rem',
	'src/lib/components/home/local-groups.svelte :: .title :: 1.6rem',
	'src/lib/components/home/newsletter-cta.svelte :: .title :: 1.4rem',
	'src/lib/components/home/newsletter-cta.svelte :: .title :: 1.6rem',
	'src/lib/components/home/who.svelte :: .en-bref h3 :: 1.05rem',
	'src/lib/components/home/who.svelte :: .equipe h3 :: 1.05rem',
	'src/lib/components/home/who.svelte :: .section-title :: 1.5rem',
	'src/lib/components/presse/Communique.svelte :: .pr-header h1 :: 2.5rem',
	'src/lib/components/presse/Communique.svelte :: .pr-header h1 :: 2rem',
	'src/lib/components/presse/Communique.svelte :: .pr-header h1 :: clamp(2.1rem, 6vw, 3.2rem)',
	'src/lib/components/ui/Page.svelte :: .ui-page--note :global(.prose h3) :: clamp(1.25rem, 2.6vw, 1.5rem)',
	'src/lib/components/ui/Page.svelte :: .ui-page--note :global(h1) :: clamp(2.3rem, 5.5vw, 3rem)',
	'src/lib/components/ui/Page.svelte :: .ui-page--note :global(h2) :: clamp(1.5rem, 3.4vw, 2.05rem)',
	'src/lib/components/ui/PageHero.svelte :: h1 :: clamp(2.3rem, 5vw, 3rem)',
	'src/routes/+error.svelte :: h1 :: 2rem',
	'src/routes/[lang=lang]/campagnes/+page.svelte :: .modal-header h2 :: 1.5rem',
	'src/routes/[lang=lang]/campagnes/+page.svelte :: h2 :: 1.4rem',
	'src/routes/[lang=lang]/campagnes/+page.svelte :: h2 :: 1.75rem',
	'src/routes/[lang=lang]/comprendre-le-risque/+page.svelte :: .objection-imprimee h3 :: 1.05rem',
	'src/routes/[lang=lang]/declaration/confirmer/+page.svelte :: h2 :: 1.5rem',
	'src/routes/[lang=lang]/dons/+page.svelte :: .donation-card h2 :: 1.3rem',
	'src/routes/[lang=lang]/emploi-ia/+page.svelte :: .survey-block h3 :: 1.25rem',
	'src/routes/[lang=lang]/fresque/+page.svelte :: .duo h3 :: 1.35rem',
	'src/routes/[lang=lang]/fresque/+page.svelte :: .duo h3 :: 1.5rem',
	'src/routes/[lang=lang]/fresque/+page.svelte :: .interet h3 :: 1.25rem',
	'src/routes/[lang=lang]/groupes-locaux/+page.svelte :: .cta-card h2 :: 1.4rem',
	'src/routes/[lang=lang]/groupes-locaux/+page.svelte :: .impact-card h2 :: 1.1rem',
	'src/routes/[lang=lang]/guide-court/+page.svelte :: .guide-content :global(h3) :: 1.4rem',
	'src/routes/[lang=lang]/idees-recues/+page.svelte :: h2 :: 1.12rem',
	'src/routes/[lang=lang]/idees-recues/[slug]/+page.svelte :: .argumentaire h2 :: 1.5rem',
	'src/routes/[lang=lang]/idees-recues/[slug]/+page.svelte :: .argumentaire h3 :: 1.3rem',
	'src/routes/[lang=lang]/idees-recues/[slug]/+page.svelte :: .en-bref h2 :: 1rem',
	'src/routes/[lang=lang]/merci/+page.svelte :: .success-message h2 :: 1.75rem',
	'src/routes/[lang=lang]/municipales-2026/+page.svelte :: .action-inner h2 :: 1.3rem',
	'src/routes/[lang=lang]/municipales-2026/+page.svelte :: .action-inner h2 :: 1.6rem',
	'src/routes/[lang=lang]/municipales-2026/+page.svelte :: .section-header h2 :: 1.75rem',
	'src/routes/[lang=lang]/municipales-2026/+page.svelte :: .section-header h2, h2 :: 1.3rem',
	'src/routes/[lang=lang]/municipales-2026/+page.svelte :: h2 :: 1.75rem',
	'src/routes/[lang=lang]/plan-du-site/+page.svelte :: .titre :: 0.95rem',
	'src/routes/[lang=lang]/plan-du-site/+page.svelte :: h2 :: clamp(1.4rem, 3vw, 1.75rem)',
	'src/routes/[lang=lang]/presse/+page.svelte :: .about-card h2 :: 1.3rem',
	'src/routes/[lang=lang]/presse/+page.svelte :: .contact-section :global(h2) :: 1.3rem',
	'src/routes/[lang=lang]/presse/+page.svelte :: .coverage-header h2 :: 1.4rem',
	'src/routes/[lang=lang]/presse/+page.svelte :: .pr-content h3 :: 1.125rem',
	'src/routes/[lang=lang]/presse/+page.svelte :: .press-releases-section h2 :: 1.4rem',
	'src/routes/[lang=lang]/rejoindre/+page.svelte :: .carte-secondaire h3 :: 1.25rem',
	'src/routes/[lang=lang]/rejoindre/+page.svelte :: .difference h2 :: 1.5rem',
	'src/routes/[lang=lang]/rejoindre/+page.svelte :: .engagement-card h2 :: 1.3rem',
	'src/routes/[lang=lang]/rejoindre/+page.svelte :: .options-secondaires > h2 :: 1.15rem',
	'src/routes/[lang=lang]/ressources/+page.svelte :: .cta-card h3 :: 1.15rem',
	'src/routes/[lang=lang]/ressources/+page.svelte :: .res-section-header h2 :: 1.4rem',
	'src/routes/[lang=lang]/senat2025/+page.svelte :: .executive-summary h2 :: 2rem',
	'src/routes/[lang=lang]/senat2025/+page.svelte :: .executive-summary h3 :: 1.25rem',
	'src/routes/[lang=lang]/senat2025/+page.svelte :: .executive-summary h3 :: 1.5rem',
	'src/routes/[lang=lang]/senat2025/+page.svelte :: .key-points h2 :: 2rem',
	'src/routes/[lang=lang]/senat2025/+page.svelte :: .key-points h2, .executive-summary h2 :: 1.5rem',
	'src/routes/[lang=lang]/une-ia-sest-echappee/+page.svelte :: .action-card h3 :: 1.25rem',
	'src/routes/[lang=lang]/une-ia-sest-echappee/+page.svelte :: .frise > h2, .actions h2 :: clamp(1.4rem, 3vw, 1.75rem)',
	'src/routes/[lang=lang]/une-ia-sest-echappee/+page.svelte :: .phase-head h3 :: 1.15rem',
	'src/routes/[lang=lang]/une-ia-sest-echappee/+page.svelte :: .sources h2 :: 1.2rem',
]

const APPLIQUE = new Set(['src/app.css'])
const SOURCES = [
	...fichiers('src/lib', ['.svelte', '.css']),
	...fichiers('src/routes', ['.svelte', '.css'])
].filter((f) => !APPLIQUE.has(f))

describe('charte : échelle typographique', () => {
	it('il y a bien des feuilles de style à vérifier', () => {
		expect(SOURCES.length).toBeGreaterThan(50)
	})

	it('aucune page ni composant ne refixe la taille d’un titre', () => {
		const fautes: string[] = []
		for (const fichier of SOURCES) {
			const contenu = feuilleDeStyle(fichier, readFileSync(fichier, 'utf-8'))
			for (const { selecteur, valeur } of taillesDeTitre(contenu)) {
				if (admis(fichier, selecteur)) continue
				const ligne = `${fichier} :: ${selecteur} :: ${valeur}`
				if (ANCIENNES.includes(ligne)) continue
				fautes.push(`${fichier} : « ${selecteur} » fixe font-size: ${valeur}`)
			}
		}
		expect(
			fautes,
			'La taille des titres vient de src/app.css (voir docs/charte-graphique.md). ' +
				'Si cette taille est un choix de dessin, nommez-la dans EXCEPTIONS avec sa raison :\n' +
				fautes.join('\n')
		).toEqual([])
	})

	it('le reliquat ne contient aucune ligne périmée', () => {
		const presentes = new Set<string>()
		for (const fichier of SOURCES) {
			const contenu = feuilleDeStyle(fichier, readFileSync(fichier, 'utf-8'))
			for (const { selecteur, valeur } of taillesDeTitre(contenu))
				presentes.add(`${fichier} :: ${selecteur} :: ${valeur}`)
		}
		const perimees = ANCIENNES.filter((l) => !presentes.has(l))
		expect(
			perimees,
			'Ces lignes du reliquat ne correspondent plus à rien : retirez-les de ANCIENNES.\n' +
				perimees.join('\n')
		).toEqual([])
	})

	it('chaque exception est justifiée et porte sur un fichier qui existe', () => {
		for (const [fichier, regles] of Object.entries(EXCEPTIONS)) {
			expect(() => readFileSync(fichier, 'utf-8'), `${fichier} a disparu`).not.toThrow()
			for (const r of regles) {
				expect(r.raison.length, `${fichier} : ${r.selecteur} sans raison`).toBeGreaterThan(30)
			}
		}
	})
})

describe('charte : app.css reste la source de l’échelle', () => {
	const css = readFileSync('src/app.css', 'utf-8')

	it('h1 et h2 sont en 700', () => {
		expect(css).toMatch(/h1,\s*\n?h2\s*\{[^}]*font-weight:\s*700/)
	})

	it('h3 est en 600, la plus légère des graisses chargées de Libre Franklin', () => {
		expect(css).toMatch(/h3\s*\{[^}]*font-weight:\s*600/)
	})

	it('le corps de texte ne descend pas sous 1 rem', () => {
		const corps = css.match(/body\s*\{[^}]*font-size:\s*([\d.]+)rem/)
		expect(corps, 'body sans taille de texte dans app.css').not.toBeNull()
		expect(Number(corps![1])).toBeGreaterThanOrEqual(1)
	})
})
