// Session du staff : connexion e-mail + mot de passe, MFA TOTP obligatoire
// (aal2), rôle lu en base par api.admin_check_access (jamais dans le jeton).
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { mustChoosePassword, pendingEmailConfirmation, setMustChoosePassword, supabase, type EmailConfirmation } from './supabase';
import { ApiError, rpc } from './api';

export type StaffRole = 'reviewer' | 'content_admin' | 'super_admin';
export type Staff = { staff_id: string; role: StaffRole; aal2: boolean };

export type AuthState =
  | { step: 'loading' }
  | { step: 'signed_out' }
  | { step: 'not_staff'; email: string; reason: string }
  | { step: 'choose_password'; email: string }
  | { step: 'confirm_link'; link: EmailConfirmation }
  | { step: 'mfa_enroll'; email: string }
  | { step: 'mfa_verify'; email: string; factorId: string }
  | { step: 'ready'; email: string; staff: Staff };

type AuthContextValue = {
  state: AuthState;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolve(session: Session | null): Promise<AuthState> {
  // Lien d'e-mail à confirmer : avant tout, même si une autre session est ouverte.
  const link = pendingEmailConfirmation();
  if (link) return { step: 'confirm_link', link };
  if (!session) return { step: 'signed_out' };
  const email = session.user.email ?? '';
  // 0. Arrivée par le lien d'une invitation ou d'un mot de passe oublié : le
  //    mot de passe est choisi d'abord. Un compte qui a déjà son second facteur
  //    le saisit avant (l'Auth exige alors une session aal2 pour changer le
  //    mot de passe).
  if (mustChoosePassword()) {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totp = factors?.totp.find((f) => f.status === 'verified');
    if (totp) {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel !== 'aal2') return { step: 'mfa_verify', email, factorId: totp.id };
    }
    return { step: 'choose_password', email };
  }
  // 1. Membre actif du staff ? (sans MFA : refuse tôt un compte apprenant).
  //    Un membre invité accepte son invitation ici, sans bouton à chercher.
  try {
    await rpc('admin_check_access', { p_min_role: 'reviewer', p_mfa: false });
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'STAFF_REQUIS') throw e;
    const accepted = await rpc('staff_accept_invite').then(() => true, () => false);
    if (!accepted) return { step: 'not_staff', email, reason: 'Ce compte n’est pas un membre actif de l’équipe Afrolingo.' };
    try {
      await rpc('admin_check_access', { p_min_role: 'reviewer', p_mfa: false });
    } catch {
      return { step: 'not_staff', email, reason: 'Ce compte n’est pas un membre actif de l’équipe Afrolingo.' };
    }
  }
  // 2. Second facteur : enrôlement, puis vérification à chaque session.
  const { data: factors, error: fErr } = await supabase.auth.mfa.listFactors();
  if (fErr) throw fErr;
  const totp = factors.totp.find((f) => f.status === 'verified');
  if (!totp) return { step: 'mfa_enroll', email };
  const { data: aal, error: aErr } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aErr) throw aErr;
  if (aal.currentLevel !== 'aal2') return { step: 'mfa_verify', email, factorId: totp.id };
  // 3. Rôle, avec la session aal2.
  const staff = await rpc<Staff>('admin_check_access', { p_min_role: 'reviewer', p_mfa: true });
  return { step: 'ready', email, staff };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ step: 'loading' });
  const queryClient = useQueryClient();

  // Plusieurs vérifications peuvent se croiser (événement de l'Auth et appel
  // direct) : seule la plus récente décide de l'écran affiché.
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const run = ++latest.current;
    const { data } = await supabase.auth.getSession();
    let next: AuthState;
    try {
      next = await resolve(data.session);
    } catch {
      next = { step: 'not_staff', email: data.session?.user.email ?? '', reason: 'Impossible de vérifier votre accès. Réessayez.' };
    }
    if (run === latest.current) setState(next);
  }, []);

  useEffect(() => {
    void refresh();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      // Changement de compte : aucune donnée en cache d'une session précédente
      // (un relecteur ne doit pas voir ce qu'un super admin a chargé avant lui).
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') queryClient.clear();
      // Lien « mot de passe oublié » reconnu par le client lui-même.
      if (event === 'PASSWORD_RECOVERY') setMustChoosePassword(true);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'MFA_CHALLENGE_VERIFIED' || event === 'USER_UPDATED' || event === 'PASSWORD_RECOVERY') {
        // Hors du rappel (recommandation supabase-js : pas d'appel bloquant ici).
        setTimeout(() => void refresh(), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [refresh, queryClient]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new ApiError('CONNEXION_REFUSEE', '', 'E-mail ou mot de passe incorrect.');
  }, []);

  const signOut = useCallback(async () => {
    setMustChoosePassword(false);
    await supabase.auth.signOut();
    queryClient.clear();
    setState({ step: 'signed_out' });
  }, [queryClient]);

  return <AuthContext.Provider value={{ state, refresh, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('AuthProvider manquant');
  return ctx;
}

export function useStaff(): Staff {
  const { state } = useAuth();
  if (state.step !== 'ready') throw new Error('Session staff absente');
  return state.staff;
}

const rank: Record<StaffRole, number> = { reviewer: 1, content_admin: 2, super_admin: 3 };
export function atLeast(role: StaffRole, min: StaffRole) {
  return rank[role] >= rank[min];
}
export const roleLabels: Record<StaffRole, string> = {
  reviewer: 'Relecteur',
  content_admin: 'Administrateur de contenu',
  super_admin: 'Super administrateur',
};
