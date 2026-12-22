// Statistiques à la semaine (admin_get_stats_week, série 2, lot 8) : semaine du
// lundi au dimanche choisie avec < >, 6 cartes avec l'écart à la semaine
// précédente, graphique des 7 jours pour l'indicateur choisi, détail jour par
// jour replié ; recettes pour le super admin seul.
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useStaff } from '@/lib/auth';
import { formatMoney, formatNumber } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { DailyChart, metrics, shiftWeek, useWeek, WeekCards, weekDay, weekLabel, type Metric } from './dashboard';
import { ErrorNotice, Loading } from './common';

export function Statistics() {
  const staff = useStaff();
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>('active_learners');
  const week = useWeek(weekStart);
  const showRevenue = staff.role === 'super_admin';
  const w = week.data;

  return <>
    <PageHeading eyebrow="GESTION & PILOTAGE" title="Statistiques" subtitle="L’activité d’une semaine, du lundi au dimanche, comparée à la semaine précédente." />
    <div className="custom-range">
      <Button size="sm" variant="outline" aria-label="Semaine précédente" disabled={!w} onClick={() => w && setWeekStart(w.previous_week_start)}><ChevronLeft size={16} /></Button>
      <strong>{w ? weekLabel(w) : 'Semaine'}</strong>
      <Button size="sm" variant="outline" aria-label="Semaine suivante" disabled={!w || w.is_current} onClick={() => w && setWeekStart(shiftWeek(w.week_start, 1))}><ChevronRight size={16} /></Button>
      {w && !w.is_current && <Button size="sm" variant="outline" onClick={() => setWeekStart(null)}>Semaine en cours</Button>}
    </div>
    {week.isPending ? <Loading /> : week.isError ? <ErrorNotice error={week.error} retry={() => week.refetch()} /> : <>
      <WeekCards week={week.data} revenue={showRevenue} />
      <div className="panel growth-panel">
        <div className="panel-heading"><div><h2>Les 7 jours</h2><p>{`${weekLabel(week.data)} · ${week.data.timezone}`}</p></div>
          <div className="small-select"><select aria-label="Indicateur du graphique" value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>{metrics.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select></div></div>
        <DailyChart rows={week.data.days} metric={metric} />
        <details className="stats-details">
          <summary>Détail jour par jour</summary>
          <div className="table-wrap"><table>
            <thead><tr><th>JOUR</th>{metrics.map((m) => <th key={m.key}>{m.label.toUpperCase()}</th>)}{showRevenue && <th>RECETTES</th>}</tr></thead>
            <tbody>{week.data.days.map((r) => <tr key={r.day}><td className="table-date">{weekDay(r.day)}</td>
              {metrics.map((m) => <td key={m.key}>{formatNumber(Number(r[m.key] ?? 0))}</td>)}
              {showRevenue && <td>{Object.entries(r.revenue ?? {}).map(([c, v]) => formatMoney(Number(v), c)).join(' · ') || '—'}</td>}</tr>)}</tbody>
          </table></div>
        </details>
      </div>
    </>}
  </>;
}
