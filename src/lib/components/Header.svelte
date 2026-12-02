<script lang="ts">
	import { getFeaturedCampaign } from '$lib/campaigns'
	import NavDropdown from '$components/NavDropdown.svelte'
	import Logo from '$components/Logo.svelte'
	import { page } from '$app/stores'
	import Banner from '$components/Banner.svelte'
	import { bannerStore } from '$lib/stores/banner'
	import { theme } from '$lib/stores/theme'
	import { getT } from '$lib/i18n'
	import { switchLangHref as switchLangHrefFor } from '$lib/langSwitch'
	import type { Lang } from '$lib/i18n'

	import { onMount } from 'svelte'
	import { fade } from 'svelte/transition'

	export let lang: Lang = 'fr'

	$: t = getT(lang)
	$: prefix = lang === 'fr' ? '/fr' : '/en'
	$: onHomepage =
		$page.url.pathname == '/' ||
		$page.url.pathname == `/${lang}` ||
		$page.url.pathname == `/${lang}/`
	let bannerDismissed = false

	let open = false
	let scrolled = false
	let mounted = false

	// Portal action: move the node to document.body so it escapes the sticky
	// header's containing block. position:fixed inside position:sticky is
	// contained by the sticky ancestor in modern browsers, which breaks the
	// sidebar layout (it renders inside the nav bar instead of full-screen).
	function portal(node: HTMLElement): { destroy: () => void } {
		document.body.appendChild(node)
		return {
			destroy() {
				node.parentNode?.removeChild(node)
			}
		}
	}

	onMount(() => {
		mounted = true
		// Hysteresis: activate at 90px, deactivate only at 5px (near top).
		// The gap (85px) exceeds the total header height change (~53px) so the
		// scroll-anchoring feedback loop can never close.
		// RAF batching ensures multiple scroll events per frame don't cause
		// rapid toggling of the `scrolled` class mid-transition.
		let rafId: ReturnType<typeof requestAnimationFrame> | null = null
		const handleScroll = () => {
			if (rafId !== null) return
			rafId = requestAnimationFrame(() => {
				rafId = null
				if (!scrolled && window.scrollY > 90) {
					scrolled = true
				} else if (scrolled && window.scrollY < 5) {
					scrolled = false
				}
			})
		}
		window.addEventListener('scroll', handleScroll, { passive: true })
		return () => {
			window.removeEventListener('scroll', handleScroll)
			if (rafId !== null) cancelAnimationFrame(rafId)
		}
	})

	function closeMenu() {
		open = false
	}

	interface NavItem {
		href: string
		label: string
		external?: boolean
		muted?: boolean
	}
	interface NavGroup {
		id: string
		label: string
		items: NavItem[]
	}
	let navGroups: NavGroup[]
	$: navGroups = [
		{
			id: 'comprendre',
			label: t.nav.comprendre,
			items: [
				// En tête : c'est la page qui explique le problème. Le menu ne
				// proposait que des listes et des outils, jamais l'exposé lui-même.
				{ href: `${prefix}/comprendre-le-risque`, label: t.nav.comprendre_le_risque },
				{ href: `${prefix}/ressources`, label: t.nav.liens_utiles },
				{ href: `${prefix}/fresque`, label: t.nav.fresque },
				// « Idées reçues » n'existe qu'en français : pas de lien depuis le site anglais.
				...(lang === 'fr'
					? [
							{ href: `${prefix}/idees-recues`, label: t.nav.idees_recues },
							// « Déclarations » aussi : citations traduites par nos soins.
							{ href: `${prefix}/declarations`, label: t.nav.declarations }
						]
					: [])
				// « Les dangers de l'IA » est retiré du menu le temps de retravailler le
				// discours. La route reste en place : les liens existants fonctionnent.
				// La FAQ est rangée dans « À propos ».
			]
		},
		{
			id: 'agir',
			label: t.nav.agir,
			items: [
				// Écrire aux élus et à la presse reste l'action prioritaire : elle est
				// de premier niveau, jamais rangée derrière une page intermédiaire.
				{ href: `${prefix}/ecrire-a-mes-elus`, label: t.nav.ecrire_elus },
				{ href: `${prefix}/declaration`, label: t.nav.declaration },
				{ href: `${prefix}/groupes-locaux`, label: t.nav.pres_de_chez_vous },
				// « Sensibiliser votre entourage » et « Relayer nos messages » ont
				// quitté le menu : la première est un guide, pas une action, et la
				// seconde se fait au fil de l'eau plutôt qu'en une fois. « Agir »
				// comptait six entrées quand les quatre autres menus en comptent
				// trois. Les deux restent listées sur /agir, qui ferme cette liste.
				// La synthèse de tous les moyens d'agir ferme la liste, comme « Toutes
				// nos campagnes » ferme celle des campagnes.
				{ href: `${prefix}/agir`, label: t.nav.toutes_facons_agir }
			]
		},
		{
			id: 'campagnes',
			label: t.nav.campagnes,
			items: [
				{ href: `${prefix}/perte-de-controle`, label: t.nav.perte_de_controle },
				// « Une IA s'est échappée » est terminée : elle reste en ligne et
				// listée sur /campagnes avec son bilan, mais quitte le menu.
				{ href: `${prefix}/emploi-ia`, label: t.nav.emploi_ia },
				{ href: `${prefix}/campagnes`, label: t.nav.toutes_campagnes }
			]
		},
		{
			// Remplace l'ancien menu « Événements » : le colloque du Sénat 2025 et le
			// Forum des solutions sont désormais dans Ressources › Pause IA.
			id: 'actualites',
			label: t.nav.actualites,
			items: [
				{ href: 'https://pauseia.substack.com/', label: t.nav.blog, external: true },
				{ href: `${prefix}/presse`, label: t.nav.presse },
				{ href: `${prefix}/newsletters`, label: t.nav.newsletter }
			]
		},
		{
			id: 'apropos',
			label: t.nav.apropos,
			items: [
				{ href: `${prefix}/qui-sommes-nous`, label: t.nav.qui_sommes_nous },
				{ href: `${prefix}/propositions`, label: t.nav.propositions },
				{ href: `${prefix}/faq`, label: t.nav.faq }
			]
		}
	]

	// Language switcher: swap /fr/ <-> /en/ in current pathname
	let otherLang: 'fr' | 'en'
	$: otherLang = lang === 'fr' ? 'en' : 'fr'

	$: switchLangHref = switchLangHrefFor($page.url.pathname, lang, otherLang)

	// Le bandeau vient de Notion. Si le bouton est annoncé sans URL, ou si une
	// URL est saisie sans libellé, on complète avec la campagne en cours
	// plutôt que d'afficher un bouton mort ou de le faire disparaître.
	$: featuredCampaign = getFeaturedCampaign()
	$: bannerFallbackUrl = featuredCampaign ? `${prefix}/${featuredCampaign.slug}` : prefix
	$: bannerLink =
		$bannerStore.linkUrl || $bannerStore.linkText
			? {
					url: $bannerStore.linkUrl || bannerFallbackUrl,
					text: $bannerStore.linkText || (lang === 'en' ? 'Take action' : 'Passer à l’action')
				}
			: null
</script>

<!--
  Wrapping Banner + nav in a single <header> solves two issues:
  1. The layout grid sees ONE element (auto row), so main gets the 1fr row correctly.
  2. The Banner lives in the same sticky context as the nav, no z-index collision.
  Banner slides away via max-height CSS transition once the user scrolls.
-->
<header class="site-header" class:scrolled class:homepage={onHomepage}>
	<!-- Banner behavior:
		 - Homepage: hidden while hero is visible, appears when scrolled past hero
		   (the nav itself is always visible)
		 - Other pages: visible at top, hidden when scrolled (original behavior)
	-->
	<div class="banner-wrapper" class:scrolled class:homepage={onHomepage}>
		<Banner
			visible={$bannerStore.visible && !bannerDismissed}
			on:close={() => (bannerDismissed = true)}
		>
			{$bannerStore.message}
			{#if bannerLink}
				<a href={bannerLink.url}>{bannerLink.text}</a>
			{/if}
		</Banner>
	</div>

	{#if mounted || !onHomepage}
		<nav in:fade={{ duration: 400, delay: 100 }}>
			<a href={prefix} class="logo">
				<div class="big-logo">
					<Logo animate fill_pause={$theme === 'dark' ? 'white' : 'black'} />
				</div>
				<div class="small-logo">
					<Logo animate only_circle />
				</div>
			</a>

			<div class="nav-right">
				<div class="nav-links">
					{#each navGroups as group}
						<NavDropdown label={group.label} items={group.items} />
					{/each}
					<!-- Séparateur vertical -->
					<div class="nav-separator" aria-hidden="true"></div>
					<!-- CTAs -->
					<div class="nav-ctas">
						<a
							href={switchLangHref}
							class="lang-toggle"
							aria-label={otherLang === 'fr' ? 'Passer en français' : 'Switch to English'}
							title={otherLang === 'fr' ? 'Français' : 'English'}>{otherLang.toUpperCase()}</a
						>
						<button
							class="theme-toggle"
							on:click={() => {
								theme.toggle()
							}}
							aria-label={$theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
							title={$theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
						>
							{#if $theme === 'dark'}
								<svg
									width="18"
									height="18"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<circle cx="12" cy="12" r="5" />
									<line x1="12" y1="1" x2="12" y2="3" />
									<line x1="12" y1="21" x2="12" y2="23" />
									<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
									<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
									<line x1="1" y1="12" x2="3" y2="12" />
									<line x1="21" y1="12" x2="23" y2="12" />
									<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
									<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
								</svg>
							{:else}
								<svg
									width="18"
									height="18"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
								</svg>
							{/if}
						</button>
						<a href="{prefix}/dons" class="btn-donate">Donner</a>
						<a href="{prefix}/rejoindre" class="btn-join">Rejoindre</a>
					</div>
				</div>
				<button
					aria-label={open
						? lang === 'en'
							? 'Close menu'
							: 'Fermer le menu'
						: lang === 'en'
							? 'Open menu'
							: 'Ouvrir le menu'}
					aria-expanded={open}
					class="hamburger"
					class:open
					on:click={() => (open = !open)}
				>
					<svg
						width="22"
						height="22"
						viewBox="0 0 24 24"
						fill="none"
						xmlns="http://www.w3.org/2000/svg"
					>
						<rect
							class="bar bar-top"
							y="0"
							height="2.5"
							width="24"
							fill={$theme === 'dark' ? 'white' : 'black'}
						/>
						<rect
							class="bar bar-mid"
							y="10.75"
							height="2.5"
							width="24"
							fill={$theme === 'dark' ? 'white' : 'black'}
						/>
						<rect
							class="bar bar-bot"
							y="21.5"
							height="2.5"
							width="24"
							fill={$theme === 'dark' ? 'white' : 'black'}
						/>
					</svg>
				</button>
			</div>

			<!-- Mobile/tablet sidebar, use:portal pour l’appender à document.body
			     et l’extraire du containing block créé par position:sticky -->
			<div class="sidebar" class:open use:portal>
				<div class="sidebar-head">
					<a href="/" class="sidebar-logo" on:click={closeMenu}>
						<Logo
							height={36}
							fill_pause={$theme === 'dark' ? 'white' : 'black'}
							fill_circle="var(--brand)"
							fill_ai={$theme === 'dark' ? 'white' : 'black'}
						/>
					</a>
					<button aria-label="Close mobile menu" class="close-btn" on:click={closeMenu}>
						<svg
							width="16"
							height="16"
							viewBox="0 0 16 16"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M1.5 1.5L14.5 14.5M14.5 1.5L1.5 14.5"
								stroke={$theme === 'dark' ? 'white' : 'black'}
								stroke-width="2.2"
								stroke-linecap="round"
							/>
						</svg>
					</button>
				</div>

				<div class="sidebar-links">
					{#each navGroups as group}
						<div class="sidebar-section">
							<p class="sidebar-section-label">{group.label}</p>
							<div class="sidebar-subsection">
								{#each group.items as item}
									<a
										href={item.href}
										on:click={closeMenu}
										target={item.external ? '_blank' : undefined}
										rel={item.external ? 'noopener noreferrer' : undefined}
										class:muted={item.muted}
										class:active={!item.href.startsWith('http') &&
											($page.url.pathname === item.href ||
												$page.url.pathname.startsWith(item.href + '/'))}
									>
										{item.label}
										{#if item.external}
											<svg
												class="ext-icon"
												width="11"
												height="11"
												viewBox="0 0 11 11"
												fill="none"
												aria-hidden="true"
											>
												<path
													d="M6.5 1h3.5v3.5M10 1L4.5 6.5M3 3H1.5A.5.5 0 001 3.5v6A.5.5 0 001.5 10h6a.5.5 0 00.5-.5V8"
													stroke="currentColor"
													stroke-width="1.5"
													stroke-linecap="round"
													stroke-linejoin="round"
												/>
											</svg>
										{/if}
									</a>
								{/each}
							</div>
						</div>
					{/each}

					<div class="sidebar-actions">
						<a
							href={switchLangHref}
							class="sidebar-lang-toggle"
							on:click={closeMenu}
							aria-label={otherLang === 'fr' ? 'Passer en français' : 'Switch to English'}
						>
							{otherLang === 'fr' ? '🇫🇷 Français' : '🇬🇧 English'}
						</a>
						<button
							class="sidebar-theme-toggle"
							on:click={() => {
								theme.toggle()
							}}
							aria-label={$theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
						>
							{#if $theme === 'dark'}
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<circle cx="12" cy="12" r="5" />
									<line x1="12" y1="1" x2="12" y2="3" />
									<line x1="12" y1="21" x2="12" y2="23" />
									<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
									<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
									<line x1="1" y1="12" x2="3" y2="12" />
									<line x1="21" y1="12" x2="23" y2="12" />
									<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
									<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
								</svg>
								Mode clair
							{:else}
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
								</svg>
								Mode sombre
							{/if}
						</button>
						<a href="{prefix}/dons" class="sidebar-cta" on:click={closeMenu}>Faire un don</a>
						<a href="{prefix}/rejoindre" class="sidebar-join" on:click={closeMenu}
							>Rejoindre Pause IA</a
						>
					</div>
				</div>
			</div>

			{#if open}
				<div
					class="sidebar-backdrop"
					role="presentation"
					on:click={closeMenu}
					on:keydown={(e) => {
						if (e.key === 'Escape' || e.key === 'Enter') closeMenu()
					}}
					transition:fade={{ duration: 200 }}
					use:portal
				></div>
			{/if}
		</nav>
	{/if}
</header>

<style>
	/* ─── Site header wrapper (sticky) ──────────────────────────── */
	.site-header {
		position: sticky;
		top: 0;
		z-index: 100;
		border-bottom: 1px solid var(--border);
		transition:
			background-color 0.25s ease,
			box-shadow 0.25s ease,
			border-color 0.25s ease,
			opacity 0.3s ease;
	}

	.site-header.scrolled {
		background: var(--bg);
		border-bottom-color: var(--border);
		box-shadow: 0 2px 16px rgba(var(--ink-rgb), 0.07);
	}

	/* On homepage the nav stays visible over the hero: give it an opaque
	   background so it stays readable on top of the photo marquee */
	.site-header.homepage {
		background: var(--bg);
	}

	/* ─── Banner slide-away on scroll ───────────────────────────── */
	.banner-wrapper {
		overflow: hidden;
		max-height: 8rem; /* generous, Banner is ~2.5rem */
		transition:
			max-height 0.3s ease,
			opacity 0.25s ease;
		opacity: 1;
		/* Prevent the browser's scroll-anchoring from adjusting scrollY when
		   the banner collapses, that would create a feedback loop where the
		   layout shift caused by the collapse brings scrollY back below the
		   threshold, making the banner re-expand, then collapse again, etc. */
		overflow-anchor: none;
	}

	.banner-wrapper.scrolled {
		max-height: 0;
		opacity: 0;
	}

	/* Homepage: inverted, hidden at top, visible when scrolled past hero */
	.banner-wrapper.homepage {
		max-height: 0;
		opacity: 0;
	}

	.banner-wrapper.homepage.scrolled {
		max-height: 8rem;
		opacity: 1;
	}

	/* ─── Nav ────────────────────────────────────────────────────── */
	nav {
		display: flex;
		justify-content: space-between;
		align-items: center;
		/* Same height at the top of the page and once scrolled */
		padding: 0.55rem 1rem;
	}

	.nav-right {
		display: flex;
		justify-content: center;
		align-items: center;
	}

	.nav-links {
		display: none;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.375rem;
	}

	/* Séparateur vertical entre les liens nav et les boutons CTA */
	.nav-separator {
		width: 1px;
		height: 1.5rem;
		background: var(--border);
		margin: 0 0.625rem;
		flex-shrink: 0;
	}

	/* CTAs group (Donner + Rejoindre) */
	.nav-ctas {
		display: flex;
		align-items: center;
		gap: 0.625rem;
	}

	/* ─── Nav CTA buttons ────────────────────────────────────────── */
	.btn-donate,
	.btn-join {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-decoration: none;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.9rem;
		border-radius: 0.4rem;
		/* Le contour de « Rejoindre » ne doit pas décaler sa hauteur. */
		border: 2px solid transparent;
		box-sizing: border-box;
		padding: 0.45rem 1rem;
		white-space: nowrap;
		transition:
			opacity 0.15s,
			background 0.15s;
	}

	/* "Donner", brand orange */
	.btn-donate {
		background: var(--brand);
		color: var(--on-brand);
	}

	.btn-donate:hover {
		opacity: 0.85;
	}

	/* « Rejoindre » : l'action secondaire. Elle a été noire, puis bleu
	   sombre, correct mais froid à côté du « Donner » orange.

	   Elle passe en orange CREUX : même couleur que l'action principale,
	   mais en contour. La hiérarchie se lit à la densité (plein contre
	   creux) et non à la teinte, ce qui réchauffe le coin des actions au
	   lieu d'y opposer deux couleurs. Le contour reprend --btn-border, le
	   seul orange qui tienne le seuil de 3:1 des contours de composants. */
	.btn-join {
		background: transparent;
		color: var(--text);
		border: 2px solid var(--btn-border);
	}

	.btn-join:hover {
		background: var(--brand);
		color: var(--on-brand);
	}

	/* On hero (white text context): invert to semi-transparent white */

	/* ─── Theme toggle ───────────────────────────────────────── */
	.theme-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 0.4rem;
		border: none;
		background: transparent;
		color: var(--text);
		cursor: pointer;
		transition:
			background 0.15s,
			color 0.15s;
	}

	.theme-toggle:hover {
		background: rgba(var(--ink-rgb), 0.08);
	}

	/* Dark mode: flip icon colors automatically via CSS currentColor */
	:global([data-theme='dark']) .theme-toggle {
		color: var(--text);
	}

	/* ─── Language toggle ─────────────────────────────────────── */
	.lang-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 0.4rem;
		background: transparent;
		color: var(--text);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 0.75rem;
		text-decoration: none;
		transition:
			background 0.15s,
			color 0.15s;
	}

	.lang-toggle:hover {
		background: rgba(var(--ink-rgb), 0.08);
	}

	:global([data-theme='dark']) .lang-toggle:hover {
		background: rgba(var(--on-dark-rgb), 0.08);
	}

	.sidebar-lang-toggle {
		display: block;
		text-align: center;
		text-decoration: none;
		padding: 0.55rem 0.6rem;
		border-radius: 0.45rem;
		background: rgba(var(--ink-rgb), 0.05);
		color: var(--text-secondary);
		font-size: 0.95rem;
		font-family: var(--font-heading);
		font-weight: 600;
		transition: background 0.1s;
	}

	.sidebar-lang-toggle:hover {
		background: rgba(var(--brand-rgb), 0.1);
		color: var(--accent);
	}

	:global([data-theme='dark']) .sidebar-lang-toggle {
		background: rgba(var(--on-dark-rgb), 0.07);
		color: var(--text);
	}

	:global([data-theme='dark']) .sidebar-lang-toggle:hover {
		background: rgba(var(--brand-rgb), 0.15);
		color: var(--accent);
	}

	.sidebar-theme-toggle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.55rem 0.6rem;
		border: none;
		border-radius: 0.45rem;
		background: rgba(var(--ink-rgb), 0.05);
		color: var(--text-secondary);
		font-size: 0.95rem;
		font-family: var(--font-heading);
		font-weight: 600;
		cursor: pointer;
		transition: background 0.1s;
	}

	.sidebar-theme-toggle:hover {
		background: rgba(var(--brand-rgb), 0.1);
		color: var(--accent);
	}

	:global([data-theme='dark']) .sidebar-theme-toggle {
		background: rgba(var(--on-dark-rgb), 0.07);
		color: var(--text);
	}

	:global([data-theme='dark']) .sidebar-theme-toggle:hover {
		background: rgba(var(--brand-rgb), 0.15);
		color: var(--accent);
	}

	.hamburger {
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		background: none;
		border: none;
		/* Cible tactile de 44 px : le dessin ne fait que 24 px. */
		inline-size: 44px;
		block-size: 44px;
		padding: 0;
		margin-inline-end: -10px;
	}

	/* ─── Hamburger → croix (morph) ──────────────────────────── */
	.hamburger .bar {
		transform-box: fill-box;
		transform-origin: center;
		transition:
			transform 0.35s cubic-bezier(0.4, 0, 0.2, 1),
			opacity 0.25s ease;
	}

	/* barre du haut : descend + tourne 45° */
	.hamburger.open .bar-top {
		transform: translateY(10.75px) rotate(45deg);
	}

	/* barre du milieu : disparaît */
	.hamburger.open .bar-mid {
		opacity: 0;
		transform: scaleX(0);
	}

	/* barre du bas : monte + tourne -45° */
	.hamburger.open .bar-bot {
		transform: translateY(-10.75px) rotate(-45deg);
	}

	.logo {
		line-height: 0;
	}

	.small-logo {
		display: block;
	}

	.small-logo :global(svg) {
		width: auto;
		height: 36px;
	}

	.big-logo {
		display: none;
	}

	.big-logo :global(svg) {
		height: 42px;
		width: auto;
	}

	/* ─── Sidebar ────────────────────────────────────────────────── */
	.sidebar {
		position: fixed;
		/* height: 100% dépend du containing block (peut être le header sticky
		   sur Safari/iOS), ce qui réduit la sidebar à ~60px. On utilise une
		   unité viewport absolue qui n'en dépend pas. */
		height: 100vh;
		height: 100dvh;
		width: min(22rem, 100%);
		background: var(--bg);
		top: 0;
		right: 0;
		transform: translateX(100%);
		transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		z-index: 1000;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		box-shadow: -8px 0 40px rgba(var(--ink-rgb), 0.12);
	}

	.sidebar.open {
		transform: translateX(0);
	}

	.sidebar-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(var(--ink-rgb), 0.35);
		z-index: 999;
		backdrop-filter: blur(2px);
	}

	.sidebar-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1.1rem 1.5rem;
		border-bottom: 1px solid rgba(var(--ink-rgb), 0.07);
		background: white;
		flex-shrink: 0;
		z-index: 10;
	}

	.sidebar-logo {
		line-height: 0;
		display: block;
	}

	.close-btn {
		background: var(--btn-alt-bg);
		border: none;
		border-radius: 0.45rem;
		padding: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition:
			background 0.15s,
			transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
		flex-shrink: 0;
	}

	.close-btn:hover {
		background: var(--btn-alt-hover-bg);
		transform: rotate(90deg);
	}

	/* ─── Sidebar sections ──────────────────────────────────────── */
	.sidebar-links {
		display: flex;
		flex-direction: column;
		padding: 0.75rem 1.5rem 2rem;
		flex: 1;
		overflow-y: auto;
		min-height: 0;
	}

	.sidebar-section {
		padding: 0.875rem 0 0.5rem;
		border-bottom: 1px solid var(--border);
	}

	.sidebar-section:last-of-type {
		border-bottom: none;
	}

	.sidebar-section-label {
		font-family: var(--font-heading);
		font-size: 0.67rem;
		font-weight: 700;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--text-secondary);
		margin: 0 0 0.4rem;
	}

	.sidebar-subsection {
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
	}

	.sidebar-subsection a {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		text-decoration: none;
		font-size: 0.95rem;
		font-family: var(--font-heading);
		font-weight: 600;
		color: var(--text);
		padding: 0.4rem 0.6rem;
		border-radius: 0.45rem;
		transition:
			background 0.1s,
			color 0.1s;
	}

	.sidebar-subsection a.muted {
		opacity: 0.62;
		font-size: 0.9em;
		font-style: italic;
	}

	.sidebar-subsection a:hover,
	.sidebar-subsection a.active {
		background: rgba(var(--brand-rgb), 0.1);
		color: var(--accent);
	}

	.ext-icon {
		opacity: 0.4;
		flex-shrink: 0;
	}

	/* ─── Sidebar CTAs ──────────────────────────────────────────── */
	.sidebar-actions {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-top: 1.5rem;
	}

	.sidebar-cta {
		display: block;
		text-decoration: none;
		text-align: center;
		background: var(--brand);
		color: var(--on-brand);
		border-radius: var(--radius-btn);
		padding: 0.8rem 1.5rem;
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 1rem;
		transition: opacity 0.15s;
	}

	.sidebar-cta:hover {
		opacity: 0.85;
	}

	/* Même traitement que le bouton de l'en-tête : orange creux. */
	.sidebar-join {
		display: block;
		text-decoration: none;
		background: transparent;
		color: var(--text);
		border: 2px solid var(--btn-border);
		box-sizing: border-box;
		text-align: center;
		padding: 0.8rem 1.5rem;
		border-radius: var(--radius-btn);
		font-family: var(--font-heading);
		font-weight: 700;
		font-size: 1rem;
		transition: opacity 0.15s;
	}

	.sidebar-join:hover {
		opacity: 0.85;
	}

	/* ─── Responsive ─────────────────────────────────────────────── */
	@media (min-width: 640px) {
		.big-logo {
			display: block;
		}

		.small-logo {
			display: none;
		}

		nav {
			padding: 0.6rem 2rem;
		}
	}

	@media (min-width: 768px) {
		nav {
			padding: 0.7rem 4rem;
		}
	}

	@media (min-width: 1024px) {
		.nav-links {
			display: flex;
		}

		.hamburger,
		.sidebar,
		.sidebar-backdrop {
			display: none;
		}

		nav {
			padding: 0.7rem 6rem;
		}
	}

	@media (min-width: 1280px) {
		.big-logo {
			display: block;
		}

		.small-logo {
			display: none;
		}
	}

	/* ─── Dark mode overrides ────────────────────────────────── */
	:global([data-theme='dark']) .site-header.scrolled {
		box-shadow: 0 2px 16px rgba(var(--ink-rgb), 0.4);
	}

	:global([data-theme='dark']) .sidebar-theme-toggle {
		background: rgba(var(--on-dark-rgb), 0.07);
		color: var(--text);
	}

	:global([data-theme='dark']) .theme-toggle:hover {
		background: rgba(var(--on-dark-rgb), 0.08);
	}
</style>
