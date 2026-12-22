// Appels au backend Afrolingo : fonctions du schéma api (admin_*), tables sous
// la RLS du staff et Edge Functions. Les erreurs du backend ont toutes la
// même forme : code PTxxx, message = code stable, details = phrase en français.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Database } from './database.types';

export class ApiError extends Error {
  constructor(public code: string, public status: string, public details: string, public httpStatus?: number) {
    super(details || code);
  }
}

// Erreur qui se reproduira à l'identique si on réessaie : refus (4xx, PT4xx),
// droits, contrainte de la base, fonction absente. Seules les erreurs réseau
// ou serveur (5xx) méritent une nouvelle tentative.
export function isClientError(e: unknown): boolean {
  if (!(e instanceof ApiError)) return false;
  if (e.httpStatus !== undefined) return e.httpStatus >= 400 && e.httpStatus < 500;
  return /^PT4/.test(e.status) || /^(42|23|22)/.test(e.status);
}

// Une seule nouvelle tentative, jamais pour une erreur 4xx.
export const retryPolicy = (failureCount: number, error: unknown) => !isClientError(error) && failureCount < 1;

type PgError = { code?: string; message?: string; details?: string | null; hint?: string | null };

const generic: Record<string, string> = {
  '42501': 'Action non autorisée pour votre compte (droits ou MFA).',
  '23505': 'Cette valeur est déjà utilisée.',
  '23514': 'Une règle de la base refuse ces valeurs.',
  '23503': 'Ce contenu est lié à un autre et ne peut pas être supprimé ou modifié ainsi.',
  '23502': 'Un champ obligatoire est vide.',
  '22P02': 'Valeur invalide.',
  PGRST301: 'Votre session a expiré. Reconnectez-vous.',
  PGRST302: 'Votre session a expiré. Reconnectez-vous.',
  PGRST303: 'Votre session a expiré. Reconnectez-vous.',
};

// Réponse du backend sans phrase : texte selon le statut HTTP porté par le code PTxxx.
const byHttp: Record<string, string> = {
  PT401: 'Votre session a expiré. Reconnectez-vous.',
  PT403: 'Accès refusé : votre rôle ou votre double authentification ne permet pas cette action.',
  PT404: 'Ce contenu n’existe plus.',
  PT409: 'Action impossible dans l’état actuel du contenu (il est peut-être incomplet ou déjà modifié).',
};

export function toApiError(e: PgError | null | undefined): ApiError {
  if (!e) return new ApiError('ERREUR', '', 'Erreur inconnue.');
  const status = e.code ?? '';
  if (status.startsWith('PT')) return new ApiError(e.message ?? 'ERREUR', status, e.details || byHttp[status] || e.message || '');
  const text = generic[status] ?? 'La base a refusé cette action.';
  const extra = e.message && status.startsWith('23') ? ` (${e.message})` : '';
  return new ApiError(e.message ?? 'ERREUR', status, text + extra);
}

export function errorText(e: unknown): string {
  if (e instanceof ApiError) return e.details || e.code;
  if (e instanceof Error) {
    if (/Failed to fetch|NetworkError|Load failed/i.test(e.message)) return 'Le serveur ne répond pas. Vérifiez la connexion, puis réessayez.';
    return e.message;
  }
  return 'Erreur inconnue.';
}

export const api = supabase.schema('api');

// Types générés depuis la base locale (npm run gen:types) : noms de fonctions,
// d'arguments, de tables et de colonnes vérifiés à la compilation.
export type RpcName = keyof Database['api']['Functions'];
export type RpcArgs<F extends RpcName> = Database['api']['Functions'][F]['Args'];
export type TableName = keyof Database['public']['Tables'];
export type Row<T extends TableName> = Database['public']['Tables'][T]['Row'];
export type Column<T extends TableName> = Extract<keyof Row<T>, string>;
export type Insert<T extends TableName> = Database['public']['Tables'][T]['Insert'];
export type Update<T extends TableName> = Database['public']['Tables'][T]['Update'];

export async function rpc<T = any, F extends RpcName = RpcName>(fn: F, args?: RpcArgs<F>): Promise<T> {
  const { data, error } = await (api.rpc as any)(fn, args ?? {});
  if (error) throw toApiError(error);
  return data as T;
}

export type Page<T> = { items: T[]; total: number; limit: number; offset: number };

// Tables (public) : lecture et écriture sous RLS. La table est vérifiée à la
// compilation ; les colonnes écrites viennent des définitions de
// lib/resources.ts, elles-mêmes vérifiées contre les types générés.
// Le constructeur de requête est typé large ici : avec un nom de table
// générique, ses types dépassent ce que TypeScript sait calculer.
const from = (table: TableName): any => supabase.from(table);

export async function select<T = any>(
  table: TableName,
  build: (q: any) => any = (q) => q,
  columns = '*',
): Promise<T[]> {
  const { data, error } = await build(from(table).select(columns));
  if (error) throw toApiError(error);
  return (data ?? []) as T[];
}

// columns : colonnes relues après l'écriture. Une table dont une colonne est
// cachée par les droits (exercises.expected_answer, words.about…) doit
// les nommer, sinon « * » est refusé.
export async function insertRow<T = any, N extends TableName = TableName>(table: N, values: Partial<Insert<N>> | Record<string, unknown>, columns = '*'): Promise<T> {
  const { data, error } = await from(table).insert(values).select(columns).single();
  if (error) throw toApiError(error);
  return data as T;
}

export async function insertRows<N extends TableName>(table: N, values: Insert<N>[]): Promise<void> {
  const { error } = await from(table).insert(values);
  if (error) throw toApiError(error);
}

export async function updateRow<T = any, N extends TableName = TableName>(table: N, match: Record<string, unknown>, values: Partial<Update<N>> | Record<string, unknown>, columns = '*'): Promise<T> {
  let q = from(table).update(values);
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  const { data, error } = await q.select(columns);
  if (error) throw toApiError(error);
  // Aucune ligne modifiée : la RLS a filtré la ligne (droits) ou elle n'existe
  // plus. Sans ce contrôle, l'échec serait silencieux.
  if (!data?.length) throw new ApiError('AUCUNE_LIGNE', '', 'Enregistrement refusé : ce contenu n’existe plus ou votre rôle ne permet pas de le modifier.');
  return data[0] as T;
}

export async function deleteRows(table: TableName, match: Record<string, unknown>): Promise<void> {
  let q = from(table).delete();
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
  const { error } = await q;
  if (error) throw toApiError(error);
}

// Comptage et lecture paginée (médiathèque).
export async function selectPage<T = any>(table: TableName, build: (q: any) => any, columns = '*'): Promise<{ items: T[]; total: number }> {
  const { data, count, error } = await build(from(table).select(columns, { count: 'exact' }));
  if (error) throw toApiError(error);
  return { items: (data ?? []) as T[], total: count ?? 0 };
}

// Edge Functions : supabase-js ajoute la clé publishable et le jeton.
export async function invoke<T = any>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: body as any });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const httpStatus: number = error.context.status;
      let payload: any = null;
      try { payload = await error.context.json(); } catch { /* corps non JSON */ }
      if (httpStatus === 404 && (!payload || payload.code === 'NOT_FOUND' || /function not found/i.test(String(payload.message ?? payload.msg ?? '')))) {
        // Passerelle : fonction non déployée sur ce projet (pas une erreur métier).
        throw new ApiError('FONCTION_ABSENTE', '404', `La fonction ${name} n’est pas déployée sur ce backend.`, 404);
      }
      const e = payload ? toApiError(payload) : new ApiError('ERREUR', String(httpStatus), `Erreur ${httpStatus}.`);
      e.httpStatus = httpStatus;
      throw e;
    }
    throw new ApiError('ERREUR_RESEAU', '', 'Service injoignable. Vérifiez que les Edge Functions tournent en local.');
  }
  return data as T;
}
