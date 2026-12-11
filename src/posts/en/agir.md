---
title: All the ways to act
rubrique: agir
modele: standard
description: The most useful actions to help keep AI under control, from 5 minutes to a lasting commitment.
---

<script lang="ts">
  import { page } from '$app/stores'
  import { onMount } from 'svelte'
  import { counts } from '$lib/declaration'
  import LumaCalendar from '$lib/components/campaign/LumaCalendar.svelte'
  $: lang = $page.params.lang ?? 'en'

  // Read at display time, never hard-coded: a frozen number goes stale
  // silently. The card reads fine without it, so an API outage breaks nothing.
  let signataires: number | null = null
  onMount(async () => {
    try {
      const r = await fetch('/api/declaration')
      if (!r.ok) return
      signataires = counts(await r.json()).worldCount
    } catch {
      // Keep the wording without the figure.
    }
  })
  const nombre = (n: number) => new Intl.NumberFormat('en-GB').format(n)
</script>

The most powerful AI systems are being developed faster than anyone knows how to control them. Pause IA is asking for a pause on that development, long enough to put safe rules in place.

A large majority of French people want this race slowed down or better regulated: only 8% want it to go faster ([OpinionWay survey for CeSIA](https://cesia.org/fr/publications/sondage-ia-2026/), April 2026). Yet few people take action. **That is the gap you can close.**

A political decision turns when enough people carry it. The actions below are the ones that weigh most, and most of them take a few minutes.

<a class="action-card vedette" href="/{lang}/ecrire-a-mes-elus">
  <span class="ac-emoji">✉️</span>
  <strong>Write to your representatives</strong>
  <small>A draft email ready to personalise, for your MP, your senator or your MEP.</small>
  <em class="ac-why"><strong>Why it matters:</strong> A personal message from a voter in their constituency gets more attention than a generic letter. And on AI, parliamentarians still receive very few.</em>
  <span class="ac-cta">Write my message</span>
</a>

## In a few minutes

<div class="action-grid">
  <a class="action-card" href="/{lang}/declaration">
    <span class="ac-emoji">✍️</span>
    <strong>Sign the statement</strong>
    <span class="ac-duree">1 min</span>
    <small>{#if signataires}Join the {nombre(signataires)} people calling for a pause on the development of the most dangerous AI systems.{:else}Add your name to the call for a pause on the development of the most dangerous AI systems.{/if}</small>
    <em class="ac-why"><strong>Why it matters:</strong> In front of a decision-maker, the number of signatures is the argument you put on the table. A call carried by thousands of people is no longer one association's opinion.</em>
  </a>
  <a class="action-card" href="/{lang}/dons">
    <span class="ac-emoji">💶</span>
    <strong>Make a donation</strong>
    <small>Your donation pays for travel, campaign materials and working time.</small>
    <em class="ac-why"><strong>Why it matters:</strong> We take no money from AI companies, nor from states racing to build AI. That is what keeps us independent, and it rests on you.</em>
  </a>
  <a class="action-card" href="/{lang}/relayer-nos-messages">
    <span class="ac-emoji">📣</span>
    <strong>Relay our messages</strong>
    <small>Share our posts, where you already are.</small>
    <em class="ac-why"><strong>Why it matters:</strong> Content shared by a real person reaches far more people than it does sitting on our own page.</em>
  </a>
</div>

## Going further

<div class="action-grid">
  <a class="action-card" href="/{lang}/rejoindre">
    <span class="ac-emoji">✊</span>
    <strong>Join Pause IA</strong>
    <small>Become a member: the most common subscription is €2 a month.</small>
    <em class="ac-why"><strong>Why it matters:</strong> Each additional member makes our voice harder to ignore, for elected officials and journalists alike.</em>
  </a>
  <a class="action-card" href="/{lang}/groupes-locaux">
    <span class="ac-emoji">📍</span>
    <strong>Act near you</strong>
    <small>Join a local group, or start your own.</small>
    <em class="ac-why"><strong>Why it matters:</strong> Street action reaches people we never meet online, and the local press covers it.</em>
  </a>
  <a class="action-card" href="/sensibiliser-votre-entourage">
    <span class="ac-emoji">🗣️</span>
    <strong>Talk to people around you</strong>
    <small>Our guides for raising the subject with those close to you.</small>
    <em class="ac-why"><strong>Why it matters:</strong> People rarely change their mind reading a stranger. They change it talking to someone they trust.</em>
  </a>
  <a class="action-card" href="/{lang}/fresque">
    <span class="ac-emoji">🧩</span>
    <strong>Run the AI Risk Fresco</strong>
    <span class="ac-duree">3 h</span>
    <small>A group workshop built around a card game, from what AI can do to its risks and the possible answers.</small>
    <em class="ac-why"><strong>Why it matters:</strong> Three hours around a table make clear what an article does not, and participants leave able to explain it themselves.</em>
  </a>
</div>

## Upcoming events

<LumaCalendar
  calendarId="cal-PLtig5in051g5mM"
  title="Pause AI events calendar"
  calendarUrl="https://luma.com/pause-ia"
  calendarLinkLabel="See all events on Luma"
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
