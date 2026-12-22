// Sous-liste d'une fiche (sens d'un mot, paragraphes d'un conte, leçons d'un
// chapitre…) : tableau, ajout et modification dans une fenêtre, suppression,
// sous-listes imbriquées dépliables.
import { Fragment, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ChevronDown, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { TaleJsonTools } from './tale-json';
import { QuickWordCreate } from './quick-word';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText } from '@/lib/api';
import type { Child } from '@/lib/resources';
import { statusLabels } from '@/lib/labels';
import { ErrorNotice, Loading, StatusBadge, useConfirm } from '../modules/common';
import { FieldGrid, initialValues, useRefOptions } from './fields';
import { childKey, deleteChild, isNewChild, loadChildren, newChildRow, saveChild } from './persist';

const keyOf = childKey;
const isLinkTable = (c: Child) => !!c.pk && c.pk.length > 1;

// Libellés des champs de référence, pour l'affichage dans le tableau.
function useRefLabels(child: Child, languageId: string | null) {
  const refFields = child.fields.filter((f) => f.type === 'ref');
  const a = useRefOptions(refFields[0]?.ref, languageId);
  const b = useRefOptions(refFields[1]?.ref, languageId);
  return (row: any) => {
    const out = { ...row };
    [a, b].forEach((q, i) => { const f = refFields[i]; if (f) out[`__ref_${f.name}`] = q.data?.find((o) => o.value === String(row[f.name]))?.label; });
    return out;
  };
}

export function ChildList({ child, parentId, languageId, readOnly }: { child: Child; parentId: string; languageId: string | null; readOnly?: boolean }) {
  const qc = useQueryClient();
  const qk = ['child', child.table, parentId];
  const rows = useQuery({ queryKey: qk, queryFn: () => loadChildren(child, parentId) });
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const label = useRefLabels(child, languageId);
  const remove = useMutation({
    mutationFn: (row: any) => deleteChild(child, row),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: qk }); void qc.invalidateQueries({ queryKey: ['usage'] }); toast.success(isLinkTable(child) ? 'Lien retiré.' : 'Supprimé.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const [confirmUi, ask] = useConfirm();
  // Table de liens (clé composée) : on retire un lien, rien n'est supprimé ; sinon la ligne est supprimée.
  const isLink = isLinkTable(child);
  const refName = (raw: any) => { const r = label(raw); const f = child.fields.find((x) => x.type === 'ref'); return f ? (r[`__ref_${f.name}`] ?? '') : ''; };
  const askRemove = (raw: any) => void ask(isLink
    ? { title: `Retirer ce ${child.singular} ?`, text: `Seul le lien est retiré${refName(raw) ? ` : « ${refName(raw)} » reste` : ' : l’élément reste'} dans le dictionnaire et pourra être relié à nouveau.`, confirmLabel: 'Retirer le lien', tone: 'soft' }
    : { title: `Supprimer ce ${child.singular} ?`, text: 'La suppression est définitive.', confirmLabel: 'Supprimer', tone: 'danger' })
    .then((ok) => { if (ok) remove.mutate(raw); });
  const nextPosition = Math.max(0, ...(rows.data ?? []).map((r) => Number(r.position) || 0)) + 1;
  const nested = !!child.children?.length;
  const cols = child.columns.length + (nested ? 1 : 0) + 1;

  return <section className="panel child-panel" id={child.key}>
    {confirmUi}
    <div className="panel-heading"><div><h2>{child.title} <span className="count-badge">{rows.data?.length ?? 0}</span></h2>{child.hint && <p>{child.hint}</p>}</div>
      <div className="heading-actions">
        {child.jsonTools && <TaleJsonTools taleId={parentId} rows={rows.data ?? []} readOnly={!!readOnly} onImported={() => void qc.invalidateQueries({ queryKey: qk })} />}
        {!readOnly && <Button size="sm" variant="outline" onClick={() => setEditing(newChildRow(child, parentId, nextPosition))}><Plus size={15} />Ajouter</Button>}
      </div></div>
    {rows.isPending ? <Loading /> : rows.isError ? <ErrorNotice error={rows.error} /> : rows.data.length === 0 ? <p className="child-empty">Aucun élément.</p> :
      child.pills ? <ul className="link-pills" aria-label={child.title}>{rows.data.map((raw) => {
        const name = child.columns[0]!.value(label(raw)) || '—';
        return <li key={JSON.stringify(keyOf(child, raw))} className="link-pill">
          {child.refLink && raw[child.refLink.field]
            ? <Link to="/$section/$id" params={{ section: child.refLink.section, id: String(raw[child.refLink.field]) }} search={{ tab: child.refLink.kind }}>{name}</Link>
            : <span>{name}</span>}
          {!readOnly && <button className="icon-button" aria-label={`Retirer « ${name} »`} onClick={() => askRemove(raw)}><X size={13} /></button>}
        </li>;
      })}</ul> :
      <div className="table-wrap"><table>
        <thead><tr>{nested && <th aria-label="Déplier" />}{child.columns.map((c) => <th key={c.label}>{c.label}</th>)}<th /></tr></thead>
        <tbody>{rows.data.map((raw) => {
          const r = label(raw);
          const k = JSON.stringify(keyOf(child, raw));
          return <Fragment key={k}>
            <tr>
              {nested && <td><button className="icon-button" aria-expanded={open === k} aria-label="Déplier" onClick={() => setOpen(open === k ? null : k)}>{open === k ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button></td>}
              {child.columns.map((c) => <td key={c.label}>{c.label === 'STATUT' ? <StatusBadge status={raw.status} /> : (c.value(r) || '—')}</td>)}
              <td className="row-actions">
                {child.refLink && raw[child.refLink.field] && <Link to="/$section/$id" params={{ section: child.refLink.section, id: String(raw[child.refLink.field]) }} search={{ tab: child.refLink.kind }} aria-label="Ouvrir la fiche du mot"><ArrowUpRight size={15} /></Link>}
                {child.link && <Link to="/$section/$id" params={{ section: child.link.section, id: raw.id }} search={{ tab: child.link.kind }} aria-label="Ouvrir la fiche"><ArrowUpRight size={15} /></Link>}
                {!readOnly && <button className="icon-button" aria-label="Modifier" onClick={() => setEditing(raw)}><Pencil size={14} /></button>}
                {!readOnly && <button className="icon-button" aria-label={isLink ? 'Retirer le lien' : 'Supprimer'} onClick={() => askRemove(raw)}><Trash2 size={14} /></button>}
              </td>
            </tr>
            {nested && open === k && <tr className="nested-row"><td colSpan={cols}>
              {child.children!.map((c) => <ChildList key={c.key} child={c} parentId={raw.id} languageId={languageId} readOnly={readOnly ?? false} />)}
            </td></tr>}
          </Fragment>;
        })}</tbody>
      </table></div>}
    {editing && <ChildDialog child={child} row={editing} count={rows.data?.length ?? 0} languageId={languageId} onClose={() => setEditing(null)} onSaved={() => void qc.invalidateQueries({ queryKey: qk })} />}
  </section>;
}

function ChildDialog({ child, row, count, languageId, onClose, onSaved }: { child: Child; row: any; count: number; languageId: string | null; onClose: () => void; onSaved: () => void }) {
  const isNew = isNewChild(child, row);
  const [values, setValues] = useState<Record<string, any>>(() => initialValues(child.fields, row));
  // Position préremplie et bornée : de 1 au nombre de lignes (+ 1 à l'ajout), sauf borne propre au champ.
  const posField = child.fields.find((f) => f.name === 'position');
  const posMax = posField ? Math.min(posField.max ?? Infinity, isNew ? count + 1 : Math.max(count, 1)) : Infinity;
  const fields = posField ? child.fields.map((f) => f === posField ? { ...f, max: posMax, help: f.help ?? `Entre ${f.min ?? 1} et ${posMax}.` } : f) : child.fields;
  const pos = posField ? Number(values['position']) : NaN;
  const posError = posField && values['position'] !== '' && (!Number.isInteger(pos) || pos < (posField.min ?? 1) || pos > posMax)
    ? `La position doit être un nombre entier entre ${posField.min ?? 1} et ${posMax}.` : null;
  const save = useMutation({
    mutationFn: () => saveChild(child, row, values),
    onSuccess: () => { onSaved(); toast.success('Enregistré.'); onClose(); },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); if (!posError) save.mutate(); }
  return <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
    <DialogContent className="record-dialog">
      <DialogTitle>{isNew ? 'Ajouter' : 'Modifier'} : {child.singular}</DialogTitle>
      <DialogDescription>{child.hint ?? (row.status ? `Statut actuel : ${statusLabels[row.status] ?? row.status}.` : 'Enregistré directement dans la base.')}</DialogDescription>
      <form onSubmit={submit}>
        <div className="editor-fields"><FieldGrid fields={fields} values={values} setValues={setValues} languageId={languageId} />
          {posError && <p className="editor-notice" role="alert">{posError}</p>}
          {child.quickCreateWord && languageId && <QuickWordCreate languageId={languageId} onCreated={(id) => setValues({ ...values, [child.quickCreateWord as string]: id })} />}
        </div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={save.isPending || !!posError}>{isNew ? <><Plus size={15} />Ajouter</> : 'Enregistrer'}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
