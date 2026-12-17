import { describe, expect, it, vi } from 'vitest'

vi.mock('$env/dynamic/private', () => ({ env: {} }))
import {
	lienCalendly,
	occurrences,
	parEmail,
	type Contributeur,
	type Permanence
} from '../src/lib/onboarding/permanences'
import { suiteDe } from '../src/lib/onboarding/parcours'
import { texteProp } from '../src/lib/server/permanences'

// Jeudi 17 décembre 2026, 10 h à Paris (UTC+1).
const NOW = new Date('2026-12-17T09:00:00Z')
const CLEMENCE: Contributeur = {
	email: 'clemence@pauseia.fr',
	prenom: 'Clémence',
	calendly: 'https://calendly.com/clemence-pauseia/30min'
}
const perm = (p: Partial<Permanence>): Permanence => ({
	jour: 'Jeudi',
	heure: 18,
	email: 'Clemence@PauseIA.fr',
	telephone: false,
	...p
})

describe('créneaux de rendez-vous (Notion)', () => {
	it('occurrences hebdomadaires sur 14 jours, à l’heure de Paris, préréglées dans Calendly', () => {
		const c = occurrences([perm({})], [CLEMENCE], NOW)
		expect(c.map((x) => x.debut)).toEqual([
			'2026-12-17T17:00:00.000Z',
			'2026-12-24T17:00:00.000Z'
			// 31 décembre 18 h : au-delà des 14 jours.
		])
		expect(c[0]).toMatchObject({ prenom: 'Clémence', telephone: false })
		expect(c[0].calendly).toBe(
			'https://calendly.com/clemence-pauseia/30min?month=2026-12&date=2026-12-17'
		)
	})

	it('exclut les créneaux passés, garde « par téléphone », heure d’été comprise', () => {
		const matin = occurrences([perm({ heure: 9, telephone: true })], [CLEMENCE], NOW)
		expect(matin[0].debut).toBe('2026-12-24T08:00:00.000Z')
		expect(matin[0].telephone).toBe(true)
		const ete = occurrences([perm({ heure: 14.5 })], [CLEMENCE], new Date('2026-07-01T00:00:00Z'))
		expect(ete[0].debut).toBe('2026-07-02T12:30:00.000Z')
	})

	it('sans personne ou sans lien Calendly : créneau non proposé', () => {
		const sansLien = { ...CLEMENCE, email: 'romain@pauseia.fr', calendly: '' }
		expect(occurrences([perm({ email: '' })], [CLEMENCE], NOW)).toEqual([])
		expect(occurrences([perm({ email: 'romain@pauseia.fr' })], [sansLien], NOW)).toEqual([])
		expect(occurrences([perm({ email: 'erin@pauseia.fr' })], [CLEMENCE], NOW)).toEqual([])
	})

	it('rapprochement e-mail → Calendly insensible à la casse', () => {
		expect(
			parEmail([{ ...CLEMENCE, email: ' Clemence@PAUSEIA.fr ' }]).get('clemence@pauseia.fr')
		).toBeDefined()
		expect(parEmail([CLEMENCE]).get('clemence@pauseia.fr')?.calendly).toBe(CLEMENCE.calendly)
	})

	it('lit l’e-mail d’une formule Notion et le titre', () => {
		expect(texteProp({ type: 'formula', formula: { type: 'string', string: 'a@b.fr' } })).toBe(
			'a@b.fr'
		)
		expect(texteProp({ type: 'title', title: [{ plain_text: 'Clémence D' }] })).toBe('Clémence D')
		expect(texteProp({ type: 'email', email: 'x@y.fr' })).toBe('x@y.fr')
	})

	it('lien Calendly : garde les paramètres existants', () => {
		expect(lienCalendly('https://calendly.com/x/30min?hide=1', '2027-01-04T10:00:00Z')).toBe(
			'https://calendly.com/x/30min?hide=1&month=2027-01&date=2027-01-04'
		)
	})
})

describe('écran 4 : lien « Prendre rendez-vous avec l’équipe d’accueil »', () => {
	const BORDEAUX = { name: 'Bordeaux', lat: 44.84, lon: -0.58, email: 'bordeaux@pauseia.fr' }
	it('seulement si la personne veut un groupe et qu’aucun groupe actif n’est à 35 km ou moins', () => {
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: 'oui' })).toBe('accueil')
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: 'non' })).toBe('generique')
		expect(suiteDe({ ville: { nom: 'Aurillac' }, groupeLocal: '' })).toBe('generique')
		expect(
			suiteDe({ ville: { nom: 'Mérignac', groupe: BORDEAUX, distanceKm: 6 }, groupeLocal: 'oui' })
		).toBe('groupe')
		expect(
			suiteDe({ ville: { nom: 'Arcachon', groupe: BORDEAUX, distanceKm: 50 }, groupeLocal: 'oui' })
		).toBe('accueil')
		const angers = { name: 'Angers', lat: 47.47, lon: -0.55, forming: true }
		expect(suiteDe({ ville: { nom: 'Angers', groupe: angers }, groupeLocal: 'oui' })).toBe(
			'accueil'
		)
	})
})
