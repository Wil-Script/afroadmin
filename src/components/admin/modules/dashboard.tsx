// Tableau de bord : 6 cartes de la semaine en cours (admin_get_stats_week, écart
// avec la semaine précédente), éléments à traiter, contenus (admin_get_stats) et
// dernières actions de l'équipe (admin_list_activity).
import { ClientOnly, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, ChevronRight, Clock, Crown, FileText, GraduationCap, Inbox, Sparkles, Users, Wallet, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { rpc } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { activityText, contentLabels, formatMoney, formatNumber, relativeTime, statusLabels, type Activity } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { ErrorNotice, Loading } from './common';

export type Stats = {
  learners: number; active_learners_7d: number; active_subscribers: number;
  pending: { in_review: number; language_requests?: number; teacher_applications?: number };
  content: Record<string, Record<string, number>>;
  totals?: Record<string, number>;
};

// Bloc « Totaux » (admin_get_stats.totals), dans l'ordre affiché.
const totalLabels: [string, string][] = [
  ['languages', 'Langues'], ['words', 'Mots'], ['phrases', 'Phrases'], ['lessons', 'Leçons'], ['chapters', 'Chapitres'],
  ['exercises', 'Exercices'], ['tales', 'Contes'], ['proverbs', 'Proverbes'], ['challenges', 'Challenges'], ['media', 'Médias'],
  ['teachers', 'Enseignants'], ['users', 'Utilisateurs'], ['active_subscribers', 'Abonnés actifs'], ['admins', 'Admins'],
];
export type DailyRow = { day: string; signups: number; active_learners: number; lessons_completed: number; xp_earned: number; new_subscriptions: number; revenue?: Record<string, number> | null };
type Totals = Omit<DailyRow, 'day'>;
export type Week = { week_start: string; week_end: string; timezone: string; is_current: boolean; previous_week_start: string; days: DailyRow[]; totals: Totals; previous_totals: Totals };
export type Metric = Exclude<keyof DailyRow, 'day' | 'revenue'>;

export const metrics: { key: Metric; label: string }[] = [
  { key: 'active_learners', label: 'Apprenants actifs' },
  { key: 'signups', label: 'Inscriptions' },
  { key: 'lessons_completed', label: 'Leçons terminées' },
  { key: 'xp_earned', label: 'XP gagnée' },
  { key: 'new_subscriptions', label: 'Nouveaux abonnements' },
];
const metricIcons = { active_learners: Zap, signups: Users, lessons_completed: GraduationCap, xp_earned: Sparkles, new_subscriptions: Crown };
const tones = ['gold', 'green', 'sage', 'terracotta', 'gold', 'green'];

export const shortDay = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const weekDay = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
export const weekLabel = (w: Pick<Week, 'week_start' | 'week_end'>) => `Semaine du ${shortDay(w.week_start)} au ${shortDay(w.week_end)}`;
/** Lundi d'une date ISO, décalé de `weeks` semaines. */
export function shiftWeek(day: string, weeks: number) { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + weeks * 7); return d.toISOString().slice(0, 10); }

export function useStats() { return useQuery({ queryKey: ['admin_get_stats'], queryFn: () => rpc<Stats>('admin_get_stats') }); }
export function useWeek(weekStart: string | null) {
  return useQuery({ queryKey: ['admin_get_stats_week', weekStart], queryFn: () => rpc<Week>('admin_get_stats_week', weekStart ? { p_week_start: weekStart } : {}) });
}

const money = (r: Record<string, number> | null | undefined) => Object.entries(r ?? {}).map(([c, v]) => formatMoney(Number(v), c)).join(' · ') || '—';
function delta(now: number, before: number) {
  if (now === before) return { text: 'stable', up: null as boolean | null };
  if (!before) return { text: `+${formatNumber(now)}`, up: true };
  const pct = Math.round(((now - before) / before) * 100);
  return { text: `${pct > 0 ? '+' : ''}${pct} %`, up: now > before };
}

/** Les 6 cartes d'une semaine : 5 indicateurs et les recettes (super admin), écart avec la semaine précédente. */
export function WeekCards({ week, revenue }: { week: Week; revenue: boolean }) {
  const t = week.totals, p = week.previous_totals;
  const cards = metrics.map((m) => ({ key: m.key, label: m.label, icon: metricIcons[m.key], value: formatNumber(t[m.key]), d: delta(t[m.key], p[m.key]),
    note: m.key === 'active_learners' ? 'apprenants distincts' : 'sur la semaine' }));
  return <section className="kpi-grid week-grid">
    {cards.map((c, i) => <div className="kpi-card" key={c.key}>
      <div className="kpi-top"><span>{c.label}</span><span className={`kpi-icon ${tones[i]}`}><c.icon size={17} /></span></div>
      <div className="kpi-value-row"><strong>{c.value}</strong></div>
      <div className="kpi-bottom"><span>{c.d.up === null ? null : c.d.up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{c.d.text}</span><small title={c.note}>vs semaine précédente</small></div>
    </div>)}
    <div className="kpi-card">
      <div className="kpi-top"><span>Recettes</span><span className={`kpi-icon ${tones[5]}`}><Wallet size={17} /></span></div>
      <div className="kpi-value-row"><strong>{revenue ? money(t.revenue) : '—'}</strong></div>
      <div className="kpi-bottom"><small>{revenue ? `semaine précédente : ${money(p.revenue)}` : 'réservées au super admin'}</small></div>
    </div>
  </section>;
}

export function DailyChart({ rows, metric }: { rows: DailyRow[]; metric: Metric }) {
  const data = rows.map((r) => ({ day: weekDay(r.day), value: Number(r[metric] ?? 0) }));
  return <div className="growth-chart"><ClientOnly fallback={<div className="chart-loading" />}>
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
        <defs><linearGradient id="growth-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.16} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--border)" />
        <XAxis dataKey="day" axisLine={false} tickLine={false} interval={0} tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }} dy={10} />
        <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{ fontSize: 14, fill: 'var(--muted-foreground)' }} />
        <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14 }} labelStyle={{ color: 'var(--foreground)' }} formatter={(v: number) => [formatNumber(v), metrics.find((m) => m.key === metric)?.label]} />
        <Area type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2.5} fill="url(#growth-fill)" />
      </AreaChart>
    </ResponsiveContainer>
  </ClientOnly></div>;
}

export function ActivityRow({ a }: { a: Activity }) {
  const t = activityText(a);
  const tone = a.category === 'content' ? 'green' : a.category === 'operations' ? 'gold' : 'terracotta';
  return <div><span className={`activity-icon ${tone}`}>{a.category === 'content' ? <BookOpen size={15} /> : a.category === 'operations' ? <Inbox size={15} /> : <Users size={15} />}</span>
    <p><strong>{t.title}</strong><span>{a.actor?.full_name ?? 'Système'}{t.detail ? ` · ${t.detail}` : ''}</span><small title={new Date(a.occurred_at).toLocaleString('fr-FR')}>{relativeTime(a.occurred_at)}</small></p></div>;
}

export function Dashboard() {
  const staff = useStaff();
  const stats = useStats();
  const week = useWeek(null);
  const activity = useQuery({ queryKey: ['admin_list_activity', 'dashboard'], queryFn: () => rpc<{ items: Activity[] }>('admin_list_activity', { p_limit: 6 }) });

  const s = stats.data;
  const pendingRows = s ? [
    { label: 'Contenus en relecture', n: s.pending.in_review, to: 'relecture', min: 'reviewer' as const },
    { label: 'Noms de langue à rattacher', n: s.pending.language_requests ?? 0, to: 'demandes', min: 'content_admin' as const },
    { label: 'Candidatures d’enseignants', n: s.pending.teacher_applications ?? 0, to: 'demandes', min: 'content_admin' as const },
  ].filter((r) => atLeast(staff.role, r.min)) : [];
  const pendingTotal = pendingRows.reduce((n, r) => n + r.n, 0);
  const statuses = ['draft', 'in_review', 'approved', 'published', 'archived'];

  return <>
    <PageHeading eyebrow="VUE D’ENSEMBLE" title="Tableau de bord" subtitle="L’état de la plateforme et ce qui attend l’équipe." />
    <div className="dashboard-toolbar">
      <div className="overview-tabs"><span className="selected">Vue d’ensemble</span><Link to="/$section" params={{ section: 'statistiques' }}>Statistiques détaillées <ArrowUpRight size={13} /></Link></div>
      {week.data && <span className="table-date">{`${weekLabel(week.data)} · ${week.data.timezone}`}</span>}
    </div>
    {stats.isPending ? <Loading /> : stats.isError ? <ErrorNotice error={stats.error} retry={() => stats.refetch()} /> : <>
      {week.isPending ? <Loading /> : week.isError ? <ErrorNotice error={week.error} retry={() => week.refetch()} /> : <WeekCards week={week.data} revenue={staff.role === 'super_admin'} />}

      <section className="chart-grid">
        <div className="panel growth-panel">
          <div className="panel-heading"><div><h2>Aujourd’hui</h2><p>État actuel de la plateforme</p></div></div>
          <div className="engagement-metrics stats-today">
            <div><p>Apprenants inscrits<strong>{formatNumber(s!.learners)}</strong></p></div>
            <div><p>Actifs sur 7 jours<strong>{formatNumber(s!.active_learners_7d)}</strong></p></div>
            <div><p>Abonnés actifs<strong>{formatNumber(s!.active_subscribers)}</strong></p></div>
            <div><p>Contenus à relire<strong>{formatNumber(s!.pending.in_review)}</strong></p></div>
          </div>
        </div>
        <div className="panel pending-panel">
          <div className="panel-heading"><div><h2>À traiter <span className="count-badge">{pendingTotal}</span></h2><p>Ce qui attend l’équipe</p></div><span className="pending-clock"><Clock size={17} /></span></div>
          {pendingRows.map((r) => <Link key={r.label} to="/$section" params={{ section: r.to }} className="pending-row"><span className="content-icon gold"><FileText size={17} /></span><div><strong>{r.label}</strong><small>{formatNumber(r.n)} en attente</small></div><ChevronRight size={14} /></Link>)}
          <Link className="panel-bottom-link" to="/$section" params={{ section: 'relecture' }}>Ouvrir la relecture <ArrowRight size={14} /></Link>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="panel lessons-panel">
          <div className="panel-heading"><div><h2>Contenus par statut</h2><p>Toutes langues confondues</p></div></div>
          <div className="table-wrap"><table><thead><tr><th>CONTENU</th>{statuses.map((st) => <th key={st}>{(statusLabels[st] ?? st).toUpperCase()}</th>)}<th>TOTAL</th></tr></thead>
            <tbody>{Object.entries(s!.content).map(([k, v]) => <tr key={k}><td><strong>{contentLabels[k] ?? k}</strong></td>{statuses.map((st) => <td key={st}>{v[st] ? formatNumber(v[st]) : '—'}</td>)}<td><strong>{formatNumber(v['total'] ?? statuses.reduce((n, st) => n + (v[st] ?? 0), 0))}</strong></td></tr>)}</tbody></table></div>
        </div>
        {s!.totals && <div className="panel lessons-panel">
          <div className="panel-heading"><div><h2>Totaux</h2><p>Toutes langues confondues</p></div></div>
          <div className="table-wrap"><table><thead><tr><th>ÉLÉMENT</th><th>TOTAL</th></tr></thead>
            <tbody>{totalLabels.map(([k, label]) => <tr key={k}><td><strong>{label}</strong></td><td>{formatNumber(s!.totals?.[k] ?? 0)}</td></tr>)}</tbody></table></div>
        </div>}
        <div className="panel activity-panel">
          <div className="panel-heading"><div><h2>Dernières actions</h2><p>Journal de l’équipe</p></div></div>
          {activity.isPending ? <Loading /> : activity.isError ? <ErrorNotice error={activity.error} /> :
            activity.data.items.length ? <div className="activity-timeline">{activity.data.items.map((a) => <ActivityRow key={a.id} a={a} />)}</div> : <div className="activity-timeline"><p>Aucune action pour l’instant.</p></div>}
          <Link className="panel-bottom-link" to="/$section" params={{ section: 'activite' }}>Tout l’historique <ArrowRight size={14} /></Link>
        </div>
      </section>
    </>}
  </>;
}
