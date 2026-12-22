// Fiche d'un contenu : en-tête avec statut et étapes du circuit de publication,
// formulaire complet, sous-listes (sens, traductions, paragraphes, leçons…).
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useBlocker, useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorText } from '@/lib/api';
import { atLeast, roleLabels, useStaff, type StaffRole } from '@/lib/auth';
import { formatDate } from '@/lib/labels';
import { hasWorkflow, resources } from '@/lib/resources';
import { sections } from '@/lib/sections';
import { ErrorNotice, Loading, StatusBadge, useConfirm } from '../modules/common';
import { setCrumb, useWorkingLanguage } from '@/lib/navigation';
import { UsagePanel, usageKind, useUsage } from './usage';
import { WordPhrases } from './word-phrases';
import { FieldGrid, initialValues } from './fields';
import { deleteRow, loadRow, pendingChanges, saveRow, setStatus as writeStatus } from './persist';
import { ChildList } from './children';
import { ExerciseList } from './exercises';

type Step = { to: string; label: string; min: StaffRole; primary?: boolean };
const workflow: Record<string, Step[]> = {
  draft: [{ to: 'in_review', label: 'Envoyer en relecture', min: 'reviewer', primary: true }],
  in_review: [{ to: 'approved', label: 'Marquer prêt à publier', min: 'reviewer', primary: true }, { to: 'draft', label: 'Renvoyer en brouillon', min: 'reviewer' }],
  approved: [{ to: 'published', label: 'Publier', min: 'content_admin', primary: true }, { to: 'in_review', label: 'Renvoyer en relecture', min: 'reviewer' }, { to: 'draft', label: 'Renvoyer en brouillon', min: 'reviewer' }],
  published: [{ to: 'archived', label: 'Retirer', min: 'content_admin' }],
  archived: [{ to: 'draft', label: 'Remettre en brouillon', min: 'content_admin' }],
};

export function ContentDetail({ section, id, tab }: { section: string; id: string; tab?: string | undefined }) {
  const res = resources[tab ?? ''] ?? Object.values(resources).find((r) => r.section === section)!;
  const staff = useStaff();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['content', res.key, id], queryFn: () => loadRow(res, id) });
  const row = q.data;
  const [values, setValues] = useState<Record<string, any>>({});
  useEffect(() => { if (row) setValues(initialValues(res.fields, row)); }, [row, res]);
  // Fil d'Ariane du bandeau : libellé de la fiche ouverte.
  useEffect(() => { if (row) setCrumb({ section, tab: res.key, label: res.label(row) || 'Sans titre' }); return () => setCrumb(null); }, [row, res, section]);
  const [workingLang] = useWorkingLanguage();
  const kind = usageKind(res.key);
  const usage = useUsage(kind, id);
  const [confirmUi, ask] = useConfirm();
  function askDelete() {
    const u = usage.data;
    // Mot très utilisé (10 liens ou plus) : son écriture est à retaper.
    void ask({
      title: `Supprimer ${res.feminine ? 'cette' : 'ce'} ${res.singular} ?`,
      text: `${res.label(row) || 'Sans titre'} : la suppression est définitive.${kind && usage.isError ? ' Les utilisations n’ont pas pu être lues : la base refusera la suppression si un lien la bloque.' : ''}`,
      confirmLabel: 'Supprimer définitivement', tone: 'danger',
      ...(u ? { impacts: u.groups } : {}),
      ...(res.key === 'words' && u && u.total >= 10 ? { retype: String(row.writing) } : {}),
    }).then((ok) => { if (ok) remove.mutate(); });
  }

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['content', res.key, id] });
    void qc.invalidateQueries({ queryKey: ['content-list'] });
    void qc.invalidateQueries({ queryKey: ['admin_get_stats'] }); void qc.invalidateQueries({ queryKey: ['stats'] }); void qc.invalidateQueries({ queryKey: ['to-handle'] });
  };
  const save = useMutation({
    mutationFn: () => saveRow(res, id, row, values),
    onSuccess: (n) => { refresh(); toast.success(n ? 'Modifications enregistrées.' : 'Aucune modification à enregistrer.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const setStatus = useMutation({
    mutationFn: (to: string) => writeStatus(res, id, to),
    onSuccess: () => { refresh(); toast.success('Statut mis à jour.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const remove = useMutation({
    mutationFn: () => deleteRow(res, id),
    onSuccess: () => { refresh(); toast.success('Supprimé.'); setValues({}); void navigate({ to: '/$section', params: { section } }); },
    onError: (e) => toast.error(errorText(e)),
  });

  // Modifications non enregistrées : on prévient avant de quitter la fiche.
  const dirty = !!row && Object.keys(values).length > 0 && Object.keys(pendingChanges(res.fields, row, values)).length > 0;
  useBlocker({
    shouldBlockFn: () => dirty && !window.confirm('Des modifications ne sont pas enregistrées. Quitter la fiche sans les enregistrer ?'),
    enableBeforeUnload: () => dirty,
  });

  if (q.isPending) return <Loading />;
  if (q.isError) return <ErrorNotice error={q.error} retry={() => q.refetch()} />;

  const status: string = row.status;
  const steps = !hasWorkflow(res) ? [] : res.kind ? workflow[status] ?? [] : status === 'in_preparation'
    ? [{ to: 'active', label: 'Activer la langue', min: 'content_admin' as StaffRole, primary: true }, { to: 'archived', label: 'Archiver', min: 'content_admin' as StaffRole }]
    : status === 'active' ? [{ to: 'archived', label: 'Archiver', min: 'content_admin' as StaffRole }]
      : [{ to: 'in_preparation', label: 'Remettre en préparation', min: 'content_admin' as StaffRole }];
  const locked = (staff.role === 'reviewer' && ['published', 'archived'].includes(status) && !!res.kind)
    || (!hasWorkflow(res) && !atLeast(staff.role, res.writeRole ?? 'content_admin'));
  function submit(e: FormEvent) { e.preventDefault(); save.mutate(); }

  return <>
    <div className="page-heading detail-heading">
      <div>
        <Link className="back-link" to="/$section" params={{ section }}><ArrowLeft size={14} />{`Retour à la liste (${sections[section]?.title ?? res.title})`}</Link>
        <h1>{res.label(row) || 'Sans titre'} {status && <StatusBadge status={status} />}</h1>
        <p>{res.singular[0]!.toUpperCase() + res.singular.slice(1)}</p>
      </div>
      <div className="heading-actions">
        {steps.filter((s) => atLeast(staff.role, s.min)).map((s) =>
          <Button key={s.to} variant={s.primary ? 'default' : 'outline'} disabled={setStatus.isPending || dirty || (s.to === 'published' && (row.__missing_for_publish?.length ?? 0) > 0)} title={dirty ? 'Enregistrez d’abord vos modifications.' : s.to === 'published' && (row.__missing_for_publish?.length ?? 0) > 0 ? 'Complétez d’abord ce qui manque pour publier.' : undefined}
            onClick={() => setStatus.mutate(s.to)}>{s.label}</Button>)}
        {atLeast(staff.role, 'content_admin') && !res.noDelete && !locked && <Button variant="outline" aria-label="Supprimer" disabled={!!kind && usage.isPending} onClick={askDelete}><Trash2 size={15} /></Button>}
      </div>
    </div>
    {locked && (hasWorkflow(res)
      ? <div className="editor-notice">Ce contenu est {status === 'published' ? 'publié' : 'archivé'} : un relecteur ne peut plus le modifier. Un administrateur de contenu peut le repasser en brouillon.</div>
      : <div className="editor-notice">Lecture seule : la modification est réservée au rôle « {roleLabels[res.writeRole ?? 'content_admin']} ».</div>)}
    {status !== 'published' && status !== 'archived' && Array.isArray(row.__missing_for_publish) && row.__missing_for_publish.length > 0 &&
      <div className="editor-notice">Pour publier, il manque :<ul>{row.__missing_for_publish.map((m: string) => <li key={m}>{m} <a href={`#${missingAnchor(res, m)}`} aria-label={`Voir : ${m}`}>Voir</a></li>)}</ul></div>}
    {confirmUi}
    <form className="panel detail-form" id="informations" onSubmit={submit}>
      <div className="panel-heading"><div><h2>Informations</h2><p>Les champs marqués * sont obligatoires ; certains le deviennent pour publier.</p></div>
        <Button type="submit" disabled={locked || save.isPending || !dirty}><Save size={15} />Enregistrer</Button></div>
      <div className="editor-fields"><FieldGrid fields={res.fields} values={values} setValues={setValues} disabled={locked} languageId={row.language_id ?? null} row={row} /></div>
    </form>
    {kind && <UsagePanel kind={kind} id={id} />}
    {res.key === 'words' && <WordPhrases wordId={id} writing={String(row.writing ?? '')} languageId={row.language_id ?? null} readOnly={locked} />}
    {res.children?.filter((c) => !c.showIf || c.showIf(row)).map((c) => <ChildList key={c.key} child={c} parentId={id} languageId={row.language_id ?? (workingLang || null)} readOnly={locked} />)}
    {(res.key === 'lessons' || res.key === 'challenges' || res.key === 'words') && <ExerciseList owner={res.key === 'lessons' ? 'lesson' : res.key === 'words' ? 'word' : 'challenge'} ownerId={id} languageId={row.language_id ?? null} readOnly={locked} />}
    <ComputedPanel res={res} row={row} />
  </>;
}

// « Ce qui manque » : lien vers la section de la fiche qui le règle (sous-liste
// dont le titre figure dans le message, exercices, phrases, sinon le formulaire).
function missingAnchor(res: (typeof resources)[string], message: string) {
  const m = message.toLocaleLowerCase('fr');
  const child = res.children?.find((c) => m.includes(c.singular.toLocaleLowerCase('fr')) || m.includes(c.title.toLocaleLowerCase('fr')));
  if (child) return child.key;
  if (/exercice|question/.test(m)) return 'exercices';
  if (res.key === 'words' && /phrase/.test(m)) return 'phrases';
  return 'informations';
}

// Valeurs écrites par la base (dates, compteurs, totaux) : jamais modifiables
// ici, relues après chaque enregistrement. Toujours en dernier sur la fiche, sans titre ni texte.
function ComputedPanel({ res, row }: { res: (typeof resources)[string]; row: any }) {
  const items: { label: string; value: string }[] = [
    ...(row.created_at ? [{ label: 'Créé le', value: formatDate(row.created_at) }] : []),
    ...(row.updated_at ? [{ label: 'Modifié le', value: formatDate(row.updated_at) }] : []),
    ...(row.published_at ? [{ label: 'Publié le', value: formatDate(row.published_at) }] : []),
    ...(res.computed ?? []).map((c) => ({ label: c.label, value: c.value(row) || '—' })),
  ];
  if (!items.length) return null;
  return <section className="panel computed-panel" aria-label="Dates et valeurs calculées">
    <dl>{items.map((i) => <div key={i.label}><dt>{i.label}</dt><dd>{i.value}</dd></div>)}</dl>
  </section>;
}

