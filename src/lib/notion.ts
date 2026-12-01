import { env } from '$env/dynamic/private'
import equipeBrut from '$lib/data/equipe.json'
import evenementsBruts from '$lib/data/evenements.json'

const NOTION_API_VERSION = '2022-06-28'

interface NotionRichText {
	plain_text: string
}

interface NotionFile {
	type: 'file' | 'external'
	file?: { url: string; expiry_time?: string }
	external?: { url: string }
}

interface NotionProperty {
	type: string
	title?: NotionRichText[]
	rich_text?: NotionRichText[]
	url?: string
	number?: number
	checkbox?: boolean
	select?: { name: string }
	date?: { start: string; end?: string | null }
	files?: NotionFile[]
}

interface NotionPage {
	id: string
	properties: Record<string, NotionProperty>
}

interface NotionQueryResponse {
	results: NotionPage[]
	has_more: boolean
	next_cursor: string | null
}

// Types for our content
export interface Video {
	id: string
	title: string
	youtubeId: string
	order: number
	visible: boolean
}

export interface Article {
	id: string
	title: string
	slug: string
	description: string
	url: string
	type: 'Article' | 'Newsletter'
	order: number
	visible: boolean
	image?: string
	date?: string
}

function generateSlug(title: string): string {
	return title
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // Remove diacritics
		.replace(/[^a-z0-9\s-]/g, '') // Remove special chars
		.replace(/\s+/g, '-') // Spaces to hyphens
		.replace(/-+/g, '-') // Collapse multiple hyphens
		.replace(/^-|-$/g, '') // Trim hyphens
}

export interface Report {
	id: string
	title: string
	description: string
	url: string
	image: string
	order: number
	visible: boolean
}

export interface Banner {
	id: string
	message: string
	linkText: string
	linkUrl: string
	visible: boolean
}

export interface PressRelease {
	id: string
	title: string
	slug: string
	date: string
	url: string
	description: string
	order: number
	visible: boolean
}

export interface LocalPressRelease {
	id: string
	title: string
	slug: string
	date: string
	url: string
	description: string
	department: string
	order: number
	visible: boolean
}

export interface PressCoverage {
	id: string
	title: string
	source: string
	date: string
	url: string
	order: number
	visible: boolean
}

// Événements / actions des groupes locaux (manifestations, tractages…)
export interface LocalEvent {
	id: string
	title: string
	/** Date de l'action (YYYY-MM-DD). */
	date: string
	city: string
	/** Type d'action (Manifestation, Tractage, Conférence…). Facultatif. */
	type: string
	/** Lien d'inscription pour un événement à venir, ou article de presse pour une action passée. Facultatif. */
	url: string
	/** Heure (texte libre, ex. « 18h »). Affichée pour les actions à venir. */
	time: string
	/** Lieu précis (ex. « Turbine.Coop »). Affiché pour les actions à venir. */
	place: string
	description: string
	/** Une ou plusieurs photos (la colonne Notion « Image » accepte plusieurs fichiers). */
	images: string[]
	/** Case Notion « Exclure de l'espace presse » : cochée, les photos de
	 *  l'action restent sur le site mais ne sont pas proposées aux journalistes.
	 *  Prévu pour un portrait où une personne est nettement reconnaissable. */
	exclureDePresse: boolean
	/** Action « à la une » : affichée plus grande, avec galerie. */
	featured: boolean
	/** Nombre de bénévoles présents (facultatif, affiché si > 0). */
	volunteers: number
	visible: boolean
}

function isValidLocalEvent(e: LocalEvent): boolean {
	if (!e.title) {
		console.warn(`Invalid event: missing title`)
		return false
	}
	if (!e.date) {
		console.warn(`Invalid event: missing date for "${e.title}"`)
		return false
	}
	return true
}

// Helper to extract text from Notion rich_text or title
function getText(property: NotionProperty | undefined): string {
	if (!property) return ''
	if (property.title && property.title.length > 0) {
		return property.title.map((t) => t.plain_text).join('')
	}
	if (property.rich_text && property.rich_text.length > 0) {
		return property.rich_text.map((t) => t.plain_text).join('')
	}
	return ''
}

// Helper to extract URL
function getUrl(property: NotionProperty | undefined): string {
	if (!property) return ''
	return property.url || ''
}

// Helper to extract number
function getNumber(property: NotionProperty | undefined): number {
	if (!property) return 0
	return property.number ?? 0
}

// Helper to extract checkbox
/**
 * Retrouve une colonne Notion sans dépendre de son orthographe exacte :
 * accents, casse, apostrophes et ponctuation sont ignorés, et plusieurs
 * intitulés sont acceptés. Sans cela, une apostrophe droite tapée à la place
 * de l'apostrophe typographique suffisait à rendre la colonne invisible, en
 * silence, ce qui est le pire des comportements pour une case dont dépend la
 * diffusion d'une photo.
 */
function rapprocher(nom: string): string {
	return nom
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '')
}

function propriete(
	properties: Record<string, NotionProperty>,
	...intitules: string[]
): NotionProperty | undefined {
	const voulus = intitules.map(rapprocher)
	for (const [nom, valeur] of Object.entries(properties ?? {})) {
		if (voulus.includes(rapprocher(nom))) return valeur
	}
	return undefined
}

function getCheckbox(property: NotionProperty | undefined): boolean {
	if (!property) return false
	return property.checkbox ?? false
}

// Helper to extract select
function getSelect(property: NotionProperty | undefined): string {
	if (!property) return ''
	return property.select?.name || ''
}

// Helper to extract date
function getDate(property: NotionProperty | undefined): string {
	if (!property) return ''
	return property.date?.start || ''
}

// Helper to extract file URL from Notion files/attachments
function getFileUrl(property: NotionProperty | undefined): string {
	if (!property) return ''
	// Support both "files" type (attachments) and "url" type
	if (property.files && property.files.length > 0) {
		const file = property.files[0]
		if (file.type === 'file' && file.file?.url) return file.file.url
		if (file.type === 'external' && file.external?.url) return file.external.url
	}
	return property.url || ''
}

// Helper to extract ALL file URLs (Notion "files" property with several files)
function getFileUrls(property: NotionProperty | undefined): string[] {
	if (!property?.files) return []
	return property.files
		.map((f) => (f.type === 'file' ? (f.file?.url ?? '') : (f.external?.url ?? '')))
		.filter((u) => u !== '')
}

// Validation helpers
function isValidVideo(video: Video): boolean {
	// YouTube ID must be present and look valid (11 characters)
	if (!video.youtubeId || video.youtubeId.length < 5) {
		console.warn(`Invalid video: missing or invalid YouTube ID for "${video.title}"`)
		return false
	}
	if (!video.title) {
		console.warn(`Invalid video: missing title for YouTube ID "${video.youtubeId}"`)
		return false
	}
	return true
}

function isValidArticle(article: Article): boolean {
	if (!article.title) {
		console.warn(`Invalid article: missing title`)
		return false
	}
	if (!article.url) {
		console.warn(`Invalid article: missing URL for "${article.title}"`)
		return false
	}
	return true
}

function isValidReport(report: Report): boolean {
	if (!report.title) {
		console.warn(`Invalid report: missing title`)
		return false
	}
	if (!report.url) {
		console.warn(`Invalid report: missing URL for "${report.title}"`)
		return false
	}
	return true
}

function isValidBanner(banner: Banner): boolean {
	if (!banner.message) {
		console.warn(`Invalid banner: missing message`)
		return false
	}
	// Un libellé sans URL (ou l’inverse) est une bannière à moitié remplie :
	// le bouton disparaît silencieusement côté site. On le signale.
	if (banner.linkText && !banner.linkUrl) {
		console.warn(
			`Bannière « ${banner.message} » : texte de lien sans URL, le bouton ne s’affichera pas.`
		)
	}
	if (banner.linkUrl && !banner.linkText) {
		console.warn(`Bannière « ${banner.message} » : URL sans texte de lien.`)
	}
	return true
}

function isValidPressRelease(pr: PressRelease): boolean {
	if (!pr.title) {
		console.warn(`Invalid press release: missing title`)
		return false
	}
	if (!pr.url) {
		console.warn(`Invalid press release: missing URL for "${pr.title}"`)
		return false
	}
	return true
}

function isValidLocalPressRelease(pr: LocalPressRelease): boolean {
	if (!pr.title) {
		console.warn(`Invalid local press release: missing title`)
		return false
	}
	if (!pr.url) {
		console.warn(`Invalid local press release: missing URL for "${pr.title}"`)
		return false
	}
	if (!pr.department) {
		console.warn(`Invalid local press release: missing department for "${pr.title}"`)
		return false
	}
	return true
}

function isValidPressCoverage(pc: PressCoverage): boolean {
	if (!pc.title) {
		console.warn(`Invalid press coverage: missing title`)
		return false
	}
	if (!pc.url) {
		console.warn(`Invalid press coverage: missing URL for "${pc.title}"`)
		return false
	}
	if (!pc.source) {
		console.warn(`Invalid press coverage: missing source for "${pc.title}"`)
		return false
	}
	return true
}

async function queryDatabase<T>(
	databaseId: string,
	mapper: (page: NotionPage) => T,
	options?: { sortBy?: string; sortDirection?: 'ascending' | 'descending' }
): Promise<T[]> {
	const apiKey = env.NOTION_API_KEY
	if (!apiKey || !databaseId) {
		console.warn('Notion API key or database ID not configured')
		return []
	}

	try {
		const body: { sorts?: { property: string; direction: string }[] } = {}
		if (options?.sortBy) {
			body.sorts = [{ property: options.sortBy, direction: options.sortDirection ?? 'ascending' }]
		}

		const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}/query`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Notion-Version': NOTION_API_VERSION,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(body)
		})

		if (!response.ok) {
			const errorText = await response.text()
			console.error(`Notion API error: ${response.status} - ${errorText}`)
			return []
		}

		const data = (await response.json()) as NotionQueryResponse
		return data.results.map(mapper).filter((item) => item !== null)
	} catch (error) {
		console.error('Failed to fetch from Notion:', error)
		return []
	}
}

export async function getVideos(): Promise<Video[]> {
	const databaseId = env.NOTION_VIDEOS_DATABASE_ID
	if (!databaseId) return []

	const videos = await queryDatabase<Video | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const video: Video = {
				id: page.id,
				title: getText(page.properties.Titre),
				youtubeId: getText(page.properties['YouTube ID']),
				order: getNumber(page.properties.Ordre),
				visible
			}

			// Validate before returning
			return isValidVideo(video) ? video : null
		},
		{ sortBy: 'Ordre' }
	)

	return videos.filter((v): v is Video => v !== null)
}

export async function getArticles(): Promise<Article[]> {
	const databaseId = env.NOTION_ARTICLES_DATABASE_ID
	if (!databaseId) return []

	const articles = await queryDatabase<Article | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const typeValue = getSelect(page.properties.Type)

			const title = getText(page.properties.Titre)
			const article: Article = {
				id: page.id,
				title,
				slug: generateSlug(title),
				description: getText(page.properties.Description),
				url: getUrl(page.properties.URL),
				type: typeValue === 'Newsletter' ? 'Newsletter' : 'Article',
				order: getNumber(page.properties.Ordre),
				visible,
				image: getFileUrl(page.properties.Image) || undefined,
				date: getDate(page.properties['Date de publication']) || undefined
			}

			// Validate before returning
			return isValidArticle(article) ? article : null
		},
		{ sortBy: 'Date de publication', sortDirection: 'descending' }
	)

	return articles.filter((a): a is Article => a !== null)
}

export async function getNewsletters(): Promise<Article[]> {
	const articles = await getArticles()
	return articles.filter((a) => a.type === 'Newsletter')
}

export async function getNewsletterBySlug(slug: string): Promise<Article | null> {
	const newsletters = await getNewsletters()
	return newsletters.find((n) => n.slug === slug) ?? null
}

/**
 * Fetches newsletter HTML content from a CiviCRM mailing URL and extracts the body.
 * Returns cleaned HTML string, or null if fetch fails.
 */
export async function fetchNewsletterContent(url: string): Promise<string | null> {
	try {
		const response = await fetch(url, {
			headers: {
				'User-Agent':
					'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
				Accept: 'text/html,application/xhtml+xml'
			}
		})

		if (!response.ok) {
			console.error(`[Newsletter] HTTP ${response.status} for ${url}`)
			return null
		}

		const html = await response.text()

		const content = extractMailingContent(html)

		// Check if extracted content has meaningful text (strip tags and check length)
		const textOnly = content.replace(/<[^>]*>/g, '').trim()

		if (textOnly.length < 100) {
			console.warn(
				`[Newsletter] Content too short (${textOnly.length} chars text), raw HTML preview:`
			)
			console.warn(html.substring(0, 2000))
			console.warn('--- end preview ---')
		}

		return content
	} catch (error) {
		console.error('[Newsletter] Failed to fetch content:', error)
		return null
	}
}

/**
 * Extracts the newsletter body from a CiviCRM mailing view HTML page.
 * Tries multiple strategies to find the content.
 */
function extractMailingContent(html: string): string {
	// Strategy 1: Look for CiviCRM mailing body wrapper
	const bodyPatterns = [
		// CiviCRM mailing body container
		/<div[^>]*class="[^"]*crm-mailing-body[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<div[^>]*class="[^"]*crm-mailing-footer|$)/i,
		// The actual email content is often in a centered table
		/(<table[^>]*width="[56]\d{2}"[^>]*>[\s\S]*?<\/table>)\s*(?:<\/(?:div|td|body)>)/i,
		// CiviCRM view-content wrapper
		/<div[^>]*class="[^"]*view-content[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i,
		// Generic content wrapper in CiviCRM pages
		/<div[^>]*id="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?:<\/div>|<div[^>]*id="footer)/i
	]

	for (const pattern of bodyPatterns) {
		const match = html.match(pattern)
		if (match?.[1]) {
			const cleaned = cleanContent(match[1])
			const textOnly = cleaned.replace(/<[^>]*>/g, '').trim()
			if (textOnly.length > 100) {
				return cleaned
			}
		}
	}

	// Strategy 2: Extract full <body> content and clean it
	const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)
	if (bodyMatch?.[1]) {
		return cleanContent(bodyMatch[1])
	}

	// Strategy 3: If no body tag, the response might already be the content
	if (html.length > 200 && !html.includes('<!DOCTYPE')) {
		return cleanContent(html)
	}

	console.warn(`[Newsletter] No extraction strategy matched`)
	return html
}

/**
 * Cleans extracted HTML content by removing CiviCRM chrome,
 * scripts, and fixing relative URLs.
 * IMPORTANT: Inline styles are preserved to maintain email layout integrity.
 */
function cleanContent(html: string): string {
	let cleaned = html

	// Remove script tags
	cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')

	// Remove style tags (global CSS, not inline styles)
	cleaned = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')

	// Remove HTML comments
	cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '')

	// Remove head tag content if present
	cleaned = cleaned.replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')

	// Remove link, meta tags
	cleaned = cleaned.replace(/<(?:link|meta)[^>]*\/?>/gi, '')

	// Remove CiviCRM navigation/chrome elements
	cleaned = cleaned.replace(/<div[^>]*id="[^"]*crm-navigation[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
	cleaned = cleaned.replace(/<div[^>]*class="[^"]*crm-breadcrumb[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')

	// Remove unsubscribe/opt-out links section
	cleaned = cleaned.replace(/<[^>]*class="[^"]*opt-out[^"]*"[^>]*>[\s\S]*?<\/[^>]+>/gi, '')

	// Remove CiviCRM form elements
	cleaned = cleaned.replace(/<form[^>]*>[\s\S]*?<\/form>/gi, '')

	// Remove hidden elements
	cleaned = cleaned.replace(
		/<[^>]*style="[^"]*display\s*:\s*none[^"]*"[^>]*>[\s\S]*?<\/[^>]+>/gi,
		''
	)

	// --- Remove CiviCRM mailing footer ---
	// Strategy: find the LAST occurrence of known footer markers and cut there.
	// Use indexOf on the plain text to find positions, then cut the HTML.
	const footerCandidates = [
		{ text: 'Gérer mes préférences', minPosition: 0.5 },
		{ text: 'G\u00e9rer mes pr\u00e9f\u00e9rences', minPosition: 0.5 },
		{ text: '32 boulevard de Strasbourg', minPosition: 0.5 },
		{ text: 'Pause IA · 32', minPosition: 0.5 }
	]

	// Find the earliest footer marker that appears after minPosition
	let footerCutIndex = -1
	for (const candidate of footerCandidates) {
		const minIdx = Math.floor(cleaned.length * candidate.minPosition)
		const idx = cleaned.indexOf(candidate.text, minIdx)
		if (idx > 0 && (footerCutIndex === -1 || idx < footerCutIndex)) {
			footerCutIndex = idx
		}
	}

	if (footerCutIndex > 0) {
		// Walk back to find a clean cut point (opening tag boundary)
		const before = cleaned.substring(0, footerCutIndex)
		// Look for "Soutenir Pause IA" section that typically precedes the footer
		const soutenirIdx = before.lastIndexOf('Soutenir Pause IA')
		// Only use this cut point if it’s reasonably close to the footer (within 2000 chars)
		if (soutenirIdx > 0 && footerCutIndex - soutenirIdx < 2000) {
			cleaned = cleaned.substring(0, soutenirIdx)
		} else {
			cleaned = before
		}
	}

	// Remove specific standalone links (unsubscribe, view in browser) without truncating
	cleaned = cleaned.replace(
		/<a[^>]*>[^<]{0,100}(?:voir[^<]{0,30}navigateur|view[^<]{0,30}browser|lire[^<]{0,30}navigateur)[^<]{0,50}<\/a>/gi,
		''
	)
	cleaned = cleaned.replace(
		/<a[^>]*>[^<]{0,100}(?:d[eé]sinscri|unsubscribe|opt.?out)[^<]{0,50}<\/a>/gi,
		''
	)

	// Fix relative URLs to CiviCRM
	cleaned = cleaned.replace(
		/(?:src|href)="(?!http|mailto|#|data:)([^"]*)"/gi,
		(_match, path: string) => {
			const attr = _match.startsWith('src') ? 'src' : 'href'
			return `${attr}="https://civicrm.pauseia.fr/${path.replace(/^\//, '')}"`
		}
	)

	// --- Minimal spacing cleanup ---
	// Only remove completely empty table rows
	cleaned = cleaned.replace(/<tr[^>]*>\s*<\/tr>/gi, '')

	// Remove chains of 4+ consecutive br tags
	cleaned = cleaned.replace(/(<br\s*\/?\s*>\s*){4,}/gi, '<br><br>')

	return cleaned.trim()
}

export async function getReports(): Promise<Report[]> {
	const databaseId = env.NOTION_REPORTS_DATABASE_ID
	if (!databaseId) return []

	const reports = await queryDatabase<Report | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const report: Report = {
				id: page.id,
				title: getText(page.properties.Titre),
				description: getText(page.properties.Description),
				url: getUrl(page.properties.URL),
				image: getUrl(page.properties.Image),
				order: getNumber(page.properties.Ordre),
				visible
			}

			// Validate before returning
			return isValidReport(report) ? report : null
		},
		{ sortBy: 'Ordre' }
	)

	return reports.filter((r): r is Report => r !== null)
}

export async function getBanner(): Promise<Banner | null> {
	const databaseId = env.NOTION_BANNER_DATABASE_ID
	if (!databaseId) return null

	const banners = await queryDatabase<Banner | null>(databaseId, (page) => {
		const visible = getCheckbox(page.properties.Visible)
		if (!visible) return null

		const banner: Banner = {
			id: page.id,
			message: getText(page.properties.Message),
			linkText: getText(page.properties['Texte du lien']),
			linkUrl: getUrl(page.properties['URL du lien']),
			visible
		}

		// Validate before returning
		return isValidBanner(banner) ? banner : null
	})

	// Return the first visible banner
	return banners.find((b): b is Banner => b !== null) ?? null
}

export async function getPressReleases(): Promise<PressRelease[]> {
	const databaseId = env.NOTION_PRESS_DATABASE_ID
	if (!databaseId) return []

	const pressReleases = await queryDatabase<PressRelease | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const title = getText(page.properties.Titre)
			const pr: PressRelease = {
				id: page.id,
				title,
				slug: generateSlug(title),
				date: getDate(page.properties.Date),
				url: getUrl(page.properties.URL),
				description: getText(page.properties.Description),
				order: getNumber(page.properties.Ordre),
				visible
			}

			return isValidPressRelease(pr) ? pr : null
		},
		{ sortBy: 'Date', sortDirection: 'descending' }
	)

	return pressReleases.filter((pr): pr is PressRelease => pr !== null)
}

export async function getPressReleaseBySlug(slug: string): Promise<PressRelease | null> {
	const releases = await getPressReleases()
	return releases.find((pr) => pr.slug === slug) ?? null
}

export async function getLocalPressReleases(): Promise<LocalPressRelease[]> {
	const databaseId = env.NOTION_LOCAL_PRESS_DATABASE_ID
	if (!databaseId) return []

	const pressReleases = await queryDatabase<LocalPressRelease | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const title = getText(page.properties.Titre)
			const pr: LocalPressRelease = {
				id: page.id,
				title,
				slug: generateSlug(title),
				date: getDate(page.properties.Date),
				url: getUrl(page.properties.URL),
				description: getText(page.properties.Description),
				department: getText(page.properties['Département']),
				order: getNumber(page.properties.Ordre),
				visible
			}

			return isValidLocalPressRelease(pr) ? pr : null
		},
		{ sortBy: 'Date', sortDirection: 'descending' }
	)

	return pressReleases.filter((pr): pr is LocalPressRelease => pr !== null)
}

export async function getLocalPressReleaseBySlug(slug: string): Promise<LocalPressRelease | null> {
	const releases = await getLocalPressReleases()
	return releases.find((pr) => pr.slug === slug) ?? null
}

/**
 * Fetches press release HTML content from a CiviCRM URL and extracts the body.
 * Reuses the same extraction logic as newsletters since both use CiviCRM mailings.
 * Returns null for PDF URLs (which should be handled differently).
 */
export async function fetchPressReleaseContent(url: string): Promise<string | null> {
	// PDF URLs should not be fetched as HTML
	if (url.toLowerCase().endsWith('.pdf')) {
		return null
	}
	return fetchNewsletterContent(url)
}

export async function getPressCoverage(): Promise<PressCoverage[]> {
	const databaseId = env.NOTION_PRESS_COVERAGE_DATABASE_ID
	if (!databaseId) return []

	const items = await queryDatabase<PressCoverage | null>(
		databaseId,
		(page) => {
			const visible = getCheckbox(page.properties.Visible)
			if (!visible) return null

			const pc: PressCoverage = {
				id: page.id,
				title: getText(page.properties.Titre),
				source: getText(page.properties.Source),
				date: getDate(page.properties.Date),
				url: getUrl(page.properties.URL),
				order: getNumber(page.properties.Ordre),
				visible
			}

			return isValidPressCoverage(pc) ? pc : null
		},
		{ sortBy: 'Date', sortDirection: 'descending' }
	)

	return items.filter((pc): pc is PressCoverage => pc !== null)
}

interface ActionVersionnee {
	id: string
	title: string
	date: string
	city: string
	type: string
	url: string
	time: string
	place: string
	description: string
	images: string[]
	cles: string[]
	featured: boolean
	volunteers: number
	exclureDePresse?: boolean
}

/** Instantané des actions versionné dans le dépôt, produit par
    scripts/photos-evenements.mjs (lancé à chaque `pnpm build`). Même rôle que
    l'instantané de l'équipe : fournir les photos compressées, et tenir lieu de
    repli quand Notion ne répond pas. Vide tant que le script n'a pas tourné. */
const actionsVersionnees: ActionVersionnee[] = evenementsBruts.evenements

function actionsDeSecours(): LocalEvent[] {
	return actionsVersionnees
		.map((a) => ({
			id: a.id,
			title: a.title,
			date: a.date,
			city: a.city,
			type: a.type,
			url: a.url,
			time: a.time,
			place: a.place,
			description: a.description,
			images: a.images,
			// Repli prudent : un instantané antérieur à la colonne ne dit rien de
			// l'exclusion. Une photo absente à tort de l'espace presse ne coûte
			// rien ; une photo présente à tort ne se rattrape pas.
			exclureDePresse: a.exclureDePresse ?? true,
			featured: a.featured,
			volunteers: a.volunteers,
			visible: true
		}))
		.sort((a, b) => a.date.localeCompare(b.date))
}

export async function getLocalEvents(): Promise<LocalEvent[]> {
	const databaseId = env.NOTION_EVENTS_DATABASE_ID
	if (!databaseId) return actionsDeSecours()

	const photos = new Map(actionsVersionnees.map((a) => [a.id, a.images]))
	let events: (LocalEvent | null)[]
	try {
		events = await queryDatabase<LocalEvent | null>(
			databaseId,
			(page) => {
				const visible = getCheckbox(page.properties.Visible)
				if (!visible) return null

				const event: LocalEvent = {
					id: page.id,
					title: getText(page.properties.Titre),
					date: getDate(page.properties.Date),
					city: getText(page.properties.Ville),
					type: getSelect(page.properties.Type),
					url: getUrl(page.properties.URL),
					time: getText(page.properties.Heure),
					place: getText(page.properties.Lieu),
					description: getText(page.properties.Description),
					// Les photos versionnées l'emportent sur les URL Notion, qui sont
					// des adresses S3 SIGNÉES expirant au bout d'une heure : passées
					// au CDN d'images, elles s'affichent tant qu'une variante est en
					// cache, puis échouent, et le repli `data-raw` de la page pointe
					// sur la même URL morte. Une action ajoutée depuis le dernier
					// build n'est pas encore versionnée : on sert alors l'URL Notion,
					// valable jusqu'au déploiement suivant.
					images: photos.get(page.id) ?? getFileUrls(page.properties.Image),
					// Colonne absente de Notion : getCheckbox renvoie false, donc les
					// photos restent disponibles. C'est le comportement d'avant,
					// ajouter la colonne ne change rien tant que rien n'est coché.
					exclureDePresse: getCheckbox(
						propriete(
							page.properties,
							'Exclure de l’espace presse',
							'Exclure de l’espace presse ',
							'Hors presse',
							'Exclure presse'
						)
					),
					featured: getCheckbox(page.properties['À la une']),
					volunteers: getNumber(page.properties['Bénévoles']),
					visible
				}

				return isValidLocalEvent(event) ? event : null
			},
			{ sortBy: 'Date', sortDirection: 'ascending' }
		)
	} catch (e) {
		// Notion injoignable : mieux vaut les actions du dernier passage du
		// script qu'une page vide.
		console.warn('Notion injoignable, repli sur l’instantané des actions :', e)
		return actionsDeSecours()
	}

	const trouves = events.filter((e): e is LocalEvent => e !== null)
	return trouves.length > 0 ? trouves : actionsDeSecours()
}

// Team members
/** Instantané de l'équipe versionné dans le dépôt, produit par
    scripts/photos-equipe.mjs (lancé à chaque `pnpm build`). Il sert à deux
    choses : fournir les photos compressées, et tenir lieu de repli quand Notion
    ne répond pas — sans quoi « Qui sommes-nous » serait entièrement vide.
    Vide tant que le script n'a pas tourné. */
const equipeVersionnee: TeamMemberVersionne[] = equipeBrut.membres

export type TeamCategory = 'Direction' | 'Conseil scientifique' | 'Membre'

const TEAM_CATEGORIES: TeamCategory[] = ['Direction', 'Conseil scientifique', 'Membre']

/** La catégorie vient d'une liste déroulante Notion : on la valide au lieu de la présumer. */
function toTeamCategory(value: string): TeamCategory {
	return TEAM_CATEGORIES.includes(value as TeamCategory) ? (value as TeamCategory) : 'Membre'
}

export interface TeamMember {
	id: string
	name: string
	role: string
	profession: string
	category: TeamCategory
	image: string
	order: number
	visible: boolean
}

function isValidTeamMember(member: TeamMember): boolean {
	if (!member.name) {
		console.warn(`Invalid team member: missing name`)
		return false
	}
	return true
}

interface TeamMemberVersionne {
	id: string
	name: string
	role: string
	profession: string
	category: string
	image: string
	order: number
}

/** L'instantané est du JSON : sa catégorie est validée comme celle de Notion. */
function equipeDeSecours(): TeamMember[] {
	return equipeVersionnee
		.map((m) => ({ ...m, category: toTeamCategory(m.category), visible: true }))
		.sort((a, b) => a.order - b.order)
}

export async function getTeamMembers(): Promise<TeamMember[]> {
	const databaseId = env.NOTION_TEAM_DATABASE_ID
	if (!databaseId) return equipeDeSecours()

	const photos = new Map(equipeVersionnee.map((m) => [m.id, m.image]))
	let members: (TeamMember | null)[]
	try {
		members = await queryDatabase<TeamMember | null>(
			databaseId,
			(page) => {
				const visible = getCheckbox(page.properties.Visible)
				if (!visible) return null

				const categoryValue = getSelect(page.properties['Catégorie'])

				const member: TeamMember = {
					id: page.id,
					name: getText(page.properties.Nom),
					role: getText(page.properties['Rôle']),
					profession: getText(page.properties.Profession),
					category: toTeamCategory(categoryValue),
					// La photo versionnée l'emporte sur l’URL Notion. Celle-ci est une
					// adresse S3 SIGNÉE qui expire au bout d’une heure : servie telle
					// quelle, elle casse dès que la page est mise en cache, et pèse le
					// poids du fichier d'origine. scripts/photos-equipe.mjs télécharge,
					// compresse et versionne ; on retombe sur Notion si la photo n'a
					// pas encore été passée par le script.
					image: photos.get(page.id) || getFileUrl(page.properties.Photo),
					order: getNumber(page.properties.Ordre),
					visible
				}

				return isValidTeamMember(member) ? member : null
			},
			{ sortBy: 'Ordre' }
		)
	} catch (e) {
		// Notion injoignable pendant un build : mieux vaut l'équipe du dernier
		// passage du script qu'une page vide.
		console.warn('Notion injoignable, repli sur l’instantané versionné :', e)
		return equipeDeSecours()
	}

	const trouves = members.filter((m): m is TeamMember => m !== null)
	// Une base qui ne renvoie personne est anormale, et donnerait une page vide.
	return trouves.length > 0 ? trouves : equipeDeSecours()
}
