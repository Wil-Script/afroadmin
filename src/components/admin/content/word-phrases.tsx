// Fiche Mot, « Phrases · cas d'utilisation » (série 2, lot 9) : les phrases
// liées au mot (api.admin_word_phrases), la forme du mot surlignée en mot
// entier ; lier une phrase existante, créer une phrase sur place (liée tout de
// suite), retirer le lien (la phrase reste).
import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Link2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { deleteRows, errorText, insertRow, rpc } from '@/lib/api';
import { ErrorNotice, Loading, StatusBadge, useConfirm } from '../modules/common';
import { FieldInput } from './fields';

type WordPhrase = { phrase_id: string; text: string; status: string; surface_form: string; translation: string | null };

/** Texte avec chaque occurrence de `form` (mot entier, sans tenir compte de la casse) dans un <mark>. */
export function Highlight({ text, form }: { text: string; form: string }) {
  if (!form.trim()) return <>{text}</>;
  const esc = form.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${esc})(?![\\p{L}\\p{M}\\p{N}])`, 'giu');
  const parts = text.split(re);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <mark key={i} className="word-mark">{p}</mark> : p))}</>;
}

export function WordPhrases({ wordId, writing, languageId, readOnly }: { wordId: string; writing: string; languageId: string | null; readOnly: boolean }) {
  const qc = useQueryClient();
  const qk = ['admin_word_phrases', wordId];
  const q = useQuery({ queryKey: qk, queryFn: () => rpc<WordPhrase[]>('admin_word_phrases', { p_word_id: wordId }) });
  const [dialog, setDialog] = useState<'link' | 'create' | null>(null);
  const [confirmUi, ask] = useConfirm();
  const refresh = () => { void qc.invalidateQueries({ queryKey: qk }); void qc.invalidateQueries({ queryKey: ['usage'] }); void qc.invalidateQueries({ queryKey: ['content'] }); };
  const unlink = useMutation({
    mutationFn: (p: WordPhrase) => deleteRows('phrase_words', { phrase_id: p.phrase_id, word_id: wordId }),
    onSuccess: () => { refresh(); toast.success('Lien retiré.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const rows = q.data ?? [];
  return <section className="panel child-panel" id="phrases">
    {confirmUi}
    <div className="panel-heading"><div><h2>Phrases · cas d’utilisation <span className="count-badge">{rows.length}</span></h2>
      <p>Les phrases où « {writing} » apparaît. Retirer le lien ne supprime pas la phrase.</p></div>
      {!readOnly && languageId && <div className="heading-actions">
        <Button size="sm" variant="outline" onClick={() => setDialog('link')}><Link2 size={15} />Lier une phrase existante</Button>
        <Button size="sm" variant="outline" onClick={() => setDialog('create')}><Plus size={15} />Nouvelle phrase avec « {writing} »</Button>
      </div>}</div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> : rows.length === 0 ? <p className="child-empty">Aucune phrase pour l’instant.</p> :
      <div className="table-wrap"><table>
        <thead><tr><th>PHRASE</th><th>TRADUCTION</th><th>STATUT</th><th /></tr></thead>
        <tbody>{rows.map((p) => <tr key={p.phrase_id}>
          <td><Highlight text={p.text} form={p.surface_form} /></td>
          <td>{p.translation ?? '—'}</td>
          <td><StatusBadge status={p.status} /></td>
          <td className="row-actions">
            <Link to="/$section/$id" params={{ section: 'dictionnaire', id: p.phrase_id }} search={{ tab: 'phrases' }} aria-label="Ouvrir la fiche de la phrase"><ArrowUpRight size={15} /></Link>
            {!readOnly && <button className="icon-button" aria-label="Retirer le lien" onClick={() => void ask({ title: 'Retirer cette phrase du mot ?', text: `Seul le lien est retiré : « ${p.text} » reste dans le dictionnaire et pourra être liée à nouveau.`, confirmLabel: 'Retirer le lien', tone: 'soft' }).then((ok) => { if (ok) unlink.mutate(p); })}><Trash2 size={14} /></button>}
          </td>
        </tr>)}</tbody>
      </table></div>}
    {dialog && languageId && <PhraseDialog mode={dialog} wordId={wordId} writing={writing} languageId={languageId} linked={rows.map((r) => r.phrase_id)}
      onClose={() => setDialog(null)} onSaved={refresh} />}
  </section>;
}

function PhraseDialog({ mode, wordId, writing, languageId, linked, onClose, onSaved }: {
  mode: 'link' | 'create'; wordId: string; writing: string; languageId: string; linked: string[]; onClose: () => void; onSaved: () => void;
}) {
  const [phraseId, setPhraseId] = useState('');
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [form, setForm] = useState(writing);
  const save = useMutation({
    mutationFn: async () => {
      if (mode === 'link') { await insertRow('phrase_words', { phrase_id: phraseId, word_id: wordId, surface_form: form.trim() }, 'phrase_id'); return; }
      // Création : si la traduction ou le lien échoue, la phrase créée est retirée (pas de phrase orpheline ni de doublon au nouvel essai).
      const id = (await insertRow<{ id: string }>('phrases', { language_id: languageId, text: text.trim() }, 'id')).id;
      try {
        if (translation.trim()) await insertRow('phrase_translations', { phrase_id: id, locale_code: 'fr', translation: translation.trim() }, 'id');
        await insertRow('phrase_words', { phrase_id: id, word_id: wordId, surface_form: form.trim() }, 'phrase_id');
      } catch (e) { await deleteRows('phrases', { id }).catch(() => undefined); throw e; }
    },
    onSuccess: () => { onSaved(); toast.success(mode === 'create' ? 'Phrase créée en brouillon et liée au mot.' : 'Phrase liée au mot.'); onClose(); },
    onError: (e) => toast.error(errorText(e)),
  });
  const ok = !!form.trim() && (mode === 'create' ? !!text.trim() : !!phraseId && !linked.includes(phraseId));
  function submit(e: FormEvent) { e.preventDefault(); if (ok) save.mutate(); }
  return <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
    <DialogContent className="record-dialog">
      <DialogTitle>{mode === 'create' ? `Nouvelle phrase avec « ${writing} »` : 'Lier une phrase existante'}</DialogTitle>
      <DialogDescription>{mode === 'create' ? 'La phrase est créée en brouillon dans la langue du mot, puis complétée depuis sa fiche (audio, traduction anglaise).' : 'Cherchez la phrase par son texte. Elle devient un cas d’utilisation du mot.'}</DialogDescription>
      <form onSubmit={submit}>
        <div className="editor-fields"><div className="form-grid content-form">
          {mode === 'link'
            ? <FieldInput field={{ name: 'phrase_id', label: 'Phrase', type: 'ref', ref: 'phrases', required: true, wide: true }} value={phraseId} onChange={(v) => setPhraseId(String(v ?? ''))} languageId={languageId} />
            : <>
              <FieldInput field={{ name: 'text', label: 'Texte de la phrase', type: 'textarea', required: true, wide: true, maxLength: 1000 }} value={text} onChange={(v) => setText(String(v ?? ''))} languageId={languageId} />
              <FieldInput field={{ name: 'translation', label: 'Traduction en français', type: 'text', wide: true, maxLength: 1000 }} value={translation} onChange={(v) => setTranslation(String(v ?? ''))} languageId={languageId} />
            </>}
          <FieldInput field={{ name: 'surface_form', label: 'Forme du mot dans la phrase', type: 'text', required: true, maxLength: 200, help: 'Le mot tel qu’il est écrit dans la phrase (conjugué ou accordé).' }}
            value={form} onChange={(v) => setForm(String(v ?? ''))} languageId={languageId} />
        </div>
        {mode === 'link' && phraseId && linked.includes(phraseId) && <p className="editor-notice" role="alert">Cette phrase est déjà liée au mot.</p>}
        </div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={!ok || save.isPending}>{mode === 'create' ? <><Plus size={15} />Créer et lier</> : <><Link2 size={15} />Lier</>}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
