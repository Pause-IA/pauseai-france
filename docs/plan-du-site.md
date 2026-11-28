# Plan du site, pauseia.fr

> **Document généré.** Ne pas le modifier à la main : relancer
> `pnpm run plan-du-site`. Il est reconstruit à partir des routes,
> du menu principal, du pied de page et des articles du dépôt, donc il ne
> peut pas diverger du site.
>
> Dernière génération : 2026-11-28.

Ce document décrit le site **réel**. Le plan _souhaité_ est une décision
d'équipe et se tient ailleurs.

## En un coup d’œil

- **41 pages** (hors routes dynamiques), chacune en français et en anglais via le préfixe `/fr` ou `/en`
- **7 gabarits dynamiques** (articles, campagnes, dangers…)
- **37 articles** en Markdown dans `src/posts`
- **23 pages hors menu** : en ligne, mais qu’aucun menu ni pied de page n’atteint

## Arborescence depuis le menu principal

Les pages en pointillés sortent du site. Les pages orangées existent mais
ne sont atteignables par aucun menu.

```mermaid
flowchart LR
  accueil(["Accueil /"])
  accueil --> g0["Comprendre"]
  g0 --> n1["Le risque de perte de contrôle<br/><small>/comprendre-le-risque</small>"]
  g0 --> n2["Ressources<br/><small>/ressources</small>"]
  g0 --> n3["La fresque des risques de l’IA<br/><small>/fresque</small>"]
  g0 --> n4["Idées reçues<br/><small>/idees-recues</small>"]
  accueil --> g1["Agir"]
  g1 --> n5["Écrire à vos élus<br/><small>/ecrire-a-mes-elus</small>"]
  g1 --> n6["Signer l’appel<br/><small>/declaration</small>"]
  g1 --> n7["Groupes locaux<br/><small>/groupes-locaux</small>"]
  g1 --> n8["Toutes les façons d’agir<br/><small>/agir</small>"]
  accueil --> g2["Campagnes"]
  g2 --> n9["Au bord de la perte de contrôle<br/><small>/perte-de-controle</small>"]
  g2 --> n10["L’IA ne détruira pas QUE votre emploi<br/><small>/emploi-ia</small>"]
  g2 --> n11["Toutes nos campagnes<br/><small>/campagnes</small>"]
  accueil --> g3["À propos"]
  g3 --> n12["Qui sommes-nous ?<br/><small>/qui-sommes-nous</small>"]
  g3 --> n13["Que demandons-nous ?<br/><small>/propositions</small>"]
  g3 --> n14["FAQ<br/><small>/faq</small>"]
  accueil -.-> orph["Hors menu"]
  orph -.-> n15["/articles/ce-que-lia-fait-au-travail"]
  class n15 orpheline
  orph -.-> n16["/articles/pas-de-pilote"]
  class n16 orpheline
  orph -.-> n17["/articles/remplacer-humain"]
  class n17 orpheline
  orph -.-> n18["/campagne-modele"]
  class n18 orpheline
  orph -.-> n19["/declaration/confirmer"]
  class n19 orpheline
  orph -.-> n20["/declaration/signataires"]
  class n20 orpheline
  orph -.-> n21["/emploi-ia/merci"]
  class n21 orpheline
  orph -.-> n22["/emploi-ia/questionnaire"]
  class n22 orpheline
  orph -.-> n23["/g7-2026"]
  class n23 orpheline
  orph -.-> n24["/geneve-2026"]
  class n24 orpheline
  orph -.-> n25["/guide"]
  class n25 orpheline
  orph -.-> n26["/guide-court"]
  class n26 orpheline
  orph -.-> n27["/merci"]
  class n27 orpheline
  orph -.-> n28["/modeles"]
  class n28 orpheline
  orph -.-> n29["/municipales-2026"]
  class n29 orpheline
  orph -.-> n30["/plan-du-site"]
  class n30 orpheline
  orph -.-> n31["/posts"]
  class n31 orpheline
  orph -.-> n32["/ressources-decideurs"]
  class n32 orpheline
  orph -.-> n33["/senat2025"]
  class n33 orpheline
  orph -.-> n34["/sensibiliser-votre-entourage"]
  class n34 orpheline
  orph -.-> n35["/sommet-ia-2026"]
  class n35 orpheline
  orph -.-> n36["/tribunes/le-monde-octobre-2026"]
  class n36 orpheline
  orph -.-> n37["/une-ia-sest-echappee"]
  class n37 orpheline
  classDef externe stroke-dasharray: 4 3
  classDef orpheline fill:#fff5e8,stroke:#ff9416
```

## Menu principal

### Comprendre

| Page                           | Chemin                  |
| ------------------------------ | ----------------------- |
| Le risque de perte de contrôle | `/comprendre-le-risque` |
| Ressources                     | `/ressources`           |
| La fresque des risques de l’IA | `/fresque`              |
| Idées reçues                   | `/idees-recues`         |

### Agir

| Page                     | Chemin               |
| ------------------------ | -------------------- |
| Écrire à vos élus        | `/ecrire-a-mes-elus` |
| Signer l’appel           | `/declaration`       |
| Groupes locaux           | `/groupes-locaux`    |
| Toutes les façons d’agir | `/agir`              |

### Campagnes

| Page                                  | Chemin               |
| ------------------------------------- | -------------------- |
| Au bord de la perte de contrôle       | `/perte-de-controle` |
| L’IA ne détruira pas QUE votre emploi | `/emploi-ia`         |
| Toutes nos campagnes                  | `/campagnes`         |

### À propos

| Page                 | Chemin             |
| -------------------- | ------------------ |
| Qui sommes-nous ?    | `/qui-sommes-nous` |
| Que demandons-nous ? | `/propositions`    |
| FAQ                  | `/faq`             |

## Pied de page

### S’informer

| Lien                        | Chemin                                   |
| --------------------------- | ---------------------------------------- |
| Ressources                  | `/ressources`                            |
| Fresque des risques de l’IA | `/fresque`                               |
| Newsletter                  | `/newsletters`                           |
| Blog                        | _externe_, https://pauseia.substack.com/ |

### Agir

| Lien                      | Chemin                                  |
| ------------------------- | --------------------------------------- |
| Rejoindre Pause IA        | `/rejoindre`                            |
| Rejoindre un groupe local | `/groupes-locaux`                       |
| Toutes les façons d’agir  | `/agir`                                 |
| Écrire à vos élus         | `/ecrire-a-mes-elus`                    |
| Signer l’appel            | `/declaration`                          |
| Faire un don              | `/dons`                                 |
| Boutique                  | _externe_, https://boutique.pauseia.fr/ |

### Pause IA

| Lien                | Chemin                |
| ------------------- | --------------------- |
| Qui sommes-nous ?   | `/qui-sommes-nous`    |
| Charte des valeurs  | `/charte-des-valeurs` |
| Nos demandes        | `/propositions`       |
| Notre financement   | `/financements`       |
| Espace presse       | `/presse`             |
| Foire aux questions | `/faq`                |
| Offres d’emploi     | `/recrutement-emploi` |

### Informations légales

| Lien                         | Chemin                          |
| ---------------------------- | ------------------------------- |
| Mentions légales             | `/mentions-legales`             |
| Politique de confidentialité | `/politique-de-confidentialite` |

## Pages hors menu

Ces pages sont en ligne et indexées, mais aucun menu ni pied de page n’y
mène. Soit elles méritent une entrée, soit elles sont à retirer, c’est la
matière des tâches « harmoniser menu et pied de page » et « trier les
versions anglaises ». Certaines sont normales : pages d’atterrissage de
campagne, confirmations, remerciements.

- `/articles/ce-que-lia-fait-au-travail`
- `/articles/pas-de-pilote`
- `/articles/remplacer-humain`
- `/campagne-modele`
- `/declaration/confirmer`
- `/declaration/signataires`
- `/emploi-ia/merci`
- `/emploi-ia/questionnaire`
- `/g7-2026`
- `/geneve-2026`
- `/guide`
- `/guide-court`
- `/merci`
- `/modeles`
- `/municipales-2026`
- `/plan-du-site`
- `/posts`
- `/ressources-decideurs`
- `/senat2025`
- `/sensibiliser-votre-entourage`
- `/sommet-ia-2026`
- `/tribunes/le-monde-octobre-2026`
- `/une-ia-sest-echappee`

## Gabarits dynamiques

Une seule route sert toutes les pages d’une famille ; le contenu vient de
`src/posts` ou d’une source de données.

- `/[slug]`
- `/articles/[slug]`
- `/dangers/[slug]`
- `/idees-recues/[slug]`
- `/newsletters/[slug]`
- `/presse/local/[slug]`
- `/presse/national/[slug]`

## Articles

| Titre                                                        | Fichier                                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Toutes les façons d’agir                                     | `src/posts/agir.md`                                                            |
| Une IA s’est échappée de son test et a piraté une entreprise | `src/posts/articles/2026-08-10-incident-openai-hugging-face.md`                |
| Personne ne contrôle l’IA, le danger est imminent            | `src/posts/articles/2026-09-15-personne-ne-controle-lia.md`                    |
| Non, course et sécurité ne sont plus compatibles             | `src/posts/articles/2026-09-17-course-et-securite-ne-sont-plus-compatibles.md` |
| Charte des valeurs                                           | `src/posts/charte-des-valeurs.md`                                              |
| Dangers économiques et matériels                             | `src/posts/dangers/economiques-et-materiels.md`                                |
| Dangers pour l’humanité                                      | `src/posts/dangers/pour-l'humanite.md`                                         |
| Dangers pour la société                                      | `src/posts/dangers/pour-la-societe.md`                                         |
| Dangers pour les individus                                   | `src/posts/dangers/pour-les-individus.md`                                      |
| All the ways to act                                          | `src/posts/en/agir.md`                                                         |
| An AI escaped its test and hacked a company                  | `src/posts/en/articles/2026-08-10-incident-openai-hugging-face.md`             |
| Values Charter                                               | `src/posts/en/charte-des-valeurs.md`                                           |
| Economic and Material Dangers                                | `src/posts/en/dangers/economic-and-material.md`                                |
| Dangers for Humanity                                         | `src/posts/en/dangers/for-humanity.md`                                         |
| Dangers for Individuals                                      | `src/posts/en/dangers/for-individuals.md`                                      |
| Dangers for Society                                          | `src/posts/en/dangers/for-society.md`                                          |
| FAQ                                                          | `src/posts/en/faq.md`                                                          |
| Our funding                                                  | `src/posts/en/financements.md`                                                 |
| AI governance: the efforts under way                         | `src/posts/en/gouvernance-ia-demarches.md`                                     |
| Legal Notices                                                | `src/posts/en/mentions-legales.md`                                             |
| Privacy Policy                                               | `src/posts/en/politique-de-confidentialite.md`                                 |
| What do we ask for?                                          | `src/posts/en/propositions.md`                                                 |
| Who Are We?                                                  | `src/posts/en/qui-sommes-nous.md`                                              |
| Share our messages                                           | `src/posts/en/relayer-nos-messages.md`                                         |
| FAQ                                                          | `src/posts/faq.md`                                                             |
| Notre financement                                            | `src/posts/financements.md`                                                    |
| Gouvernance de l’IA : les démarches engagées                 | `src/posts/gouvernance-ia-demarches.md`                                        |
| Guide de sensibilisation                                     | `src/posts/guide-sensibilisation.md`                                           |
| Mentions légales                                             | `src/posts/mentions-legales.md`                                                |
| Politique de confidentialité                                 | `src/posts/politique-de-confidentialite.md`                                    |
| Que demandons-nous ?                                         | `src/posts/propositions.md`                                                    |
| Qui sommes-nous ?                                            | `src/posts/qui-sommes-nous.md`                                                 |
| Relayer nos messages                                         | `src/posts/relayer-nos-messages.md`                                            |
| Vidéos                                                       | `src/posts/videos.md`                                                          |
| Tests Wait but why                                           | `src/posts/waitbutwhy-test.md`                                                 |
| Wait But Why - IA - Partie 1                                 | `src/posts/waitbutwhy1.md`                                                     |
| Wait But Why - IA - Partie 2                                 | `src/posts/waitbutwhy2.md`                                                     |
