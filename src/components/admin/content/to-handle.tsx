// À traiter : ce qui attend une décision après la relecture. Contenus « Prêt à
// publier » (publication par un administrateur de contenu) et demandes reçues
// (langues, contact, mises en relation).
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Inbox, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorText, rpc, type Page } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { resources, type ContentKind } from '@/lib/resources';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading } from '../modules/common';
import { useRefOptions } from './fields';

const kinds: ContentKind[] = ['words', 'phrases', 'chapters', 'lessons', 'challenges', 'tales', 'proverbs', 'faq_items', 'language_facts', 'language_history_sections'];
type Item = { id: string; kind: ContentKind; label: string; language_id: string | null; updated_at: string };
type Stats = { pending: { language_requests: number; teacher_applications: number } };

function target(it: Item): { section: string; id: string; tab: string } {
  const r = Object.values(resources).find((x) => x.kind === it.kind);
  if (r) return { section: r.section, id: it.id, tab: r.key };
  return { section: 'langues', id: it.language_id ?? '', tab: 'languages' };
}
const kindLabel: Record<string, string> = { language_facts: 'Fait sur une langue', language_history_sections: 'Histoire d’une langue' };

// Partagé avec le menu, pour que le compteur et la page disent le même nombre.
export function useToHandleItems() {
  return useQuery({
    queryKey: ['to-handle'],
    queryFn: async () => (await Promise.all(kinds.map((k) => rpc<Page<Item>>('admin_list_content', { p_kind: k, p_status: 'approved', p_limit: 200 }))))
      .flatMap((p) => p.items).sort((a, b) => a.updated_at.localeCompare(b.updated_at)),
    staleTime: 60_000,
  });
}

export function ToHandle() {
  const qc = useQueryClient();
  const staff = useStaff();
  const canPublish = atLeast(staff.role, 'content_admin');
  const langs = useRefOptions('languages', null);
  const q = useToHandleItems();
  const stats = useQuery({ queryKey: ['stats'], queryFn: () => rpc<Stats>('admin_get_stats'), staleTime: 60_000, enabled: canPublish });
  const act = useMutation({
    mutationFn: ({ it, to }: { it: Item; to: string }) => rpc('admin_set_content_status', { p_kind: it.kind, p_id: it.id, p_status: to }),
    onSuccess: (_d, { to }) => {
      toast.success(to === 'published' ? 'Contenu publié.' : 'Renvoyé en relecture.');
      void qc.invalidateQueries({ queryKey: ['to-handle'] });
      void qc.invalidateQueries({ queryKey: ['admin_get_stats'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const p = stats.data?.pending;
  const requests = p ? [
    { n: p.language_requests, label: 'Noms de langue à rattacher' },
    { n: p.teacher_applications, label: 'Candidatures d’enseignants' },
  ].filter((r) => r.n > 0) : [];
  return <>
    <PageHeading eyebrow="VUE D’ENSEMBLE" title="À traiter" count={q.data ? q.data.length + requests.reduce((s, r) => s + r.n, 0) : undefined}
      subtitle={canPublish ? 'Les contenus prêts à publier et les demandes reçues.' : 'Les contenus relus, en attente de publication par un administrateur de contenu.'} />
    {canPublish && requests.length > 0 && <div className="panel table-wrap to-handle-requests"><table>
      <thead><tr><th>DEMANDES REÇUES</th><th>EN ATTENTE</th><th /></tr></thead>
      <tbody>{requests.map((r) => <tr key={r.label}>
        <td><Link to="/$section" params={{ section: 'demandes' }}><span><strong>{r.label}</strong></span></Link></td>
        <td>{r.n}</td>
        <td><div className="row-actions"><Link to="/$section" params={{ section: 'demandes' }} aria-label={`Ouvrir : ${r.label}`}><ArrowUpRight size={16} /></Link></div></td>
      </tr>)}</tbody>
    </table></div>}
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.length === 0 ? <Empty icon={<Inbox size={34} />} title="Rien à publier" text="Aucun contenu n’attend de publication." /> :
        <div className="panel table-wrap"><table>
          <thead><tr><th>PRÊT À PUBLIER</th><th>TYPE</th><th>LANGUE</th><th>DEPUIS</th><th>ACTIONS</th></tr></thead>
          <tbody>{q.data.map((it) => { const t = target(it); return <tr key={it.kind + it.id}>
            <td className="cell-wrap"><Link to="/$section/$id" params={{ section: t.section, id: t.id }} search={{ tab: t.tab }}><span><strong>{it.label || 'Sans titre'}</strong></span></Link></td>
            <td>{kindLabel[it.kind] ?? resources[it.kind]?.singular ?? it.kind}</td>
            <td><span className="language-tag">{langs.data?.find((o) => o.value === it.language_id)?.label ?? '—'}</span></td>
            <td className="table-date">{formatDate(it.updated_at)}</td>
            <td><div className="row-actions">
              {canPublish && <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ it, to: 'published' })}><Send size={14} />Publier</Button>}
              <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ it, to: 'in_review' })}>À relire</Button>
              <Link to="/$section/$id" params={{ section: t.section, id: t.id }} search={{ tab: t.tab }} aria-label="Ouvrir la fiche"><ArrowUpRight size={16} /></Link>
            </div></td>
          </tr>; })}</tbody>
        </table></div>}
  </>;
}
