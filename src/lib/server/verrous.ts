import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { env } from '$env/dynamic/private'

// Créneaux réservés de /fr/rejoindre/rendez-vous. Clé « e-mail du membre|début
// ISO », valeur { prenom du visiteur, date de réservation }, rien d'autre.
// Sur Netlify : store Blobs `rendez-vous`, partagé par toutes les instances,
// écriture conditionnelle (onlyIfNew) : un seul visiteur prend la clé.
// Ailleurs (maquette `node server.mjs`, tests) : un fichier par clé dans
// RDV_VERROUS_DIR (défaut ./.rendez-vous), créé avec le flag 'wx' (atomique).
// Limite assumée : les clés passées ne sont jamais effacées (quelques-unes par
// semaine) ; un nettoyage par date suffira si la liste grossit un jour.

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
export async function prendre(cle: string, valeur: { prenom: string; le: string }) {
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

/** Rend le créneau (réservation qui n'a pas abouti). */
export async function liberer(cle: string) {
	if (surNetlify()) await (await store()).delete(cle)
	else await rm(fichier(cle), { force: true })
}

/** Les clés des créneaux déjà pris. */
export async function prises(): Promise<Set<string>> {
	if (surNetlify()) return new Set((await (await store()).list()).blobs.map((b) => b.key))
	try {
		const f = await readdir(dossier())
		return new Set(f.map((x) => decodeURIComponent(x.replace(/\.json$/, ''))))
	} catch (e) {
		if (code(e) === 'ENOENT') return new Set()
		throw e
	}
}
