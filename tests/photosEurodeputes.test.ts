import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { nomFichier, aSupprimer } from '../scripts/photos-eurodeputes.mjs'
import portraits from '../src/lib/data/photos-eurodeputes.json'
import { eurodeputes } from '../src/lib/data/eurodeputes'

/* Même garde que pour les photos de l'équipe : l'instantané ne doit jamais
   citer un fichier absent du dépôt, sinon la pastille affiche une image
   cassée. Aucun appel réseau ici. */

const PHOTOS = portraits.photos as Record<string, string>

describe('portraits versionnés des eurodéputés', () => {
	it('chaque portrait cité existe dans static/eurodeputes', () => {
		for (const [id, chemin] of Object.entries(PHOTOS)) {
			expect(chemin, id).toMatch(/^\/eurodeputes\/[0-9A-Za-z-]+\.webp$/)
			expect(existsSync(join('static', chemin)), `${id} → ${chemin}`).toBe(true)
		}
	})

	it('ne cite que des élus présents dans les données', () => {
		const ids = new Set(eurodeputes.map((e) => e.id))
		for (const id of Object.keys(PHOTOS)) expect(ids.has(id), id).toBe(true)
	})

	it('sert le portrait versionné quand il existe, celui du Parlement sinon', () => {
		for (const e of eurodeputes) {
			if (PHOTOS[e.id]) expect(e.photo).toBe(PHOTOS[e.id])
			else expect(e.photo).toMatch(/^https:\/\/www\.europarl\.europa\.eu\//)
		}
	})
})

describe('nommage et ménage', () => {
	it('nomme le fichier d’après l’identifiant du Parlement', () => {
		expect(nomFichier('256883')).toBe('256883.webp')
		// Une valeur inattendue ne doit pas pouvoir sortir du dossier.
		expect(nomFichier('../../etc/passwd')).toBe('etcpasswd.webp')
	})

	it('supprime les portraits des élus qui ne siègent plus, et rien d’autre', () => {
		expect(aSupprimer(['1.webp', '2.webp', 'LISEZ-MOI.md'], ['1.webp'])).toEqual(['2.webp'])
		expect(aSupprimer(['1.webp'], ['1.webp'])).toEqual([])
	})
})
