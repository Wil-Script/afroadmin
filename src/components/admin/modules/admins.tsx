// Administrateurs : les comptes du back office (super_admin seulement).
// Liste : admin_list_staff ; inviter, changer le rôle, désactiver, réactiver,
// renvoyer l'invitation : Edge Function admin-invite-staff ; réinitialiser la
// MFA : admin_reset_staff_mfa.
import { useState, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, MailPlus, Plus, ShieldCheck, ShieldOff, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText, invoke, rpc, type Page } from '@/lib/api';
import { roleLabels, type StaffRole } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading, Pagination, StatusBadge, useConfirm } from './common';

const LIMIT = 50;
const roles: StaffRole[] = ['reviewer', 'content_admin', 'super_admin'];

export type StaffRow = {
  staff_id: string; full_name: string; email: string; role: StaffRole; status: 'invited' | 'active' | 'deactivated';
  invited_at: string; deactivated_at: string | null; last_sign_in_at: string | null; mfa_enrolled: boolean; is_me: boolean;
};

// Actions sur un administrateur : mêmes fonctions pour l'écran et les tests.
export const staffActions = {
  list: (status: string, offset: number) => rpc<Page<StaffRow>>('admin_list_staff', { p_status: status || undefined, p_limit: LIMIT, p_offset: offset }),
  invite: (email: string, full_name: string, role: StaffRole) => invoke('admin-invite-staff', { action: 'invite', email, full_name, role }),
  setRole: (staff_id: string, role: StaffRole) => invoke('admin-invite-staff', { action: 'set_role', staff_id, role }),
  deactivate: (staff_id: string) => invoke('admin-invite-staff', { action: 'deactivate', staff_id }),
  reactivate: (staff_id: string) => invoke('admin-invite-staff', { action: 'reactivate', staff_id }),
  resendInvite: (staff_id: string) => invoke('admin-invite-staff', { action: 'resend_invite', staff_id }),
  resetMfa: (staff_id: string) => rpc<{ factors_removed: number; sessions_revoked: number }>('admin_reset_staff_mfa', { p_staff_id: staff_id }),
};

export function Admins() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const [inviting, setInviting] = useState(false);
  const q = useQuery({ queryKey: ['admin_list_staff', status, offset], queryFn: () => staffActions.list(status, offset), placeholderData: keepPreviousData });
  const act = useMutation({
    mutationFn: ({ run }: { run: () => Promise<unknown>; done: string }) => run(),
    onSuccess: (_r, v) => { void qc.invalidateQueries({ queryKey: ['admin_list_staff'] }); toast.success(v.done); },
    onError: (e) => toast.error(errorText(e)),
  });
  const [confirmUi, ask] = useConfirm();
  const confirmThen = (title: string, text: string, confirmLabel: string, run: () => Promise<unknown>, done: string) => {
    void ask({ title, text, confirmLabel, tone: 'danger' }).then((ok) => { if (ok) act.mutate({ run, done }); });
  };

  return <>
    {confirmUi}
    <PageHeading eyebrow="GESTION & PILOTAGE" title="Administrateurs" count={q.data?.total}
      subtitle="Les comptes du back office, leur rôle et leur double authentification."
      actions={<Button onClick={() => setInviting(true)}><Plus size={16} />Inviter un administrateur</Button>} />
    <div className="workspace-toolbar"><div className="workspace-filters">
      <select aria-label="Filtrer par statut" value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}>
        <option value="">Tous les statuts</option><option value="active">Actifs</option><option value="invited">Invités</option><option value="deactivated">Désactivés</option>
      </select></div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<ShieldCheck size={34} />} title="Aucun administrateur" text="Aucun compte ne correspond à ce filtre." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>ADMINISTRATEUR</th><th>RÔLE</th><th>STATUT</th><th>MFA</th><th>DERNIÈRE CONNEXION</th><th>ACTIONS</th></tr></thead>
          <tbody>{q.data.items.map((s) => <tr key={s.staff_id}>
            <td><strong>{s.full_name}</strong>{s.is_me && <> <span className="language-tag">vous</span></>}<div className="table-date">{s.email}</div></td>
            <td><select aria-label={`Rôle de ${s.full_name}`} value={s.role} disabled={s.is_me || s.status === 'deactivated' || act.isPending}
              onChange={(e) => { const role = e.target.value as StaffRole; confirmThen(`Donner le rôle « ${roleLabels[role]} » à ${s.full_name} ?`, 'Ses droits changent dès sa prochaine action.', 'Changer le rôle', () => staffActions.setRole(s.staff_id, role), 'Rôle mis à jour.'); }}>
              {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></td>
            <td><StatusBadge status={s.status} /></td>
            <td>{s.mfa_enrolled ? <span className="mfa-on"><ShieldCheck size={15} />Activée</span> : <span className="mfa-off"><ShieldOff size={15} />Non enrôlée</span>}</td>
            <td className="table-date">{s.last_sign_in_at ? formatDate(s.last_sign_in_at, true) : '—'}</td>
            <td><div className="row-actions">
              {s.status === 'invited' && <button type="button" className="icon-button" title="Renvoyer" aria-label="Renvoyer" disabled={act.isPending}
                onClick={() => act.mutate({ run: () => staffActions.resendInvite(s.staff_id), done: 'Invitation renvoyée.' })}><MailPlus size={15} /></button>}
              {!s.is_me && s.mfa_enrolled && <button type="button" className="icon-button" title="Réinitialiser la MFA" aria-label="Réinitialiser la MFA" disabled={act.isPending}
                onClick={() => confirmThen(`Réinitialiser la MFA de ${s.full_name} ?`, 'Ses sessions seront fermées et il enrôlera un nouveau téléphone à sa prochaine connexion.', 'Réinitialiser', () => staffActions.resetMfa(s.staff_id), 'MFA réinitialisée.')}><KeyRound size={15} /></button>}
              {!s.is_me && s.status !== 'deactivated' && <button type="button" className="icon-button" title="Désactiver" aria-label="Désactiver" disabled={act.isPending}
                onClick={() => confirmThen(`Désactiver ${s.full_name} ?`, 'Il ne pourra plus se connecter.', 'Désactiver', () => staffActions.deactivate(s.staff_id), 'Administrateur désactivé.')}><UserX size={15} /></button>}
              {s.status === 'deactivated' && <button type="button" className="icon-button" title="Réactiver" aria-label="Réactiver" disabled={act.isPending}
                onClick={() => act.mutate({ run: () => staffActions.reactivate(s.staff_id), done: 'Administrateur réactivé.' })}><UserCheck size={15} /></button>}
            </div></td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={offset} limit={LIMIT} total={q.data.total} onChange={setOffset} />
      </>}
    <InviteDialog open={inviting} onOpenChange={setInviting} />
  </>;
}

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ email: '', full_name: '', role: 'reviewer' as StaffRole });
  const invite = useMutation({
    mutationFn: () => staffActions.invite(form.email.trim(), form.full_name.trim(), form.role),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin_list_staff'] });
      toast.success('Invitation envoyée : le lien pour choisir son mot de passe part par e-mail.');
      setForm({ email: '', full_name: '', role: 'reviewer' });
      onOpenChange(false);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); invite.mutate(); }
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="record-dialog">
      <DialogTitle>Inviter un administrateur</DialogTitle>
      <DialogDescription>Il reçoit un lien pour choisir son mot de passe, puis active sa double authentification à sa première connexion.</DialogDescription>
      <form onSubmit={submit}><div className="editor-fields"><div className="form-grid content-form">
        <label><span>Nom complet *</span><input required maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label>
        <label><span>Adresse e-mail *</span><input required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label><span>Rôle *</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
          {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></label>
      </div></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" disabled={invite.isPending}><MailPlus size={16} />Envoyer l’invitation</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
