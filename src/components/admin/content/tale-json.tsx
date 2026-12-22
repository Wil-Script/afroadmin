// Paragraphes d'un conte en JSON : export (fichier) et import (remplace tous
// les paragraphes par api.admin_replace_tale_paragraphs, relecteur + MFA).
// Formats acceptés à l'import :
//   [{ "texte": "...", "fr": "...", "en": "..." }, ...]  (plus d'audio par paragraphe)
//   { "ph1": { "texte": ..., "fr": ..., "en": ... }, "ph2": ... }  (rangés par numéro)
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText, rpc } from '@/lib/api';
import { useConfirm } from '../modules/common';

export type TaleParagraph = { texte: string; fr: string; en: string };

export function paragraphsToJson(rows: any[]): TaleParagraph[] {
  return [...rows].sort((a, b) => a.position - b.position).map((r) => ({
    texte: r.text ?? '', fr: r.translation?.fr ?? '', en: r.translation?.en ?? '',
  }));
}

// Lit le JSON collé ; message clair à la première erreur.
export function parseParagraphs(text: string): TaleParagraph[] {
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new Error('JSON invalide : vérifiez les guillemets et les virgules.'); }
  let list: unknown[];
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === 'object') {
    const num = (k: string) => Number(k.match(/\d+/)?.[0] ?? NaN);
    list = Object.entries(data as Record<string, unknown>).sort(([a], [b]) => num(a) - num(b)).map(([, v]) => v);
  } else throw new Error('Attendu : une liste de paragraphes, ou un objet { "ph1": …, "ph2": … }.');
  if (list.length === 0) throw new Error('Aucun paragraphe.');
  if (list.length > 500) throw new Error('500 paragraphes au plus.');
  return list.map((p, i) => {
    const o = (p ?? {}) as { texte?: unknown; text?: unknown; fr?: unknown; en?: unknown };
    const texte = String(o.texte ?? o.text ?? '').trim();
    if (!texte) throw new Error(`Paragraphe ${i + 1} : « texte » manquant.`);
    return { texte, fr: String(o.fr ?? '').trim(), en: String(o.en ?? '').trim() };
  });
}

export function TaleJsonTools({ taleId, rows, readOnly, onImported }: { taleId: string; rows: any[]; readOnly: boolean; onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  let parsed: TaleParagraph[] | null = null; let problem = '';
  if (text.trim()) { try { parsed = parseParagraphs(text); } catch (e) { problem = (e as Error).message; } }
  const missing = parsed?.filter((p) => !p.fr || !p.en).length ?? 0;
  const save = useMutation({
    mutationFn: () => rpc('admin_replace_tale_paragraphs', { p_tale_id: taleId, p_paragraphs: parsed as any }),
    onSuccess: () => { onImported(); setOpen(false); setText(''); toast.success(`${parsed?.length} paragraphe(s) importé(s).`); },
    onError: (e) => toast.error(errorText(e)),
  });
  function download() {
    const blob = new Blob([JSON.stringify(paragraphsToJson(rows), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `conte-${taleId.slice(0, 8)}-paragraphes.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const [confirmUi, ask] = useConfirm();
  return <>
    {confirmUi}
    <Button size="sm" variant="outline" disabled={rows.length === 0} onClick={download}><Download size={15} />Exporter JSON</Button>
    {!readOnly && <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Upload size={15} />Importer JSON</Button>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="record-dialog">
        <DialogTitle>Importer les paragraphes</DialogTitle>
        <DialogDescription>Collez le JSON ou choisissez un fichier. L’import remplace les {rows.length} paragraphe(s) actuels.</DialogDescription>
        <div className="editor-fields">
          <label className="wide">Fichier JSON<input type="file" accept="application/json,.json" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} /></label>
          <label className="wide">JSON<textarea className="code-input" rows={12} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)}
            placeholder={'[\n  { "texte": "…", "fr": "…", "en": "…" }\n]'} /></label>
          {problem && <p className="editor-notice" role="alert">{problem}</p>}
          {parsed && <p className="field-help">{parsed.length} paragraphe(s) prêt(s).{missing > 0 ? ` ${missing} sans traduction fr ou en : le conte ne pourra pas être publié tant qu’elles manquent.` : ''}</p>}
        </div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
          <Button type="button" disabled={!parsed || save.isPending} onClick={() => { void ask({ title: `Remplacer les ${rows.length} paragraphe(s) par ${parsed!.length} ?`, text: 'Les paragraphes actuels sont remplacés par ceux du fichier.', confirmLabel: 'Remplacer', tone: 'danger' }).then((ok) => { if (ok) save.mutate(); }); }}>Importer</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
