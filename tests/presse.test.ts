import { describe, expect, it } from 'vitest'
import { actionsPourLaPresse } from '../src/lib/presse'
import type { LocalEvent } from '../src/lib/notion'

function action(p: Partial<LocalEvent> = {}): LocalEvent {
	return {
		id: 'a',
		title: 'Action',
		date: '2026-11-05',
		city: 'Paris',
		type: 'Stand',
		url: '',
		time: '',
		place: '',
		description: '',
		images: ['/evenements/1.webp'],
		exclureDePresse: false,
		featured: false,
		volunteers: 0,
		visible: true,
		...p
	}
}

describe('photos proposées à la presse', () => {
	it('retient les actions avec photo', () => {
		expect(actionsPourLaPresse([action()])).toHaveLength(1)
	})

	it('écarte une action sans photo', () => {
		expect(actionsPourLaPresse([action({ images: [] })])).toHaveLength(0)
	})

	it('écarte une action cochée « Exclure de l’espace presse »', () => {
		expect(actionsPourLaPresse([action({ exclureDePresse: true })])).toHaveLength(0)
	})

	it('laisse l’action sur le site : l’exclusion ne retire rien des données', () => {
		// La page des groupes locaux lit la même liste sans ce filtre : ce test
		// garde la trace que l'exclusion est une règle de l'espace presse, et non
		// une suppression.
		const toutes = [action({ id: 'a' }), action({ id: 'b', exclureDePresse: true })]
		expect(toutes).toHaveLength(2)
		expect(actionsPourLaPresse(toutes).map((a) => a.id)).toEqual(['a'])
	})

	it('montre les plus récentes d’abord', () => {
		const ordre = actionsPourLaPresse([
			action({ id: 'vieille', date: '2026-01-10' }),
			action({ id: 'recente', date: '2026-11-10' })
		]).map((a) => a.id)
		expect(ordre).toEqual(['recente', 'vieille'])
	})
})
