// Activité récente : journal d'audit filtré par catégorie selon le rôle
// (admin_list_activity), paginé.
import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { rpc } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { categoryLabels, type Activity } from '@/lib/labels';
import { PageHeading } from '../module-page';
import { ActivityRow } from './dashboard';
import { Empty, ErrorNotice, Loading, Pagination } from './common';

const LIMIT = 25;

export function ActivityLog() {
  const staff = useStaff();
  const [category, setCategory] = useState('');
  const [offset, setOffset] = useState(0);
  const q = useQuery({
    queryKey: ['admin_list_activity', category, offset],
    queryFn: () => rpc<{ items: Activity[]; total: number }>('admin_list_activity', { p_category: category || undefined, p_limit: LIMIT, p_offset: offset }),
    placeholderData: keepPreviousData,
  });
  const cats = ['content', ...(atLeast(staff.role, 'content_admin') ? ['operations'] : []), ...(staff.role === 'super_admin' ? ['admin'] : [])];
  return <>
    <PageHeading eyebrow="VUE D’ENSEMBLE" title="Activité récente" count={q.data?.total} subtitle="Les actions de l’équipe que votre rôle permet de voir." />
    <div className="workspace-toolbar"><div className="workspace-filters">
      <select aria-label="Filtrer par catégorie" value={category} onChange={(e) => { setCategory(e.target.value); setOffset(0); }}>
        <option value="">Toutes les catégories</option>{cats.map((c) => <option key={c} value={c}>{categoryLabels[c]}</option>)}
      </select></div></div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<History size={34} />} title="Aucune action" text="Rien n’a encore été enregistré dans cette catégorie." /> : <>
        <div className="panel"><div className="activity-timeline">{q.data.items.map((a) => <ActivityRow key={a.id} a={a} />)}</div></div>
        <Pagination offset={offset} limit={LIMIT} total={q.data.total} onChange={setOffset} />
      </>}
  </>;
}
