#!/usr/bin/env node
// Vérifie, sur les pages rendues, qu'aucun texte courant ne descend sous la
// taille du corps, et qu'aucun titre ne passe sous le texte qu'il coiffe.
//
//   pnpm run dev            # dans un autre terminal
//   node scripts/verifier-typographie.mjs
//   node scripts/verifier-typographie.mjs https://<aperçu>.netlify.app
//
// Pourquoi un script plutôt qu'un test : la règle est contextuelle. Un texte
// de carte, une mention de source, un libellé de formulaire sont légitimement
// plus petits que le corps ; un paragraphe d'article ne l'est pas. Seule la
// page rendue sait dans quel contexte se trouve un paragraphe. Un test
// statique sur les feuilles de style relèverait 95 règles, presque toutes
// justes, et apprendrait surtout à déclarer des exceptions sans réfléchir.
//
// Le défaut qui a motivé ce script : dans la page sur la perte de contrôle,
// quatre paragraphes portant les chiffres d'enquête étaient à 15,2 px quand
// le reste de la page était à 18. La règle datait du temps où la classe ne
// servait qu'à un aparté d'une phrase, et rien ne l'a signalée en six
// semaines.
//
// Node 18+ et Playwright. Rien n'est écrit, rien n'est envoyé.

import pw from '/opt/node-tools/node_modules/playwright/index.js'
const { chromium } = pw

const SITE = (process.argv[2] || 'http://localhost:37572').replace(/\/+$/, '')

/** Les pages éditoriales : du texte suivi, pas des outils ni des formulaires. */
const PAGES = [
	'/fr/comprendre-le-risque',
	'/en/comprendre-le-risque',
	'/fr/perte-de-controle',
	'/fr/agir',
	'/fr/propositions',
	'/fr/charte-des-valeurs',
	'/fr/qui-sommes-nous'
]

/**
 * Qu'est-ce que « le texte courant » ? Le critère simple et net : un
 * paragraphe posé directement dans la section de l'article, et non emboîté
 * dans un conteneur. Une carte, une vignette, un encadré, une légende ont
 * toujours un parent à eux, et leur texte plus petit est un choix de dessin ;
 * un paragraphe d'article, lui, est enfant direct de sa section.
 *
 * Ce critère attrape exactement le défaut qui a motivé ce script, et laisse
 * tranquilles les quelque 95 règles légitimes du site.
 */
const PARENTS_DE_TEXTE_COURANT = ['SECTION', 'ARTICLE', 'MAIN', 'DIV']

const releve = async (page) =>
	page.evaluate((parents) => {
		const main = document.querySelector('main')
		if (!main) return { absent: true }
		const corps = Math.round(parseFloat(getComputedStyle(document.body).fontSize) * 10) / 10
		const px = (e) => Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10
		// Une carte ou une légende peut être posée directement dans la section :
		// le parent ne suffit alors pas à la distinguer du texte courant.
		const CADRES = '[class*="card"], [class*="carte"], [class*="caption"], figure, figcaption'
		const dansLeFil = (e) => {
			const p = e.parentElement
			if (!p) return false
			if (e.closest(CADRES)) return false
			if (p.classList.contains('depliable-contenu')) return true
			if (!parents.includes(p.tagName)) return false
			if (p.tagName === 'DIV')
				return Boolean(
					p.parentElement && ['SECTION', 'ARTICLE', 'MAIN'].includes(p.parentElement.tagName)
				)
			return true
		}
		const fautes = []
		for (const e of main.querySelectorAll('p')) {
			if (!e.offsetParent || e.textContent.trim().length < 60) continue
			if (!dansLeFil(e)) continue
			const t = px(e)
			if (t < corps)
				fautes.push({ quoi: 'texte', t, corps, extrait: e.textContent.trim().slice(0, 60) })
		}
		for (const h of main.querySelectorAll('h2, h3, h4')) {
			if (!h.offsetParent) continue
			let n = h.nextElementSibling
			while (n && n.tagName !== 'P') n = n.nextElementSibling
			if (!n || !n.offsetParent || !dansLeFil(n)) continue
			const ht = px(h)
			const nt = px(n)
			if (ht <= nt)
				fautes.push({ quoi: 'titre', t: ht, corps: nt, extrait: h.textContent.trim().slice(0, 60) })
		}
		return { corps, fautes }
	}, PARENTS_DE_TEXTE_COURANT)

const b = await chromium.launch()
let total = 0
for (const chemin of PAGES) {
	const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
	const r = await p.goto(SITE + chemin, { waitUntil: 'load' }).catch(() => null)
	if (!r || r.status() >= 400) {
		console.log(`${chemin} : page injoignable (${r ? r.status() : 'échec'})`)
		await p.close()
		continue
	}
	await p.waitForTimeout(1500)
	// Les volets repliés comptent : leur contenu est du texte de la page.
	await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
	await p.waitForTimeout(400)
	const { absent, corps, fautes } = await releve(p)
	if (absent) {
		console.log(`${chemin} : pas de <main>`)
	} else if (fautes.length) {
		total += fautes.length
		console.log(`\n${chemin}  (corps ${corps} px)`)
		for (const f of fautes)
			console.log(
				f.quoi === 'texte'
					? `   texte à ${f.t} px, sous le corps : « ${f.extrait} »`
					: `   titre à ${f.t} px, pas plus gros que son texte à ${f.corps} : « ${f.extrait} »`
			)
	} else {
		console.log(`${chemin} : rien à signaler (corps ${corps} px)`)
	}
	await p.close()
}
await b.close()

if (total) {
	console.log(
		`\n${total} cas. Un paragraphe d'article ne descend pas sous la taille du ` +
			`corps. Si ce texte appartient à une carte ou à un encadré, c'est qu'il lui ` +
			`manque son conteneur dans le balisage.`
	)
	process.exit(1)
}
console.log('\nTypographie : rien à signaler.')
