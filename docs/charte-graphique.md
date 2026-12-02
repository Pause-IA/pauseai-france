# Charte graphique, Pause IA

Extraite du code du site (`src/app.css`, `src/reset.css`, composants de `src/lib/components`).
Source de vérité : **`src/app.css`**. Toute nouvelle page doit utiliser ces variables CSS,
jamais des valeurs en dur, c'est ce qui garantit le fonctionnement du mode sombre.

> **En cas d'écart, c'est `app.css` qui a raison, et ce fichier qui a tort.** Ce
> document a décrit pendant un temps une palette crème qui n'existait plus :
> `--bg-subtle` y valait encore `#fff5e8`, et il affirmait que le fond de page
> était crème partout sauf sur l'accueil. Les deux étaient faux, et ont conduit
> à peindre des cartes de la couleur supposée du fond. Relu et aligné sur le
> code le 2 décembre 2026. Avant de dessiner quoi que ce soit à partir d'ici,
> vérifier la valeur dans `app.css`.

## 1. Couleurs

### Marque

| Token                | Clair             | Sombre              | Usage                                          |
| -------------------- | ----------------- | ------------------- | ---------------------------------------------- |
| `--brand`            | `#ff9416`         | identique           | Orange Pause IA : boutons, soulignés, puces    |
| `--brand-light`      | `#fff5e8`         | `#2a1f0a`           | Fond orangé très clair                         |
| `--accent`           | `rgb(168, 84, 0)` | `rgb(255, 171, 64)` | Orange foncé : le seul orange lisible en texte |
| `--surface-sombre`   | `rgb(14, 36, 51)` | identique           | Couleur secondaire : fond des bandeaux         |
| `--surface-sombre-2` | `rgb(34, 56, 72)` | identique           | Panneaux et séparateurs sur ce fond            |

> **Le fond de page est blanc** (`--bg`), sur l'accueil comme ailleurs. La page a
> été crème un temps : il n'en reste que la classe `bgWhite`, qui ne sert plus
> qu'à une règle d'impression. `--bg-card` vaut donc `var(--bg)`, c'est-à-dire du
> blanc, et non un blanc cassé.
>
> Conséquence pratique : **`--bg-subtle` ne peut pas servir de fond de carte sur
> une page ordinaire.** C'est la teinte des bandes et des listes, elle se lit
> comme un aplat posé sur le blanc. Une carte posée dessus sans autre signe
> distinctif donne une dalle grise, et une page qui en empile cinquante
> ressemble à un formulaire.

> `--brand` (#ff9416) n'a **jamais** un contraste suffisant pour du texte : 2,2:1
> sur le blanc, en dessous même du seuil des grands caractères. Pour un lien, un
> chiffre ou un sur-titre, c'est `--accent` (4,9:1). `--brand` reste réservé
> aux aplats, boutons, filets, puces, bordures.

> **Couleur secondaire** : `--surface-sombre` est le complément perceptuel de
> `--brand`, calculé en OKLCH et non en HSL, qui n'est pas perceptuellement
> uniforme et désignerait un autre bleu. Sa chroma est volontairement basse
> (0,04 contre 0,173) pour que l'orange reste la seule couleur saturée de la
> page. Contrastes : blanc 15,9:1, `--brand` 7,2:1. Fixe dans les deux thèmes,
> d'où `--on-dark` pour le texte posé dessus.

> **Texte sur un aplat orange** : toujours `--on-brand` (7,9:1). Le blanc n'y
> donne que 2,2:1.

> `--accent` est une couleur de **texte**, pas une surface. En aplat elle
> vire au brun et jure avec le reste : un fond, une bordure ou un état actif
> prennent `--brand`, et un survol `--btn-hover-bg` / `--btn-active-bg`.

### Neutres et surfaces

| Token              | Clair                | Sombre            | Usage                                        |
| ------------------ | -------------------- | ----------------- | -------------------------------------------- |
| `--bg`             | blanc                | `#272727`         | Fond de page                                 |
| `--bg-subtle`      | `rgb(248, 246, 242)` | `rgb(50, 48, 45)` | Fond de bande ou de liste, et des citations  |
| `--bg-card`        | `var(--bg)`, blanc   | `rgb(55, 53, 50)` | Fond de carte / encadré                      |
| `--text`           | noir                 | `#f0f0f0`         | Texte courant                                |
| `--text-2`         | `rgb(112, 107, 100)` | `#a0a8b4`         | Texte secondaire, chapô, légendes            |
| `--text-secondary` | `rgb(109, 104, 97)`  | `#a0a8b4`         | Alias UI (`--text-muted` : `#676e7a` / idem) |
| `--border`         | `rgb(229, 225, 220)` | `#3e4048`         | Bordures et filets                           |
| `--bg-secondary`   | `rgb(249, 247, 243)` | `#303030`         | Fond de zone secondaire (onglets, RIB)       |

> Ces neutres sont **chauds**, et c'est voulu : `app.css` les décrit comme la
> trace de l'ancienne page crème, « une page tiède au lieu d'une page clinique ».
> Un gris froid posé à côté se voit immédiatement.

### Texte sur un fond qui ne change pas

| Token              | Valeur    | Usage                                                            |
| ------------------ | --------- | ---------------------------------------------------------------- |
| `--on-brand`       | `#1a1a1a` | Texte et pictos posés sur un aplat `--brand`                     |
| `--on-brand-muted` | `#3a2600` | Texte secondaire sur un aplat `--brand`                          |
| `--on-dark`        | `#ffffff` | Texte sur un fond sombre fixe : photo, calque noir, orange foncé |

Ces trois tokens ne changent pas d'un thème à l'autre, parce que le fond non plus.

> **Piège** : `--white` et `--black` **s'inversent** en mode sombre (`--white`
> devient `#262626`, `--black` `#f0f0f0`). Ce sont la surface claire et l'encre de
> la page, pas des couleurs fixes. Sur une photo, un calque noir ou un aplat
> orange, c'est `--on-dark` ou `--on-brand`.
> `--brand-rgb` (`255, 148, 22`) donne les composantes de l'orange pour les `rgba()`.

### États

| Token              | Clair     | Sombre    | Usage                           |
| ------------------ | --------- | --------- | ------------------------------- |
| `--success`        | `#2e7d32` | `#6fcf7e` | Texte de confirmation           |
| `--success-bg`     | `#e8f5e9` | `#1d3320` | Fond de bandeau de confirmation |
| `--success-border` | `#a5d6a7` | `#2f5c36` | Bordure associée                |
| `--error`          | `#c0392b` | `#ff8a7a` | Texte d'erreur                  |
| `--error-bg`       | `#fdecee` | `#3a201d` | Fond de bandeau d'erreur        |
| `--error-border`   | `#f6c6cc` | `#5e322d` | Bordure associée                |

Le vert et le rouge signalent un **état** (inscription réussie, paiement refusé).
Un badge décoratif prend l'orange de marque, jamais une couleur d'état.

### Boutons

`--btn-bg` / `--btn-hover-bg` (`#ffa945`) / `--btn-active-bg` (`#e6891d`),
et la variante claire `--btn-alt-*`. Focus visible : contour `#0097d8` de `0.25rem`.

### Accent d'alerte

`#d92d20` (rouge), réservé aux moments critiques d'une chronologie. Pas de rouge
ailleurs dans l'interface.

## 2. Typographie

- Deux polices. Titres : **Libre Franklin** (`--font-heading`), de la lignée
  Franklin Gothic, chasse étroite, proche du poids du logo. Texte :
  **Inter** (`--font-body`), dessinée pour l'écran, hauteur d'x haute.
- Graisses chargées : Libre Franklin 600, 700, 800 ; Inter 400, 500, 600, 700,
  plus les **italiques 400 et 700**. N'employer que celles-là : une graisse non
  chargée est fabriquée par le navigateur en épaississant le trait, et une
  italique absente en penchant le romain. C'était le cas de toutes les
  italiques du site avant cette charte.
- Corps de texte : `1.125rem` (18 px), interligne `1.55`, vérifié dans `app.css`. C'était `1.2rem`
  jusqu'au 12 novembre 2026 : au-dessus de la fourchette retenue pour du texte
  long, la page paraissait écrite en gros.
- `h1`/`h2` : 700, `1.7rem` → `2rem` à partir de 640 px.
- `h3` : 600, `1.5rem`. Pas de pas pour `h4` : il hérite du corps, et une page
  qui en a besoin le pose chez elle, au-dessus de son propre corps de texte.
- Titre de page (`PageHero`) : `clamp(2.3rem, 5vw, 3rem)`. Titres de campagne :
  `clamp(2rem, 5.5vw, 3rem)` pour le h1. Titre de section (`SectionTitle`) :
  `clamp(1.4rem, 3vw, 1.75rem)`.
- **Paliers de titre**, pour ce qui ne relève pas du texte courant : une carte
  ou un bloc a son propre texte, plus petit, et l'échelle globale y écraserait
  tout. Trois paliers, dans `src/app.css` :
  - `--pas-titre-bloc` : `clamp(1.4rem, 3vw, 1.75rem)`, titre de bloc ou de
    section. C'est la valeur qu'appliquait déjà `SectionTitle`.
  - `--pas-titre-carte` : `1.3rem`, titre de carte mise en avant.
  - `--pas-titre-carte-compact` : `1.125rem`, titre de carte dense. C'est la
    taille du corps de texte : le texte d'une carte descend à `1rem`, donc son
    titre reste toujours au-dessus.

  Avant ces paliers, chaque page choisissait son chiffre : vingt-six valeurs
  entre 0,95 et 1,75 rem pour trois intentions. Une page pose un palier, pas un
  nombre.

- **L'échelle est appliquée une seule fois, dans `src/app.css`. Une page ou un
  composant ne refixe pas la taille d'un titre**, sauf à poser un palier. Si le dessin l'exige (titre de
  carte dont le texte est lui aussi plus petit, sur-titre en capitales), la
  surcharge se déclare dans `tests/charteTypographie.test.ts`, avec sa raison.
  Le test refuse toute surcharge non déclarée, et accepte `var(--pas-titre-…)` :
  la règle est vérifiée par la CI, pas seulement écrite ici. Les 80 surcharges
  relevées le 29 novembre 2026 ont toutes été soldées le même jour, converties
  en paliers ou déclarées en exception avec leur raison. La règle ne doit donc
  plus rien à l'indulgence : toute taille de titre posée dans une page sans
  être déclarée fait échouer la CI. Un titre ne descend jamais sous
  la taille du texte qu'il coiffe.
- **Un paragraphe d'article ne descend jamais sous la taille du corps, et un
  titre n'est jamais plus petit que le texte qu'il introduit.** Une carte, une
  légende, un pied d'article ont leur propre échelle, plus petite : c'est leur
  conteneur qui l'autorise, pas une taille posée sur le paragraphe.
  `node scripts/verifier-typographie.mjs` le vérifie sur les pages rendues,
  parce que la règle est contextuelle : seule la page sait si un paragraphe est
  dans une carte ou dans le fil de l'article.
- Chapô : `clamp(1.05rem, 2vw, 1.25rem)`, couleur `--text-2`, largeur max `44rem`.
- Les liens sont soulignés, en `--accent`. Au survol, ils s'assombrissent :
  jamais `--brand`, qui n'est pas lisible en texte.
- Typographie française appliquée automatiquement au Markdown
  (`src/lib/typographyPlugin.js`) : espace fine insécable avant `; ? ! %`,
  insécable avant `:`, guillemets `« »`.

## 3. Rythme et mise en page

- Colonne de contenu : **54 rem** (pages éditoriales et campagnes), **60–66 rem**
  pour les pages larges. Gouttière : `1.5rem` (`1.1rem` en mobile).
- Espacement entre sections : `3.5rem` sur les pages campagne (le global d'`app.css`
  est de 5/10 rem, neutralisé par `CampaignPage`).
- Rayons, par token : `--radius-sm` (8px, champs et petits encadrés),
  `--radius-md` (12px, médias et cartes), `--radius-lg` (16px, grands encadrés),
  `--radius-btn` (0.625rem), `--radius-pill` (999px, badges).
- Ombres, par token : `--shadow-card` (très discrète, sur les encadrés),
  `--shadow-raised` (au survol d'une carte cliquable), `--shadow-brand`
  (bouton principal). Elles sont renforcées en mode sombre.
- Largeurs, par token : `--width-text` (44 rem, corps de texte ; attention, le
  token s'écrit `--width-text` et non `--width-texte`),
  `--width-content` (54 rem, pages éditoriales et campagnes),
  `--width-wide` (62 rem, grilles et cartes). Aucune page ne définit sa propre
  largeur : sept valeurs distinctes coexistaient, elles sont ramenées à ces trois.
- Cibles tactiles : hauteur de bouton `48px` minimum.

## 4. Motifs récurrents

- **Filet de marque** : trait orange de `3rem × 4px`, arrondi, au-dessus du titre de hero.
- **Titre souligné** (`UnderlinedTitle`) : dégradé orange → transparent sur toute la largeur.
- **Callout** (`Callout`) : fond `--bg-subtle`, bordure `2px` `--brand`.
- **Citation** : fond `--bg-subtle`, barre gauche `4px` `--brand`, rayon
  `0.3125rem`. C'est la règle `blockquote` d'`app.css` : les deux vont ensemble,
  le fond seul ne dit rien.
- **Chronologie** : axe vertical orange à 30 % d'opacité, pastilles pleines `--brand`.

### Composants partagés (`$components/ui`)

Toute nouvelle page se compose d'abord avec ces briques, plutôt qu'avec des
styles locaux :

| Composant      | Rôle                                                                     |
| -------------- | ------------------------------------------------------------------------ |
| `Card`         | Carte de la charte. `variant` : `default`, `accent`, `plain`.            |
| `Badge`        | Pastille. `variant` : `brand`, `neutral`, `outline`, `success`, `error`. |
| `PageHero`     | Filet de marque, titre, chapô, actions.                                  |
| `SectionTitle` | Titre de section avec pastille de compte optionnelle.                    |
| `FilterChips`  | Barre de filtres (onglets pilule).                                       |

Les pages campagne gardent leur module dédié (`$components/campaign`), construit
sur les mêmes tokens.

## 5. Mode sombre

Piloté par `data-theme="dark"` sur `<html>`, posé avant le premier rendu par le
script anti-FOUC d'`src/app.html`, et basculé via le store `src/lib/stores/theme.ts`.
Une page conforme n'a **rien de spécifique à écrire** pour le mode sombre si elle
n'utilise que les tokens ci-dessus. Les intégrations tierces (iframes) doivent en
revanche recevoir le thème explicitement, voir `LumaCalendar.svelte`.

## 6. Accessibilité

- Mouvement réduit respecté globalement (`prefers-reduced-motion`).
- Focus visible conservé sur tous les éléments interactifs.
- Toute `iframe` doit porter un `title` descriptif.

## 7. Contrôle automatique

`pnpm lint` exécute **stylelint** en plus de Prettier et ESLint. Trois règles
tiennent la charte :

- `color-no-hex`, aucune couleur en dur hors d'`app.css` ;
- `color-named`, pas de `white` / `black` non plus ;
- pas de `text-align: justify`.

Les seules exceptions, déclarées dans `.stylelintrc.json` : `app.css` (la palette
elle-même), la palette Wait But Why, les fills du logo et les drapeaux SVG.
Le hook de pre-commit lance stylelint sur les fichiers modifiés.

## 8. Version imprimable

Un résumé mis en page de cette charte, nuancier, spécimens typographiques,
briques, vit à côté de ce fichier :

- `docs/charte-graphique.html` : la source, à ouvrir dans un navigateur ;
- `docs/charte-graphique.pdf` : la version à diffuser.

Régénérer le PDF après modification du HTML : `node scripts/charte-pdf.mjs`,
ou simplement imprimer la page en PDF depuis le navigateur (A4, fonds
d'impression activés). Le HTML recopie les valeurs de `src/app.css` pour
pouvoir les montrer ; en cas d'écart, c'est `app.css` qui a raison.
