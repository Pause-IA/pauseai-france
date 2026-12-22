import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { env } from '$env/dynamic/private'

// Créneaux réservés de /fr/rejoindre/rendez-vous. Clé « e-mail du membre|début
// ISO », valeur { prenom du visiteur, date de réservation }, rien d'autre.
// Sur Netlify : store Blobs `rendez-vous`, partagé par toutes les instances,
// écriture conditionnelle (onlyIfNew) : un seul visiteur prend la clé.
// Ailleurs (maquette `node server.mjs`, tests) : un fichier par clé dans
// RDV_VERROUS_DIR (défaut ./.rendez-vous), créé avec le flag 'wx' (atomique).
// Les créneaux passés sont effacés au fil des lectures (voir `prises`) : la
// clé porte la date de début, et ce qu'on garde avec elle désigne deux
// personnes. Un magasin de verrous n'est pas un fichier de contacts.

/** Netlify : fonction v2 (adapter-netlify 6, global `Netlify`, contexte Blobs
 * posé par la plateforme) ou Lambda, si l'on repasse à l'adaptateur 4. */
const surNetlify = () =>
	Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
	'Netlify' in globalThis ||
	Boolean(process.env.NETLIFY_BLOBS_CONTEXT)

/* Un store Blobs appartient au site, pas au déploiement : production et
   aperçus liraient et écriraient les mêmes verrous. Un essai de réservation
   sur un aperçu bloquerait donc un vrai créneau, sans moyen commode de le
   rendre. Les aperçus ont leur propre store, jetable. CONTEXT est posé par
   Netlify (production, deploy-preview, branch-deploy) ; absent, on suppose
   un aperçu, le choix prudent. */
const nomDuStore = () =>
	(process.env.CONTEXT || 'deploy-preview') === 'production' ? 'rendez-vous' : 'rendez-vous-essais'

// Import dynamique : la maquette n'a pas besoin de @netlify/blobs.
const store = async () =>
	(await import('@netlify/blobs')).getStore({ name: nomDuStore(), consistency: 'strong' })
const dossier = () => resolve(env.RDV_VERROUS_DIR || '.rendez-vous')
const fichier = (cle: string) => join(dossier(), `${encodeURIComponent(cle)}.json`)
const code = (e: unknown) => (e as NodeJS.ErrnoException | undefined)?.code

/** Prend le créneau ; false s'il l'était déjà. */
export async function prendre(cle: string, valeur: Record<string, unknown>) {
	if (surNetlify()) {
		try {
			return (await (await store()).setJSON(cle, valeur, { onlyIfNew: true })).modified
		} catch (e) {
			// Store indisponible : on laisse passer plutôt que bloquer tout le monde.
			console.error('[rendez-vous] verrou indisponible :', e instanceof Error ? e.message : e)
			return true
		}
	}
	await mkdir(dossier(), { recursive: true })
	try {
		await writeFile(fichier(cle), JSON.stringify(valeur), { flag: 'wx' })
		return true
	} catch (e) {
		if (code(e) === 'EEXIST') return false
		throw e
	}
}

/** La valeur gardée avec le verrou, ou undefined si le créneau est libre. */
export async function lireVerrou<T>(cle: string): Promise<T | undefined> {
	if (surNetlify()) return ((await (await store()).get(cle, { type: 'json' })) ?? undefined) as T
	try {
		return JSON.parse(await readFile(fichier(cle), 'utf8')) as T
	} catch (e) {
		if (code(e) === 'ENOENT') return undefined
		throw e
	}
}

/** Rend le créneau (réservation qui n'a pas abouti). */
export async function liberer(cle: string) {
	if (surNetlify()) await (await store()).delete(cle)
	else await rm(fichier(cle), { force: true })
}

/**
 * Oublie les verrous des créneaux passés. La clé finit par la date ISO du
 * créneau, donc l'âge se lit sans rien ouvrir. Appelé au fil des lectures :
 * pas de tâche planifiée à surveiller, et la liste ne grandit pas sans fin.
 */
const GARDE_MS = 30 * 24 * 3600_000
const vieux = (c: string, now = Date.now()) => {
	const t = Date.parse(c.slice(c.lastIndexOf('|') + 1))
	return Number.isFinite(t) && now - t > GARDE_MS
}
async function oublierLesVieux(cles: string[], now = Date.now()) {
	for (const c of cles) {
		const iso = c.slice(c.lastIndexOf('|') + 1)
		const t = Date.parse(iso)
		if (Number.isFinite(t) && now - t > GARDE_MS) {
			await liberer(c).catch(() => undefined)
		}
	}
}

/** Les clés des créneaux déjà pris. */
export async function prises(): Promise<Set<string>> {
	if (surNetlify()) {
		const cles = (await (await store()).list()).blobs.map((b) => b.key)
		await oublierLesVieux(cles)
		return new Set(cles.filter((c) => !vieux(c)))
	}
	try {
		const f = await readdir(dossier())
		const cles = f.map((x) => decodeURIComponent(x.replace(/\.json$/, '')))
		await oublierLesVieux(cles)
		return new Set(cles.filter((c) => !vieux(c)))
	} catch (e) {
		if (code(e) === 'ENOENT') return new Set()
		throw e
	}
}
