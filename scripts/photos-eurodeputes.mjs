/**
 * Versionne les portraits des eurodéputés.
 *
 *   pnpm run photos-eurodeputes
 *
 * Pourquoi
 * --------
 * « Écrire à vos élus » affichait les portraits directement depuis
 * `www.europarl.europa.eu/mepphoto/{id}.jpg`. Trois défauts, tous visibles :
 *
 * 1. Ce sont des portraits EN HAUTEUR, avec de l'air au-dessus de la tête.
 *    Posés dans la pastille ronde du site, cadrés au centre, le recadrage
 *    tombait sur le menton et le buste. Les photos de l'Assemblée et du Sénat,
 *    elles, arrivent déjà carrées (« /photos/carre/ »).
 * 2. L'image d'origine pèse bien plus que les 42 px auxquels elle s'affiche.
 * 3. Le site dépendait du serveur du Parlement européen à chaque affichage.
 *
 * Le script télécharge donc chaque portrait une fois, le recadre en carré sur
 * le haut (là où est le visage), l'enregistre en WebP dans
 * `static/eurodeputes/`, et note le chemin local dans
 * `src/lib/data/photos-eurodeputes.json`. `eurodeputes.ts` sert ce chemin, et
 * retombe sur l'URL du Parlement pour un élu pas encore versionné.
 *
 * Quand le lancer
 * ---------------
 * Avec `generate-eurodeputes`, c'est-à-dire depuis la mise à jour mensuelle des
 * élus (workflow GitHub et script serveur). PAS à chaque `pnpm build` : les
 * portraits ne changent qu'avec la composition du Parlement, et re-télécharger
 * 81 images à chaque déploiement serait du gaspillage.
 *
 * Il ne retélécharge que ce qui manque. `--force` refait tout, par exemple
 * après un changement de taille ou de qualité.
 *
 * Il n'échoue jamais en mode `--build` : sans réseau, ce qui est versionné
 * reste en place, et les élus non versionnés gardent l'URL du Parlement.
 */
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'

const RACINE = fileURLToPath(new URL('..', import.meta.url))
const DOSSIER = join(RACINE, 'static/eurodeputes')
const SOURCE = join(RACINE, 'src/lib/data/eurodeputes.json')
const MANIFESTE = join(RACINE, 'src/lib/data/photos-eurodeputes.json')

/**
 * 320 px : la pastille fait 42 px, 54 px à l'étape 2, soit 108 px sur un écran
 * à 2× et 162 px à 3×. 320 laisse de la marge sans alourdir le dépôt.
 */
const TAILLE = 320
const QUALITE = 78

const BUILD = process.argv.includes('--build')
const FORCE = process.argv.includes('--force')

/**
 * Nom de fichier : l'identifiant du Parlement, qui ne change pas, plutôt que le
 * nom de la personne, qui peut être corrigé ou se réécrire.
 * @param {string} id
 * @returns {string}
 */
export function nomFichier(id) {
	return `${String(id).replace(/[^0-9A-Za-z-]/g, '')}.webp`
}

/**
 * Les fichiers à garder dans static/eurodeputes, et ceux à supprimer.
 * @param {string[]} presents fichiers actuellement sur le disque
 * @param {string[]} attendus fichiers correspondant aux élus en place
 * @returns {string[]} les fichiers devenus inutiles
 */
export function aSupprimer(presents, attendus) {
	const garder = new Set(attendus)
	return presents.filter((f) => f.endsWith('.webp') && !garder.has(f))
}

/**
 * @param {string} url
 * @returns {Promise<Buffer>}
 */
async function telecharger(url) {
	const r = await fetch(url)
	if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
	return Buffer.from(await r.arrayBuffer())
}

async function main() {
	if (!existsSync(SOURCE)) {
		console.error('src/lib/data/eurodeputes.json manquant : lancez d’abord generate-eurodeputes.')
		if (!BUILD) process.exitCode = 1
		return
	}

	const elus = JSON.parse(await readFile(SOURCE, 'utf-8')).eurodeputes ?? []
	if (elus.length === 0) {
		console.error('Aucun eurodéputé dans les données : rien à faire, le versionné reste en place.')
		if (!BUILD) process.exitCode = 1
		return
	}

	await mkdir(DOSSIER, { recursive: true })
	/** @type {Record<string, string>} */
	const ancien = existsSync(MANIFESTE)
		? (JSON.parse(await readFile(MANIFESTE, 'utf-8')).photos ?? {})
		: {}

	/** @type {Record<string, string>} */
	const nouveau = {}
	let telecharges = 0
	let conserves = 0
	let echecs = 0

	for (const e of elus) {
		if (!e?.id || !e?.photo) continue
		const fichier = nomFichier(e.id)
		const chemin = join(DOSSIER, fichier)
		const dejaLa = existsSync(chemin) && ancien[e.id]

		if (dejaLa && !FORCE) {
			nouveau[e.id] = ancien[e.id]
			conserves++
			continue
		}

		try {
			const source = await telecharger(e.photo)
			await sharp(source)
				// `.rotate()` sans angle applique l'orientation EXIF.
				.rotate()
				// `position: 'top'` et non le centre : sur un portrait en hauteur,
				// le visage est en haut. C'est tout l'objet de ce script.
				.resize(TAILLE, TAILLE, { fit: 'cover', position: 'top' })
				.webp({ quality: QUALITE })
				.toFile(chemin)
			nouveau[e.id] = `/eurodeputes/${fichier}`
			telecharges++
			console.log(`  + ${e.nom} → /eurodeputes/${fichier}`)
		} catch (err) {
			// Un portrait manquant n'est pas bloquant : l'élu garde l'URL du
			// Parlement, et l'outil retombe sur ses initiales si elle échoue.
			echecs++
			console.warn(
				`  ! ${e.nom} : portrait non récupéré (${err instanceof Error ? err.message : String(err)})`
			)
			if (ancien[e.id] && existsSync(join(DOSSIER, nomFichier(e.id)))) nouveau[e.id] = ancien[e.id]
		}
	}

	// Les portraits des élus qui ne siègent plus n'ont plus de raison d'être.
	const attendus = Object.values(nouveau).map((p) => p.replace('/eurodeputes/', ''))
	for (const f of aSupprimer(await readdir(DOSSIER), attendus)) {
		await unlink(join(DOSSIER, f))
		console.log(`  - ${f} (élu·e plus en fonction)`)
	}

	await writeFile(
		MANIFESTE,
		JSON.stringify(
			{
				'_lisez-moi':
					'Portraits versionnés des eurodéputés, écrits par scripts/photos-eurodeputes.mjs. ' +
					'Clé : identifiant du Parlement européen. Ne pas modifier à la main.',
				photos: nouveau
			},
			null,
			'\t'
		) + '\n'
	)

	// Tout a échoué et rien n'était versionné : le site reste debout, mais la
	// mise à jour n'a rien produit. On le signale, sauf en mode build où ce
	// script ne doit jamais faire tomber un déploiement.
	if (telecharges === 0 && conserves === 0 && echecs > 0 && !BUILD) process.exitCode = 1

	console.log(
		`\n${Object.keys(nouveau).length} portrait(s) versionné(s) : ${telecharges} nouveau(x), ` +
			`${conserves} inchangé(s)` +
			(echecs ? `, ${echecs} en échec` : '') +
			'.' +
			(BUILD
				? ''
				: '\nPensez à versionner static/eurodeputes/ et src/lib/data/photos-eurodeputes.json.')
	)
}

// Exécuté en ligne de commande seulement : le fichier est aussi importé par
// les tests, qui ne doivent pas déclencher d'appel réseau.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	main().catch((e) => {
		console.error('Échec :', e.message)
		if (!BUILD) process.exitCode = 1
	})
}
