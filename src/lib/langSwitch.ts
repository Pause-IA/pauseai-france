// Lien « changer de langue » : même page dans l'autre langue. Partagé par le
// menu et le pied de page.

export function switchLangHref(pathname: string, current: 'fr' | 'en', other: 'fr' | 'en') {
	return pathname.replace(`/${current}`, `/${other}`) || `/${other}`
}
