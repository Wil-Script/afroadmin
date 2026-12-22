// Exercices d'un mot (étude), d'une leçon (fin de leçon) ou d'un challenge.
// Lecture par admin_get_word / admin_get_lesson / admin_get_exercise (bonnes
// réponses comprises, cachées à l'API) ; écriture
// directe des tables sous la RLS du staff. Les choix et les mots d'un exercice
// sont remplacés en bloc à l'enregistrement.
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CircleCheck, CircleAlert, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { deleteRows, errorText, select, updateRow } from '@/lib/api';
import { MediaPreviewById } from '../media/preview';
import { generateWordExercises, loadDefaultPrompts, loadExercises, optionLimits, ownerTypes, saveExercise, usesOptions, usesWords, wordLimits, type ExerciseOwner } from './persist';
import { exerciseTypes, i18nText, mcqDirections, type Field } from '@/lib/resources';
import { ErrorNotice, Loading, useConfirm } from '../modules/common';
import { FieldInput, fromForm, toForm, useRefOptions } from './fields';

type Exercise = {
  id: string; position: number; exercise_type: string; mcq_direction: string | null; prompt: any; explanation: any;
  expected_answer: boolean | null; story: any; incomplete_reason: string | null;
  options: { id: string; position: number; word_id: string | null; label: any; is_correct: boolean }[];
  words: { position: number; word_id: string }[];
};

const load = loadExercises;

export function ExerciseList({ owner, ownerId, languageId, readOnly }: { owner: ExerciseOwner; ownerId: string; languageId: string | null; readOnly?: boolean }) {
  const qc = useQueryClient();
  const qk = ['exercises', owner, ownerId];
  const q = useQuery({ queryKey: qk, queryFn: () => load(owner, ownerId) });
  const [editing, setEditing] = useState<Partial<Exercise> | null>(null);
  const words = useRefOptions('words', languageId);
  const wordLabel = (id: string | null) => words.data?.find((o) => o.value === id)?.label ?? '';
  const remove = useMutation({
    mutationFn: (id: string) => deleteRows('exercises', { id }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: qk }); toast.success('Exercice supprimé.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  const generate = useMutation({
    mutationFn: () => generateWordExercises(ownerId),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: qk }); toast.success(r.created ? `${r.created} exercice(s) créé(s).` : 'Rien à créer : les 4 exercices existent.'); },
    onError: (e) => toast.error(errorText(e)),
  });
  // Réordonner les questions d'un challenge : la question prend la place de sa voisine ;
  // la base décale l'autre (triggers de position du lot 2), en une seule écriture.
  const move = useMutation({
    mutationFn: ([a, b]: [Exercise, Exercise]) => updateRow('exercises', { id: a.id }, { position: b.position }, 'id'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk }),
    onError: (e) => { void qc.invalidateQueries({ queryKey: qk }); toast.error(errorText(e)); },
  });
  const next = Math.max(0, ...(q.data ?? []).map((e) => e.position)) + 1;
  const allowed = ownerTypes[owner];
  const free = owner === 'word' ? allowed.filter((t) => !(q.data ?? []).some((e) => e.exercise_type === t)) : allowed;
  const answer = (e: Exercise) => {
    if (e.exercise_type === 'true_false') return e.expected_answer ? 'Vrai' : 'Faux';
    if (usesOptions(e.exercise_type)) { const o = e.options.find((x) => x.is_correct); return o ? (o.word_id ? wordLabel(o.word_id) : i18nText(o.label)) : '—'; }
    if (usesWords(e.exercise_type, owner)) return e.words.map((w) => wordLabel(w.word_id)).join(', ') || '—';
    return '—';
  };
  const [confirmUi, ask] = useConfirm();
  return <section className="panel child-panel" id="exercices">
    {confirmUi}
    <div className="panel-heading"><div><h2>{titles[owner]} <span className="count-badge">{q.data?.length ?? 0}</span></h2><p>{helps[owner]}</p></div>
      {!readOnly && <div className="heading-actions">
        {owner === 'word' && free.length > 0 && <Button size="sm" variant="outline" disabled={generate.isPending} onClick={() => generate.mutate()}><Sparkles size={15} />Créer les exercices manquants</Button>}
        {free.length > 0 && <Button size="sm" variant="outline" onClick={() => setEditing({ position: next, exercise_type: free[0]!, mcq_direction: 'to_language', options: [], words: [] })}><Plus size={15} />Ajouter</Button>}
      </div>}</div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} /> : q.data.length === 0 ? <p className="child-empty">Aucun exercice.</p> :
      owner === 'challenge' ? <QuestionCards rows={q.data} wordLabel={wordLabel} answer={answer} readOnly={!!readOnly}
        onEdit={(e) => setEditing(e)} onDelete={(e) => { void ask({ title: 'Supprimer cette question ?', text: 'Ses choix et ses mots rattachés sont supprimés avec elle. La suppression est définitive.', confirmLabel: 'Supprimer', tone: 'danger' }).then((ok) => { if (ok) remove.mutate(e.id); }); }}
        onMove={(a, b) => move.mutate([a, b])} moving={move.isPending} /> :
      <div className="table-wrap"><table>
        <thead><tr><th>N°</th><th>TYPE</th><th>ÉNONCÉ</th><th>BONNE RÉPONSE</th><th>ÉTAT</th><th /></tr></thead>
        <tbody>{q.data.map((e) => <tr key={e.id}>
          <td>{e.position}</td>
          <td>{exerciseTypes.find((t) => t.value === e.exercise_type)?.label}</td>
          <td>{i18nText(e.prompt) || '—'}</td>
          <td>{answer(e)}</td>
          <td>{e.incomplete_reason ? <span className="state-warn"><CircleAlert size={14} />{e.incomplete_reason}</span> : <span className="state-ok"><CircleCheck size={14} />Complet</span>}</td>
          <td className="row-actions">{!readOnly && <>
            <button className="icon-button" aria-label="Modifier" onClick={() => setEditing(e)}><Pencil size={14} /></button>
            <button className="icon-button" aria-label="Supprimer" onClick={() => { void ask({ title: 'Supprimer cet exercice ?', text: 'Ses choix et ses mots rattachés sont supprimés avec lui. La suppression est définitive.', confirmLabel: 'Supprimer', tone: 'danger' }).then((ok) => { if (ok) remove.mutate(e.id); }); }}><Trash2 size={14} /></button>
          </>}</td>
        </tr>)}</tbody>
      </table></div>}
    {editing && <ExerciseDialog owner={owner} ownerId={ownerId} ex={editing} types={editing.id ? allowed : free} languageId={languageId} onClose={() => setEditing(null)} onSaved={() => void qc.invalidateQueries({ queryKey: qk })} />}
  </section>;
}

// Fiche Challenge (série 2, lot 9) : questions en cartes ordonnées — histoire,
// question, choix avec Écouter, bonne réponse, ce qui manque ; clic = édition.
function QuestionCards({ rows, wordLabel, answer, readOnly, onEdit, onDelete, onMove, moving }: {
  rows: Exercise[]; wordLabel: (id: string | null) => string; answer: (e: Exercise) => string; readOnly: boolean;
  onEdit: (e: Exercise) => void; onDelete: (e: Exercise) => void; onMove: (a: Exercise, b: Exercise) => void; moving: boolean;
}) {
  const ids = [...new Set(rows.flatMap((e) => [...e.options.map((o) => o.word_id), ...e.words.map((w) => w.word_id)]).filter(Boolean))] as string[];
  const audio = useQuery({ queryKey: ['word-audio', ids], enabled: ids.length > 0, staleTime: 60_000,
    queryFn: async () => Object.fromEntries((await select<{ id: string; audio_media_id: string | null }>('words', (q) => q.in('id', ids), 'id,audio_media_id')).map((w) => [w.id, w.audio_media_id])) });
  return <ol className="question-cards">{rows.map((e, i) => <li key={e.id} className="question-card">
    <div className="question-card-top">
      <strong className="question-number">{`Question ${i + 1}`}</strong>
      <span className="question-type">{exerciseTypes.find((t) => t.value === e.exercise_type)?.label}</span>
      {e.incomplete_reason ? <span className="state-warn"><CircleAlert size={14} />{e.incomplete_reason}</span> : <span className="state-ok"><CircleCheck size={14} />Complète</span>}
      {!readOnly && <span className="row-actions">
        <button className="icon-button" aria-label="Monter la question" disabled={i === 0 || moving} onClick={() => onMove(e, rows[i - 1]!)}><ArrowUp size={14} /></button>
        <button className="icon-button" aria-label="Descendre la question" disabled={i === rows.length - 1 || moving} onClick={() => onMove(e, rows[i + 1]!)}><ArrowDown size={14} /></button>
        <button className="icon-button" aria-label="Modifier" onClick={() => onEdit(e)}><Pencil size={14} /></button>
        <button className="icon-button" aria-label="Supprimer" onClick={() => onDelete(e)}><Trash2 size={14} /></button>
      </span>}
    </div>
    <button type="button" className="question-card-body" disabled={readOnly} onClick={() => onEdit(e)}>
      {i18nText(e.story) && <span className="question-story">{i18nText(e.story)}</span>}
      <strong>{i18nText(e.prompt) || 'Consigne manquante'}</strong>
      {e.prompt?.en ? <small className="en-sub">{e.prompt.en}</small> : <small className="missing-en">Anglais manquant</small>}
    </button>
    {(e.options.length > 0 || e.words.length > 0) && <ul className="question-choices">
      {(e.options.length ? e.options.map((o) => ({ key: o.id, word: o.word_id, text: o.word_id ? wordLabel(o.word_id) : i18nText(o.label), correct: o.is_correct }))
        : e.words.map((w) => ({ key: `${w.position}`, word: w.word_id, text: wordLabel(w.word_id), correct: false }))).map((c) => <li key={c.key} className={c.correct ? 'correct' : undefined}>
        <span>{c.text || '—'}{c.correct && <em> · bonne réponse</em>}</span>
        {c.word && audio.data?.[c.word] && <MediaPreviewById id={audio.data[c.word]} compact />}
      </li>)}
    </ul>}
    {e.exercise_type === 'true_false' && <p className="question-answer">{`Bonne réponse : ${answer(e)}`}</p>}
  </li>)}</ol>;
}

const titles: Record<ExerciseOwner, string> = { word: 'Exercices d’étude', lesson: 'Exercices de fin de leçon', challenge: 'Questions' };
const helps: Record<ExerciseOwner, string> = {
  word: '4 exercices, un par type (vrai/faux, orthographe, réponse orale, choix d’audio), repris dans chaque leçon qui contient ce mot. Bonnes réponses visibles ici seulement.',
  lesson: '4 à 15 exercices sur les mots de la leçon. Les bonnes réponses sont visibles ici seulement.',
  challenge: '8 à 24 questions. Les bonnes réponses sont visibles ici seulement.',
};

const F = {
  position: { name: 'position', label: 'Position', type: 'int', min: 1, required: true } as Field,
  type: { name: 'exercise_type', label: 'Type', type: 'select', options: exerciseTypes, required: true } as Field,
  direction: { name: 'mcq_direction', label: 'Sens du QCM', type: 'select', options: mcqDirections, required: true } as Field,
  prompt: { name: 'prompt', label: 'Énoncé', type: 'i18n', required: true, wide: true, help: 'Prérempli avec l’énoncé standard du type ; à adapter si besoin.' } as Field,
  explanation: { name: 'explanation', label: 'Explication (après la réponse)', type: 'i18n-area', wide: true } as Field,
  word: { name: 'word_id', label: 'Mot', type: 'ref', ref: 'words' } as Field,
  label: { name: 'label', label: 'Traduction proposée', type: 'i18n', wide: true } as Field,
  story: { name: 'story', label: 'Histoire', type: 'i18n-area', required: true, wide: true,
           help: 'Texte simple en français et en anglais, lu avant la consigne.' } as Field,
};

const wordsLegend = (t: string, owner: ExerciseOwner) =>
  owner === 'challenge' ? (t === 'pronounce' ? 'Mots à prononcer (1 à 5)' : 'Mots de la question (facultatif)')
  : t === 'match_pairs' ? 'Mots à associer (3 à 5, de la leçon)' : t === 'pronounce_multi' ? 'Mots à prononcer (2 à 5, de la leçon)' : 'Mot testé (un mot de la leçon)';
const optionsLegend = (t: string) =>
  t === 'mcq' ? 'Choix proposés (3 à 5, une seule bonne réponse)'
  : t === 'audio_choice' ? 'Choix proposés : le bon mot et 2 à 4 autres mots (3 à 5 en tout)'
  : 'Choix proposés : la bonne écriture et 2 à 4 autres mots de la langue (3 à 5 en tout)';

// Encadré d'aide des 8 types : ce que voit l'apprenant, quoi remplir, un exemple.
const typeHelp: Record<string, { sees: string; fill: string; example: string }> = {
  true_false: { sees: 'Un mot et une traduction ; il répond Vrai ou Faux.', fill: 'La bonne réponse et, en leçon, le mot testé.', example: '« dzi » veut dire « eau » ? Vrai.' },
  spelling: { sees: 'Il entend le mot et choisit la bonne écriture.', fill: 'La bonne écriture et 2 à 4 mots proches comme mauvais choix.', example: 'dzi · dzï · zi · dji' },
  speak_translation: { sees: 'Une traduction ; il dit le mot à voix haute.', fill: 'En leçon, le mot attendu. La prononciation est notée par le serveur.', example: '« eau » → il dit « dzi ».' },
  audio_choice: { sees: 'Il écoute un audio et choisit le mot entendu.', fill: 'Le bon mot (avec audio) et 2 à 4 autres mots.', example: 'Audio de « dzi » → dzi · ba · mo' },
  match_pairs: { sees: 'Des mots et leurs traductions à relier.', fill: '3 à 5 mots de la leçon, traduits.', example: 'dzi ↔ eau, ba ↔ maison, mo ↔ main' },
  pronounce_multi: { sees: 'Plusieurs mots à prononcer à la suite.', fill: '2 à 5 mots de la leçon, chacun avec son audio.', example: 'dzi, ba, mo' },
  mcq: { sees: 'Une question et 3 à 5 choix, un seul juste.', fill: 'Le sens (vers ou depuis la langue) et les choix, la bonne réponse cochée.', example: 'Comment dit-on « eau » ? dzi · ba · mo' },
  pronounce: { sees: 'Un ou plusieurs mots à prononcer.', fill: '1 à 5 mots, chacun avec son audio.', example: 'Dites « dzi ».' },
};
const TypeHelp = ({ type }: { type: string }) => { const h = typeHelp[type]; return h ? <div className="editor-notice type-help wide">
  <div><strong>{exerciseTypes.find((t) => t.value === type)?.label}</strong>
    <p>{`L’apprenant : ${h.sees}`}</p><p>{`À remplir : ${h.fill}`}</p><p>{`Exemple : ${h.example}`}</p></div>
</div> : null; };

function ExerciseDialog({ owner, ownerId, ex, types, languageId, onClose, onSaved }: {
  owner: ExerciseOwner; ownerId: string; ex: Partial<Exercise>; types: string[]; languageId: string | null; onClose: () => void; onSaved: () => void;
}) {
  const defaults = useQuery({ queryKey: ['exercise-default-prompts'], queryFn: loadDefaultPrompts, staleTime: 60_000 });
  const [v, setV] = useState<Record<string, any>>({
    position: String(ex.position ?? 1), exercise_type: ex.exercise_type ?? types[0] ?? '', mcq_direction: ex.mcq_direction ?? 'to_language',
    prompt: toForm(F.prompt, ex.prompt), explanation: toForm(F.explanation, ex.explanation),
    expected_answer: ex.expected_answer === false ? 'false' : 'true',
    story: toForm(F.story, ex.story),
  });
  const challenge = owner === 'challenge';
  const [options, setOptions] = useState(() => (ex.options ?? []).map((o) => ({ word_id: o.word_id ?? '', label: toForm(F.label, o.label), is_correct: o.is_correct })));
  const [words, setWords] = useState(() => (ex.words ?? []).map((w) => w.word_id));
  const type: string = v['exercise_type'];
  const fromLanguage = type === 'mcq' && v['mcq_direction'] === 'from_language';
  const optMax = optionLimits(type).max;
  // Suggestions : mots de la leçon d'abord, puis le dictionnaire (jamais les archivés, filtrés par la liste).
  const lessonWords = useQuery({ queryKey: ['lesson-word-ids', ownerId], enabled: owner === 'lesson', staleTime: 30_000,
    queryFn: async () => (await select<{ word_id: string }>('lesson_words', (q) => q.eq('lesson_id', ownerId).order('position'), 'word_id')).map((r) => r.word_id) });
  const first = owner === 'lesson' ? { ids: lessonWords.data ?? [], label: 'Mots de la leçon' } : undefined;
  const wLim = wordLimits(type, owner);
  // Énoncé standard : prérempli tant que l'énoncé est vide ou reste celui d'un autre type.
  const standard = (t: string) => toForm(F.prompt, defaults.data?.[t] ?? {});
  const isStandardOrEmpty = (p: any) => !p?.fr && !p?.en || Object.keys(defaults.data ?? {}).some((t) => JSON.stringify(standard(t)) === JSON.stringify(p));
  useEffect(() => {
    if (defaults.data && isStandardOrEmpty(v['prompt'])) setV((cur) => ({ ...cur, prompt: standard(cur['exercise_type']) }));
  }, [defaults.data, type]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: () => saveExercise(owner, ownerId, {
      id: ex.id, position: Number(v['position']), exercise_type: type, mcq_direction: v['mcq_direction'],
      expected_answer: v['expected_answer'] === 'true',
      prompt: fromForm(F.prompt, v['prompt']), explanation: fromForm(F.explanation, v['explanation']),
      options: options.map((o) => ({ word_id: o.word_id || null, label: fromLanguage ? fromForm(F.label, o.label) : null, is_correct: o.is_correct })),
      words: words.filter(Boolean).map((w) => ({ word_id: w })),
      ...(challenge ? { story: fromForm(F.story, v['story']) } : {}),
    }),
    onSuccess: () => { onSaved(); toast.success('Exercice enregistré.'); onClose(); },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); save.mutate(); }
  const set = (name: string) => (val: any) => setV({ ...v, [name]: val });
  const typeField = { ...F.type, options: exerciseTypes.filter((t) => types.includes(t.value)) };

  return <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogContent className="record-dialog wide-dialog">
      <DialogTitle>{ex.id ? 'Modifier l’exercice' : 'Nouvel exercice'}</DialogTitle>
      <DialogDescription>L’état « complet » est recalculé par la base après l’enregistrement (choix, mots publiés, traductions).</DialogDescription>
      <form onSubmit={submit}>
        <div className="editor-fields"><div className="form-grid content-form">
          {owner !== 'word' && <FieldInput field={F.position} value={v['position']} onChange={set('position')} languageId={languageId} />}
          <FieldInput field={typeField} value={type} onChange={set('exercise_type')} languageId={languageId} />
          <TypeHelp type={type} />
          {type === 'mcq' && <FieldInput field={F.direction} value={v['mcq_direction']} onChange={set('mcq_direction')} languageId={languageId} />}
          {type === 'true_false' && <label>Bonne réponse *<select value={v['expected_answer']} onChange={(e) => set('expected_answer')(e.target.value)}><option value="true">Vrai</option><option value="false">Faux</option></select></label>}
          {challenge && <FieldInput field={F.story} value={v['story']} onChange={set('story')} languageId={languageId} />}
          <FieldInput field={{ ...F.prompt, label: challenge ? 'Consigne' : F.prompt.label }} value={v['prompt']} onChange={set('prompt')} languageId={languageId} />
          <FieldInput field={F.explanation} value={v['explanation']} onChange={set('explanation')} languageId={languageId} />

          {usesOptions(type) && <fieldset className="i18n-field wide"><legend>{optionsLegend(type)}</legend>
            {options.map((o, i) => <div className="option-row" key={i}>
              <label className="check-field"><input type="radio" name="correct" checked={o.is_correct} onChange={() => setOptions(options.map((x, j) => ({ ...x, is_correct: j === i })))} />Bonne</label>
              <FieldInput field={{ ...F.word, label: `Choix ${i + 1}${fromLanguage ? ' (mot, facultatif)' : ''}`, required: !fromLanguage }} value={o.word_id} languageId={languageId} first={first} onChange={(w) => setOptions(options.map((x, j) => (j === i ? { ...x, word_id: w } : x)))} />
              {fromLanguage && <FieldInput field={F.label} value={o.label} languageId={languageId} onChange={(l) => setOptions(options.map((x, j) => (j === i ? { ...x, label: l } : x)))} />}
              <button type="button" className="icon-button" aria-label="Retirer ce choix" onClick={() => setOptions(options.filter((_, j) => j !== i))}><X size={14} /></button>
            </div>)}
            {options.length < optMax && <Button type="button" size="sm" variant="outline" onClick={() => setOptions([...options, { word_id: '', label: { fr: '', en: '' }, is_correct: options.length === 0 }])}><Plus size={14} />Ajouter un choix</Button>}
          </fieldset>}

          {usesWords(type, owner) && <fieldset className="i18n-field wide"><legend>{wordsLegend(type, owner)}</legend>
            {words.map((w, i) => <div className="option-row" key={i}>
              <FieldInput field={{ ...F.word, label: `Mot ${i + 1}`, required: true }} value={w} languageId={languageId} first={first} onChange={(x) => setWords(words.map((y, j) => (j === i ? x : y)))} />
              <button type="button" className="icon-button" aria-label="Retirer ce mot" onClick={() => setWords(words.filter((_, j) => j !== i))}><X size={14} /></button>
            </div>)}
            {words.length < wLim.max && <Button type="button" size="sm" variant="outline" onClick={() => setWords([...words, ''])}><Plus size={14} />Ajouter un mot</Button>}
          </fieldset>}
        </div></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={save.isPending}>Enregistrer</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}
