// Lecture et écriture des contenus, sans React : les fiches et le test de bout
// en bout (src/test/e2e-db.test.ts) passent par ces mêmes fonctions.
import { deleteRows, insertRow, insertRows, rpc, select, updateRow } from '@/lib/api';
import type { Child, Field, Resource } from '@/lib/resources';
import { allValues, changedValues, fromForm, initialValues } from './fields';

// Clé primaire d'une ressource : id, sauf exceptions (pays : code, réglages : key).
export const idColumn = (res: Resource): string => res.id ?? 'id';

export async function loadRow(res: Resource, id: string): Promise<any> {
  const rows = await select(res.table, (q) => q.eq(idColumn(res), id).limit(1), res.columns ?? '*');
  const row = rows[0];
  if (!row) throw new Error('Ce contenu n’existe pas ou n’est pas visible pour votre compte.');
  // « À propos » d'un mot : colonne illisible en direct, relue par le serveur (staff, MFA).
  if (res.key === 'words') {
    const w = await rpc<any>('admin_get_word', { p_word_id: id });
    row.about = w.about ?? {};
    row.__missing_for_publish = w.missing_for_publish ?? [];
  }
  if (res.key === 'lessons') {
    row.language_id = (await select('chapters', (q) => q.eq('id', row.chapter_id), 'language_id'))[0]?.language_id ?? null;
    // Ce qui manque pour publier (règles du 20/12, seuils dans app_settings).
    row.__missing_for_publish = (await rpc<any>('admin_lesson_missing', { p_lesson_id: id })).missing_for_publish ?? [];
  }
  if (res.key === 'tales' || res.key === 'proverbs') row.__missing_for_publish = (await rpc<any>('admin_content_missing', { p_kind: res.key, p_id: id })).missing_for_publish ?? [];
  if (res.key === 'challenges') row.__missing_for_publish = (await rpc<any>('admin_challenge_missing', { p_challenge_id: id })).missing_for_publish ?? [];
  if (res.key === 'languages') row.language_id = row.id;
  // Portée des listes de référence : les émotions proposées sont celles de cette mascotte.
  if (res.key === 'mascots') row.language_id = row.id;
  return row;
}

// Champs masqués par une condition (ex. nombre de questions hors mode
// aléatoire) : remis à null, sinon une ancienne valeur invisible fait échouer
// les contraintes de la base.
function withHiddenCleared(fields: Field[], row: any, values: Record<string, any>, patch: Record<string, any>) {
  const current = { ...row, ...Object.fromEntries(fields.map((f) => [f.name, fromForm(f, values[f.name])])) };
  for (const f of fields) if (f.showIf && !f.showIf(current) && row?.[f.name] !== null && row?.[f.name] !== undefined) patch[f.name] = null;
  return patch;
}

export function pendingChanges(fields: Field[], row: any, values: Record<string, any>) {
  return withHiddenCleared(fields, row, values, changedValues(fields, row, values));
}

// Enregistre les champs modifiés ; renvoie leur nombre.
export async function saveRow(res: Resource, id: string, row: any, values: Record<string, any>): Promise<number> {
  const patch = pendingChanges(res.fields, row, values);
  if (!Object.keys(patch).length) return 0;
  await updateRow(res.table, { [idColumn(res)]: id } as any, patch, idColumn(res) as any);
  return Object.keys(patch).length;
}

export async function createRow(res: Resource, values: Record<string, any>): Promise<string> {
  const fields = res.fields.filter((f) => f.onCreate);
  const key = idColumn(res);
  return (await insertRow<Record<string, string>>(res.table, allValues(fields, values), key as any))[key]!;
}

// Ce qui manque pour publier, renvoyé par admin_publish_word, en une phrase.
type Missing = { type: 'word' | 'phrase'; id: string; label: string; missing: string[] };
export function missingText(missing: Missing[]): string {
  return missing.map((m) => `${m.type === 'word' ? 'Mot' : 'Phrase'} « ${m.label} » : ${m.missing.join(', ')}`).join(' ; ');
}

export async function setStatus(res: Resource, id: string, to: string) {
  // Mot : publié avec ses phrases complètes encore en brouillon, tout ou rien.
  if (res.key === 'words' && to === 'published') {
    const r = await rpc<{ published: boolean; missing: Missing[] }>('admin_publish_word', { p_word_id: id });
    if (!r.published) throw new Error(`Publication impossible. ${missingText(r.missing)}`);
    return r;
  }
  if (res.kind) return rpc('admin_set_content_status', { p_kind: res.kind, p_id: id, p_status: to });
  if (to === 'active') return rpc('admin_activate_language', { p_language_id: id });
  return updateRow('languages', { id }, { status: to }, 'id');
}

export const deleteRow = (res: Resource, id: string) => deleteRows(res.table, { [idColumn(res)]: id } as any);

// ---------- Sous-listes ----------

export const childKey = (child: Child, row: any) => row?.__pair ?? Object.fromEntries((child.pk ?? ['id']).map((k) => [k, row[k]]));

// Paire symétrique (synonymes) : rangée dans l'ordre exigé par la base.
function orderedPair(child: Child, a: string, b: string) {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return { [child.fk]: lo, [child.symmetric!]: hi };
}
// Ligne à ajouter : marquée explicitement. La clé ne suffit pas à le dire, car
// elle peut contenir la position, déjà remplie à l'ajout (mots vitrine).
export const NEW_ROW = '__new';
export const newChildRow = (child: Child, parentId: string, position?: number) =>
  ({ [NEW_ROW]: true, [child.fk]: parentId, ...(child.positional && position !== undefined ? { position } : {}) });
export const isNewChild = (_child: Child, row: any) => row?.[NEW_ROW] === true;

export async function loadChildren(child: Child, parentId: string): Promise<any[]> {
  if (!child.symmetric) return select(child.table, (q) => q.eq(child.fk, parentId).order(child.order ?? 'position'));
  const other = child.symmetric;
  const rows = await select(child.table, (q) => q.or(`${child.fk}.eq.${parentId},${other}.eq.${parentId}`));
  // Vue depuis la fiche : fk = la fiche, l'autre colonne = l'autre élément ; __pair = la ligne en base.
  return rows.map((r: any) => ({ ...r, [child.fk]: parentId, [other]: r[child.fk] === parentId ? r[other] : r[child.fk], __pair: { [child.fk]: r[child.fk], [other]: r[other] } }));
}

export async function saveChild(child: Child, row: any, values: Record<string, any>) {
  if (child.symmetric) {
    const otherId = String(fromForm(child.fields.find((f) => f.name === child.symmetric)!, values[child.symmetric]));
    const pair = orderedPair(child, String(row[child.fk]), otherId);
    if (!isNewChild(child, row)) {
      if (JSON.stringify(pair) === JSON.stringify(row.__pair)) return null;
      await deleteRows(child.table, row.__pair);
    }
    return insertRow(child.table, pair, child.fk);
  }
  if (isNewChild(child, row)) {
    // Un contenu créé part toujours en brouillon (ordre des statuts imposé par la base).
    const { status: _status, ...rest } = allValues(child.fields, values) as Record<string, unknown>;
    return insertRow(child.table, { [child.fk]: row[child.fk], ...rest }, child.fk);
  }
  const patch = pendingChanges(child.fields, row, values);
  if (!Object.keys(patch).length) return null;
  return updateRow(child.table, childKey(child, row), patch, child.fk);
}

export const deleteChild = (child: Child, row: any) => deleteRows(child.table, childKey(child, row));

export { initialValues };

// ---------- Exercices ----------
// Série 2 : un exercice appartient à un mot (étude), une leçon (fin de leçon)
// ou un challenge (question).

export type ExerciseOwner = 'word' | 'lesson' | 'challenge';

export type ExerciseInput = {
  id?: string | undefined;
  position: number;
  exercise_type: string;
  mcq_direction: string | null;
  expected_answer: boolean | null;
  prompt: Record<string, string>;
  explanation: Record<string, string>;
  story?: Record<string, string>;
  options: { word_id: string | null; label: Record<string, string> | null; is_correct: boolean }[];
  words: { word_id: string }[];
};

// Types permis selon le propriétaire (contrainte exercises_type_owner).
export const ownerTypes: Record<ExerciseOwner, string[]> = {
  word: ['true_false', 'spelling', 'speak_translation', 'audio_choice'],
  lesson: ['true_false', 'spelling', 'speak_translation', 'match_pairs', 'pronounce_multi'],
  challenge: ['mcq', 'audio_choice', 'true_false', 'pronounce'],
};
export const usesOptions = (t: string) => t === 'mcq' || t === 'audio_choice' || t === 'spelling';
// Mots rattachés : jamais sur l'étude d'un mot (le mot étudié suffit).
export const usesWords = (t: string, owner: ExerciseOwner) =>
  owner === 'challenge' || (owner === 'lesson' && ['true_false', 'speak_translation', 'match_pairs', 'pronounce_multi'].includes(t));
// Nombre de choix : orthographe et choix d'audio 3 à 5 (2 à 4 mauvais), QCM 3 à 5.
export const optionLimits = (_t: string) => ({ min: 3, max: 5 });
export const wordLimits = (t: string, owner: ExerciseOwner) =>
  owner === 'challenge' ? { min: t === 'pronounce' ? 1 : 0, max: 5 }
  : t === 'match_pairs' ? { min: 3, max: 5 } : t === 'pronounce_multi' ? { min: 2, max: 5 } : { min: 1, max: 1 };

const ownerColumn = { word: 'word_id', lesson: 'lesson_id', challenge: 'challenge_id' } as const;

// Exercice puis choix et mots, remplacés en bloc. Les champs propres à un
// autre type sont remis à null (contraintes true_false / mcq de la base).
export async function saveExercise(owner: ExerciseOwner, ownerId: string, ex: ExerciseInput): Promise<string> {
  const t = ex.exercise_type as any;
  const row = {
    position: ex.position, exercise_type: t,
    mcq_direction: (t === 'mcq' ? ex.mcq_direction : null) as any,
    expected_answer: t === 'true_false' ? ex.expected_answer : null,
    prompt: ex.prompt, explanation: ex.explanation,
    ...(owner === 'challenge' ? { story: ex.story ?? {} } : {}),
  };
  let id = ex.id;
  if (id) await updateRow('exercises', { id }, row, 'id');
  else id = (await insertRow<{ id: string }>('exercises', { ...row, [ownerColumn[owner]]: ownerId }, 'id')).id;
  await deleteRows('exercise_options', { exercise_id: id });
  if (usesOptions(t) && ex.options.length) {
    await insertRows('exercise_options', ex.options.map((o, i) => ({ exercise_id: id!, position: i + 1, word_id: o.word_id, label: o.label, is_correct: o.is_correct })));
  }
  await deleteRows('exercise_words', { exercise_id: id });
  if (usesWords(t, owner) && ex.words.length) {
    await insertRows('exercise_words', ex.words.map((w, i) => ({ exercise_id: id!, position: i + 1, word_id: w.word_id })));
  }
  return id;
}

export async function loadExercises(owner: ExerciseOwner, id: string): Promise<any[]> {
  if (owner === 'word') return (await rpc<{ study_exercises: any[] }>('admin_get_word', { p_word_id: id })).study_exercises;
  if (owner === 'lesson') return (await rpc<{ exercises: any[] }>('admin_get_lesson', { p_lesson_id: id })).exercises;
  const ids = await select('exercises', (q) => q.eq('challenge_id', id).order('position'), 'id');
  return Promise.all(ids.map((r) => rpc<any>('admin_get_exercise', { p_exercise_id: r.id })));
}

// Énoncé standard de chaque type (modifiable dans Paramètres › XP par exercice).
export async function loadDefaultPrompts(): Promise<Record<string, Record<string, string>>> {
  const rows = await select('exercise_type_xp', (q) => q, 'exercise_type, default_prompt');
  return Object.fromEntries(rows.map((r: any) => [r.exercise_type, r.default_prompt]));
}

// Crée les exercices d'étude manquants d'un mot (relecteur + MFA).
export const generateWordExercises = (wordId: string) => rpc<{ created: number }>('admin_generate_word_exercises', { p_word_id: wordId });
