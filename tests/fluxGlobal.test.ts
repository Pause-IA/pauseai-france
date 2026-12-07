import { describe, expect, it } from 'vitest'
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
