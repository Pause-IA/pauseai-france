import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { CATEGORIES, declarations, parPersonne, versCitation } from '../src/lib/data/declarations'

/* La page /fr/declarations n'a pas de relecture en dehors de la revue de
   code : ce test garde les règles écrites en tête de declarations.ts. */

describe('déclarations', () => {
	it('la page a des citations', () => {
		expect(declarations.length).toBeGreaterThan(10)
	})

	it('les identifiants sont uniques et utilisables en ancre', () => {
		const ids = declarations.map((d) => d.id)
		expect(new Set(ids).size).toBe(ids.length)
		for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/)
	})

	it('chaque citation a une source https, une date et une catégorie connue', () => {
		const categories = CATEGORIES.map((c) => c.value as string)
		for (const d of declarations) {
			expect(d.source.url, d.id).toMatch(/^https:\/\//)
			expect(d.source.titre.trim(), d.id).not.toBe('')
			expect(d.source.lien.trim(), d.id).not.toBe('')
			expect(d.date, d.id).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/)
			expect(categories, d.id).toContain(d.categorie)
			expect(d.citation.trim(), d.id).not.toBe('')
		}
	})

	it('au plus quatre citations par personne', () => {
		const parAuteur = new Map<string, number>()
		for (const d of declarations) parAuteur.set(d.auteur, (parAuteur.get(d.auteur) ?? 0) + 1)
		for (const [auteur, n] of parAuteur) expect(n, auteur).toBeLessThanOrEqual(4)
	})

	it('une carte par personne, citations de la plus récente à la plus ancienne', () => {
		const cartes = parPersonne(declarations)
		expect(new Set(cartes.map((c) => c.citation.nom)).size).toBe(cartes.length)
		for (const { id, citation } of cartes) {
			const dates = declarations
				.filter((d) => d.auteur === citation.nom)
				.map((d) => d.date)
				.sort()
				.reverse()
			expect(declarations.find((d) => d.id === id)?.date, id).toBe(dates[0])
			expect(citation.autres?.length ?? 0, id).toBe(dates.length - 1)
		}
	})

	it('typographie française : apostrophes courbes, pas de guillemets droits', () => {
		for (const d of declarations) {
			for (const texte of [d.citation, d.fonction, d.source.titre]) {
				expect(texte, d.id).not.toMatch(/['"]/)
			}
		}
	})

	it('chaque portrait cité existe dans static/', () => {
		for (const d of declarations) {
			if (!d.portrait) continue
			const fichier = versCitation(d).portrait?.fichier
			expect(fichier, d.id).toBeDefined()
			expect(existsSync(`static${fichier ?? ''}`), d.id).toBe(true)
		}
	})
})
