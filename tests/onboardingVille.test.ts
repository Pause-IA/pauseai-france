import { describe, expect, it } from 'vitest'
import type { LocalGroup } from '../src/lib/data/local-groups'
import {
	DISTANCE_MAX_KM,
	demanderTelephone,
	distanceKm,
	groupeDe,
	groupeProche,
	groupesFiltres,
	suiteDe,
	villeDeCommune,
	villeDepuisSaisie
} from '../src/lib/onboarding/parcours'

describe('sélecteur de ville du formulaire d’arrivée', () => {
	it('filtre les groupes au fil de la saisie, sans accents ni casse', () => {
		const noms = (s: string) => groupesFiltres(s).map((g) => g.name)
		expect(noms('Ly')).toContain('Lyon')
		expect(noms('LYO')).toContain('Lyon')
		expect(noms('Lyox')).not.toContain('Lyon')
		expect(noms('').length).toBeGreaterThan(noms('Ly').length)
	})

	it('garde la saisie libre telle quelle, ou le groupe du même nom', () => {
		expect(villeDepuisSaisie('')).toBeNull()
		expect(villeDepuisSaisie('   ')).toBeNull()
		expect(villeDepuisSaisie('Ly')).toEqual({ nom: 'Ly' })
		expect(villeDepuisSaisie(' Brest ')).toEqual({ nom: 'Brest' })
		const lyon = villeDepuisSaisie('lyon')
		expect(lyon?.nom).toBe('Lyon')
		expect(lyon?.groupe?.name).toBe('Lyon')
	})
})

describe('groupe actif voisin (≤ 35 km)', () => {
	const martigues = { lat: 43.3839, lon: 5.0451 } // centre renvoyé par geo.api.gouv.fr
	// 1° de latitude ≈ 111,19 km : un point plein nord du groupe à `km` km.
	const auNord = (g: LocalGroup, km: number) => ({ lat: g.lat + km / 111.195, lon: g.lon })
	const actif = (name: string, lat: number, lon: number): LocalGroup => ({
		name,
		lat,
		lon,
		email: `${name.toLowerCase()}@pauseia.fr`
	})

	it('calcule Martigues → Marseille par la formule de haversine', () => {
		const marseille = groupeDe('Marseille')
		if (!marseille) throw new Error('groupe de Marseille absent des données')
		const km = distanceKm(martigues, marseille)
		expect(km).toBeGreaterThanOrEqual(25)
		expect(km).toBeLessThanOrEqual(32)
	})

	it('retient un groupe à 34 km, pas à 36 km', () => {
		expect(DISTANCE_MAX_KM).toBe(35)
		const a = actif('A', 45, 3)
		expect(groupeProche(auNord(a, 34), [a])).toEqual({ groupe: a, km: 34 })
		expect(groupeProche(auNord(a, 35), [a])?.km).toBe(35)
		expect(groupeProche(auNord(a, 36), [a])).toBeUndefined()
	})

	it('ignore les groupes en création, en sommeil ou sans adresse', () => {
		const a = actif('A', 45, 3)
		const p = auNord(a, 10)
		expect(groupeProche(p, [{ ...a, forming: true, email: undefined }])).toBeUndefined()
		expect(groupeProche(p, [{ ...a, forming: true }])).toBeUndefined()
		expect(groupeProche(p, [{ ...a, inactif: true }])).toBeUndefined()
		expect(groupeProche(p, [{ ...a, email: undefined }])).toBeUndefined()
	})

	it('choisit le plus proche de plusieurs groupes', () => {
		const loin = actif('Loin', 45.2, 3)
		const pres = actif('Pres', 44.9, 3)
		expect(groupeProche({ lat: 45, lon: 3 }, [loin, pres])?.groupe.name).toBe('Pres')
		expect(groupeProche({ lat: 45, lon: 3 }, [pres, loin])?.groupe.name).toBe('Pres')
	})

	it('rattache Martigues à Marseille et l’envoie vers ce groupe', () => {
		const ville = villeDeCommune({
			nom: 'Martigues',
			codeDepartement: '13',
			codesPostaux: ['13500'],
			centre: { coordinates: [martigues.lon, martigues.lat] }
		})
		expect(ville.groupe?.name).toBe('Marseille')
		expect(ville.distanceKm).toBeLessThanOrEqual(DISTANCE_MAX_KM)
		expect(suiteDe({ ville, groupeLocal: '' })).toBe('groupe')
	})

	it('laisse sans groupe une commune loin de tout (Aurillac)', () => {
		const ville = villeDeCommune({
			nom: 'Aurillac',
			codeDepartement: '15',
			codesPostaux: ['15000'],
			centre: { coordinates: [2.4416, 44.9281] }
		})
		expect(ville).toEqual({ nom: 'Aurillac', departement: '15' })
	})
})

describe('écran 4 : champ téléphone près du lien de rendez-vous', () => {
	const aurillac = { nom: 'Aurillac' }
	it('affiché seulement si le rendez-vous est proposé et le numéro manque', () => {
		expect(demanderTelephone({ ville: aurillac, groupeLocal: 'oui', telephone: '' })).toBe(true)
		expect(
			demanderTelephone({ ville: aurillac, groupeLocal: 'oui', telephone: '0612345678' })
		).toBe(false)
		expect(demanderTelephone({ ville: aurillac, groupeLocal: 'non', telephone: '' })).toBe(false)
		const lyon = groupeDe('Lyon')
		expect(
			demanderTelephone({ ville: { nom: 'Lyon', groupe: lyon }, groupeLocal: 'oui', telephone: '' })
		).toBe(suiteDe({ ville: { nom: 'Lyon', groupe: lyon }, groupeLocal: 'oui' }) === 'accueil')
	})
})
