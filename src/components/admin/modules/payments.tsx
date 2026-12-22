// Abonnements et paiements (super_admin) : trois onglets.
// Abonnements : admin_list_subscriptions (+ révocation) ; paiements :
// admin_list_payments (+ confirmation d'un paiement en attente) ; webhooks des
// prestataires : admin_list_webhook_events (sans leur contenu brut).
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Constants } from '@/lib/database.types';
import { errorText, rpc, select, type Page } from '@/lib/api';
import { formatDate, formatMoney, statusLabels } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading, Pagination, StatusBadge, useConfirm } from './common';

const LIMIT = 50;
const E = Constants.public.Enums;

export type SubscriptionRow = {
  id: string; profile_id: string; product_id: string; status: string; provider: string; public_code: string; display_name: string | null;
  current_period_start: string; current_period_end: string; auto_renew: boolean; granted_by: string | null; created_at: string;
};
export type PaymentRow = {
  id: string; profile_id: string; public_code: string; product_code: string; status: string; provider: string; channel: string;
  amount_minor: number; currency_code: string; payer_msisdn_masked: string | null; failure_reason: string | null; created_at: string; paid_at: string | null;
};
export type WebhookRow = {
  id: string; provider: string; event_type: string; external_event_id: string; transaction_id: string | null;
  received_at: string; processed_at: string | null; processing_error: string | null; state: 'pending' | 'processed' | 'failed';
};

export const paymentActions = {
  subscriptions: (status: string, offset: number) => rpc<Page<SubscriptionRow>>('admin_list_subscriptions', { p_status: status || undefined, p_limit: LIMIT, p_offset: offset }),
  payments: (status: string, provider: string, offset: number) => rpc<Page<PaymentRow>>('admin_list_payments', { p_status: status || undefined, p_provider: provider || undefined, p_limit: LIMIT, p_offset: offset }),
  webhooks: (provider: string, state: string, offset: number) => rpc<Page<WebhookRow>>('admin_list_webhook_events', { p_provider: provider || undefined, p_state: state || undefined, p_limit: LIMIT, p_offset: offset }),
  confirm: (transactionId: string) => rpc<{ subscription_id: string; current_period_end: string }>('admin_confirm_payment', { p_transaction_id: transactionId }),
  revoke: (subscriptionId: string) => rpc('admin_revoke_subscription', { p_subscription_id: subscriptionId }),
};

const providerLabels: Record<string, string> = { revenuecat: 'Store (RevenueCat)', mobile_money: 'Mobile money', manual: 'Manuel' };
const subStatusLabels: Record<string, string> = { active: 'Actif', in_grace_period: 'Période de grâce', cancelled: 'Annulé', expired: 'Expiré', revoked: 'Révoqué' };
const webhookStates: Record<string, string> = { pending: 'En attente', processed: 'Traité', failed: 'En échec' };
const tabs = [['abonnements', 'Abonnements'], ['paiements', 'Paiements'], ['webhooks', 'Webhooks']] as const;

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly string[] | Record<string, string> }) {
  const entries = Array.isArray(options) ? options.map((o) => [o, providerLabels[o] ?? statusLabels[o] ?? o] as const) : Object.entries(options);
  return <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="">{label}</option>{entries.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>;
}

const UserLink = ({ id, code, name }: { id: string; code: string; name?: string | null }) =>
  <Link to="/$section/$id" params={{ section: 'utilisateurs', id }}><span><strong>{name || code}</strong>{name && <small>{code}</small>}</span></Link>;

export function Payments() {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('abonnements');
  return <>
    <PageHeading eyebrow="GESTION & PILOTAGE" title="Abonnements et paiements" subtitle="Les abonnements, les paiements, leur confirmation et les notifications des prestataires." />
    <div className="profile-tabs" role="tablist">{tabs.map(([k, label]) =>
      <button key={k} role="tab" aria-selected={k === tab} className={k === tab ? 'selected' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>
    {tab === 'abonnements' ? <Subscriptions /> : tab === 'paiements' ? <PaymentsList /> : <Webhooks />}
  </>;
}

function Subscriptions() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const q = useQuery({ queryKey: ['admin_list_subscriptions', status, offset], queryFn: () => paymentActions.subscriptions(status, offset), placeholderData: keepPreviousData });
  const products = useQuery({ queryKey: ['products-all'], queryFn: () => select<{ id: string; code: string }>('products', (b) => b, 'id,code') });
  const code = (id: string) => products.data?.find((p) => p.id === id)?.code ?? '—';
  const revoke = useMutation({
    mutationFn: (id: string) => paymentActions.revoke(id),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin_list_subscriptions'] }); toast.success('Abonnement révoqué.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const [confirmUi, ask] = useConfirm();
  return <>
    {confirmUi}
    <div className="workspace-toolbar"><div className="workspace-filters"><span><SlidersHorizontal size={15} /></span>
      <Filter label="Tous les statuts" value={status} onChange={(v) => { setStatus(v); setOffset(0); }} options={subStatusLabels} />
    </div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<CreditCard size={34} />} title="Aucun abonnement" text="Aucun abonnement ne correspond à ce filtre." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>APPRENANT</th><th>OFFRE</th><th>STATUT</th><th>ORIGINE</th><th>PÉRIODE</th><th>RENOUVELLEMENT</th><th /></tr></thead>
          <tbody>{q.data.items.map((s) => <tr key={s.id}>
            <td><UserLink id={s.profile_id} code={s.public_code} name={s.display_name} /></td>
            <td><strong>{code(s.product_id)}</strong>{s.granted_by && <small>Offert par l’équipe</small>}</td>
            <td><span className={`status-badge ${['active', 'in_grace_period'].includes(s.status) ? 'published' : 'draft'}`}><i />{subStatusLabels[s.status] ?? s.status}</span></td>
            <td className="table-date">{providerLabels[s.provider] ?? s.provider}</td>
            <td className="table-date">{formatDate(s.current_period_start)} → {formatDate(s.current_period_end)}</td>
            <td className="table-date">{s.auto_renew ? 'Automatique' : 'Non'}</td>
            <td>{['active', 'in_grace_period'].includes(s.status) && <Button size="sm" variant="outline" disabled={revoke.isPending}
              onClick={() => { void ask({ title: `Révoquer cet abonnement de ${s.display_name || s.public_code} ?`, text: 'L’accès premium s’arrête tout de suite.', confirmLabel: 'Révoquer', tone: 'danger' }).then((ok) => { if (ok) revoke.mutate(s.id); }); }}>Révoquer</Button>}</td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={offset} limit={LIMIT} total={q.data.total} onChange={setOffset} />
      </>}
  </>;
}

function PaymentsList() {
  const qc = useQueryClient();
  const [f, setF] = useState({ status: '', provider: '', offset: 0 });
  const q = useQuery({ queryKey: ['admin_list_payments', f], queryFn: () => paymentActions.payments(f.status, f.provider, f.offset), placeholderData: keepPreviousData });
  const confirm = useMutation({
    mutationFn: (id: string) => paymentActions.confirm(id),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['admin_list_payments'] }); void qc.invalidateQueries({ queryKey: ['admin_list_subscriptions'] }); toast.success(`Paiement confirmé : abonnement actif jusqu’au ${formatDate(r.current_period_end)}.`); },
    onError: (e) => toast.error(errorText(e)),
  });
  const [confirmUi, ask] = useConfirm();
  return <>
    {confirmUi}
    <div className="workspace-toolbar"><div className="workspace-filters"><span><SlidersHorizontal size={15} /></span>
      <Filter label="Tous les statuts" value={f.status} onChange={(v) => setF({ ...f, status: v, offset: 0 })} options={E.payment_status} />
      <Filter label="Tous les moyens" value={f.provider} onChange={(v) => setF({ ...f, provider: v, offset: 0 })} options={E.payment_provider} />
    </div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<CreditCard size={34} />} title="Aucun paiement" text="Aucun paiement ne correspond à ces filtres." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>APPRENANT</th><th>OFFRE</th><th>MONTANT</th><th>STATUT</th><th>MOYEN</th><th>CRÉÉ LE</th><th>PAYÉ LE</th><th /></tr></thead>
          <tbody>{q.data.items.map((p) => <tr key={p.id}>
            <td><UserLink id={p.profile_id} code={p.public_code} /></td>
            <td><strong>{p.product_code}</strong>{p.failure_reason && <small>{p.failure_reason}</small>}</td>
            <td>{formatMoney(p.amount_minor, p.currency_code)}</td>
            <td><StatusBadge status={p.status} /></td>
            <td className="table-date">{providerLabels[p.provider] ?? p.provider}{p.payer_msisdn_masked && <small>{p.payer_msisdn_masked}</small>}</td>
            <td className="table-date">{formatDate(p.created_at, true)}</td>
            <td className="table-date">{p.paid_at ? formatDate(p.paid_at, true) : '—'}</td>
            <td>{p.status === 'pending' && <Button size="sm" variant="outline" disabled={confirm.isPending}
              onClick={() => { void ask({ title: `Confirmer ce paiement de ${formatMoney(p.amount_minor, p.currency_code)} ?`, text: `L’abonnement ${p.product_code} sera activé.`, confirmLabel: 'Confirmer le paiement', tone: 'soft' }).then((ok) => { if (ok) confirm.mutate(p.id); }); }}>Confirmer</Button>}</td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={f.offset} limit={LIMIT} total={q.data.total} onChange={(offset) => setF({ ...f, offset })} />
      </>}
  </>;
}

function Webhooks() {
  const [f, setF] = useState({ provider: '', state: '', offset: 0 });
  const q = useQuery({ queryKey: ['admin_list_webhook_events', f], queryFn: () => paymentActions.webhooks(f.provider, f.state, f.offset), placeholderData: keepPreviousData });
  const tone = { processed: 'published', pending: 'review', failed: 'draft' } as const;
  return <>
    <div className="workspace-toolbar"><div className="workspace-filters"><span><SlidersHorizontal size={15} /></span>
      <Filter label="Tous les prestataires" value={f.provider} onChange={(v) => setF({ ...f, provider: v, offset: 0 })} options={E.payment_provider} />
      <Filter label="Tous les états" value={f.state} onChange={(v) => setF({ ...f, state: v, offset: 0 })} options={webhookStates} />
    </div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<CreditCard size={34} />} title="Aucune notification" text="Aucune notification de prestataire ne correspond à ces filtres." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>ÉVÉNEMENT</th><th>PRESTATAIRE</th><th>ÉTAT</th><th>REÇU LE</th><th>TRAITÉ LE</th></tr></thead>
          <tbody>{q.data.items.map((w) => <tr key={w.id}>
            <td><strong>{w.event_type}</strong><small>{w.external_event_id}</small></td>
            <td className="table-date">{providerLabels[w.provider] ?? w.provider}</td>
            <td><span className={`status-badge ${tone[w.state]}`}><i />{webhookStates[w.state]}</span>{w.processing_error && <small>{w.processing_error}</small>}</td>
            <td className="table-date">{formatDate(w.received_at, true)}</td>
            <td className="table-date">{w.processed_at ? formatDate(w.processed_at, true) : '—'}</td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={f.offset} limit={LIMIT} total={q.data.total} onChange={(offset) => setF({ ...f, offset })} />
      </>}
  </>;
}
