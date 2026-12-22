# Afrolingo — back office

Back office de l'équipe Afrolingo : on y prépare et publie les contenus de
l'application (langues, dictionnaire, parcours, challenges, contes, proverbes,
médias…), on suit les apprenants, les demandes et les statistiques.

Réservé au staff : **pas d'inscription libre**, double authentification (MFA
par application, code TOTP) **obligatoire** pour tout le monde.

## Écrans et rôles

Trois rôles, du plus restreint au plus large. Chaque rôle a aussi tout ce
qu'ont les rôles au-dessus de lui dans cette liste.

| Rôle | Ce qu'il peut faire |
|---|---|
| `reviewer` (relecteur) | Tableau de bord, activité, statistiques. Relire les contenus (langues, faits marquants, histoire, dictionnaire, contes, proverbes, parcours, challenges) et les passer « à revoir » ou « prêts ». Ne peut pas modifier une leçon publiée. |
| `content_admin` (admin contenu) | Créer, modifier, publier les contenus. Médias (sons, images, animations), enseignants, demandes de langues, badges et mascottes, FAQ. |
| `super_admin` | Utilisateurs (apprenants et abonnements), paiements, administrateurs (invitations, rôles, réinitialisation de la MFA), paramètres. |

Le menu n'affiche que les écrans du rôle. Mais **c'est le serveur qui décide** :
chaque appel est revérifié côté base (rôle et MFA), le menu n'est qu'un confort.

## Architecture en bref

- **Interface** : React + TanStack Start (rendu par une petite fonction
  serveur), construit avec Vite. Styles dans `src/styles.css`.
- **Données** : client Supabase (`src/lib/supabase.ts`). Le back office lit et
  écrit par des fonctions de la base exposées dans le schéma `api`
  (`admin_get_stats`, `admin_list_…`, `admin_upsert_…`, etc.), pas directement
  dans les tables.
- **Edge Functions** utilisées :
  - `admin-media-upload` : envoi d'un média vers le stockage R2 ;
  - `admin-media-preview` : aperçu des médias par liens signés de courte durée ;
  - `admin-invite-staff` : invitation d'un nouveau membre du staff.
- **Aucune clé secrète dans le navigateur** : seulement l'URL du projet et sa
  clé *publishable*. Le back office refuse de démarrer avec une clé secrète.
- **Sécurité côté serveur** : règles d'accès sur chaque table (RLS), fonctions
  réservées au staff, session de niveau `aal2` (MFA validée) exigée, journal des
  actions.

## Lier le back office à Supabase

### 1. Les deux variables

| Variable | Où la trouver dans Supabase |
|---|---|
| `VITE_SUPABASE_URL` | Project Settings > Data API : *Project URL* (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Project Settings > API Keys : *Publishable key* (`sb_publishable_…`) |

En local, dans `.env.local` (copie de `.env.example`). En ligne, dans les
variables d'environnement de l'hébergeur. Ne jamais committer de fichier `.env`.

### 2. Côté projet Supabase (déjà fait si la base vient des migrations Afrolingo)

- **Schémas exposés** (Project Settings > Data API > Exposed schemas) : `api` et
  `edge` doivent y figurer.
- **Authentication > URL Configuration** :
  - *Site URL* : l'adresse du back office ;
  - *Redirect URLs* : `https://<adresse-du-back-office>/**` (et l'adresse
    locale si on développe en local, par exemple `http://localhost:8080/**`).
  Les liens « mot de passe oublié » et d'invitation y renvoient.
- **Secrets des Edge Functions** (Edge Functions > Secrets) utiles au back
  office :
  - `ALLOWED_ORIGINS` : liste des adresses autorisées à appeler les fonctions
    (séparées par des virgules) ; y mettre l'adresse du back office ;
  - `STAFF_INVITE_REDIRECT_URL` : adresse du back office où arrive le lien
    d'invitation.

### 3. Comptes du staff

- Un nouvel administrateur est **invité par un `super_admin`** depuis l'écran
  *Administrateurs* (e-mail + rôle).
- Il reçoit un e-mail, choisit son mot de passe (12 caractères minimum), puis
  active la MFA en scannant un QR code avec son application
  d'authentification.
- Il n'y a pas d'inscription libre. Le tout premier `super_admin` d'un projet
  neuf se crée côté serveur, par l'équipe backend.

## Lancer en local

Prérequis : [Bun](https://bun.sh) (ou Node.js 22+ avec npm).

```sh
bun install
cp .env.example .env.local   # puis remplir les deux variables
bun run dev                  # http://localhost:8080
```

- Build de production : `bun run build`
- Tests unitaires : `bun run test` (avec les deux variables posées)
- Vérification des types : `npx tsc --noEmit`

Si `VITE_SUPABASE_URL` ne pointe pas vers une adresse locale, un bandeau rouge
« PRODUCTION » rappelle que l'on travaille sur les vraies données.

## Mise en ligne

Voir [`DEPLOIEMENT-VERCEL.md`](DEPLOIEMENT-VERCEL.md).

## Dépannage

| Symptôme | Cause habituelle |
|---|---|
| Connexion refusée, ou le lien de l'e-mail ramène à l'écran de connexion | L'adresse du back office n'est pas dans *Authentication > URL Configuration* (Site URL / Redirect URLs). |
| « Lien expiré ou déjà utilisé » | Le lien a déjà servi (certaines messageries l'ouvrent pour l'analyser) : en redemander un. |
| Envoi ou aperçu de média refusé | L'adresse du back office manque dans le secret `ALLOWED_ORIGINS`. |
| Code MFA refusé | L'heure du téléphone n'est pas réglée automatiquement : activer la mise à l'heure automatique. |
| « Accès refusé : votre rôle ou votre double authentification… » | Le rôle du compte ne permet pas cette action, ou la session a perdu sa validation MFA : se reconnecter. |
| Le back office ne démarre pas (variables manquantes) | `.env.local` absent en local, ou variables non posées chez l'hébergeur (puis redéployer). |

## Sécurité

Ce dépôt ne contient aucun secret. L'accès aux données repose entièrement sur
le serveur (RLS, rôles, MFA). Pour signaler un problème de sécurité, écrire à
l'équipe Afrolingo plutôt que d'ouvrir un ticket public.
