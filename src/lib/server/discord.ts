import { env as privateEnv } from '$env/dynamic/private'

// Bot Discord du formulaire d'arrivée (/api/rejoindre, étape 3) : vérifie que
// le pseudo est membre du serveur Pause IA, puis envoie un message privé.
// Variables : DISCORD_BOT_TOKEN, DISCORD_GUILD_ID. Le bot a besoin de
// l'intent privilégié « Server Members Intent » pour la recherche de membres.
// Les journaux ne contiennent aucune donnée personnelle.

const API = 'https://discord.com/api/v10/'

/** `indisponible` : bot non configuré ou Discord injoignable (on ne bloque pas la personne). */
export type Recherche =
	{ statut: 'trouve'; id: string } | { statut: 'introuvable' | 'indisponible' }

export const MESSAGE_BIENVENUE = [
	'Bonjour, et bienvenue sur le serveur Discord de Pause IA.',
	'Nous avons bien reçu votre inscription. Pour faire connaissance, présentez-vous dans le salon #présentations : quelques mots sur vous et sur ce qui vous amène suffisent.',
	'À bientôt,',
	'L’équipe Pause IA'
].join('\n\n')

async function discord(chemin: string, method = 'GET', body?: unknown): Promise<unknown> {
	const res = await fetch(API + chemin, {
		method,
		headers: {
			Authorization: `Bot ${privateEnv.DISCORD_BOT_TOKEN ?? ''}`,
			'Content-Type': 'application/json'
		},
		body: body === undefined ? undefined : JSON.stringify(body),
		signal: AbortSignal.timeout(8000)
	})
	if (!res.ok) throw new Error(`Discord a répondu ${res.status.toString()}`)
	return res.json()
}

const norm = (s: unknown) => (typeof s === 'string' ? s.trim().toLowerCase() : '')

/**
 * Cherche le membre par nom d'utilisateur, nom affiché ou surnom, sans tenir
 * compte de la casse. La recherche Discord est par préfixe : on exige ensuite
 * l'égalité exacte, pour ne pas valider « camille_martin » quand on tape « camille_m ».
 */
export async function chercherMembre(pseudo: string): Promise<Recherche> {
	const guild = privateEnv.DISCORD_GUILD_ID
	if (!privateEnv.DISCORD_BOT_TOKEN || !guild) {
		console.warn('[discord] DISCORD_BOT_TOKEN ou DISCORD_GUILD_ID manquant : pseudo non vérifié')
		return { statut: 'indisponible' }
	}
	const cible = norm(pseudo)
	try {
		const membres = (await discord(
			`guilds/${encodeURIComponent(guild)}/members/search?query=${encodeURIComponent(pseudo)}&limit=10`
		)) as {
			user?: { id?: string; username?: string; global_name?: string | null }
			nick?: string | null
		}[]
		const m = membres.find((x) =>
			[x.user?.username, x.user?.global_name, x.nick].some((n) => norm(n) === cible)
		)
		return m?.user?.id ? { statut: 'trouve', id: m.user.id } : { statut: 'introuvable' }
	} catch (e) {
		console.warn(
			'[discord] recherche impossible, pseudo non vérifié :',
			e instanceof Error ? e.message : e
		)
		return { statut: 'indisponible' }
	}
}

/** Message privé de bienvenue. Lève une erreur si Discord le refuse (messages privés fermés…). */
export async function envoyerBienvenue(id: string): Promise<void> {
	const canal = (await discord('users/@me/channels', 'POST', { recipient_id: id })) as {
		id: string
	}
	await discord(`channels/${encodeURIComponent(canal.id)}/messages`, 'POST', {
		content: MESSAGE_BIENVENUE,
		allowed_mentions: { parse: [] }
	})
}
