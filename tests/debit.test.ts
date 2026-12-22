import { beforeEach, describe, expect, it } from 'vitest'
import { autoriser, reinitialiser } from '../src/lib/server/debit'

const LIMITE = { max: 3, fenetreMs: 60_000 }

describe('limitation de débit', () => {
	beforeEach(reinitialiser)

	it('laisse passer jusqu’au seuil, refuse ensuite', () => {
		const t = 1_000_000
		for (let n = 0; n < LIMITE.max; n++) {
			expect(autoriser('a', LIMITE, t).ok).toBe(true)
		}
		expect(autoriser('a', LIMITE, t).ok).toBe(false)
	})

	it('dit dans combien de temps réessayer', () => {
		const t = 1_000_000
		for (let n = 0; n < LIMITE.max; n++) autoriser('a', LIMITE, t)
		// Trente secondes après le premier appel, il reste trente secondes.
		expect(autoriser('a', LIMITE, t + 30_000).retryApresS).toBe(30)
	})

	it('rouvre quand la fenêtre a glissé', () => {
		const t = 1_000_000
		for (let n = 0; n < LIMITE.max; n++) autoriser('a', LIMITE, t)
		expect(autoriser('a', LIMITE, t + LIMITE.fenetreMs + 1).ok).toBe(true)
	})

	it('compte séparément deux appelants, et deux routes', () => {
		const t = 1_000_000
		for (let n = 0; n < LIMITE.max; n++) autoriser('rejoindre:1.2.3.4', LIMITE, t)
		expect(autoriser('rejoindre:1.2.3.4', LIMITE, t).ok).toBe(false)
		expect(autoriser('rejoindre:5.6.7.8', LIMITE, t).ok).toBe(true)
		expect(autoriser('rendez-vous:1.2.3.4', LIMITE, t).ok).toBe(true)
	})

	it('un appel refusé ne repousse pas la réouverture', () => {
		const t = 1_000_000
		for (let n = 0; n < LIMITE.max; n++) autoriser('a', LIMITE, t)
		autoriser('a', LIMITE, t + 59_000) // refusé
		expect(autoriser('a', LIMITE, t + 60_001).ok).toBe(true)
	})
})
