// Utilisateurs (super_admin + MFA) : recherche d'apprenants (admin_search_users,
// code public exact : admin_find_profile) et fiche apprenant (admin_get_user) :
// profil, progression, badges, activité, abonnements, paiements. Actions :
// offrir un abonnement (admin_grant_subscription), le révoquer
// (admin_revoke_subscription). Aucune donnée de progression n'est modifiable.
import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Gift, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText, rpc, select, type Page } from '@/lib/api';
import { formatDate, formatMoney, formatNumber } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { LottiePlayer } from '../media/lottie';
import { Empty, ErrorNotice, Fact, Loading, Pagination, StatusBadge, useConfirm } from './common';

const LIMIT = 25;

export type UserHit = { profile_id: string; public_code: string; display_name: string | null; email_masked: string | null; phone_masked: string | null; created_at: string; is_subscriber: boolean };
export type UserRecord = {
  profile_id: string; public_code: string; display_name: string | null; first_name: string | null; last_name: string | null;
  email_masked: string | null; phone: string | null; country_code: string | null; locale_code: string | null; timezone: string | null; created_at: string;
  last_sign_in_at: string | null; anonymized: boolean; marketing_email_opt_in: boolean;
  current_streak: number; longest_streak: number; last_activity_date: string | null; energy: number | null; is_subscriber: boolean;
  languages: { language_id: string; language: string; is_current: boolean; total_xp: number; started_at: string; last_activity_at: string | null; lessons_completed: number; lessons_total: number }[];
  badges: { badge_id: string; code: string; name: Record<string, string> | null; awarded_at: string }[];
  mascots?: { mascot_id: string; name: Record<string, string> | null; acquired_via: string; acquired_at: string; active_in: string[]; is_active: boolean }[];
  activity: { day: string; xp: number; lessons: number }[];
  subscriptions: { id: string; product_code: string; status: string; provider: string; current_period_start: string; current_period_end: string; auto_renew: boolean; cancelled_at: string | null; granted_by_staff: boolean }[];
  payments: { id: string; product_code: string; status: string; provider: string; amount_minor: number; currency_code: string; created_at: string; paid_at: string | null; failure_reason: string | null }[];
};

export const userActions = {
  search: (query: string, offset: number) => rpc<Page<UserHit>>('admin_search_users', { p_query: query, p_limit: LIMIT, p_offset: offset }),
  get: (id: string) => rpc<UserRecord>('admin_get_user', { p_profile_id: id }),
  grant: (profileId: string, productCode: string) => rpc<{ subscription_id: string; current_period_end: string }>('admin_grant_subscription', { p_profile_id: profileId, p_product_code: productCode }),
  revoke: (subscriptionId: string) => rpc('admin_revoke_subscription', { p_subscription_id: subscriptionId }),
};

const providerLabels: Record<string, string> = { revenuecat: 'Store (RevenueCat)', mobile_money: 'Mobile money', manual: 'Manuel' };
const Subscriber = () => <span className="status-badge published"><i />Abonné</span>;
const fullName = (u: { display_name: string | null; first_name?: string | null; last_name?: string | null }) =>
  u.display_name || [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Sans nom';

export function UsersList() {
  const [query, setQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const term = query.trim();
  const q = useQuery({ queryKey: ['admin_search_users', term, offset], queryFn: () => userActions.search(term, offset), enabled: term.length >= 2, placeholderData: keepPreviousData });
  return <>
    <PageHeading eyebrow="COMMUNAUTÉ" title="Utilisateurs" count={term.length >= 2 ? q.data?.total : undefined}
      subtitle="Recherchez un apprenant par nom, e-mail, téléphone ou code public pour ouvrir sa fiche." />
    <div className="workspace-toolbar">
      <div className="search-field"><Search size={17} /><input aria-label="Rechercher un apprenant" placeholder="Nom, e-mail, téléphone ou code AFRO- (2 caractères min.)…" value={query}
        onChange={(e) => { setQuery(e.target.value); setOffset(0); }} /></div>
    </div>
    {term.length < 2 ? <Empty icon={<Users size={34} />} title="Rechercher un apprenant" text="Saisissez au moins 2 caractères. Chaque recherche est tracée dans le journal." /> :
      q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<Users size={34} />} title="Aucun apprenant" text="Aucun compte ne correspond à cette recherche." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>APPRENANT</th><th>TÉLÉPHONE</th><th>CODE PUBLIC</th><th>ABONNEMENT</th><th>INSCRIT LE</th><th /></tr></thead>
          <tbody>{q.data.items.map((u) => <tr key={u.profile_id}>
            <td><Link to="/$section/$id" params={{ section: 'utilisateurs', id: u.profile_id }}><span><strong>{fullName(u)}</strong><small>{u.email_masked ?? '—'}</small></span></Link></td>
            <td className="table-date">{u.phone_masked ?? '—'}</td>
            <td><span className="language-tag">{u.public_code}</span></td>
            <td>{u.is_subscriber ? <Subscriber /> : <span className="table-date">Gratuit</span>}</td>
            <td className="table-date">{formatDate(u.created_at)}</td>
            <td><Link to="/$section/$id" params={{ section: 'utilisateurs', id: u.profile_id }} aria-label={`Ouvrir la fiche de ${fullName(u)}`}><ArrowUpRight size={16} /></Link></td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={offset} limit={LIMIT} total={q.data.total} onChange={setOffset} />
      </>}
  </>;
}

const tabs = [['profil', 'Profil'], ['progression', 'Progression'], ['mascottes', 'Mascottes'], ['abonnements', 'Abonnements'], ['paiements', 'Paiements']] as const;
const acquiredLabels: Record<string, string> = { free: 'Gratuite', xp: 'Débloquée avec l’XP', premium: 'Abonnement', purchase: 'Achat' };

export function UserDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('profil');
  const [granting, setGranting] = useState(false);
  const q = useQuery({ queryKey: ['admin_get_user', id], queryFn: () => userActions.get(id) });
  const revoke = useMutation({
    mutationFn: (subId: string) => userActions.revoke(subId),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin_get_user', id] }); toast.success('Abonnement révoqué.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const [confirmUi, ask] = useConfirm();
  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNotice error={q.error} retry={() => q.refetch()} />;
  const u = q.data;
  const xp = u.languages.reduce((s, l) => s + l.total_xp, 0);
  return <>
    {confirmUi}
    <div className="page-heading detail-heading">
      <div>
        <Link className="back-link" to="/$section" params={{ section: 'utilisateurs' }}><ArrowLeft size={14} />Utilisateurs</Link>
        <h1>{fullName(u)} {u.is_subscriber ? <Subscriber /> : null}{u.anonymized ? <span className="status-badge archived"><i />Anonymisé</span> : null}</h1>
        <p>Code public {u.public_code} · inscrit le {formatDate(u.created_at)}</p>
      </div>
      <div className="heading-actions">
        {!u.anonymized && <Button onClick={() => setGranting(true)}><Gift size={15} />Offrir un abonnement</Button>}
      </div>
    </div>
    <div className="profile-tabs" role="tablist">{tabs.map(([k, label]) =>
      <button key={k} role="tab" aria-selected={k === tab} className={k === tab ? 'selected' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>

    {tab === 'profil' && <div className="profile-overview">
      <div className="panel profile-facts"><h2>Compte</h2>
        <Fact label="E-mail" value={u.email_masked} />
        <Fact label="Téléphone" value={u.phone} />
        <Fact label="Prénom et nom" value={[u.first_name, u.last_name].filter(Boolean).join(' ') || null} />
        <Fact label="Pays" value={u.country_code} />
        <Fact label="Langue de l’interface" value={u.locale_code} />
        <Fact label="Fuseau horaire" value={u.timezone} />
        <Fact label="Dernière connexion" value={u.last_sign_in_at ? formatDate(u.last_sign_in_at, true) : null} />
        <Fact label="E-mails marketing" value={u.marketing_email_opt_in ? 'Acceptés' : 'Refusés'} />
      </div>
      <div className="panel profile-facts"><h2>Engagement</h2>
        <Fact label="Dernière activité" value={u.last_activity_date ? formatDate(u.last_activity_date) : null} />
        <Fact label="Énergie" value={u.energy === null ? null : String(u.energy)} />
        <div className="profile-stat-grid">
          <div><strong>{formatNumber(xp)}</strong><br /><span>XP au total</span></div>
          <div><strong>{u.current_streak}</strong><br /><span>Jours de suite</span></div>
          <div><strong>{u.longest_streak}</strong><br /><span>Record de série</span></div>
        </div>
      </div>
    </div>}

    {tab === 'progression' && <>
      <Section title="Langues suivies" empty="Aucune langue commencée.">{u.languages.length > 0 && <table>
        <thead><tr><th>LANGUE</th><th>XP</th><th>LEÇONS</th><th>COMMENCÉE LE</th><th>DERNIÈRE ACTIVITÉ</th></tr></thead>
        <tbody>{u.languages.map((l) => <tr key={l.language_id}>
          <td><strong>{l.language}</strong>{l.is_current && <small>Langue en cours</small>}</td>
          <td>{formatNumber(l.total_xp)}</td><td>{l.lessons_completed} / {l.lessons_total}</td>
          <td className="table-date">{formatDate(l.started_at)}</td><td className="table-date">{l.last_activity_at ? formatDate(l.last_activity_at) : '—'}</td>
        </tr>)}</tbody></table>}</Section>
      <Section title="Badges" empty="Aucun badge obtenu.">{u.badges.length > 0 && <table>
        <thead><tr><th>BADGE</th><th>CODE</th><th>OBTENU LE</th></tr></thead>
        <tbody>{u.badges.map((b) => <tr key={b.badge_id}><td><strong>{b.name?.['fr'] ?? b.code}</strong></td><td className="table-date">{b.code}</td><td className="table-date">{formatDate(b.awarded_at)}</td></tr>)}</tbody></table>}</Section>
      <Section title="Activité des 30 derniers jours" empty="Aucune activité sur cette période.">{u.activity.length > 0 && <table>
        <thead><tr><th>JOUR</th><th>XP</th><th>LEÇONS</th></tr></thead>
        <tbody>{u.activity.map((a) => <tr key={a.day}><td className="table-date">{formatDate(a.day)}</td><td>{formatNumber(a.xp)}</td><td>{a.lessons}</td></tr>)}</tbody></table>}</Section>
    </>}

    {tab === 'mascottes' && <Section title="Mascottes possédées" empty="Aucune mascotte.">{(u.mascots ?? []).length > 0 && <table>
      <thead><tr><th>APERÇU</th><th>MASCOTTE</th><th>ORIGINE</th><th>OBTENUE LE</th><th>ACTIVE POUR</th></tr></thead>
      <tbody>{(u.mascots ?? []).map((m) => <tr key={m.mascot_id}>
        <td><MascotPreview mascotId={m.mascot_id} name={m.name?.['fr'] ?? 'Mascotte'} /></td>
        <td><strong>{m.name?.['fr'] ?? 'Mascotte'}</strong>{m.is_active && <small>Active (langue en cours)</small>}</td>
        <td className="table-date">{acquiredLabels[m.acquired_via] ?? m.acquired_via}</td>
        <td className="table-date">{formatDate(m.acquired_at)}</td>
        <td className="table-date">{m.active_in.length ? m.active_in.join(', ') : '—'}</td>
      </tr>)}</tbody></table>}</Section>}

    {tab === 'abonnements' && <Section title="Abonnements" empty="Aucun abonnement.">{u.subscriptions.length > 0 && <table>
      <thead><tr><th>OFFRE</th><th>STATUT</th><th>ORIGINE</th><th>PÉRIODE</th><th>RENOUVELLEMENT</th><th /></tr></thead>
      <tbody>{u.subscriptions.map((s) => <tr key={s.id}>
        <td><strong>{s.product_code}</strong>{s.granted_by_staff && <small>Offert par l’équipe</small>}</td>
        <td><StatusBadge status={s.status} /></td><td className="table-date">{providerLabels[s.provider] ?? s.provider}</td>
        <td className="table-date">{formatDate(s.current_period_start)} → {formatDate(s.current_period_end)}</td>
        <td className="table-date">{s.auto_renew ? 'Automatique' : 'Non'}</td>
        <td>{['active', 'in_grace_period'].includes(s.status) && <Button size="sm" variant="outline" disabled={revoke.isPending}
          onClick={() => { void ask({ title: `Révoquer l’abonnement ${s.product_code} de ${fullName(u)} ?`, text: 'L’accès premium s’arrête tout de suite.', confirmLabel: 'Révoquer', tone: 'danger' }).then((ok) => { if (ok) revoke.mutate(s.id); }); }}>Révoquer</Button>}</td>
      </tr>)}</tbody></table>}</Section>}

    {tab === 'paiements' && <Section title="Paiements (50 derniers)" empty="Aucun paiement.">{u.payments.length > 0 && <table>
      <thead><tr><th>OFFRE</th><th>MONTANT</th><th>STATUT</th><th>MOYEN</th><th>CRÉÉ LE</th><th>PAYÉ LE</th></tr></thead>
      <tbody>{u.payments.map((p) => <tr key={p.id}>
        <td><strong>{p.product_code}</strong>{p.failure_reason && <small>{p.failure_reason}</small>}</td>
        <td>{formatMoney(p.amount_minor, p.currency_code)}</td><td><StatusBadge status={p.status} /></td>
        <td className="table-date">{providerLabels[p.provider] ?? p.provider}</td>
        <td className="table-date">{formatDate(p.created_at, true)}</td><td className="table-date">{p.paid_at ? formatDate(p.paid_at, true) : '—'}</td>
      </tr>)}</tbody></table>}</Section>}

    <GrantDialog profileId={id} name={fullName(u)} open={granting} onOpenChange={setGranting} />
  </>;
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  return <div className="panel child-panel">
    <div className="panel-heading"><div><h2>{title}</h2></div></div>
    {children ? <div className="table-wrap">{children}</div> : <p className="child-empty">{empty}</p>}
  </div>;
}

function GrantDialog({ profileId, name, open, onOpenChange }: { profileId: string; name: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const products = useQuery({
    queryKey: ['products-active'], enabled: open,
    queryFn: () => select<{ code: string; name: Record<string, string>; duration_months: number }>('products', (b) => b.eq('is_active', true).order('duration_months'), 'code,name,duration_months'),
  });
  const grant = useMutation({
    mutationFn: () => userActions.grant(profileId, code),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['admin_get_user', profileId] });
      toast.success(`Abonnement offert jusqu’au ${formatDate(r.current_period_end)}.`);
      onOpenChange(false);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); grant.mutate(); }
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="record-dialog">
      <DialogTitle>Offrir un abonnement</DialogTitle>
      <DialogDescription>{name} reçoit l’accès premium pour la durée de l’offre, sans paiement. L’action est tracée.</DialogDescription>
      <form onSubmit={submit}><div className="editor-fields"><div className="form-grid content-form">
        <label><span>Offre *</span><select required value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="" disabled>{products.isPending ? 'Chargement…' : 'Choisir…'}</option>
          {products.data?.map((p) => <option key={p.code} value={p.code}>{p.name['fr'] ?? p.code} · {p.duration_months} mois</option>)}
        </select></label>
      </div></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" disabled={grant.isPending || !code}><Gift size={16} />Offrir</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

// Animation « heureuse » (sinon neutre, sinon la première) d'une mascotte.
const previewOrder = ['happy', 'neutral', 'proud', 'encouraging', 'sad', 'angry'];
function MascotPreview({ mascotId, name }: { mascotId: string; name: string }) {
  const q = useQuery({
    queryKey: ['mascot-states', mascotId],
    staleTime: 10 * 60_000,
    queryFn: () => select('mascot_emotional_states', (q) => q.eq('mascot_id', mascotId), 'state,media_id,media_assets(media_type)'),
  });
  const rows = (q.data ?? []).filter((r: any) => r.media_assets?.media_type === 'lottie')
    .sort((a: any, b: any) => (previewOrder.indexOf(a.state) + 99) % 99 - (previewOrder.indexOf(b.state) + 99) % 99);
  if (q.isPending) return <small className="table-date">…</small>;
  if (!rows.length) return <small className="table-date">Aucune animation</small>;
  return <LottiePlayer id={rows[0].media_id} size={64} label={`Animation de ${name}`} />;
}

