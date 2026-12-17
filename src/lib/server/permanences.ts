import { env as privateEnv } from '$env/dynamic/private'
import {
	occurrences,
	type Contributeur,
	type Creneau,
	type Permanence
} from '$lib/onboarding/permanences'

// Lecture des bases Notion « BDD - Permanences onboarding PauseIA » et
// « BDD - Contributeurs » pour la page de rendez-vous. Lecture seule, avec la
// clé NOTION_API_KEY_PERMANENCES (jamais NOTION_API_KEY_INSCRIPTIONS).
// Les lignes sont gardées CACHE_MS en mémoire ; les occurrences sont
// recalculées à chaque visite.

const PERMANENCES = '43328fc9-4b77-8070-8fb6-d216179a8cac'
const CONTRIBUTEURS = '23f28fc9-4b77-8088-977d-ed144f14bdbc'
const CACHE_MS = 5 * 60_000

type Prop = Record<string, unknown> & { type: string }
interface Ligne {
	properties: Partial<Record<string, Prop>>
}

/** Texte d'une propriété Notion (titre, texte, e-mail, url, select, formule, personne). */
export function texteProp(p: Prop | undefined): string {
	if (!p) return ''
	const v = p[p.type]
	if (typeof v === 'string') return v
	if (Array.isArray(v)) {
		return v
			.map((x: Record<string, unknown>) =>
				typeof x.plain_text === 'string'
					? x.plain_text
					: String((x.person as { email?: string } | undefined)?.email ?? '')
			)
			.join('')
	}
	if (v && typeof v === 'object') {
		const o = v as Record<string, unknown>
		return typeof o.string === 'string' ? o.string : typeof o.name === 'string' ? o.name : ''
	}
	return ''
}

async function lireBase(cle: string, base: string): Promise<Ligne[]> {
	const lignes: Ligne[] = []
	let curseur: string | undefined
	do {
		const res = await fetch(
			`https://api.notion.com/v1/databases/${encodeURIComponent(base)}/query`,
			{
				method: 'POST',
				headers: {
					Authorization: `Bearer ${cle}`,
					'Notion-Version': '2022-06-28',
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ page_size: 100, ...(curseur ? { start_cursor: curseur } : {}) }),
				signal: AbortSignal.timeout(8000)
			}
		)
		if (!res.ok) throw new Error(`Notion a répondu ${res.status.toString()}`)
		const d = (await res.json()) as { results: Ligne[]; has_more: boolean; next_cursor: string }
		lignes.push(...d.results)
		curseur = d.has_more ? d.next_cursor : undefined
	} while (curseur)
	return lignes
}

/**
 * Lien Calendly avec un type de rendez-vous : si le lien n'en a pas
 * (calendly.com/<slug>), le premier type public du profil ; sinon tel quel.
 */
export async function avecTypeRendezVous(lien: string): Promise<string> {
	try {
		const u = new URL(lien)
		const segments = u.pathname.split('/').filter(Boolean)
		if (u.hostname !== 'calendly.com' || segments.length !== 1) return lien
		const res = await fetch(
			`https://calendly.com/api/booking/profiles/${encodeURIComponent(segments[0])}/event_types`,
			{ signal: AbortSignal.timeout(5000) }
		)
		const types = (await res.json()) as { slug?: string }[]
		const slug = Array.isArray(types) ? types[0]?.slug : undefined
		return slug ? `https://calendly.com/${segments[0]}/${slug}` : lien
	} catch {
		return lien
	}
}

async function lire(): Promise<{ permanences: Permanence[]; contributeurs: Contributeur[] }> {
	const cle = privateEnv.NOTION_API_KEY_PERMANENCES
	if (!cle) throw new Error('NOTION_API_KEY_PERMANENCES manquante')
	const [p, c] = await Promise.all([
		lireBase(cle, privateEnv.NOTION_PERMANENCES_DATABASE_ID || PERMANENCES),
		lireBase(cle, privateEnv.NOTION_CONTRIBUTEURS_DATABASE_ID || CONTRIBUTEURS)
	])
	const permanences = p
		.map(({ properties: x }) => ({
			jour: texteProp(x.Jour),
			heure: Number(x.Heure?.number ?? NaN),
			email: texteProp(x.Personne).trim(),
			telephone: x['Visio impossible']?.checkbox === true
		}))
		.filter((x) => x.email)
	const contributeurs = await Promise.all(
		c
			.filter(({ properties: x }) => x.Actif?.checkbox === true && texteProp(x['Lien calendly']))
			.map(async ({ properties: x }) => ({
				email: texteProp(x.Email),
				prenom: texteProp(x.Nom).trim().split(/\s+/)[0] ?? '',
				calendly: await avecTypeRendezVous(texteProp(x['Lien calendly']))
			}))
	)
	return { permanences, contributeurs }
}

let cache: { t: number; donnees: Awaited<ReturnType<typeof lire>> } | undefined

/** Les créneaux réservables des 14 prochains jours ; [] si Notion est indisponible. */
export async function creneauxDisponibles(now = new Date()): Promise<Creneau[]> {
	try {
		if (!cache || now.getTime() - cache.t > CACHE_MS) {
			cache = { t: now.getTime(), donnees: await lire() }
		}
		return occurrences(cache.donnees.permanences, cache.donnees.contributeurs, now)
	} catch (e) {
		console.error('[rendez-vous] permanences illisibles :', e instanceof Error ? e.message : e)
		return []
	}
}
