// « Utilisé dans » (série 2, lot 9) : ce qui dépend d'un mot, d'une phrase ou
// d'un thème (api.admin_content_usage), une case par groupe, avec des liens
// vers les fiches. Les mêmes groupes servent aux impacts de la suppression.
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { rpc } from '@/lib/api';
import { resources } from '@/lib/resources';
import { ErrorNotice, Loading, type UsageGroup } from '../modules/common';

export type UsageKind = 'word' | 'phrase' | 'theme';
export type Usage = { kind: UsageKind; id: string; label: string; groups: UsageGroup[]; total: number; blocking: number };

export const usageKind = (resourceKey: string): UsageKind | null =>
  resourceKey === 'words' ? 'word' : resourceKey === 'phrases' ? 'phrase' : resourceKey === 'themes' ? 'theme' : null;

export function useUsage(kind: UsageKind | null, id: string) {
  return useQuery({ queryKey: ['usage', kind, id], queryFn: () => rpc<Usage>('admin_content_usage', { p_kind: kind!, p_id: id }), enabled: !!kind });
}

const blockingHint: Record<UsageKind, string> = {
  word: 'Une leçon ou un exercice qui l’utilise empêche la suppression.',
  phrase: 'Rien n’empêche la suppression : liens et traductions partent avec la phrase.',
  theme: 'Un mot ou une phrase rangé dans le thème empêche la suppression.',
};

export function UsagePanel({ kind, id }: { kind: UsageKind; id: string }) {
  const q = useUsage(kind, id);
  return <section className="panel child-panel" id="utilise-dans">
    <div className="panel-heading"><div><h2>Utilisé dans</h2>
      <p>{q.data ? `Tout ce qui dépend de « ${q.data.label} ». ${blockingHint[kind]}` : 'Tout ce qui dépend de cet élément.'}</p></div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> : q.data.total === 0 ? <p className="child-empty">Utilisé nulle part.</p> :
      <div className="workspace-summary usage-grid">{q.data.groups.map((g) => <div key={g.key}>
        <p><strong>{g.count}</strong>{g.label}
          {g.examples.length > 0 && <small className="usage-examples">{g.examples.map((e, i) => {
            const res = resources[e.kind];
            return <span key={`${e.kind}-${e.id}-${i}`}>{i > 0 && ' · '}{res
              ? <Link to="/$section/$id" params={{ section: res.section, id: e.id }} search={{ tab: e.kind }}>{e.label || 'Sans titre'}</Link>
              : e.label}</span>;
          })}{g.count > g.examples.length && ' …'}</small>}
        </p>
      </div>)}</div>}
  </section>;
}
