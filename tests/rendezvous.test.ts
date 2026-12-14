import { beforeEach, describe, expect, it } from 'vitest'
import {
	DELAI_MIN_H,
	annuler,
	creneaux,
	depuisHeureParis,
	fichierIcs,
	jourParis,
	libelleHeure,
	libelleJour,
	reinitialiserSimulation,
	reserver,
	type JourCreneaux
} from '../src/lib/onboarding/rendezvous'

const tous = (jours: JourCreneaux[]) => jours.flatMap((j) => j.creneaux.map((c) => c.debut))

// Plusieurs « maintenant » : en semaine, un samedi soir, à la veille du
// passage à l’heure d’hiver.
const MOMENTS = [
	new Date('2026-12-14T14:05:00Z'),
	new Date('2026-12-19T21:40:00Z'),
	new Date('2026-10-24T09:00:00Z')
]

describe('rendez-vous d’accueil (simulation)', () => {
	beforeEach(reinitialiserSimulation)

	it('ne propose aucun créneau à moins de 24 h', async () => {
		for (const maintenant of MOMENTS) {
			for (const mode of ['visio', 'telephone'] as const) {
				const debuts = tous(await creneaux(mode, { maintenant }))
				expect(debuts.length).toBeGreaterThan(0)
				for (const d of debuts)
					expect(Date.parse(d) - maintenant.getTime()).toBeGreaterThanOrEqual(
						DELAI_MIN_H * 3600_000
					)
			}
		}
	})

	it('trie les jours et les créneaux, chaque créneau rangé sous son jour de Paris', async () => {
		const jours = await creneaux('telephone', { maintenant: MOMENTS[0] })
		const debuts = tous(jours)
		expect(debuts).toEqual([...debuts].sort())
		expect(jours.map((j) => j.jour)).toEqual([...new Set(jours.map((j) => j.jour))].sort())
		for (const j of jours) for (const c of j.creneaux) expect(jourParis(c.debut)).toBe(j.jour)
		expect(jours.length).toBeGreaterThanOrEqual(8)
		expect(jours.length).toBeLessThanOrEqual(10)
		// Créneau de 30 min, pas de nom de membre exposé.
		const c = jours[0].creneaux[0]
		expect(Object.keys(c).sort()).toEqual(['debut', 'fin'])
		expect(Date.parse(c.fin) - Date.parse(c.debut)).toBe(30 * 60_000)
	})

	it('propose plus de créneaux au téléphone, qui contiennent tous ceux de la visio', async () => {
		for (const maintenant of MOMENTS) {
			const tel = tous(await creneaux('telephone', { maintenant }))
			const visio = tous(await creneaux('visio', { maintenant }))
			expect(tel.length).toBeGreaterThan(visio.length)
			for (const d of visio) expect(tel).toContain(d)
		}
	})

	it('propose des soirées et des week-ends', async () => {
		const debuts = tous(await creneaux('telephone', { maintenant: MOMENTS[0] }))
		const heures = debuts.map((d) => Number(libelleHeure(d).split('\u00a0')[0]))
		expect(heures.some((h) => h >= 19)).toBe(true)
		expect(debuts.some((d) => /^(samedi|dimanche)/.test(libelleJour(d)))).toBe(true)
	})

	it('suit l’heure de Paris, été comme hiver', () => {
		expect(depuisHeureParis(2026, 12, 15, 18, 0).toISOString()).toBe('2026-12-15T17:00:00.000Z')
		expect(depuisHeureParis(2026, 7, 15, 18, 0).toISOString()).toBe('2026-07-15T16:00:00.000Z')
		expect(libelleHeure('2026-12-15T17:30:00.000Z')).toBe('18\u00a0h\u00a030')
		expect(libelleJour('2026-12-15T17:00:00.000Z')).toBe('mardi 15 décembre')
	})

	it('renvoie creneau_pris sur le premier créneau proposé, qui sort ensuite de la liste', async () => {
		const maintenant = MOMENTS[0]
		const premier = (await creneaux('telephone', { maintenant }))[0]
		const cible = premier.creneaux[0].debut
		expect(await reserver('j', cible, 'telephone', '0612345678', { maintenant })).toEqual({
			ok: false,
			erreur: 'creneau_pris'
		})
		const apres = await creneaux('telephone', { maintenant })
		expect(tous(apres)).not.toContain(cible)
		expect(tous(await creneaux('visio', { maintenant }))).not.toContain(cible)
	})

	it('réserve, puis libère le créneau à l’annulation', async () => {
		const maintenant = MOMENTS[0]
		await reserver('j', tous(await creneaux('visio', { maintenant }))[0], 'visio', undefined, {
			maintenant
		}) // le créneau piège
		const cible = tous(await creneaux('visio', { maintenant }))[0]
		const r = await reserver('j', cible, 'visio', undefined, { maintenant })
		if (!r.ok) throw new Error(r.erreur)
		expect(r.debut).toBe(cible)
		expect(r.membrePrenom).toMatch(/^\p{Lu}/u)
		expect(r.lienVisio).toMatch(/^https:\/\//)
		expect(tous(await creneaux('visio', { maintenant }))).not.toContain(cible)
		expect(await annuler('j', r.idRdv)).toEqual({ ok: true })
		expect(tous(await creneaux('visio', { maintenant }))).toContain(cible)

		const ics = fichierIcs(r)
		expect(ics).toContain('BEGIN:VEVENT')
		expect(ics).toContain(`DTSTART:${cible.replace(/[-:]/g, '').replace('.000', '')}`)
	})

	it('exige un numéro pour le téléphone', async () => {
		const maintenant = MOMENTS[0]
		const [piege, cible] = tous(await creneaux('telephone', { maintenant }))
		await reserver('j', piege, 'telephone', '06', { maintenant })
		expect(await reserver('j', cible, 'telephone', '  ', { maintenant })).toEqual({
			ok: false,
			erreur: 'invalide'
		})
	})

	it('simule « aucun créneau »', async () => {
		expect(await creneaux('telephone', { maintenant: MOMENTS[0], vide: true })).toEqual([])
		expect(await creneaux('visio', { maintenant: MOMENTS[0], vide: true })).toEqual([])
	})
})
