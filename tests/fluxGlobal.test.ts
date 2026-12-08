import { describe, expect, it, vi } from 'vitest'
import { GET, type GroupesLocauxFlux } from '../src/routes/api/groupes-locaux.json/+server'
import { activeGroupsCount } from '$lib/data/local-groups'

describe('/api/groupes-locaux.json (flux pour PauseAI Global)', () => {
	it('ne publie que les groupes actifs, sans donnée personnelle', async () => {
		const res = await GET({} as Parameters<typeof GET>[0])
		const body = (await res.json()) as GroupesLocauxFlux
		expect(body.chapter).toBe('France')
		expect(body.communities).toHaveLength(activeGroupsCount)
		for (const c of body.communities) {
			expect(Object.keys(c).sort()).toEqual(['lat', 'link', 'lon', 'name'])
			expect(c.link).toMatch(/\/fr\/groupes-locaux$/)
		}
	})
})

describe('liste publique des signataires', () => {
	it('lit toutes les pages, sans limite fixe', async () => {
		const appels: Record<string, unknown>[] = []
		vi.doMock('../src/lib/server/declarationCivi', () => ({
			callApi4: (entity: string, action: string, params: Record<string, unknown>) => {
				appels.push(params)
				if ((params.select as string[])[0] === 'row_count') return Promise.resolve({ count: 2500 })
				const offset = Number(params.offset ?? 0)
				const restant = Math.max(0, 2300 - offset)
				const taille = Math.min(Number(params.limit), restant)
				return Promise.resolve({
					values: Array.from({ length: taille }, (_, i) => ({
						contact_id: offset + i + 1,
						'contact_id.first_name': 'Prénom',
						'contact_id.last_name': String(offset + i + 1)
					}))
				})
			},
			confirmedComments: () => Promise.resolve(new Map()),
			isPlaceholderName: () => false,
			publicGroup: () => 74,
			signatoriesGroup: () => 73
		}))
		const { fetchLocalStats } = await import('../src/lib/server/declarationLocal')
		const stats = await fetchLocalStats()
		// 2 300 signataires publics, lus en trois pages : la liste n'est pas
		// coupée à la première.
		expect(stats.signatories).toHaveLength(2300)
		expect(stats.count).toBe(2500)
		expect(appels.filter((p) => p.offset !== undefined)).toHaveLength(3)
		vi.doUnmock('../src/lib/server/declarationCivi')
	})
})
