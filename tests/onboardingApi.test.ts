import { afterEach, describe, expect, it, vi } from 'vitest'
import { enregistrerPrecisions, inscrire, verifierDiscord } from '../src/lib/onboarding/api'
import type { Inscription } from '../src/lib/onboarding/parcours'

// Le formulaire parle à /api/rejoindre, et affiche une erreur si rien n'est enregistré.
const ada: Inscription = {
	prenom: 'Ada',
	nom: 'Lovelace',
	email: 'ada@example.org',
	telephone: '',
	ville: { nom: 'Quimper' },
	discordDeja: '',
	appel: false,
	referent: false,
	presentation: ''
}

function repondre(status: number, body: unknown) {
	const f = vi.fn(() => Promise.resolve(Response.json(body, { status })))
	vi.stubGlobal('fetch', f)
	return f
}

afterEach(() => vi.unstubAllGlobals())

describe('api.ts → /api/rejoindre', () => {
	it('inscrire envoie l’étape 1 avec le pot de miel et renvoie le jeton', async () => {
		const f = repondre(200, { ok: true, jeton: 'j1' })
		expect(await inscrire(ada, 'robot')).toBe('j1')
		const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
		expect(url).toBe('/api/rejoindre')
		expect(JSON.parse(String(init.body))).toMatchObject({
			etape: 1,
			email: 'ada@example.org',
			website: 'robot'
		})
	})

	it('enregistrerPrecisions envoie l’étape 2 avec le jeton', async () => {
		const f = repondre(200, { ok: true })
		await enregistrerPrecisions({ ...ada, jeton: 'j1' })
		const [, init] = f.mock.calls[0] as unknown as [string, RequestInit]
		expect(JSON.parse(String(init.body))).toMatchObject({ etape: 2, jeton: 'j1' })
	})

	it('rien d’enregistré : l’erreur du serveur remonte au formulaire', async () => {
		repondre(503, { ok: false, error: 'Merci de réessayer.' })
		await expect(inscrire(ada)).rejects.toThrow('Merci de réessayer.')
	})

	it('verifierDiscord envoie l’étape 3 avec le jeton : trouvé', async () => {
		const f = repondre(200, { ok: true, verifie: true })
		expect(await verifierDiscord('camille_m', 'j1')).toBe('trouve')
		const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
		expect(url).toBe('/api/rejoindre')
		expect(JSON.parse(String(init.body))).toEqual({ etape: 3, jeton: 'j1', discord: 'camille_m' })
	})

	it('verifierDiscord : 404 du serveur = introuvable', async () => {
		repondre(404, { ok: false, error: 'Pseudo introuvable' })
		expect(await verifierDiscord('inconnu', 'j1')).toBe('introuvable')
	})

	it('verifierDiscord : autre erreur du serveur = exception', async () => {
		repondre(503, { ok: false, error: 'Merci de réessayer.' })
		await expect(verifierDiscord('camille_m', 'j1')).rejects.toThrow('Merci de réessayer.')
	})
})
