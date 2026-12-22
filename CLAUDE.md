# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Setup

```bash
# Install dependencies
pnpm install

# Start development server (runs on http://localhost:37572)
pnpm run dev

# Development with watch mode (runs tests + type checking alongside server)
pnpm run dev:watch
```

### Building

```bash
# Production build
pnpm run build

# Development build (without minification)
pnpm run build:dev

# Preview production build
pnpm run preview
```

### Testing & Checking

```bash
# Run all checks (tests + type checking)
pnpm check

# Run checks in watch mode
pnpm check:watch

# Run tests once
pnpm test
```

### Linting & Formatting

```bash
# Check formatting and linting
pnpm lint

# Apply formatting
pnpm format
```

## Architecture Overview

### Content Management System

This is a SvelteKit-based website with Markdown-powered content. Content files live in `src/posts/` and are processed by mdsvex.

**Key Content Concepts:**

- General articles go in `src/posts/` and are accessible via `/:slug` routes
- "Dangers" section articles go in `src/posts/dangers/` with special layout/navigation
- The `getPosts()` function in `src/lib/api.ts` uses Vite's `import.meta.glob` to dynamically load all Markdown files
- Frontmatter in Markdown files provides metadata (title, description, date, optional original source for translations)

### Routing Structure

#### Page Routes

| Route                | Purpose                                        | Implementation                                                                                |
| -------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `/`                  | Homepage                                       | `src/routes/+page.svelte`                                                                     |
| `/posts`             | Blog posts list                                | `src/routes/posts/+page.svelte`                                                               |
| `/[slug]`            | General content pages (dynamic)                | `src/routes/[slug]/+page.ts` - loads from `src/posts/{slug}.md`                               |
| `/articles/[slug]`   | Campaign articles (dynamic)                    | `src/routes/[lang=lang]/articles/[slug]/+page.ts` - loads from `src/posts/articles/{slug}.md` |
| `/dangers`           | Redirects to first danger article              | `src/routes/dangers/+page.server.ts` - 307 redirect                                           |
| `/dangers/[slug]`    | Individual danger articles                     | `src/routes/dangers/[slug]/+page.ts` - loads from `src/posts/dangers/{slug}.md`               |
| `/qui-sommes-nous`   | About page                                     | `src/routes/qui-sommes-nous/+page.svelte`                                                     |
| `/dons`              | Donation page (HelloAsso card + bank transfer) | `src/routes/dons/+page.svelte`                                                                |
| `/merci`             | Thank you / success page                       | `src/routes/merci/+page.svelte`                                                               |
| `/rejoindre`         | Join / participation page                      | `src/routes/rejoindre/+page.svelte`                                                           |
| `/recrutement`       | Quick recruitment guide                        | `src/routes/recrutement/+page.svelte`                                                         |
| `/guide-recrutement` | Full recruitment guide (markdown)              | `src/routes/guide-recrutement/+page.md`                                                       |
| `/senat2025`         | Senate 2025 campaign page                      | `src/routes/senat2025/+page.svelte`                                                           |
| `/declaration`       | PauseAI statement (French form, CiviCRM)       | `src/routes/[lang=lang]/declaration/+page.svelte`                                             |

**Special Routing Patterns:**

- Dangers section has custom ordering defined in `PAGE_ORDER` array (`src/routes/dangers/+layout.ts`):
  1. `dangers/economiques-et-materiels`
  2. `dangers/pour-les-individus`
  3. `dangers/pour-la-societe`
  4. `dangers/pour-l'humanite`
- Dangers layout (`src/routes/dangers/+layout.svelte`) provides sidebar navigation and prev/next links
- Root layout (`src/routes/+layout.ts`) has `prerender = true` for static site generation

#### API Endpoints

| Endpoint                      | Method   | Purpose                                     | Key Details                        |
| ----------------------------- | -------- | ------------------------------------------- | ---------------------------------- |
| `/api/posts`                  | GET      | Returns all blog posts                      | Uses `getPosts()` from `$lib/api`  |
| `/api/dangers`                | GET      | Returns all danger articles                 | Uses `getPosts('/dangers')`        |
| `/api/subscribe`              | POST     | Newsletter subscription via CiviCRM         | See CiviCRM Integration below      |
| `/api/wise-webhook`           | POST     | Wise webhook for bank transfer confirmation | See Wise Webhook Integration below |
| `/api/declaration`            | GET/POST | PauseAI statement: stats / sign             | CiviCRM groups, see below          |
| `/api/bienvenue-groupe-local` | POST     | Notion → Discord #bienvenue (local groups)  | See below                          |
| `/sitemap.xml`                | GET      | XML sitemap for SEO                         | Prerendered, includes all posts    |
| `/sitemap.txt`                | GET      | Text sitemap                                | Alternative format                 |

### External Integrations

#### CiviCRM Integration (`/api/subscribe`)

Handles newsletter and mailing list subscriptions with full contact management.

**Request Body:**

```typescript
{
  email: string                        // Required, validated
  subscribeNewsletter: boolean         // Main newsletter
  subscribeSubstack: boolean           // Substack blog
  subscribeConferenceReport?: boolean  // Senate conference updates
  subscribePolicyProposals?: boolean   // Policy proposal updates
  firstName?: string                   // Optional
  lastName?: string                    // Optional
  source?: string                      // Optional source tracking
}
```

**Functionality:**

- Validates email and ensures at least one subscription selected
- Searches for existing contact via Email entity (API v4)
- Creates new contact if needed (Individual type, Sympathisant sub-type)
- Handles orphaned emails and reassigns them to new contacts
- Updates contact names if provided
- Manages group memberships via GroupContact entity
- **Newsletter subscription automatically adds to both Newsletter group (gid=3) AND Call to Action group (gid=22)**
- Logs activity with customized subject based on selections
- Returns clear success/already-subscribed messages

**Required Environment Variables:**

- `CIVICRM_BASE_URL`
- `CIVICRM_API_KEY`
- `CIVICRM_SITE_KEY`
- `CIVICRM_NEWSLETTER_GROUP_ID` - Newsletter group (gid=3)
- `CIVICRM_CALL_TO_ACTION_GROUP_ID` - Call to Action group (gid=22), auto-added with newsletter
- `CIVICRM_SUBSTACK_GROUP_ID` - Substack group (gid=7), legacy - no longer used via website
- `CIVICRM_CONFERENCE_GROUP_ID`
- `CIVICRM_POLICY_GROUP_ID`
- `CIVICRM_NEWSLETTER_API_CONTACT_ID`

#### PauseAI statement (`/api/declaration`)

The PauseAI Global statement, translated, with our own French form. Signatures are stored in **our** CiviCRM (no dependency on pauseai.info to sign), with **email double opt-in**:

1. `POST /api/declaration` finds/creates the contact (never overwrites an existing name), puts it in group **73** as `Pending` and emails a signed confirmation link (`/[lang]/declaration/confirmer?t=…`, valid 30 days). At most one email per address every 10 minutes: the send time is written in UTC in the details of the « e-mail de confirmation envoyé » activity (`sent_at=…`), never compared with `activity_date_time`, which CiviCRM stores in Paris time. When no new email is sent, the response says so (`resent: false`, `retryInMinutes`) and the page tells the user.
2. The confirm page calls `POST /api/declaration/confirm` on a button click (not on link open: mail scanners open links). Only then: group 73 → `Added` (counted), group **74** → `Added` if the person asked to be listed, Newsletter + Call to Action groups if they opted in.

- Groups: `CIVICRM_DECLARATION_GROUP_ID` (73, all confirmed signatories) and `CIVICRM_DECLARATION_PUBLIC_GROUP_ID` (74, listed publicly with name + `job_title`); defaults 73/74, overridable. Remove someone from 74 to hide them (moderation), from 73 to cancel the signature.
- Email: `src/lib/server/mailer.ts` (nodemailer, SMTP / AWS SES). Same variables as the membership reminder bot (Romain-Deleglise/bot-relance-hello-asso): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_USE_SSL`, `MAIL_FROM`, `MAIL_FROM_NAME`, `MAIL_REPLY_TO`, `MAIL_BCC`, `MAIL_REDIRECT_TO` (test mode). Without SMTP, signing returns 503.
- Token: `src/lib/server/declarationToken.ts` (HMAC, `DECLARATION_TOKEN_SECRET`, falls back to a key derived from `CIVICRM_API_KEY`). Template: `src/lib/server/declarationEmail.ts`.
- `GET` returns `{ local, global }`: our CiviCRM data and PauseAI Global's signatories (pauseai.info/api/signatories, read server-side via `src/lib/server/declarationGlobal.ts`). Each source can fail independently. If Global is down, the last known list is kept in memory, and the page falls back to `/api/declaration/global.json`, a snapshot prerendered at each deploy. Our signatures are not in Global's count, so the page adds both. The list must match pauseai.info/statement exactly: every Global signatory is kept, untruncated, anonymous ones shown as « Anonyme » with country and message (like Global does); our own non-public signatories appear as « Anonyme · France », so the list total equals the counter. Live check: `node scripts/verifier-declaration.mjs [site]` (tests: `tests/declarationMatch.test.ts`).
- `/fr|en/declaration/confirmer` and `/api/declaration/global.json` are listed in `prerender.entries` (nothing links to them): removing them breaks the build.
- Optional comment (« pourquoi c'est important pour vous », 500 chars): stored as a CiviCRM activity « Déclaration PauseAI : commentaire », `Scheduled` until the email is confirmed (activity id carried in the token), then `Completed`. Only confirmed comments of publicly listed signatories are shown. Moderation: edit or delete the activity. A failure to store the comment never blocks the signature.
- Signing latency: contact + email are created in one chained API4 call, and the independent reads run in parallel.
- Page uses the charter components (`PageHero`, `Card`, `SectionTitle`, `FilterChips`, `Button`). Country filter: the most represented countries as chips (`src/lib/countries.ts` maps Global's free-text English names to ISO codes, labels via `Intl.DisplayNames`); any other country is found through the search box. Tests: `tests/declaration.test.ts`, `tests/mailer.test.ts`, `tests/countries.test.ts`.

#### Wise Webhook Integration (`/api/wise-webhook`)

Receives Wise balance credit notifications to automatically confirm bank transfer donations.

**Flow:**

1. Donor submits the donation form (`/api/don-virement`) → CiviCRM contribution created as **Pending** with `trxn_id = DON-XXXXXX`
2. Donor sends bank transfer with reference `DON-XXXXXX` in the payment description
3. Wise receives the transfer → sends a `balances#update` webhook to `https://pauseia.fr/api/wise-webhook`
4. Webhook finds the Pending contribution in CiviCRM by `trxn_id` and marks it **Completed**

**Signature Verification:**
Each request is signed by Wise using RSA-SHA256. The signature is in the `X-Signature-SHA256` header. Wise's production public key is hardcoded in the endpoint. If Wise rotates their key, update `WISE_PUBLIC_KEY` in `src/routes/api/wise-webhook/+server.ts`.

**Reference Field:**
The payment reference (`DON-XXXXXX`) is read from `data.transfer_reference` in the webhook payload. Note: for SEPA incoming transfers, verify this field actually carries the remittance information by checking the Netlify function logs after the first real donation.

**Setup (one-time):**
Run `scripts/create-wise-webhook.sh <profile_id>` on the Hetzner server to register the webhook subscription with Wise. This endpoint does **not** require SCA — it bypasses the SCA issue with the old polling approach.

**No new environment variables required** — uses existing CiviCRM credentials.

#### Adresses des groupes locaux (`src/lib/data/local-groups.ts`)

Source unique de la carte, des compteurs et de la liste de contacts de
`/{lang}/groupes-locaux`. Le contenu vient de la **table Notion « Groupes
locaux »**, relue à chaque déploiement (voir `scripts/groupes-locaux-notion.mjs`
plus bas) : ce fichier ne garde que le type et les compteurs, et lit
l'instantané `local-groups.json`.

**Une ville `forming: true` n'a pas d'adresse** : pas
de référent sur place, donc personne pour répondre, et son adresse n'est pas
dans la table Notion. Elle reste sur la carte, mais sa bulle renvoie vers le
formulaire d'inscription. Quand un référent arrive, on retire `forming` **et**
on ajoute l'adresse, dans le même changement. Seules des adresses de groupe
`ville@pauseia.fr` : aucune adresse personnelle de référent ne doit apparaître
sur le site. **Ces deux règles sont appliquées à l'import**, pas seulement dans
Notion. Vérifié par `tests/groupesLocaux.test.ts` (données versionnées) et
`tests/groupesLocauxNotion.test.ts` (import, sans appel réseau).

#### Espace presse : logos et photos (`/{lang}/presse/ressources`)

Les logos sont des fichiers versionnés (`static/presse/logos/`). Les photos
sont **celles des actions de la page des groupes locaux**, reprises
automatiquement : rien à tenir à jour en double, une action ajoutée dans Notion
est du même coup proposée aux journalistes.

**Une action peut être sortie de l'espace presse sans disparaître du site** :
colonne Notion à cocher « Exclure de l'espace presse », pensée pour une photo où
une personne est nettement reconnaissable. Cochée, les photos restent sur
`/groupes-locaux` et ne sont plus proposées à la reprise. La règle tient dans
`actionsPourLaPresse()` (`src/lib/presse.ts`), testée par `tests/presse.test.ts`.
Le drapeau est **recopié dans l'instantané** par `photos-evenements.mjs` : sans
cela, une panne de Notion ferait réapparaître une action qu'on en avait sortie.
Un instantané antérieur à la colonne ne dit rien, et vaut alors exclusion : une
photo absente à tort de l'espace presse ne coûte rien, une photo présente à tort
ne se rattrape pas.

Licence : les photos **ne sont pas** sous la licence CC-BY du site. Une licence
Creative Commons ne couvre que le droit d'auteur, pas le droit à l'image des
personnes photographiées, et elle est irrévocable. La page annonce donc un usage
éditorial avec la mention « Photo : Pause IA », sans publicité ni revente. Le
crédit est aussi inscrit dans le fichier (métadonnées XMP) par
`scripts/credits-photos.mjs`, lancé par `pnpm build` : un filigrane visible se
fait recadrer ou fait écarter la photo, les métadonnées sont lues par les outils
de rédaction. Une photo déjà créditée n'est jamais retraitée, un WebP réencodé à
chaque déploiement finirait par s'abîmer.

**Attention à `_redirects`** : la règle `/presse/*` est forcée (`301!`),
donc tout fichier servi sous `/presse/` a besoin d'une exception avant elle,
sans quoi il part vers une page de langue qui n'existe pas.

#### Volunteer sign-up (`/api/rejoindre`)

Le parcours complet, de l'inscription au rendez-vous, avec les schémas des
enchaînements et le tableau des pannes : `docs/parcours-accueil.md`.

`OnboardingForm` → `src/lib/onboarding/api.ts` → `src/routes/api/rejoindre/+server.ts` (logic in `src/lib/server/rejoindre.ts`).

- Step 1 (`etape: 1`): CiviCRM contact found by e-mail or created (shared `callApi4` of `declarationCivi.ts`), city written in the primary address (`city`, never overwritten), added to group 4 « Bénévoles ». Returns a signed token (HMAC, secret `ONBOARDING_TOKEN_SECRET` only; missing secret → server error log and 503, nothing saved), even if CiviCRM failed (retried at the end). Honeypot `website` filled → fake success, nothing saved. Screen 2 (phone, Discord yes/no, « Souhaitez-vous rejoindre un groupe local ? », presentation, référent·e) is kept in the browser.
- Step 2 (`etape: 2` + token, sent from screen 3 once the Discord username is given or skipped — never verified): ONE Notion write, the complete row (base `NOTION_INSCRIPTIONS_DATABASE_ID`, write integration `NOTION_API_KEY_INSCRIPTIONS`, never `NOTION_API_KEY`); its creation triggers the Notion → #bienvenue automation. Exact column names (`COLONNES` in `rejoindre.ts`), value shaped by the column type read from the schema (select only with an existing option); « Numéro du département » from the API Géo commune, else `trouverDepartement`, else the commune at the group's point. Then e-mails (`mailer.ts`, templates `src/lib/onboarding/emails.ts`): welcome to the volunteer, and the profile (« fiche ») to the active local group ≤ 35 km (`ville@`), otherwise to onboarding@pauseia.fr. The group is looked up server-side by name, never trusted from the browser.
- Each service is tried independently, a non-configured one is skipped with a warning; failures are logged without personal data. 503 only if everything tried failed. `MAIL_REDIRECT_EQUIPES_TO` (test) redirects only the @pauseia.fr mails. Tests: `tests/rejoindre.test.ts`, `tests/onboardingApi.test.ts`.
- Screen 4 shows « Prendre rendez-vous avec l’équipe d’accueil » only if the person wants a local group and none is active ≤ 35 km (`suiteDe` = `accueil`). The page `/fr/rejoindre/rendez-vous` (noindex, not in the menu, not prerendered) lists the next 14 days of weekly slots from Notion « BDD - Permanences onboarding PauseIA » (preferred shape: **one row per person**, with seven day columns `Lundi`…`Dimanche` holding the hours as text — `14-16`, `14h-16h30`, `9:30-11`, several per cell separated by a comma or « et », an empty cell meaning nothing that day; an unreadable cell is dropped and logged, never half-read. The earlier shape, one row per window with `Jours`, `De` and `À`, is still read when no day column is filled. Also `Personne` and `Pause jusqu’au`. `Personne` is best kept as a **relation** to « BDD - Contributeurs »: the e-mail is then written nowhere and nothing has to match, so nothing can be mistyped; a text or person column is still read, so existing rows keep working. `Pause jusqu’au` hides that row's slots up to and including that date, then they come back on their own — that is how an absence is declared — several days in one cell, and the range is cut into 30-minute slots; a row without an end hour stays a single slot, as before; a range that ends before it starts or lasts over 12 h is dropped and logged). Column names are matched without accents, case or punctuation, and several wordings are accepted (`Jour`/`Jours`, `Heure`/`De`/`Début`, `À`/`Fin`/`Heure de fin`), so nobody has to rename a column. That table alone decides a slot exists, and the first name is read from its `Personne` column, a Notion person property. « BDD - Contributeurs » only adds the `Lien calendly`, matched by e-mail, and a fallback first name; `Actif` no longer hides anything, so someone is removed by removing their permanence row; key `NOTION_API_KEY_PERMANENCES`, 5-minute cache (`src/lib/server/permanences.ts`, rules in `src/lib/onboarding/permanences.ts`). Booking happens on the site: the slot is locked for everyone (Netlify Blobs store `rendez-vous`, conditional write `onlyIfNew`, see `src/lib/server/verrous.ts`; a Blobs store belongs to the site, not the deploy, so previews use a throwaway store `rendez-vous-essais` and a test booking never locks a real slot), the member and the visitor each get an e-mail, both carrying a .ics invitation (METHOD:REQUEST, so calendars actually add it), an « add to your agenda » link and, unless the slot is by phone, a visio room created at booking time (random 128-bit Jitsi room; `VISIO_BASE`, the same variable as the Fresque des risques de l'IA repo, defaulting to our own https://visio.pauseia.fr because creating a meeting on meet.jit.si has required a Google, GitHub or Facebook account since August 2023: nobody has a link to forward), and the appointment is also created in the member's Calendly when a personal token is listed in `CALENDLY_TOKENS`. Calendly is optional: an e-mail in « BDD - Contributeurs » is enough for a slot to show. Both e-mails carry a « Annuler ce rendez-vous » link (HMAC token on the lock key, `ONBOARDING_TOKEN_SECRET`, `src/lib/server/annulationToken.ts`): the page `/fr/rejoindre/rendez-vous/annuler` cancels on a button click, never on opening the link, frees the slot, writes to both people and sends a METHOD:CANCEL event so the appointment leaves their calendars. The lock keeps only what those two e-mails need (first names, e-mails, start, visio), and keys older than 30 days are dropped as slots are read: a lock store is not a contact file.

- **Netlify's secrets scanning fails the build** if the _value_ of any
  environment variable also appears in the repository. `VISIO_BASE` is a case
  in point: its default is written in the code on purpose, so setting the
  variable to that same address makes the build fail. Either leave the variable
  unset, which is what the default is for, or add its name to
  `SECRETS_SCAN_OMIT_KEYS` next to `CIVICRM_BASE_URL`.

- Two things break this page silently. **Netlify Blobs needs functions v2**, which adapter-netlify 6 generates (`export default init(...)`); on adapter 4 it needed a `connectLambda` patch of the generated file, now removed. Since adapter 6, `_redirects` and `_headers` live at the repo root, not in `static/` — the build fails loudly if they are moved back. And **the Notion key must be available in deploy previews**, not only in production, otherwise the page shows « panne » instead of the slots. `NOTION_API_KEY_PERMANENCES` is optional: without it the site's read key `NOTION_API_KEY` is used, which is enough since both bases are only read, but they must be connected to that integration in Notion.

#### Local groups → Discord #bienvenue (`/api/bienvenue-groupe-local`)

When someone fills the Notion form « Inscriptions aux groupes locaux », a Notion database automation (« Send webhook », configured by an admin, no personal token) POSTs the new row here; the endpoint posts one line in Discord #bienvenue: `bob_dupont souhaite rejoindre un groupe local dans le département "Ain" (01)`.

- Only the Discord username and the department are read (select only those two properties in the Notion action: nothing else should leave Notion). The department number is mapped to its name by `src/lib/departements.ts` (accepts `1`, `01`, `2a`, a postal code, a name…).
- Auth: header `X-PauseIA-Secret` must equal `NOTION_BIENVENUE_SECRET` (constant-time compare). Discord: `DISCORD_BIENVENUE_WEBHOOK_URL`, posted with `allowed_mentions: { parse: [] }`, so a typed username can never ping. The username is shown in inline code (`` `bob_dupont` ``, asked by Antonin for readability): Discord renders no formatting inside it, so it needs no escaping, only backticks are stripped. The department typed by hand, when not recognised, is still Markdown-escaped.
- Notion does not retry and pauses the automation after a failure, so ignorable payloads (no username nor department, invalid JSON) answer 200; 401 = bad secret, 503 = env vars missing, 502 = Discord refused.
- Notion's payload format is undocumented: parsing is tolerant (`properties` under `data`, `page` or at the root; rich_text, title, select, number or plain strings; property names matched without accents/punctuation). Logs contain no personal data. Tests: `tests/bienvenueGroupeLocal.test.ts`.

### Custom Markdown Processing

#### French Typography Plugin (`src/lib/typographyPlugin.js`)

Applies French typography rules automatically to all Markdown text.

**Rules Applied:**

- Thin non-breaking space (`\u202F`) before: `;`, `?`, `!`, `%`, units (m, kg, Hz, etc.), currency symbols
- Regular non-breaking space (`\u00A0`) before: `:`
- French quotes with spaces: `« text »` (converts English quotes)

**Build-time Features:**

- Exports both a remark plugin (`remarkFrenchTypography`) and Vite plugin (`viteTypographyPlugin`)
- During builds, tracks all changes and generates visual diff HTML at `build/logs/typography-diff.html`
- Uses diff2html for side-by-side comparison

**Testing:** `tests/typographyPlugin.test.js`

#### Wait But Why Plugins (`src/lib/rehypeWBWPlugins.js`)

Special formatting for Wait But Why-style content:

**Popup System:**

- Blue popups: `((1))` in text triggers popup, `(1): content` defines content
- Gray popups: `{(1)}` in text triggers popup, `{1}: content` defines content
- Multiline content: `(1):@(` ... `)` or `{1}:@(` ... `)`
- Injects content into `window.popupContent.blue` or `window.popupContent.gray` maps

**Color Box System:**

- Blue boxes: `bluebox-start` ... `colorbox-end`
- Blue boxes (variant 2): `bluebox2-start` ... `colorbox-end`
- Gray boxes: `graybox-start` ... `colorbox-end`
- Supports nesting with depth tracking

**Layout:** Special layout at `src/lib/layouts/waitbutwhy.svelte` can be applied via frontmatter

#### FAQ Accordion Plugin (`src/lib/faqPlugin.js`)

Transforms `faq.md` files into accordion UI:

- Detects files named `faq.md`
- Converts `h3` headings → accordion titles
- Groups following content → accordion details
- Uses `<Accordion>` component with Svelte fragment slots

### Type System

Core types defined in `src/lib/types.ts`:

```typescript
interface Post {
	title: string
	slug: string // Path in URL from root
	description: string // Meta description for SEO
	date: string // YYYY-MM-DD format
	categories: Categories[]
}

interface Person {
	id: string
	name: string
	image: string // URL to image file
	bio: string
	title?: string
	privacy?: boolean // Hide from /people page
}

interface Team {
	id: string
	name: string
	description: string
	leadName: string
	leadEmail: string
}
```

### Component Organization

**Layout Components:**

- `src/lib/layouts/mdsvex.svelte` - Default layout for markdown content
- `src/lib/layouts/waitbutwhy.svelte` - Special layout for Wait But Why-style posts
- `src/lib/components/Header.svelte` - Site header
- `src/lib/components/Footer.svelte` - Site footer

**Home Page Components:**

- `src/lib/components/home/hero.svelte` - Hero section
- `src/lib/components/home/lead.svelte` - Lead section
- `src/lib/components/home/articles.svelte` - Articles display
- `src/lib/components/home/risks.svelte` - Risks section
- `src/lib/components/home/videos.svelte` - Video embeds
- `src/lib/components/home/faq.svelte` - FAQ section
- `src/lib/components/home/newsletter.svelte` - Newsletter signup
- `src/lib/components/home/who.svelte` - Team section
- `src/lib/components/home/inserts.svelte` - Insert cards

**Reusable UI Components:**

- `src/lib/components/Accordion.svelte` - Accordion for FAQ
- `src/lib/components/ArticleCard.svelte` - Article preview card
- `src/lib/components/Banner.svelte` - Banner component
- `src/lib/components/Button.svelte` - Button component
- `src/lib/components/Callout.svelte` - Callout/highlight box
- `src/lib/components/Logo.svelte` - Site logo
- `src/lib/components/Mark.svelte` - Highlighted text
- `src/lib/components/Navlink.svelte` - Navigation link
- `src/lib/components/PdfViewer.svelte` - PDF viewer
- `src/lib/components/PostMeta.svelte` - Post metadata display
- `src/lib/components/Socials.svelte` - Social media links
- `src/lib/components/TabList.svelte` - Tab navigation
- `src/lib/components/UnderlinedTitle.svelte` - Styled title
- `src/lib/components/WhoCard.svelte` - Team member card
- `src/lib/components/YouTubeEmbed.svelte` - YouTube video embed

**Custom Markdown Components:**

- `src/lib/components/custom/a.svelte` - Enhanced anchor tag
- `src/lib/components/custom/img.svelte` - Enhanced image tag
- `src/lib/components/custom/index.ts` - Exports for markdown use

**Icon Components:**

- `src/lib/components/icons/` - Social media icons (facebook, x, youtube, instagram, linkedin, discord, tiktok, substack, threads)
- `src/lib/components/icons/move-left.svelte` - Previous arrow
- `src/lib/components/icons/move-right.svelte` - Next arrow

**Hero Components:**

- `src/lib/components/hero/LeftCorner.svelte` - Hero left corner decoration
- `src/lib/components/hero/RightCorner.svelte` - Hero right corner decoration

### Utilities

**Routes Utility (`src/lib/routes.ts`):**

- `getStaticRoutes()` - Enumerates public static routes for sitemap generation
- Excludes API endpoints, dynamic routes, and non-page files
- Uses `import.meta.glob` to discover all `+page.svelte` files

**API Utility (`src/lib/api.ts`):**

- `getPosts(subpath)` - Fetches posts from `src/posts/` directory
- Uses `import.meta.glob` with eager loading
- Extracts metadata from frontmatter
- Sorts by date (newest first)
- Can filter by subpath (e.g., `/dangers`)

### Configuration & Aliases

**Path Aliases (defined in `svelte.config.js`):**

- `$assets` → `./src/assets`
- `$posts` → `./src/posts`
- `$components` → `./src/lib/components`
- `$config` → `./src/lib/config.ts`
- `$routes` → `./src/routes`

**Site Config (`src/lib/config.ts`):**

```typescript
export const title = 'Pause IA'
export const description = 'Nous devons, de toute urgence, mettre en pause...'
export const url = dev ? 'http://localhost:37572' : 'https://pauseia.fr'
export const botName = 'RogueGPT'
```

**MDSvex Config (`svelte.config.js`):**

- Extensions: `.md`
- Syntax highlighting: Shiki with 'poimandres' theme
- Remark plugins: `remarkUnwrapImages`, `remarkToc`, `remarkFrenchTypography`
- Rehype plugins: `rehypeWBWColorBoxes`, `rehypeWBWPopups2`, `rehypeSlug`, `faqPlugin`
- Layouts:
  - Default: `./src/lib/layouts/mdsvex.svelte`
  - Wait But Why: `./src/lib/layouts/waitbutwhy.svelte`

**Vite Config (`vite.config.ts`):**

- Development server port: 37572
- Plugins: `enhancedImages`, `sveltekit`, `viteTypographyPlugin`
- Test config with Vitest

### Pre-commit Hooks

Husky runs before each commit (`.husky/pre-commit`):

1. `pnpm lint-staged` - Formats staged files with Prettier (config: `.lintstagedrc.json`)
2. `bash translation-info.sh && git add TRANSLATIONS.md` - Updates translation tracking

### Important Development Notes

**Type Checking:**
VSCode's ESLint TypeScript plugin may show false positives due to a [known issue](https://github.com/sveltejs/eslint-plugin-svelte/issues/413). Always use `pnpm check` for accurate type checking.

**Ajouter un article de campagne :**

1. Créer `src/posts/articles/AAAA-MM-JJ-slug.md` (slug en minuscules, mots
   séparés par des tirets), avec `title`, `description` et `date` dans le
   frontmatter. La date du nom de fichier doit être celle du frontmatter.
2. L'article est servi à `/{lang}/articles/AAAA-MM-JJ-slug` et apparaît
   automatiquement dans `/posts`, le sitemap et le flux.
3. Version anglaise facultative : même nom sous `src/posts/en/articles/`. Sans
   elle, `/en/articles/...` sert la version française.
4. En cas de déplacement d'un article déjà publié, ajouter une redirection
   **301** dans `_redirects` : l'ancienne adresse a pu être partagée.

La convention est vérifiée par `tests/articles.test.ts` : un fichier mal nommé,
sans date, ou un article daté laissé à la racine de `src/posts`, fait échouer la
CI. Les pages institutionnelles (mentions légales, charte…) restent à la racine
de `src/posts` et gardent leur URL `/{lang}/{slug}`.

**Adding New Dangers Articles:**

1. Create markdown in `src/posts/dangers/{slug}.md`
2. Update `PAGE_ORDER` array in `src/routes/dangers/+layout.ts`

**Translation Tracking:**
When translating articles, add `original` block to frontmatter:

```yaml
---
title: Article Title
original:
  title: Original Title
  url: https://source.com/original
---
```

The pre-commit hook will automatically update `TRANSLATIONS.md`.

**Environment Variables:**
Copy `template.env` to `.env` and configure:

- CiviCRM credentials for subscription API
- `PUBLIC_UNDER_CONSTRUCTION` - Set to 'true' to disable prerendering

### Deployment

- Platform: Netlify
- Build command: `pnpm build`
- Adapter: `@sveltejs/adapter-netlify` (edge: false)
- Redirects: Managed in `_redirects`
- Prerendering: Enabled by default (all routes) unless `PUBLIC_UNDER_CONSTRUCTION=true`

## Important Files Reference

- `svelte.config.js` - SvelteKit config, mdsvex setup, remark/rehype plugins
- `vite.config.ts` - Vite config, dev server port, test setup
- `src/lib/api.ts` - Content fetching logic with `getPosts()`
- `src/lib/types.ts` - TypeScript type definitions
- `src/lib/config.ts` - Site configuration constants
- `src/lib/routes.ts` - Static route enumeration for sitemaps
- `scripts/plan-du-site.mjs` - Génère `docs/plan-du-site.md` (arborescence réelle,
  menu, pied de page, pages hors menu) : `pnpm run plan-du-site`
- `scripts/photos-equipe.mjs` - **Versionne l'équipe** : les photos compressées
  (`static/equipe/`) et l'instantané des fiches (`src/lib/data/equipe.json` :
  noms, rôles, catégories, ordre). Lancé automatiquement par `pnpm build`, donc **une photo modifiée
  dans Notion est reprise au déploiement suivant, sans intervention**. En mode
  build le script n'échoue jamais : si Notion est injoignable, les photos
  versionnées servent de repli. À lancer à la main (`pnpm run photos-equipe`,
  puis committer `static/equipe/` et `src/lib/data/photos-equipe.json`) seulement
  pour rafraîchir le dépôt sans attendre un déploiement.
  Notion ne sert ses fichiers que derrière une URL S3 **signée qui expire au bout
  d'une heure** : utilisée telle quelle, elle casse dès que la page est mise en
  cache et pèse le poids de l'original (plusieurs Mo pour un affichage en 160 px).
  Le script redimensionne en WebP 320×320 et ne retélécharge que ce qui a changé,
  la clé de comparaison étant le chemin S3 hors signature.
  `/{lang}/qui-sommes-nous` a `prerender = false` : elle interroge Notion **à
  chaque visite**. Noms et rôles sont donc toujours à jour ; les photos, elles,
  ne sont rafraîchies qu'au déploiement. Et si Notion ne répond pas — panne, ou
  base qui ne renvoie personne — `getTeamMembers()` retombe sur l'instantané
  versionné au lieu de servir une page vide. Vérifié par `tests/photosEquipe.test.ts`,
  qui valide la forme de l'instantané et l'existence de chaque photo citée.
- `scripts/photos-evenements.mjs` - **Versionne les actions des groupes locaux** :
  les photos compressées (`static/evenements/`) et l'instantané des fiches
  (`src/lib/data/evenements.json`). Même mécanisme et mêmes raisons que
  `photos-equipe.mjs` : Notion ne sert ses fichiers que derrière une URL S3
  signée qui expire au bout d'une heure, et la page passait ces URL au CDN
  d'images de Netlify — une photo d'action finissait par disparaître sans que
  personne n'ait rien touché. Lancé automatiquement par `pnpm build`, donc une
  photo ajoutée dans Notion est reprise au déploiement suivant ; en mode build
  il n'échoue jamais. À lancer à la main (`pnpm run photos-evenements`, puis
  committer `static/evenements/` et `src/lib/data/evenements.json`) seulement
  pour rafraîchir le dépôt sans attendre un déploiement. Les photos sont
  ramenées à 2000 px de large en WebP. La page n'en demande que 400 ou 1100 au
  CDN ; les 2000 px servent à la visionneuse plein écran, qui ne charge la
  grande version qu'au clic et ne sont retéléchargées que si elles ont changé, la clé de
  comparaison étant le chemin S3 hors signature. `getLocalEvents()` sert les
  photos versionnées plutôt que celles de Notion, et retombe entièrement sur
  l'instantané si Notion ne répond pas ou ne renvoie rien. Vérifié par
  `tests/photosEvenements.test.ts`. Il faut `NOTION_EVENTS_DATABASE_ID`.
- `scripts/groupes-locaux-notion.mjs` - **Les groupes locaux sont tenus dans
  Notion** et relus à chaque déploiement : lancé par `pnpm build`, le script
  réécrit `src/lib/data/local-groups.json` depuis la table Notion
  (`NOTION_GROUPES_LOCAUX_DATABASE_ID` ; la table doit être connectée à
  l'intégration du site, sinon Notion répond 404 sur une base qui existe
  pourtant). Ajouter une ville, passer un groupe de « en création » à « actif »
  ou renseigner son adresse se fait donc dans Notion, et le site suit au
  déploiement suivant. Pour que ce soit automatique, une automatisation Notion
  « Send webhook » peut appeler un build hook Netlify à chaque modification.
  Les noms de colonnes ne sont pas devinés : ils sont rapprochés sans accents,
  casse ni ponctuation, et plusieurs intitulés sont acceptés (`Ville`/`Nom`,
  `Statut`/`État`, `Email`/`Adresse e-mail`/`Courriel`…). **Un statut non
  reconnu est traité comme « en création »**, jamais comme actif : mieux vaut ne
  pas publier une adresse que d'en publier une sans destinataire. Les
  coordonnées ne viennent pas de Notion mais de
  `src/lib/data/villes-coordonnees.json` : personne n'a à manipuler une latitude
  dans un tableau, et une ville de Notion qui n'y figure pas est signalée
  nommément plutôt qu'affichée au large des côtes. Les messages d'alerte ne
  citent jamais une adresse écartée, pour que les journaux de déploiement
  restent sans donnée personnelle. En mode build le script n'échoue jamais :
  sans clé, si Notion ne répond pas ou si la base revient vide, l'instantané
  versionné reste en ligne et la carte ne se vide pas. À lancer à la main
  (`pnpm run groupes-locaux-notion`, puis committer `local-groups.json`)
  seulement pour rafraîchir le dépôt sans attendre un déploiement.
  Tests : `tests/groupesLocauxNotion.test.ts`.
- `scripts/photos-eurodeputes.mjs` - **Versionne les portraits des eurodéputés**
  (`static/eurodeputes/`, manifeste `src/lib/data/photos-eurodeputes.json`).
  Le Parlement européen publie des portraits **en hauteur**, alors que
  l'Assemblée et le Sénat servent des photos **carrées déjà cadrées sur le
  visage** (`/photos/carre/`) : dans la pastille ronde d'« Écrire à vos élus »,
  un portrait en hauteur recadré au centre tombait sur le menton. Le script
  télécharge chaque portrait une fois, le recadre en carré **sur le haut**,
  l'enregistre en WebP 320 px, et `eurodeputes.ts` sert ce chemin local plutôt
  que l'URL du Parlement. Un élu pas encore versionné garde cette URL, et
  l'outil retombe sur ses initiales si elle échoue. Lancé **avec
  `generate-eurodeputes`** (workflow GitHub et script serveur), donc à la mise
  à jour mensuelle des élus, et **pas** à chaque `pnpm build` : les portraits
  ne changent qu'avec la composition du Parlement, re-télécharger 81 images à
  chaque déploiement serait du gaspillage. Il ne retélécharge que ce qui
  manque ; `--force` refait tout. En mode `--build` il n'échoue jamais ; hors
  build, il sort en erreur si tout a échoué et que rien n'était versionné.
  Tests : `tests/photosEurodeputes.test.ts`.
- `scripts/guide-notion.mjs` - **Le guide de sensibilisation est tenu dans Notion**
  (par Antonin) et relu à chaque déploiement : lancé par `pnpm build`, le script
  réécrit le **corps** de `src/posts/guide-sensibilisation.md` depuis la page Notion
  (`NOTION_GUIDE_PAGE_ID`, par défaut celle du guide ; la page doit être connectée à
  l'intégration du site). L'en-tête du fichier (titre, description, chapô) reste
  celui du dépôt : c'est là qu'on le modifie. Le corps, lui, se modifie dans Notion.
  Conversion dans `scripts/guide-notion/convertir.mjs` : encadrés -> `<Callout>` (avec leur emoji, prop `icon`)
  (première ligne en gras = titre), blocs et titres dépliables -> `<details class="depliable">`
  (le titre lui-même ouvre la partie ; contenu dans `.depliable-contenu`, décalé
  avec un filet orange ; styles dans `app.css`), liens dont le texte
  est l'adresse affichés sans `https://`, tableaux -> tableaux Markdown dans
  `.tableau-guide` (colonnes alignées, défilement horizontal sur téléphone), images téléchargées en WebP dans
  `static/guides/notion-*.webp` (jamais l'URL Notion, valable une heure). Les
  ancres utilisées par le guide court (`#outil-1-…`) sont posées par motif sur
  les titres (`ANCRES`), pour survivre à une reformulation. En mode build le
  script n'échoue jamais : sans clé, si Notion ne répond pas ou si le résultat
  paraît vide, le fichier versionné reste en ligne. Pas de relecture avant
  publication : choix d'Antonin (18/11/2026). À lancer à la main
  (`pnpm run guide-notion`, puis committer le fichier et les images) pour
  rafraîchir la version versionnée. Tests : `tests/guideNotion.test.ts`.
- `scripts/verifier-typographie.mjs` - **Vérifie la typographie sur les pages
  rendues** : aucun paragraphe d'article sous la taille du corps, aucun titre
  plus petit que le texte qu'il introduit. Un script et non un test, parce que
  la règle est contextuelle : un texte de carte ou une légende sont
  légitimement plus petits, et seule la page rendue sait dans quel contexte se
  trouve un paragraphe. Un relevé statique des feuilles de style donnait 95
  règles, presque toutes justes. `pnpm run verifier-typographie` avec
  `pnpm run dev` ouvert, ou en passant l'adresse d'un aperçu. Le pendant
  statique, pour les titres, est `tests/charteTypographie.test.ts`.
- `src/lib/typographyPlugin.js` - French typography transformation (remark + Vite plugin)
- `src/lib/faqPlugin.js` - FAQ accordion transformation
- `src/lib/rehypeWBWPlugins.js` - Wait But Why popup and box plugins
- `src/routes/dangers/+layout.ts` - Page ordering for Dangers section
- `src/routes/api/subscribe/+server.ts` - CiviCRM newsletter subscription
- `translation-info.sh` - Script to track translated content
- `tests/typographyPlugin.test.js` - Tests for typography rules
