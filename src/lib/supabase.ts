// Client Supabase du back office : clé publishable seulement, session de
// l'utilisateur (RLS du staff et MFA appliquées côté base). Aucune clé de
// service ici. Côté serveur (rendu SSR), pas de session : les pages
// protégées attendent le navigateur.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env['VITE_SUPABASE_URL'] as string | undefined;
const key = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] as string | undefined;

if (!url || !key) {
  throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY manquent : copiez .env.example en .env.local.');
}
if (key.startsWith('sb_secret_') || key.includes('service_role')) {
  throw new Error('Clé secrète refusée dans le back office : utilisez la clé publishable.');
}

// Arrivée par un lien d'e-mail (invitation, mot de passe oublié) : l'adresse
// est lue avant que le client ne la consomme. Le choix du mot de passe reste
// demandé jusqu'à ce qu'il soit fait, même après un rechargement de la page.
const LINK_KEY = 'afrolingo-backoffice-choisir-mot-de-passe';
let linkError: string | null = null;
// Lien « à confirmer » (modèle d'e-mail du back office : ?token_hash=…&type=…).
// Rien n'est consommé à l'ouverture de la page : un robot qui précharge le lien
// (antivirus, aperçu de messagerie) ne le rend pas inutilisable. Le jeton n'est
// échangé qu'au clic sur « Continuer ».
export type EmailConfirmation = { tokenHash: string; type: 'recovery' | 'invite' | 'magiclink' };
let pendingConfirmation: EmailConfirmation | null = null;
function readEmailLink() {
  if (typeof window === 'undefined') return;
  const query = new URLSearchParams(window.location.search);
  const tokenHash = query.get('token_hash');
  const linkType = query.get('type');
  if (tokenHash && (linkType === 'recovery' || linkType === 'invite' || linkType === 'magiclink')) {
    pendingConfirmation = { tokenHash, type: linkType };
  }
  const params = new URLSearchParams(window.location.hash.slice(1));
  const type = params.get('type');
  if ((type === 'recovery' || type === 'invite') && params.get('access_token')) {
    window.sessionStorage.setItem(LINK_KEY, '1');
  }
  const error = params.get('error_code') ?? params.get('error');
  if (error) {
    linkError = error;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
readEmailLink();

export function mustChoosePassword(): boolean {
  return typeof window !== 'undefined' && window.sessionStorage.getItem(LINK_KEY) === '1';
}
export function setMustChoosePassword(value: boolean) {
  if (typeof window === 'undefined') return;
  if (value) window.sessionStorage.setItem(LINK_KEY, '1');
  else window.sessionStorage.removeItem(LINK_KEY);
}
export function pendingEmailConfirmation(): EmailConfirmation | null {
  return pendingConfirmation;
}
export function clearPendingEmailConfirmation() {
  pendingConfirmation = null;
}
/** Code d'erreur d'un lien d'e-mail refusé (expiré, déjà utilisé) à l'ouverture de la page. */
export function emailLinkError(): string | null {
  return linkError;
}

// Rendu serveur sous Node < 22 : pas de WebSocket natif. Le temps réel ne sert
// jamais côté serveur ; une classe vide évite l'erreur à la création du client.
class NoWebSocket {
  constructor() {
    throw new Error('Temps réel indisponible côté serveur');
  }
}
const transport = typeof WebSocket === 'undefined' ? (NoWebSocket as unknown as typeof WebSocket) : undefined;

export const supabase: SupabaseClient<Database> = createClient<Database>(url, key, {
  ...(transport ? { realtime: { transport } } : {}),
  auth: {
    persistSession: typeof window !== 'undefined',
    autoRefreshToken: typeof window !== 'undefined',
    storageKey: 'afrolingo-backoffice-auth',
  },
});

export const SUPABASE_URL = url;

// Cible de la session : la pile locale, ou un projet Supabase en ligne
// (bandeau « PRODUCTION » dans l'interface).
const host = new URL(url).hostname;
export const IS_LOCAL_BACKEND = host === '127.0.0.1' || host === 'localhost' || host.endsWith('.localhost');
export const BACKEND_PROJECT = IS_LOCAL_BACKEND ? 'local' : host.split('.')[0] ?? host;
