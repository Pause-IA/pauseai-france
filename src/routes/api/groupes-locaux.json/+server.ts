import { json } from '@sveltejs/kit'
import { url as siteUrl } from '$config'
import { localGroups } from '$lib/data/local-groups'
import type { RequestHandler } from './$types'

// Groupes locaux ACTIFS, pour la carte des communautés de PauseAI Global
// (pauseai.info/communities). Global lit cette adresse à chacun de ses
// déploiements : un groupe qui passe en « actif » dans la table Notion
// apparaît chez eux sans que personne n'ait rien à faire. Notre site reste la
// source de vérité.
//
// Figé au déploiement, comme local-groups.json dont il découle. Rien de
// personnel : ni e-mail, ni référent, seulement la ville et ses coordonnées.
export const prerender = true

export interface GroupesLocauxFlux {
	/** Nom du chapitre national, tel que Global l'écrit (« France »). */
	chapter: string
	communities: { name: string; lat: number; lon: number; link: string }[]
}

export const GET: RequestHandler = () => {
	const lien = `${siteUrl}/fr/groupes-locaux`
	const body: GroupesLocauxFlux = {
		chapter: 'France',
		communities: localGroups
			.filter((g) => !g.forming && !g.inactif)
			.map((g) => ({ name: g.name, lat: g.lat, lon: g.lon, link: lien }))
	}
	return json(body)
}
