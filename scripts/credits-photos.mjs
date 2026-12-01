// Inscrit le crédit dans les photos d'action : qui les a prises, à quelles
// conditions les reprendre, et où retrouver les règles.
//
// Pourquoi plutôt qu'un filigrane visible : une rédaction qui reçoit une image
// marquée la recadre pour enlever la marque, ou l'écarte, parce qu'une photo
// tatouée ressemble à de la communication. Le crédit en métadonnées ne se voit
// pas, ne décourage personne, et les outils de rédaction (Photoshop, les
// systèmes éditoriaux, les banques d'images) le lisent et le reportent
// automatiquement dans la légende. C'est ce que font les agences.
//
// Ce qui est écrit : un bloc XMP, le format que lisent ces outils, avec
// l'auteur, le crédit, les conditions d'usage et l'adresse de la page qui les
// détaille. Lancé par `pnpm build`, après photos-evenements.mjs.
//
// Une photo n'est traitée qu'une fois : réencoder du WebP à chaque
// déploiement finirait par l'abîmer, donc celles qui portent déjà un bloc XMP
// sont laissées telles quelles.
import { readdir, rename } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import instantane from '../src/lib/data/evenements.json' with { type: 'json' }

const DOSSIER = 'static/evenements'
const QUALITE = 72 // même qualité que photos-evenements.mjs, pour ne pas dégrader au passage
const AUTEUR = 'Pause IA'
const CONDITIONS =
	'Usage éditorial avec la mention « Photo : Pause IA ». Pas de reprise commerciale ni publicitaire.'
const PAGE = 'https://pauseia.fr/fr/presse/ressources'
const buildMode = process.argv.includes('--build')

// Légende par fichier : le titre de l'action, sa ville et sa date, pour que la
// photo arrive dans la rédaction avec de quoi écrire sa légende.
const legendes = new Map()
for (const action of instantane.evenements ?? []) {
	for (const image of action.images ?? []) {
		legendes.set(
			image.replace(/^\/evenements\//, ''),
			[action.title, action.city, action.date].filter(Boolean).join(', ')
		)
	}
}

const echapper = (texte) =>
	String(texte)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')

function blocXmp(legende) {
	const description = legende
		? `\n    <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${echapper(legende)}</rdf:li></rdf:Alt></dc:description>`
		: ''
	return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
    xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">
    <dc:creator><rdf:Seq><rdf:li>${AUTEUR}</rdf:li></rdf:Seq></dc:creator>
    <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${AUTEUR}</rdf:li></rdf:Alt></dc:rights>${description}
    <photoshop:Credit>${AUTEUR}</photoshop:Credit>
    <photoshop:Source>${AUTEUR}</photoshop:Source>
    <xmpRights:Marked>True</xmpRights:Marked>
    <xmpRights:WebStatement>${PAGE}</xmpRights:WebStatement>
    <xmpRights:UsageTerms><rdf:Alt><rdf:li xml:lang="x-default">${echapper(CONDITIONS)}</rdf:li></rdf:Alt></xmpRights:UsageTerms>
  </rdf:Description>
 </rdf:RDF>
</x:xpacket>`.replace('</x:xpacket>', '</x:xmpmeta>\n<?xpacket end="w"?>')
}

async function main() {
	let fichiers = []
	try {
		fichiers = (await readdir(DOSSIER)).filter((f) => /\.webp$/i.test(f))
	} catch {
		console.log('Aucune photo d’action versionnée : rien à créditer.')
		return
	}
	if (fichiers.length === 0) {
		console.log('Aucune photo d’action versionnée : rien à créditer.')
		return
	}

	let faits = 0
	let sautes = 0
	for (const fichier of fichiers) {
		const chemin = join(DOSSIER, fichier)
		try {
			if ((await sharp(chemin).metadata()).xmp) {
				sautes++
				continue
			}
			// Écriture dans un fichier temporaire : sharp ne sait pas lire et
			// écrire le même fichier dans la même passe.
			const temporaire = `${chemin}.tmp.webp`
			await sharp(chemin)
				.withXmp(blocXmp(legendes.get(fichier)))
				.webp({ quality: QUALITE })
				.toFile(temporaire)
			await rename(temporaire, chemin)
			faits++
		} catch (e) {
			console.warn(`Photo sans crédit (${fichier}) :`, e.message)
		}
	}
	console.log(`Crédits photo : ${faits} écrit(s), ${sautes} déjà en place.`)
}

main().catch((e) => {
	// En mode build, une panne ici ne doit pas empêcher le déploiement : les
	// photos partent alors sans métadonnées, ce qui ne casse rien.
	console.warn('Écriture des crédits interrompue :', e.message)
	if (!buildMode) process.exitCode = 1
})
