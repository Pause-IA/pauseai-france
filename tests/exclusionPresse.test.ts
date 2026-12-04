import { afterEach, describe, expect, it, vi } from 'vitest'

// Clés factices : sans elles, getLocalEvents() retombe sur l'instantané du
// dépôt sans jamais appeler Notion, et le test ne prouverait rien.
vi.mock('$env/dynamic/private', () => ({
	env: { NOTION_API_KEY: 'test', NOTION_EVENTS_DATABASE_ID: 'base-test' }
}))

import { getLocalEvents } from '../src/lib/notion'
import { actionsPourLaPresse } from '../src/lib/presse'

/** Une page Notion telle que l'API la renvoie, avec le nom de colonne donné. */
function pageNotion(nomDeColonne: string, coche: boolean) {
	return {
		id: 'page-1',
		properties: {
			Titre: { type: 'title', title: [{ plain_text: 'Stand de rue' }] },
			Date: { type: 'date', date: { start: '2026-11-05' } },
			Ville: { type: 'rich_text', rich_text: [{ plain_text: 'Paris' }] },
			Visible: { type: 'checkbox', checkbox: true },
			Image: {
				type: 'files',
				files: [{ type: 'file', name: 'p.jpg', file: { url: 'https://exemple.test/p.jpg' } }]
			},
			[nomDeColonne]: { type: 'checkbox', checkbox: coche }
		}
	}
}

function repondre(page: unknown) {
	vi.stubGlobal(
		'fetch',
		vi.fn(async () => new Response(JSON.stringify({ results: [page] }), { status: 200 }))
	)
}

afterEach(() => vi.unstubAllGlobals())

describe('colonne Notion « Exclure de l’espace presse »', () => {
	// L'apostrophe tapée dans Notion ne doit pas décider du résultat : c'est
	// l'erreur silencieuse la plus facile à commettre.
	for (const nom of [
		'Exclure de l’espace presse',
		"Exclure de l'espace presse",
		'exclure de lespace presse',
		'Hors presse'
	]) {
		it(`cochée sous le nom « ${nom} », l’action sort de l’espace presse`, async () => {
			repondre(pageNotion(nom, true))
			const events = await getLocalEvents()
			expect(events).toHaveLength(1)
			expect(events[0].exclureDePresse).toBe(true)
			expect(actionsPourLaPresse(events)).toHaveLength(0)
		})
	}

	it('non cochée, l’action reste proposée', async () => {
		repondre(pageNotion('Exclure de l’espace presse', false))
		const events = await getLocalEvents()
		expect(events[0].exclureDePresse).toBe(false)
		expect(actionsPourLaPresse(events)).toHaveLength(1)
	})

	it('colonne absente, l’action reste proposée', async () => {
		const page = pageNotion('Exclure de l’espace presse', true)
		delete (page.properties as Record<string, unknown>)['Exclure de l’espace presse']
		repondre(page)
		const events = await getLocalEvents()
		expect(events[0].exclureDePresse).toBe(false)
		expect(actionsPourLaPresse(events)).toHaveLength(1)
	})
})
