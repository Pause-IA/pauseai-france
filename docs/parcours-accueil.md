# Le parcours d'accueil des bénévoles

De l'inscription sur le site au rendez-vous avec l'équipe d'accueil : qui reçoit
quoi, quand, et ce qui se passe si un service tombe.

Le code vit dans `src/lib/onboarding/` (règles partagées navigateur et serveur),
`src/lib/server/rejoindre.ts` (inscription), `src/lib/server/permanences.ts`
(rendez-vous) et `src/lib/onboarding/emails.ts` (tous les messages).

## 1. Vue d'ensemble

```mermaid
flowchart TD
    A[Formulaire /rejoindre ou /groupes-locaux] --> B[Écran 1 : coordonnées]
    B -->|étape 1| C[CiviCRM : contact + groupe Bénévoles]
    C --> D[Écran 2 : précisions]
    D --> E[Écran 3 : Discord]
    E -->|étape 2| F[Notion : une ligne complète]
    F --> G[Discord #bienvenue, par automatisation Notion]
    F --> H[E-mail de bienvenue au bénévole]
    F --> I[Fiche à une équipe]
    H --> J[Écran 4 : et maintenant ?]
    J -->|groupe actif à 35 km ou moins| K[Le groupe écrit]
    J -->|aucun groupe, en veut un| L[Choisir un créneau]
    J -->|n'en veut pas| M[Discord]
```

L'inscription envoie **toujours deux e-mails** : un au bénévole, un à une
équipe. Jamais plus, jamais moins.

## 2. Qui reçoit la fiche

```mermaid
flowchart LR
    A[Ville saisie] --> B{Groupe actif<br/>à 35 km ou moins ?}
    B -->|oui| C[ville@pauseia.fr]
    B -->|non| D[onboarding@pauseia.fr]
    C --> E{Référent·e ?}
    D --> E
    E -->|oui| F[+ initiatives@pauseia.fr]
    E -->|non| G[Destinataire seul]
```

La fiche dit aussi **ce qui a été promis au bénévole**, pour que l'équipe sache
si quelqu'un doit relancer : « les référents vont vous écrire », « un créneau lui
a été proposé », ou « personne n'a promis de la recontacter ».

## 3. Les trois suites possibles

| Situation                     | Message au bénévole                | Qui agit ensuite                             |
| ----------------------------- | ---------------------------------- | -------------------------------------------- |
| Groupe actif à 35 km ou moins | « les référents vont vous écrire » | les référents du groupe                      |
| Aucun groupe, en veut un      | créneau de 30 minutes proposé      | le bénévole réserve, sinon l'accueil relance |
| Aucun groupe, n'en veut pas   | le Discord comme premier pas       | personne, et c'est assumé                    |

La règle tient dans `suiteDe()` (`src/lib/onboarding/parcours.ts`).

## 4. Le rendez-vous

```mermaid
sequenceDiagram
    participant V as Visiteur
    participant S as Site
    participant N as Notion
    participant B as Verrou (Blobs)
    participant M as Bénévole
    V->>S: Ouvre /rejoindre/rendez-vous
    S->>N: Permanences + contributeurs (cache 5 min)
    S->>B: Créneaux déjà pris
    S-->>V: Calendrier des 14 prochains jours
    V->>S: Choisit un créneau
    S->>B: Prend le verrou (écriture conditionnelle)
    alt Verrou refusé
        S-->>V: Créneau déjà pris, la liste se rafraîchit
    else Verrou obtenu
        S->>S: Crée la salle de visio
        S->>M: Fiche + invitation + lien d'annulation
        S->>V: Confirmation + invitation + lien d'annulation
    end
```

Le verrou est une **écriture conditionnelle** : deux personnes qui cliquent à la
même seconde, une seule passe. Il garde le strict nécessaire pour prévenir les
deux en cas d'annulation, et s'efface au bout de trente jours.

## 5. L'annulation

```mermaid
flowchart TD
    A[Lien reçu par e-mail] --> B[Page d'annulation]
    B -->|clic sur le bouton| C[Vérification du jeton signé]
    C -->|invalide ou périmé| D[« Ce lien n'est plus valable »]
    C -->|valide| E[Créneau libéré]
    E --> F[E-mail aux deux personnes]
    E --> G[Événement d'annulation : le rendez-vous quitte les agendas]
```

Rien ne se passe à **l'ouverture** du lien, seulement au clic : les antivirus de
messagerie ouvrent les liens qu'ils inspectent, et un rendez-vous annulé par un
scanner serait perdu sans que personne le sache.

## 6. Ce qui se passe quand un service tombe

| Service              | Conséquence                                         | Ce qui continue              |
| -------------------- | --------------------------------------------------- | ---------------------------- |
| CiviCRM              | contact non créé, réessayé à l'envoi final          | Notion, e-mails              |
| Notion (inscription) | pas de ligne, donc pas de message Discord           | CiviCRM, e-mails             |
| SMTP                 | personne n'est prévenu, c'est journalisé            | CiviCRM, Notion              |
| Notion (permanences) | la page affiche « panne » et l'adresse de l'accueil | le reste du site             |
| Verrous (Blobs)      | la réservation passe quand même                     | tout, au risque d'un doublon |

Une erreur 503 n'est rendue que si **tout** ce qui a été tenté a échoué. Les
journaux ne contiennent aucune donnée personnelle.

## 7. Ce qui est protégé, et ce qui ne l'est pas

Protégé : la double réservation d'un même créneau, le double envoi du formulaire
(un verrou par adresse et par jour), le double clic sur l'annulation, les robots
(champ piège), le nombre d'appels par adresse IP.

Non protégé, et assumé : quelqu'un qui abandonne entre l'écran 1 et l'envoi final
existe dans CiviCRM sans que personne en soit averti ; la limitation de débit vit
en mémoire, donc séparément sur chaque instance Netlify ; et la promesse « les
référents vont vous écrire » dépend d'un humain qui lit `ville@pauseia.fr`.
