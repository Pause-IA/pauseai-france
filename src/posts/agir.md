---
title: Toutes les façons d’agir
rubrique: agir
modele: standard
description: Les actions les plus utiles pour aider à garder l’IA sous contrôle, de 5 minutes à un engagement durable.
---

<script lang="ts">
  import { page } from '$app/stores'
  import { onMount } from 'svelte'
  import { counts } from '$lib/declaration'
  import LumaCalendar from '$lib/components/campaign/LumaCalendar.svelte'
  $: lang = $page.params.lang ?? 'fr'

  // Le nombre de signataires est lu à l'affichage, jamais écrit en dur : un
  // chiffre figé se périme en silence et finit par mentir. La carte se lit
  // très bien sans lui, donc une panne de l'API ne casse rien.
  let signataires: number | null = null
  onMount(async () => {
    try {
      const r = await fetch('/api/declaration')
      if (!r.ok) return
      signataires = counts(await r.json()).worldCount
    } catch {
      // On garde la formulation sans chiffre.
    }
  })
  const nombre = (n: number) => new Intl.NumberFormat('fr-FR').format(n)
</script>

Les IA les plus puissantes sont développées plus vite qu'on ne sait les contrôler. Pause IA demande une pause sur leur développement, le temps d'établir des règles sûres.

Une large majorité de Français veut ralentir ou mieux encadrer cette course : seuls 8 % souhaitent l'accélérer ([enquête OpinionWay pour le CeSIA](https://cesia.org/fr/publications/sondage-ia-2026/), avril 2026). Pourtant, peu de personnes passent à l'action. **C'est cet écart que vous pouvez combler.**

Une décision politique bascule quand assez de gens la portent. Les actions qui suivent sont celles qui y pèsent le plus, et la plupart demandent quelques minutes.

<a class="action-card vedette" href="/{lang}/ecrire-a-mes-elus">
  <span class="ac-emoji">✉️</span>
  <strong>Écrire à vos élus</strong>
  <small>Un modèle d'e-mail prêt à personnaliser, pour votre député, votre sénateur ou votre eurodéputé.</small>
  <em class="ac-why"><strong>Pourquoi :</strong> Un message personnel, venu d'un électeur de sa circonscription, retient plus l'attention qu'un courrier générique. Et sur l'IA, les parlementaires en reçoivent encore très peu.</em>
  <span class="ac-cta">Écrire mon message</span>
</a>

## En quelques minutes

<div class="action-grid">
  <a class="action-card" href="/{lang}/declaration">
    <span class="ac-emoji">✍️</span>
    <strong>Signer l'appel</strong>
    <span class="ac-duree">1 min</span>
    <small>{#if signataires}Rejoignez les {nombre(signataires)} signataires qui demandent une pause sur le développement des IA les plus dangereuses.{:else}Ajoutez votre nom à l'appel pour une pause sur le développement des IA les plus dangereuses.{/if}</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Face à un décideur, le nombre de signatures est l'argument qu'on pose sur la table. Un appel porté par des milliers de personnes n'est plus l'avis d'une association.</em>
  </a>
  <a class="action-card" href="/{lang}/dons">
    <span class="ac-emoji">💶</span>
    <strong>Faire un don</strong>
    <small>Votre don finance des déplacements, du matériel de campagne et du temps de travail.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Nous n'acceptons aucun financement des entreprises d'IA ni des États engagés dans la course. C'est ce qui garantit notre indépendance, et ça repose sur vous.</em>
  </a>
  <a class="action-card" href="/{lang}/relayer-nos-messages">
    <span class="ac-emoji">📣</span>
    <strong>Relayer nos messages</strong>
    <small>Partager nos publications, là où vous êtes déjà.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Un contenu partagé par une personne réelle touche bien plus de monde que s'il reste sur notre page.</em>
  </a>
</div>

## Pour aller plus loin

<div class="action-grid">
  <a class="action-card" href="/{lang}/rejoindre">
    <span class="ac-emoji">✊</span>
    <strong>Rejoindre Pause IA</strong>
    <small>Adhérer à l'association : la cotisation la plus fréquente est de 2 € par mois.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Chaque membre de plus rend notre voix plus difficile à ignorer, pour les élus comme pour les journalistes.</em>
  </a>
  <a class="action-card" href="/{lang}/groupes-locaux">
    <span class="ac-emoji">📍</span>
    <strong>Agir près de chez vous</strong>
    <small>Rejoindre un groupe local, ou créer le vôtre.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Une action de rue touche des gens qu'on ne croise pas sur les réseaux, et la presse locale la couvre.</em>
  </a>
  <a class="action-card" href="/sensibiliser-votre-entourage">
    <span class="ac-emoji">🗣️</span>
    <strong>Sensibiliser votre entourage</strong>
    <small>Nos guides pour aborder le sujet autour de vous.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> On change rarement d'avis en lisant un inconnu. On en change en parlant à quelqu'un en qui on a confiance.</em>
  </a>
  <a class="action-card" href="/{lang}/fresque">
    <span class="ac-emoji">🧩</span>
    <strong>Animer la Fresque des risques de l'IA</strong>
    <span class="ac-duree">3 h</span>
    <small>Un atelier en groupe autour d'un jeu de cartes, des capacités de l'IA à ses risques, jusqu'aux solutions.</small>
    <em class="ac-why"><strong>Pourquoi :</strong> Trois heures autour d'une table font comprendre ce qu'un article ne fait pas comprendre, et les participants repartent capables de l'expliquer à leur tour.</em>
  </a>
</div>

## Les prochains événements

<LumaCalendar
  calendarId="cal-PLtig5in051g5mM"
  title="Calendrier des événements Pause IA"
  calendarUrl="https://luma.com/pause-ia"
  calendarLinkLabel="Voir tous les événements sur Luma"
/>

<style>
  /* Trois cartes par ligne : la grille en auto-fill en donnait trois sur
     grand écran mais deux dès qu'on réduisait un peu la fenêtre, ce qui
     cassait l'alignement des deux blocs de la page. Le nombre de colonnes
     est donc fixé, et ne tombe qu'à deux puis une sur les petits écrans. */
  .action-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1rem;
  }

  @media (max-width: 860px) {
    .action-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 560px) {
    .action-grid {
      grid-template-columns: 1fr;
    }
  }

  .action-card {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 1.1rem 1.25rem;
    border: 1px solid var(--border);
    border-radius: 14px;
    background: var(--bg-card);
    text-decoration: none;
    color: var(--text);
    transition:
      transform 0.15s ease,
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  /* L'action la plus efficace sort de la grille et prend toute la largeur,
     au-dessus des deux blocs. Dans une grille de trois, elle ne se
     distinguait que par sa bordure, et un visiteur qui balaie la page n'a
     pas de raison de commencer par elle plutôt que par ses voisines. */
  .action-card.vedette {
    border: 2px solid var(--brand);
    background: var(--panneau-bg);
    margin: 1.5rem 0 0;
  }

  @media (min-width: 720px) {
    .action-card.vedette {
      padding: 1.5rem 1.75rem;
    }

    .action-card.vedette strong {
      font-size: var(--pas-titre-carte);
    }
  }

  /* Appel à l'action : la carte entière est cliquable, mais rien ne le
     disait. Le lien se lit, au lieu de se deviner au survol. */
  .ac-cta {
    margin-top: 0.6rem;
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--accent);
  }

  .action-card:hover .ac-cta {
    text-decoration: underline;
    text-decoration-color: var(--brand);
    text-decoration-thickness: 0.09em;
    text-underline-offset: 0.22em;
  }

  /* Le temps que ça prend, quand il est court ou qu'il faut le savoir. */
  .ac-duree {
    align-self: flex-start;
    padding: 0.1rem 0.5rem;
    border-radius: var(--radius-pill);
    background: rgba(var(--brand-rgb), 0.14);
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--accent);
  }

  .action-card:hover {
    transform: translateY(-2px);
    border-color: var(--brand);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
  }

  .ac-why {
    margin-top: 0.15rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--border);
    font-size: 0.84rem;
    font-style: normal;
    line-height: 1.5;
    color: var(--text-2);
  }

  .ac-emoji {
    font-size: 1.6rem;
  }

  .action-card strong {
    font-size: 1.02rem;
  }

  .action-card small {
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--text-2);
  }

</style>
