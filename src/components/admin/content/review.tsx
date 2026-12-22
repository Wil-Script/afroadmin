// À relire : tous les contenus en relecture, toutes catégories, avec
// approbation ou renvoi en brouillon sans quitter la liste.
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorText, rpc, type Page } from '@/lib/api';
import { formatDate } from '@/lib/labels';
import { resources, type ContentKind } from '@/lib/resources';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading } from '../modules/common';
import { useRefOptions } from './fields';

const kinds: ContentKind[] = ['words', 'phrases', 'chapters', 'lessons', 'challenges', 'tales', 'proverbs', 'faq_items', 'language_facts', 'language_history_sections'];
type Item = { id: string; kind: ContentKind; label: string; language_id: string | null; updated_at: string };

// Contenu → fiche qui l'édite (faits et histoire : fiche de la langue).
function target(it: Item): { section: string; id: string; tab: string } {
  const r = Object.values(resources).find((x) => x.kind === it.kind);
  if (r) return { section: r.section, id: it.id, tab: r.key };
  return { section: 'langues', id: it.language_id ?? '', tab: 'languages' };
}
const kindLabel: Record<string, string> = { language_facts: 'Fait sur une langue', language_history_sections: 'Histoire d’une langue' };

export function ReviewQueue() {
  const qc = useQueryClient();
  const langs = useRefOptions('languages', null);
  const q = useQuery({
    queryKey: ['review-queue'],
    queryFn: async () => (await Promise.all(kinds.map((k) => rpc<Page<Item>>('admin_list_content', { p_kind: k, p_status: 'in_review', p_limit: 200 }))))
      .flatMap((p) => p.items).sort((a, b) => a.updated_at.localeCompare(b.updated_at)),
  });
  const act = useMutation({
    mutationFn: ({ it, to }: { it: Item; to: string }) => rpc('admin_set_content_status', { p_kind: it.kind, p_id: it.id, p_status: to }),
    onSuccess: (_d, { to }) => {
      toast.success(to === 'approved' ? 'Contenu prêt à publier.' : 'Renvoyé en brouillon.');
      void qc.invalidateQueries({ queryKey: ['review-queue'] });
      void qc.invalidateQueries({ queryKey: ['admin_get_stats'] }); void qc.invalidateQueries({ queryKey: ['stats'] }); void qc.invalidateQueries({ queryKey: ['to-handle'] });
    },
    onError: (e) => toast.error(errorText(e)),
  });
  return <>
    <PageHeading eyebrow="VUE D’ENSEMBLE" title="À relire" count={q.data?.length} subtitle="Les contenus envoyés en relecture, du plus ancien au plus récent." />
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.length === 0 ? <Empty icon={<ClipboardCheck size={34} />} title="Rien à relire" text="Tous les contenus envoyés en relecture ont été traités." /> :
        <div className="panel table-wrap"><table>
          <thead><tr><th>CONTENU</th><th>TYPE</th><th>LANGUE</th><th>EN RELECTURE DEPUIS</th><th /></tr></thead>
          <tbody>{q.data.map((it) => { const t = target(it); return <tr key={it.kind + it.id}>
            <td className="cell-wrap"><Link to="/$section/$id" params={{ section: t.section, id: t.id }} search={{ tab: t.tab }}><span><strong>{it.label || 'Sans titre'}</strong></span></Link></td>
            <td>{kindLabel[it.kind] ?? resources[it.kind]?.singular ?? it.kind}</td>
            <td><span className="language-tag">{langs.data?.find((o) => o.value === it.language_id)?.label ?? '—'}</span></td>
            <td className="table-date">{formatDate(it.updated_at)}</td>
            <td><div className="row-actions">
              <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ it, to: 'approved' })}>Prêt à publier</Button>
              <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ it, to: 'draft' })}>Brouillon</Button>
              <Link to="/$section/$id" params={{ section: t.section, id: t.id }} search={{ tab: t.tab }} aria-label="Ouvrir la fiche"><ArrowUpRight size={16} /></Link>
            </div></td>
          </tr>; })}</tbody>
        </table></div>}
  </>;
}
