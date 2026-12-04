import type { LocalEvent } from '$lib/notion'

export interface ActionPresse {
	id: string
	title: string
	city: string
	date: string
	images: string[]
}

/**
 * Les actions dont les photos sont proposées aux journalistes, les plus
 * récentes d'abord.
 *
 * Deux règles, et une seule source : la table Notion des actions locales. Une
 * action sans photo n'a rien à montrer, et une action dont la case « Exclure
 * de l'espace presse » est cochée reste sur la page des groupes locaux mais
 * n'est pas proposée à la reprise. C'est la soupape pour une photo où une
 * personne est nettement reconnaissable.
 *
 * Fonction à part, et non un filtre dans le chargeur de page : c'est la seule
 * règle du site qui décide ce qui sort de chez nous, elle mérite d'être lisible
 * et testée.
 */
export function actionsPourLaPresse(events: LocalEvent[]): ActionPresse[] {
	return events
		.filter((e) => e.images?.length && !e.exclureDePresse)
		.sort((a, b) => b.date.localeCompare(a.date))
		.map((e) => ({ id: e.id, title: e.title, city: e.city, date: e.date, images: e.images }))
}
