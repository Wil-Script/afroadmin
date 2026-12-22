# Mettre le back office en ligne sur Vercel

## Dépôt public : à lire d'abord

- **Ce code ne contient aucun secret.** L'adresse du projet Supabase et sa clé
  publishable ne sont pas écrites dans le code : elles se posent dans Vercel.
- **La sécurité repose sur le serveur**, pas sur le code du back office :
  règles d'accès de la base (RLS), rôles du staff, double authentification (MFA)
  obligatoire. Lire ce code ne donne accès à rien.
- **Ne jamais committer de fichier `.env`** (`.env.local`, `.env.production`…).
  Le `.gitignore` les exclut déjà ; seul `.env.example`, vide, est suivi.
- Ne jamais mettre dans Vercel ni dans le code une clé secrète Supabase
  (`sb_secret_…`, `service_role`), une clé R2 ou une clé de paiement : le back
  office refuse de démarrer avec une clé secrète.
- **Un dépôt privé reste préférable** si c'est possible (GitHub permet de
  connecter un dépôt privé à Vercel gratuitement).

## 1. Importer le projet

1. Mettre ce dossier dans un dépôt GitHub, puis dans Vercel : **Add New… >
   Project**, choisir le dépôt.
2. Réglages de build (déjà donnés par `vercel.json`, rien à changer) :
   - Framework : laisser la détection automatique (le build produit lui-même
     la sortie Vercel).
   - Install : `bun install --frozen-lockfile`
   - Build : `bun run build`
   - Pas de dossier de sortie à renseigner.
3. Ce n'est pas un site statique : il tourne avec une petite fonction serveur
   Vercel (rendu des pages). Ne pas ajouter de réécriture « tout vers
   index.html ».

## 2. Variables d'environnement

Dans Vercel : **Settings > Environment Variables**, pour Production (et
Preview si besoin). Seulement ces deux-là :

| Nom | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | l'URL du projet Supabase : `https://<ref>.supabase.co` (Supabase > Project Settings > Data API) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | la clé **publishable** (`sb_publishable_…`), Supabase > Project Settings > API Keys |

Aucune autre variable. Après tout changement de variable, relancer un
déploiement (Deployments > Redeploy) : elles sont lues au build.

## 3. Sécurité de l'hébergement (déjà en place)

- Sur Vercel, le serveur du back office ajoute à chaque page une CSP (connexions
  vers Supabase et vers les liens signés des médias R2 seulement),
  l'interdiction d'affichage dans un cadre (`X-Frame-Options: DENY`,
  `frame-ancestors 'none'`), `nosniff`, `Referrer-Policy: no-referrer` et
  `Permissions-Policy`.
- `vercel.json` ajoute les mêmes en-têtes de base et HSTS sur les fichiers.

## 4. À régler APRÈS la première mise en ligne

Avec l'adresse donnée par Vercel (par exemple `https://afrolingo-bo.vercel.app`).
C'est Alex ou le manager qui le fait, dans le tableau de bord Supabase. **Avant
ces réglages, la connexion et l'envoi de médias seront refusés depuis Vercel.**

1. **Supabase > Authentication > URL Configuration**
   - *Site URL* : l'adresse Vercel.
   - *Redirect URLs* : ajouter `https://<adresse>/**`. Garder les entrées
     actuelles (adresses locales du back office) tant qu'elles servent.
2. **Supabase > Edge Functions > Secrets**
   - `ALLOWED_ORIGINS` : **ajouter** l'adresse Vercel à la liste existante
     (séparée par une virgule), sans retirer les autres.
   - `STAFF_INVITE_REDIRECT_URL` : la **remplacer** par l'adresse Vercel (lien
     des invitations envoyées aux nouveaux membres du staff).
3. Tester : se connecter, ouvrir une fiche avec un média (aperçu), envoyer un
   petit fichier.

## 5. Comptes

Aucun compte à créer : chacun se connecte avec ses identifiants staff actuels,
puis le code de son application d'authentification (MFA).

## Développement local (facultatif)

`bun install`, copier `.env.example` en `.env.local`, le remplir, puis
`bun run dev`. Tests : `bun run test` (avec les deux variables posées).
