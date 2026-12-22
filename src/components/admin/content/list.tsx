// Liste d'un module de contenu : onglets (mots / phrases…), recherche, filtres
// statut et langue, tri, pagination, création. Contenus à statut :
// admin_list_content, sélection multiple et actions groupées (admin_bulk_content).
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, FileText, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText, rpc, select, selectPage, type Page } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';
import { formatDate, formatNumber } from '@/lib/labels';
import { useStats } from '../modules/dashboard';
import { contentStatuses, hasWorkflow, languageStatuses, resources, sectionResources, sortLanguages, type Resource } from '@/lib/resources';
import { sections } from '@/lib/sections';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading, Pagination, StatusBadge, useConfirm } from '../modules/common';
import { loadFilters, loadTab, saveFilters, saveTab, useWorkingLanguage } from '@/lib/navigation';
import { FieldGrid, initialValues, useRefOptions } from './fields';
import { createRow, idColumn } from './persist';

const LIMIT = 25;
type Item = { id: string; status: string; label: string; language_id: string | null; updated_at: string; row?: any };
type Filters = { q: string; status: string; lang: string; sort: string; offset: number };
type BulkResult = { requested: number; done: string[]; skipped: { id: string; label: string | null; reason: string }[]; refused: { id: string; label: string | null; reason: string }[] };

const LAST_LANGUAGE = 'afrolingo.derniere-langue';
export const sortOptions = [
  { value: 'updated_desc', label: 'Modifiés récemment' }, { value: 'updated_asc', label: 'Modifiés il y a longtemps' },
  { value: 'label_asc', label: 'Nom (A → Z)' }, { value: 'label_desc', label: 'Nom (Z → A)' }, { value: 'status', label: 'Statut (à relire d’abord)' },
];
// Actions groupées : rôle minimal (la base vérifie de toute façon).
const bulkActions: { action: string; label: string; min: 'reviewer' | 'content_admin' }[] = [
  { action: 'submit', label: 'Envoyer en relecture', min: 'reviewer' }, { action: 'approve', label: 'Marquer prêt à publier', min: 'reviewer' },
  { action: 'to_draft', label: 'Repasser en brouillon', min: 'reviewer' }, { action: 'publish', label: 'Mettre en ligne', min: 'content_admin' },
  { action: 'archive', label: 'Retirer', min: 'content_admin' }, { action: 'delete', label: 'Supprimer', min: 'content_admin' },
];

async function listItems(res: Resource, f: Filters): Promise<Page<Item>> {
  if (res.kind) {
    const page = await rpc<Page<Item>>('admin_list_content', {
      p_kind: res.kind, p_status: f.status || undefined, p_language_id: f.lang || undefined, p_search: f.q || undefined, p_limit: LIMIT, p_offset: f.offset, p_sort: f.sort,
    });
    // admin_list_content ne renvoie que l'identifiant, le libellé et le statut :
    // les colonnes ajoutées (ex. questions et XP d'un challenge) sont relues ici.
    if ((res.listColumns?.length || res.labelEn) && page.items.length) {
      const rows = await select(res.table, (q) => q.in(idColumn(res), page.items.map((it) => it.id)), res.columns ?? '*');
      const byId = new Map(rows.map((r: any) => [String(r[idColumn(res)]), r]));
      page.items = page.items.map((it) => ({ ...it, row: byId.get(String(it.id)) }));
    }
    return page;
  }
  if (res.key !== 'languages') {
    // Tables sans circuit de publication : lues directement (RLS du staff).
    const key = idColumn(res);
    const page = await selectPage(res.table, (q) => {
      let b = q.order(res.order ?? key, { ascending: res.order !== 'created_at' }).range(f.offset, f.offset + LIMIT - 1);
      if (f.status && res.statusOptions) b = b.eq('status', f.status);
      if (f.q && res.search) b = b.ilike(res.search, `%${f.q.replace(/[%_]/g, '\\$&')}%`);
      return b;
    }, res.columns ?? '*');
    return {
      items: page.items.map((r: any) => ({ id: String(r[key]), status: r.status ?? '', label: res.label(r), language_id: null, updated_at: r.updated_at ?? r.created_at ?? null, row: r })),
      total: page.total, limit: LIMIT, offset: f.offset,
    };
  }
  // Langues : peu nombreuses, lues directement (RLS du staff). Même ordre que
  // l'app : actives d'abord, puis par nom français.
  const rows = sortLanguages(await select('languages', (q) => {
    let b = q;
    if (f.status) b = b.eq('status', f.status);
    if (f.q) b = b.ilike('local_name', `%${f.q.replace(/[%_]/g, '\\$&')}%`);
    return b;
  }, 'id,local_name,name,status,updated_at'));
  const items = rows.map((r) => ({ id: r.id, status: r.status, label: r.local_name, language_id: r.id, updated_at: r.updated_at }));
  return { items: items.slice(f.offset, f.offset + LIMIT), total: items.length, limit: LIMIT, offset: f.offset };
}

// Garde la page précédente pendant le chargement seulement sur le même onglet :
// les éléments d'un autre onglet n'ont pas les colonnes du nouvel onglet.
export function sameTabPlaceholder<T>(tab: string) {
  return (prev: T | undefined, prevQuery?: { queryKey: readonly unknown[] }) =>
    prevQuery?.queryKey[1] === tab ? prev : undefined;
}

export function ContentList({ section }: { section: string }) {
  const keys = sectionResources[section] ?? [];
  // Onglet, filtres et langue de travail retrouvés au retour d'une fiche (lib/navigation).
  const [tab, setTabState] = useState(() => { const t = loadTab(section); return t && keys.includes(t) ? t : keys[0] ?? ''; });
  // Changement d'onglet : ses filtres sont chargés dans le même rendu (jamais ceux de l'onglet quitté).
  const setTab = (t: string) => { setTabState(t); saveTab(section, t); setFiltersState(loadFilters(t)); };
  const res = resources[tab]!;
  const [workingLang, setWorkingLang] = useWorkingLanguage();
  const [saved, setFiltersState] = useState<Filters>(() => loadFilters(tab));
  const scoped = !!res.kind && res.kind !== 'faq_items';
  const lang = scoped ? workingLang : '';
  // Langue de travail changée ailleurs (bandeau) : retour à la première page.
  const filters: Filters = { ...saved, lang, offset: !scoped || saved.lang === lang ? saved.offset : 0 };
  const setFilters = (f: Filters) => { setFiltersState(f); saveFilters(tab, f); if (scoped && f.lang !== workingLang) setWorkingLang(f.lang); };
  const [confirmUi, ask] = useConfirm();
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<BulkResult | null>(null);
  const qc = useQueryClient();
  const langs = useRefOptions('languages', null);
  const langName = (id: string | null) => langs.data?.find((o) => o.value === id)?.label ?? '—';
  const list = useQuery({ queryKey: ['content-list', tab, filters], queryFn: () => listItems(res, filters), placeholderData: sameTabPlaceholder(tab) });
  const set = (patch: Partial<Filters>) => { setSelected([]); setFilters({ ...filters, offset: 0, ...patch }); };
  const statuses = res.kind ? contentStatuses : res.key === 'languages' ? languageStatuses : res.statusOptions ?? [];
  // Compteurs des étiquettes : statistiques du tableau de bord (toutes langues).
  const stats = useStats();
  const byStatus = res.kind ? stats.data?.content?.[res.kind] : undefined;
  const statusCount = (s: string): number | undefined => !byStatus ? undefined
    : s ? byStatus[s] ?? 0 : byStatus['total'] ?? Object.entries(byStatus).reduce((n, [k, v]) => k === 'total' ? n : n + v, 0);
  const workflow = hasWorkflow(res);
  const staff = useStaff();
  const canCreate = !res.noCreate && atLeast(staff.role, workflow ? 'reviewer' : res.writeRole ?? 'content_admin');
  const config = sections[section];
  const bulk = useMutation({
    mutationFn: (v: { action: string; all?: boolean }) => rpc<BulkResult>('admin_bulk_content', v.all
      ? { p_kind: res.kind!, p_action: v.action, p_filter: { language_id: filters.lang || null, status: filters.status || null, search: filters.q || null } }
      : { p_kind: res.kind!, p_action: v.action, p_ids: selected }),
    onSuccess: (r) => {
      setSelected([]); setResult(r);
      void qc.invalidateQueries({ queryKey: ['content-list'] });
      void qc.invalidateQueries({ queryKey: ['admin_get_stats'] }); void qc.invalidateQueries({ queryKey: ['stats'] }); void qc.invalidateQueries({ queryKey: ['to-handle'] });
      toast[r.refused.length ? 'warning' : 'success'](`${r.done.length} sur ${r.requested} traité${r.done.length > 1 ? 's' : ''}.`);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const canBulk = !!res.kind;
  const items = list.data?.items ?? [];
  const allChecked = items.length > 0 && items.every((it) => selected.includes(it.id));
  function runBulk(action: string, label: string, all = false) {
    const what = all ? `tous les éléments du filtre actuel (500 au plus)` : `${selected.length} élément${selected.length > 1 ? 's' : ''}`;
    void ask({ title: `${label} ?`, text: `${label} : ${what}.${action === 'delete' ? ' La suppression est définitive.' : ''}`, confirmLabel: label, tone: action === 'delete' ? 'danger' : 'soft' })
      .then((ok) => { if (ok) bulk.mutate({ action, all }); });
  }

  return <>
    <PageHeading eyebrow={config?.group ?? ''} title={config?.title ?? res.title} count={list.data?.total} subtitle={config?.subtitle ?? ''}
      actions={canCreate ? <Button onClick={() => setCreating(true)}><Plus size={16} />{res.feminine ? 'Nouvelle' : 'Nouveau'} {res.singular}</Button> : undefined} />
    {confirmUi}
    {keys.length > 1 && <div className="profile-tabs" role="tablist">{keys.map((k) =>
      <button key={k} role="tab" aria-selected={k === tab} className={k === tab ? 'selected' : ''} onClick={() => { setTab(k); setSelected([]); }}>{resources[k]!.title}</button>)}</div>}
    {res.help && <p className="list-help">{res.help}</p>}
    {statuses.length > 0 && <div className="status-tags" role="group" aria-label="Filtrer par statut">
      {[{ value: '', label: 'Tous' }, ...statuses].map((s) => { const n = statusCount(s.value); return <button key={s.value} type="button" className="status-tag" aria-pressed={filters.status === s.value} onClick={() => set({ status: s.value })}>
        {s.label}{n !== undefined && ` (${formatNumber(n)})`}</button>; })}
    </div>}
    <div className="workspace-toolbar">
      {(workflow || res.search) && <div className="search-field"><Search size={17} /><input aria-label={`Rechercher dans ${res.title}`} placeholder="Rechercher…" value={filters.q} onChange={(e) => set({ q: e.target.value })} /></div>}
      <div className="workspace-filters">
        {res.kind && res.kind !== 'faq_items' && <select aria-label="Filtrer par langue" value={filters.lang} onChange={(e) => set({ lang: e.target.value })}>
          <option value="">Toutes les langues</option>{langs.data?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>}
        {res.kind && <select aria-label="Trier" value={filters.sort} onChange={(e) => set({ sort: e.target.value })}>
          {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>}
      </div>
    </div>
    {canBulk && (selected.length > 0 || staff.role === 'super_admin') && <div className="bulk-bar" role="region" aria-label="Actions groupées">
      {selected.length > 0 ? <>
        <strong>{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</strong>
        {bulkActions.filter((a) => atLeast(staff.role, a.min)).map((a) =>
          <Button key={a.action} size="sm" variant={a.action === 'delete' ? 'destructive' : 'outline'} disabled={bulk.isPending} onClick={() => runBulk(a.action, a.label)}>{a.label}</Button>)}
        <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Tout désélectionner</Button>
      </> : <>
        <span>Sur tout le filtre actuel (super admin) :</span>
        <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => runBulk('approve', 'Tout approuver', true)}>Tout approuver</Button>
        <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => runBulk('publish', 'Tout publier', true)}>Tout publier</Button>
      </>}
    </div>}
    {list.isPending ? <Loading /> : list.isError ? <ErrorNotice error={list.error} retry={() => list.refetch()} /> :
      list.data.items.length === 0 ? <Empty icon={<FileText size={34} />} title="Aucun résultat" text="Aucun élément ne correspond à ces filtres." /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr>{canBulk && <th className="select-cell"><input type="checkbox" aria-label="Tout sélectionner sur cette page" checked={allChecked}
              onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...items.map((it) => it.id)])] : selected.filter((id) => !items.some((it) => it.id === id)))} /></th>}
            <th>{res.singular.toUpperCase()}</th>{res.kind && res.kind !== 'faq_items' && <th>LANGUE</th>}
            {res.listColumns?.map((c) => <th key={c.label}>{c.label}</th>)}
            {statuses.length > 0 && <th>STATUT</th>}<th>MIS À JOUR</th><th /></tr></thead>
          <tbody>{list.data.items.map((it) => <tr key={it.id} className={selected.includes(it.id) ? 'selected-row' : ''}>
            {canBulk && <td className="select-cell"><input type="checkbox" aria-label={`Sélectionner ${it.label || 'cet élément'}`} checked={selected.includes(it.id)}
              onChange={(e) => setSelected(e.target.checked ? [...selected, it.id] : selected.filter((id) => id !== it.id))} /></td>}
            <td><Link to="/$section/$id" params={{ section, id: it.id }} search={{ tab }}><span><strong>{it.label || 'Sans titre'}</strong>{res.labelEn && it.row && <BilingualSub en={res.labelEn(it.row)} />}</span></Link></td>
            {res.kind && res.kind !== 'faq_items' && <td><span className="language-tag">{langName(it.language_id)}</span></td>}
            {res.listColumns?.map((c) => <td key={c.label} className="list-cell">{c.value(it.row ?? {}) || '—'}</td>)}
            {statuses.length > 0 && <td><StatusBadge status={it.status} /></td>}
            <td className="table-date">{it.updated_at ? formatDate(it.updated_at) : '—'}</td>
            <td><Link to="/$section/$id" params={{ section, id: it.id }} search={{ tab }} aria-label={`Ouvrir ${it.label}`}><ArrowUpRight size={16} /></Link></td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={filters.offset} limit={LIMIT} total={list.data.total} onChange={(offset) => setFilters({ ...filters, offset })} />
      </>}
    <Dialog open={!!result} onOpenChange={(o) => { if (!o) setResult(null); }}>
      <DialogContent>
        <DialogTitle>Résultat de l’action groupée</DialogTitle>
        <DialogDescription>{result ? `${result.done.length} traité${result.done.length > 1 ? 's' : ''}, ${result.skipped.length} déjà dans ce statut, ${result.refused.length} refusé${result.refused.length > 1 ? 's' : ''} sur ${result.requested}.` : ''}</DialogDescription>
        {result && result.refused.length > 0 && <div className="bulk-refused"><h3>Refusés</h3><ul>{result.refused.map((r) => <li key={r.id}><strong>{r.label ?? r.id}</strong> : {r.reason}</li>)}</ul></div>}
        <div className="dialog-actions"><Button onClick={() => setResult(null)}>Fermer</Button></div>
      </DialogContent>
    </Dialog>
    <CreateDialog res={res} section={section} open={creating} onOpenChange={setCreating} defaultLanguage={filters.lang} />
  </>;
}

function CreateDialog({ res, section, open, onOpenChange, defaultLanguage }: { res: Resource; section: string; open: boolean; onOpenChange: (v: boolean) => void; defaultLanguage: string }) {
  const fields = res.fields.filter((f) => f.onCreate);
  // Langue préremplie : celle du filtre, sinon la dernière utilisée pour une création.
  const [values, setValues] = useState<Record<string, any>>(() => ({ ...initialValues(fields, {}), language_id: defaultLanguage || (localStorage.getItem(LAST_LANGUAGE) ?? '') }));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: () => createRow(res, values),
    onSuccess: (id: string) => {
      if (values['language_id']) localStorage.setItem(LAST_LANGUAGE, values['language_id']);
      void qc.invalidateQueries({ queryKey: ['content-list'] });
      void qc.invalidateQueries({ queryKey: ['ref'] });
      toast.success(`${res.feminine ? 'Nouvelle' : 'Nouveau'} ${res.singular} créé${res.feminine ? 'e' : ''}${res.kind ? ', en brouillon' : ''}.`);
      onOpenChange(false);
      void navigate({ to: '/$section/$id', params: { section, id }, search: { tab: res.key } });
    },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); create.mutate(); }
  const languageId = values['language_id'] || null;
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="record-dialog">
      <DialogTitle>{res.feminine ? 'Nouvelle' : 'Nouveau'} {res.singular}</DialogTitle>
      <DialogDescription>Les champs essentiels. Le reste se complète sur la fiche, qui s’ouvre après la création.</DialogDescription>
      <form onSubmit={submit}>
        <div className="editor-fields"><FieldGrid fields={fields} values={values} setValues={setValues} languageId={languageId} /></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" disabled={create.isPending}><Plus size={16} />Créer</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

// Bilingue (série 2, lot 9) : l'anglais en petit sous le français ; absent, en orange.
export const BilingualSub = ({ en }: { en: string | null | undefined }) =>
  en ? <small className="en-sub">{en}</small> : <small className="missing-en">Anglais manquant</small>;
