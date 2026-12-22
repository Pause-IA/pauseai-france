import adapter from '@sveltejs/adapter-netlify'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

import { mdsvex, escapeSvelte } from 'mdsvex'
import { getHighlighter } from 'shiki'
import remarkUnwrapImages from 'remark-unwrap-images'
import remarkToc from 'remark-toc'
import rehypeSlug from 'rehype-slug'
import { faqPlugin } from './src/lib/faqPlugin.js'
import { remarkFrenchTypography } from './src/lib/typographyPlugin.js'
import { rehypeWBWColorBoxes, rehypeWBWPopups2 } from './src/lib/rehypeWBWPlugins.js'

import { config as dotenv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

// mdsvex 0.12 résout les layouts depuis chaque fichier .md : chemins absolus obligatoires.
const chemin = (/** @type {string} */ relatif) => fileURLToPath(new URL(relatif, import.meta.url))
dotenv()

/** @type {import('mdsvex').MdsvexOptions} */
const mdsvexOptions = {
	extensions: ['.md'],
	layout: {
		_: chemin('./src/lib/layouts/mdsvex.svelte'),
		waitbutwhy: chemin('./src/lib/layouts/waitbutwhy.svelte')
	},
	highlight: {
		highlighter: async (code, lang = 'text') => {
			const highlighter = await getHighlighter({ theme: 'poimandres' })
			const html = escapeSvelte(highlighter.codeToHtml(code, { lang }))
			return `{@html \`${html}\` }`
		}
	},
	remarkPlugins: [remarkUnwrapImages, [remarkToc, { tight: true }], remarkFrenchTypography],
	rehypePlugins: [rehypeWBWColorBoxes, rehypeWBWPopups2, rehypeSlug, faqPlugin]
}

// adapter-netlify 4 produit des fonctions au format Lambda : Netlify n'y
// configure Blobs (verrous de rendez-vous) que si l'on appelle
// connectLambda(event). On enveloppe donc le handler généré.
// À retirer en passant à adapter-netlify 6 : ses fonctions v2 configurent
// Blobs toutes seules, et cette réécriture du fichier généré disparaît.
/** @param {import('@sveltejs/kit').Adapter} base */
const avecBlobs = (base) => ({
	...base,
	/** @param {import('@sveltejs/kit').Builder} builder */
	async adapt(builder) {
		await base.adapt(builder)
		const dossier = '.netlify/functions-internal'
		for (const f of readdirSync(dossier).filter((f) => /^sveltekit-.*\.mjs$/.test(f))) {
			const code = readFileSync(`${dossier}/${f}`, 'utf8')
			if (!code.includes('export const handler = init(')) {
				throw new Error(`${f} : handler Lambda introuvable, revoir avecBlobs`)
			}
			writeFileSync(
				`${dossier}/${f}`,
				`import { connectLambda } from '@netlify/blobs'\n${code.replace(
					'export const handler = init(',
					'const rendre = init('
				)}\nexport const handler = (event, context) => {\n\tif (event.blobs) connectLambda(event)\n\treturn rendre(event, context)\n}\n`
			)
		}
	}
})

/** @type {import('@sveltejs/kit').Config} */
const config = {
	extensions: ['.svelte', '.md'],
	preprocess: [vitePreprocess({ script: true }), mdsvex(mdsvexOptions)],
	kit: {
		adapter: avecBlobs(adapter({ edge: false })),
		prerender: {
			entries:
				process.env.PUBLIC_UNDER_CONSTRUCTION === 'true'
					? []
					: [
							'*',
							// Copie de secours de la liste de PauseAI Global (page /declaration).
							'/api/declaration/global.json',
							// Flux lus par PauseAI Global (carte des communautés), jamais liés.
							'/api/groupes-locaux.json',
							// Page du lien de confirmation (jamais liée depuis le site).
							'/fr/declaration/confirmer',
							'/en/declaration/confirmer',
							// Guide de sensibilisation : lié depuis « Sensibiliser votre
							// entourage », une route hors préfixe de langue que le robot
							// d'exploration ne relie pas aux pages /fr et /en.
							'/fr/guide-sensibilisation',
							'/en/guide-sensibilisation',
							'/fr/guide-court',
							// Prise de rendez-vous d'accueil : on y arrive par le lien de
							// l'e-mail de bienvenue, ou depuis le formulaire après envoi.
							'/fr/rejoindre/rendez-vous',
							// Vitrine des modèles de page : interne, hors menu comme le plan
							// du site, donc invisible au robot d'exploration.
							'/fr/modeles',
							// Guide de contribution : on y arrive par le QR code de la feuille
							// imprimée, jamais par un lien du site.
							'/fr/guide',
							'/en/guide',
							'/en/modeles',
							'/en/guide-court',
							// Plan du site : page interne, volontairement hors menu et hors pied
							// de page, donc invisible au robot d'exploration du prérendu.
							'/fr/plan-du-site',
							'/en/plan-du-site',
							// Ressources décideurs : page de plaidoyer partagée par lien à
							// la suite d'un rendez-vous, donc hors menu, hors sitemap, et
							// invisible au robot d'exploration du prérendu.
							'/fr/ressources-decideurs',
							'/en/ressources-decideurs',
							// Page Vidéos : plus liée au menu depuis sa refonte, mais
							// /videos la redirige encore en 301. Sans cette entrée, le
							// robot de prérendu ne la trouve pas et l'adresse répond 404.
							'/fr/videos',
							'/en/videos',
							// Signataires des tribunes : jamais liées depuis le site.
							'/fr/tribunes/le-monde-octobre-2026',
							'/en/tribunes/le-monde-octobre-2026',
							'/fr/campagnes',
							'/en/campagnes',
							'/fr/merci',
							'/en/merci',
							'/fr/posts',
							'/en/posts',
							'/fr/sommet-ia-2026',
							'/en/sommet-ia-2026',
							'/fr/g7-2026',
							'/en/g7-2026',
							'/fr/geneve-2026',
							'/en/geneve-2026',
							'/fr/une-ia-sest-echappee',
							'/en/une-ia-sest-echappee',
							'/fr/emploi-ia',
							'/en/emploi-ia',
							'/fr/emploi-ia/questionnaire',
							'/en/emploi-ia/questionnaire',
							'/fr/emploi-ia/merci',
							'/en/emploi-ia/merci',
							'/fr/campagne-modele',
							'/en/campagne-modele'
						]
		},
		alias: {
			$assets: './src/assets',
			$posts: './src/posts',
			$components: './src/lib/components',
			$config: './src/lib/config.ts',
			$routes: './src/routes'
		}
	}
}

export default config
