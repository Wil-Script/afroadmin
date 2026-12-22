// Description déclarative des contenus du back office : table, champs du
// formulaire, sous-listes. Les listes, fiches et formulaires génériques
// (components/admin/content) lisent ces définitions. Les noms de tables et de
// colonnes sont vérifiés à la compilation contre les types générés de la base,
// les valeurs d'enum viennent des constantes générées. La base reste juge :
// RLS du staff, circuit de publication et contrôles de complétude.

import type { Column as DbColumn, TableName } from './api';
import type { StaffRole } from './auth';
import { Constants } from './database.types';

export type FieldType =
  | 'text' | 'textarea' | 'int' | 'bool' | 'select'
  | 'i18n' | 'i18n-area' | 'i18n-rich' | 'ref' | 'tags'
  | 'i18n-list'   // liste par langue, un élément par ligne : {"fr": [...], "en": [...]}
  | 'time' | 'datetime' | 'color'
  | 'json';       // valeur JSON libre (paramètres)

// Listes de référence chargées depuis la base. Celles marquées « langue » sont
// limitées à la langue du contenu parent.
export type RefKind =
  | 'languages' | 'levels' | 'tale_categories' | 'themes' | 'countries'
  | 'media:audio' | 'media:image' | 'media:visual' // visuel : image, Lottie ou animation
  | 'currencies' | 'mascot_states' | 'mascots'
  | 'words' | 'phrases' | 'chapters'; // langue

// group : intitulé du groupe dans la liste de choix ; badge : petite étiquette (statut).
export type Option = { value: string; label: string; group?: string; badge?: string };

export type Field<C extends string = string> = {
  name: C;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: Option[];
  ref?: RefKind;
  help?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  wide?: boolean;        // occupe toute la largeur de la grille
  onCreate?: boolean;    // demandé dans le formulaire de création
  readOnlyAfterCreate?: boolean;
  showIf?: (row: any) => boolean; // champ masqué : envoyé à null
  serverOnly?: string[];  // valeurs de l'enum écrites seulement par le serveur (absentes du choix)
  uploadPurpose?: 'tale_audio'; // envoi d'un fichier : usage annoncé au serveur (audio de conte : 50 Mo)
};

export type Column = { label: string; value: (row: any) => string };

// Sous-liste d'une fiche, vérifiée contre les types générés de sa table :
// fk, pk, tri et noms de champs doivent être des colonnes de la table.
type ChildOf<T extends TableName> = {
  key: string;
  title: string;
  singular: string;
  table: T;
  fk: DbColumn<T>;              // colonne qui pointe vers le parent
  pk?: DbColumn<T>[];           // clé primaire (défaut : id)
  order?: DbColumn<T>;          // tri (défaut : position)
  positional?: boolean;         // position = max + 1 à l'ajout
  fields: Field<DbColumn<T>>[];
  columns: Column[];
  children?: Child[];
  link?: { section: string; kind: string }; // ouvre la fiche de la ligne
  refLink?: { field: DbColumn<T>; section: string; kind: string }; // ouvre la fiche de l'élément référencé (synonyme, mot)
  quickCreateWord?: DbColumn<T>; // champ « mot » : création rapide d'un mot dans la fenêtre d'ajout
  jsonTools?: boolean;           // import / export JSON (paragraphes d'un conte)
  pills?: boolean;               // liens montrés en pastilles (synonymes, thèmes, mots d'un thème) : ajout et retrait du lien seulement
  hint?: string;
  showIf?: (parent: any) => boolean; // sous-liste affichée selon la fiche (enregistrée)
  // Paire non orientée rangée dans l'ordre (fk < autre colonne, contrainte de la
  // base) : la sous-liste montre les deux sens et range la paire à l'écriture.
  symmetric?: DbColumn<T>;
};
export type Child = { [T in TableName]: ChildOf<T> }[TableName];

export type ContentKind =
  | 'words' | 'phrases' | 'chapters' | 'lessons' | 'challenges' | 'tales' | 'proverbs'
  | 'faq_items' | 'language_facts' | 'language_history_sections';

// Texte français d'une colonne traduite (jsonb), pour trier ou chercher.
type FrText<T extends TableName> = `${DbColumn<T> & string}->>fr`;

type ResourceOf<T extends TableName> = {
  key: string;               // = table
  section: string;           // module du menu
  title: string;             // pluriel
  singular: string;
  feminine?: boolean;
  table: T;
  kind?: ContentKind & T;    // contenu à statut (admin_list_content, admin_set_content_status)
  columns?: string;          // colonnes lues (si une colonne est cachée par les droits)
  label: (row: any) => string;
  /** Version anglaise du libellé (champ bilingue), affichée en petit sous le français ; vide = manquante. */
  labelEn?: (row: any) => string;
  fields: Field<DbColumn<T>>[];
  children?: Child[];
  // Tables sans circuit de publication (enseignants, badges, paramètres…) :
  id?: DbColumn<T>;          // clé primaire (défaut : id)
  order?: DbColumn<T> | FrText<T>; // tri de la liste (nom.fr pour un nom traduit)
  search?: DbColumn<T> | FrText<T>; // colonne texte de la recherche
  statusOptions?: Option[];  // filtre de statut de la liste
  listColumns?: Column[];    // colonnes ajoutées à la liste
  writeRole?: StaffRole;     // rôle minimal pour modifier (défaut : content_admin) ; la RLS reste juge
  noCreate?: boolean;
  noDelete?: boolean;
  help?: string;             // aide affichée sous le titre de la liste
  computed?: Column[];       // valeurs calculées par la base, montrées en lecture seule sur la fiche
};
export type Resource = { [T in TableName]: ResourceOf<T> }[TableName];
// Contenus à circuit de publication : statut changé par étapes, pas par un champ.
export const hasWorkflow = (r: Resource) => !!r.kind || r.key === 'languages';

export const locales: Option[] = [{ value: 'fr', label: 'Français' }, { value: 'en', label: 'Anglais' }];

export const i18nText = (v: any, lang = 'fr') => (v && typeof v === 'object' ? (v[lang] ?? v.fr ?? v.en ?? '') : '');

const opt = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

// Options d'un enum de la base : valeurs tirées des constantes générées, libellés
// français. Un libellé pour une valeur absente de l'enum ne compile pas ; une
// valeur de l'enum sans libellé non plus.
type Enums = typeof Constants.public.Enums;
const fromEnum = <E extends keyof Enums>(e: E, labels: Record<Enums[E][number], string>): Option[] =>
  (Constants.public.Enums[e] as readonly Enums[E][number][]).map((value) => ({ value, label: labels[value] }));

export const partOfSpeech = fromEnum('part_of_speech', {
  noun: 'Nom', verb: 'Verbe', adjective: 'Adjectif', adverb: 'Adverbe', pronoun: 'Pronom', determiner: 'Déterminant',
  preposition: 'Préposition', conjunction: 'Conjonction', interjection: 'Interjection', numeral: 'Numéral', expression: 'Expression',
});
export const exerciseTypes = fromEnum('exercise_type', {
  mcq: 'QCM', true_false: 'Vrai ou faux', audio_choice: 'Choix à l’écoute', pronounce: 'Prononciation',
  match_pairs: 'Associer des paires', speak_translation: 'Réponse orale', spelling: 'Orthographe',
  pronounce_multi: 'Prononciation de plusieurs mots',
});
export const mcqDirections = fromEnum('mcq_direction', { to_language: 'Vers la langue (choix = mots)', from_language: 'Depuis la langue (choix = traductions)' });
export const faqCategories = fromEnum('faq_category', { general: 'Général', pricing: 'Tarifs', teachers: 'Enseignants', app: 'Application' });
export const languageStatuses = fromEnum('language_status', { in_preparation: 'En préparation', active: 'Active', archived: 'Archivée' });
// Ordre des langues (plus de position en base) : actives, en préparation,
// archivées, puis par nom français, comme dans l'app et sur le site.
const languageOrder = ['active', 'in_preparation', 'archived'];
export function sortLanguages<T extends { status: string; name?: any; local_name: string }>(rows: T[]): T[] {
  const name = (r: T) => i18nText(r.name) || r.local_name;
  return [...rows].sort((a, b) => languageOrder.indexOf(a.status) - languageOrder.indexOf(b.status)
    || name(a).localeCompare(name(b), 'fr', { sensitivity: 'base' }));
}
export const contentStatuses = fromEnum('content_status', { draft: 'Brouillon', in_review: 'À relire', approved: 'Prêt à publier', published: 'En ligne', archived: 'Retiré' });
export const teacherStatuses = fromEnum('teacher_status', { draft: 'Brouillon', published: 'Publié', hidden: 'Masqué' });
export const teacherProfileTypes = fromEnum('teacher_profile_type', { agreed_teacher: 'Enseignant agréé', certified_trainer: 'Formateur certifié', native_tutor: 'Tuteur natif' });
export const teachingModes = fromEnum('teaching_mode', { online: 'En ligne', in_person: 'En présentiel', both: 'En ligne et en présentiel' });
export const proficiencies = fromEnum('language_proficiency', { native: 'Langue maternelle', a1: 'A1', a2: 'A2', b1: 'B1', b2: 'B2', c1: 'C1', c2: 'C2' });
export const badgeCategories = fromEnum('badge_category', { collection: 'Collection', challenge: 'Challenge', oral: 'Oral', regularity: 'Régularité' });
export const badgeCriteria = fromEnum('badge_criteria', {
  xp_total: 'XP au total', streak_days: 'Jours de suite', lessons_completed: 'Leçons terminées', chapters_completed: 'Chapitres terminés',
  words_learned: 'Mots appris', practice_days: 'Jours de pratique', first_pronunciation: 'Première prononciation',
});
export const unlockTypes = fromEnum('mascot_unlock_type', { free: 'Gratuite', xp: 'Contre de l’XP' });
export const mascotStates = fromEnum('mascot_state', { neutral: 'Neutre', happy: 'Contente', proud: 'Fière', sad: 'Triste', encouraging: 'Encourageante', surprised: 'Surprise', angry: 'Fâchée' });
// Moments où la mascotte parle (série 2, lot 5), dans l'ordre de l'app.
export const mascotEvents = fromEnum('mascot_event', {
  onboarding_motivation: 'Onboarding : qu’est-ce qui t’amène ?', onboarding_first_word: 'Onboarding : avant le premier mot',
  mic_permission: 'Demande du micro', onboarding_first_word_success: 'Onboarding : premier mot réussi',
  mascot_chosen: 'Mascotte choisie', language_history_intro: 'Histoire de la langue', home_lesson_ready: 'Accueil : leçon prête',
  word_listen: 'Écoute d’un mot', word_pronounce_start: 'Avant les 3 prononciations', word_pronounce_success: 'Prononciation réussie (≥ 70)',
  word_pronounce_retry: 'Prononciation à refaire (< 70)', word_meaning: 'Signification du mot', word_usage: 'Phrases du mot',
  word_exercises_start: 'Début des exercices d’un mot', lesson_exercises_start: 'Début des exercices de fin de leçon',
  exercises_done: 'Exercices terminés', challenge_done: 'Challenge terminé', streak_milestone: 'Palier de série ({n} jours)',
  streak_lost: 'Retour après une série interrompue',
});
export const mascotPoses = fromEnum('mascot_pose', { welcome: 'Accueil', found: 'Trouver', missed: 'Rater', emotions: 'Émotions', other: 'Autres', angry: 'Colère' });
const messageFields: Field<'event' | 'pose' | 'text' | 'is_active'>[] = [
  { name: 'event', label: 'Moment', type: 'select', options: mascotEvents, required: true, onCreate: true },
  { name: 'pose', label: 'Pose', type: 'select', options: mascotPoses, required: true, onCreate: true, help: 'Animation montrée avec la réplique.' },
  { name: 'text', label: 'Texte', type: 'i18n-area', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires. Palier de série : {n} = nombre de jours.' },
  { name: 'is_active', label: 'Active', type: 'bool' },
];
const messageColumns: Column[] = [
  { label: 'MOMENT', value: (r) => label(mascotEvents, r.event) }, { label: 'POSE', value: (r) => label(mascotPoses, r.pose) },
  { label: 'TEXTE', value: (r) => i18nText(r.text) }, { label: 'ACTIVE', value: (r) => (r.is_active ? 'Oui' : 'Non') },
];
export const priceChannels = fromEnum('price_channel', { store: 'Store (app)', web: 'Web' });
export const paymentKinds = fromEnum('payment_method_kind', { mobile_money: 'Mobile money', card: 'Carte', store: 'Store' });
export const weekdays: Option[] = opt([['1', 'Lundi'], ['2', 'Mardi'], ['3', 'Mercredi'], ['4', 'Jeudi'], ['5', 'Vendredi'], ['6', 'Samedi'], ['7', 'Dimanche']]);
const label = (options: Option[], v: unknown) => options.find((o) => o.value === String(v))?.label ?? String(v ?? '');
// Montant en unités mineures (centimes d'euro, francs CFA) dans sa devise.
export function formatMinor(amountMinor: number, currency: string): string {
  try {
    const f = new Intl.NumberFormat('fr-FR', { style: 'currency', currency });
    return f.format(amountMinor / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 0));
  } catch { return `${amountMinor} ${currency}`; }
}

const position: Field<'position'> = { name: 'position', label: 'Position', type: 'int', min: 1, required: true };
const premium: Field<'is_premium'> = { name: 'is_premium', label: 'Réservé aux abonnés', type: 'bool' };
const language: Field<'language_id'> = { name: 'language_id', label: 'Langue', type: 'ref', ref: 'languages', required: true, onCreate: true, readOnlyAfterCreate: true };
const level: Field<'difficulty_level_id'> = { name: 'difficulty_level_id', label: 'Niveau de difficulté', type: 'ref', ref: 'levels', help: 'Obligatoire pour publier.' };
// Traductions d'un mot ou d'une phrase : mêmes colonnes dans les deux tables.
const translationFields: Field<'locale_code' | 'translation'>[] = [
  { name: 'locale_code', label: 'Langue de traduction', type: 'select', options: locales, required: true },
  { name: 'translation', label: 'Traduction', type: 'text', required: true, maxLength: 200, wide: true },
];
const translationColumns: Column[] = [{ label: 'LANGUE', value: (r) => r.locale_code?.toUpperCase() }, { label: 'TRADUCTION', value: (r) => r.translation }];
const phraseTranslations: Child = { key: 'phrase_translations', title: 'Traductions', singular: 'traduction', table: 'phrase_translations', fk: 'phrase_id', order: 'locale_code', fields: translationFields, columns: translationColumns };

export const resources: Record<string, Resource> = {
  words: {
    key: 'words', section: 'dictionnaire', title: 'Mots', singular: 'mot', table: 'words', kind: 'words',
    label: (r) => r.writing,
    // « À propos » : illisible en direct, relu par admin_get_word (persist.ts).
    columns: 'id,language_id,audio_media_id,writing,transcription,pitch_curve,part_of_speech,status,created_at,updated_at',
    fields: [
      language,
      { name: 'writing', label: 'Écriture', type: 'text', required: true, maxLength: 200, onCreate: true, help: 'Deux mots peuvent avoir la même écriture (homonymes).' },
      { name: 'part_of_speech', label: 'Nature', type: 'select', options: partOfSpeech },
      { name: 'transcription', label: 'Transcription (prononciation)', type: 'text', maxLength: 200 },
      { name: 'audio_media_id', label: 'Audio', type: 'ref', ref: 'media:audio', help: 'Obligatoire pour publier.' },
      { name: 'about', label: 'À propos', type: 'i18n-area', wide: true, help: 'Français et anglais, 20 caractères au moins chacun, pour publier.' },
    ],
    children: [
      {
        key: 'word_translations', title: 'Traductions', singular: 'traduction', table: 'word_translations', fk: 'word_id', positional: true,
        hint: 'Plusieurs traductions par langue possibles, la première d’abord. Au moins une en français et une en anglais pour publier.',
        fields: [position, ...translationFields],
        columns: [{ label: 'N°', value: (r) => String(r.position) }, ...translationColumns],
      },
      {
        key: 'word_synonyms', title: 'Synonymes', singular: 'synonyme', table: 'word_synonyms', fk: 'word_id', pills: true,
        pk: ['word_id', 'synonym_word_id'], order: 'synonym_word_id', symmetric: 'synonym_word_id',
        refLink: { field: 'synonym_word_id', section: 'dictionnaire', kind: 'words' }, quickCreateWord: 'synonym_word_id',
        hint: 'Un autre mot de la même langue ; le lien vaut dans les deux sens (il apparaît aussi sur la fiche de l’autre mot). Mot absent ? Créez-le depuis la fenêtre d’ajout.',
        fields: [{ name: 'synonym_word_id', label: 'Mot synonyme', type: 'ref', ref: 'words', required: true, wide: true }],
        columns: [{ label: 'SYNONYME', value: (r) => r.__ref_synonym_word_id ?? r.synonym_word_id }],
      },
      {
        key: 'word_themes', title: 'Thèmes', singular: 'thème', table: 'word_themes', fk: 'word_id', pk: ['word_id', 'theme_id'], order: 'theme_id', pills: true,
        refLink: { field: 'theme_id', section: 'dictionnaire', kind: 'themes' },
        fields: [{ name: 'theme_id', label: 'Thème', type: 'ref', ref: 'themes', required: true }],
        columns: [{ label: 'THÈME', value: (r) => r.__ref_theme_id ?? r.theme_id }],
      },
    ],
  },
  phrases: {
    key: 'phrases', section: 'dictionnaire', title: 'Phrases', singular: 'phrase', feminine: true, table: 'phrases', kind: 'phrases',
    label: (r) => r.text,
    fields: [
      language,
      { name: 'text', label: 'Texte', type: 'textarea', required: true, maxLength: 1000, onCreate: true, wide: true },
      { name: 'transcription', label: 'Transcription', type: 'text', maxLength: 1000, wide: true },
      { name: 'audio_media_id', label: 'Audio', type: 'ref', ref: 'media:audio', help: 'Obligatoire pour publier.' },
    ],
    children: [
      phraseTranslations,
      {
        key: 'phrase_words', title: 'Mots de la phrase', singular: 'mot', table: 'phrase_words', fk: 'phrase_id', pk: ['phrase_id', 'word_id'], order: 'surface_form',
        refLink: { field: 'word_id', section: 'dictionnaire', kind: 'words' }, quickCreateWord: 'word_id',
        hint: 'La phrase devient un cas d’utilisation de chaque mot référencé. Au moins un mot en ligne pour publier.',
        fields: [
          { name: 'word_id', label: 'Mot', type: 'ref', ref: 'words', required: true, wide: true },
          { name: 'surface_form', label: 'Forme dans la phrase', type: 'text', required: true, maxLength: 200, help: 'Le mot tel qu’il est écrit dans la phrase.' },
        ],
        columns: [{ label: 'MOT', value: (r) => r.__ref_word_id ?? r.word_id }, { label: 'FORME', value: (r) => r.surface_form || '—' }],
      },
      {
        key: 'phrase_themes', title: 'Thèmes', singular: 'thème', table: 'phrase_themes', fk: 'phrase_id', pk: ['phrase_id', 'theme_id'], order: 'theme_id', pills: true,
        refLink: { field: 'theme_id', section: 'dictionnaire', kind: 'themes' },
        fields: [{ name: 'theme_id', label: 'Thème', type: 'ref', ref: 'themes', required: true }],
        columns: [{ label: 'THÈME', value: (r) => r.__ref_theme_id ?? r.theme_id }],
      },
    ],
  },
  tales: {
    key: 'tales', section: 'contes', title: 'Contes', singular: 'conte', table: 'tales', kind: 'tales',
    columns: 'id,language_id,category_id,audio_media_id,cover_media_id,title,title_translation,summary,is_premium,status,published_at,created_at,updated_at',
    label: (r) => r.title,
    fields: [
      language,
      { name: 'title', label: 'Titre (dans la langue)', type: 'text', required: true, maxLength: 200, onCreate: true },
      { name: 'category_id', label: 'Catégorie', type: 'ref', ref: 'tale_categories', help: 'Obligatoire pour publier.' },
      { name: 'title_translation', label: 'Titre traduit', type: 'i18n', wide: true },
      { name: 'summary', label: 'Résumé', type: 'i18n-area', wide: true },
      { name: 'audio_media_id', label: 'Audio du conte', type: 'ref', ref: 'media:audio', uploadPurpose: 'tale_audio', help: 'Facultatif ; 50 Mo au plus.' },
      { name: 'cover_media_id', label: 'Image de couverture', type: 'ref', ref: 'media:image' },
      premium,
    ],
    children: [{
      key: 'tale_paragraphs', title: 'Paragraphes', singular: 'paragraphe', table: 'tale_paragraphs', fk: 'tale_id', positional: true, jsonTools: true,
      hint: 'Le texte du conte : un paragraphe par ligne (texte dans la langue, traduction fr/en). L’audio est celui du conte entier. Pour publier, chaque paragraphe est traduit en fr et en en. « Importer JSON » remplace tous les paragraphes d’un coup.',
      fields: [
        position,
        { name: 'text', label: 'Texte', type: 'textarea', required: true, wide: true },
        { name: 'translation', label: 'Traduction', type: 'i18n-area', wide: true },
      ],
      columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'TEXTE', value: (r) => r.text }, { label: 'TRADUCTION', value: (r) => i18nText(r.translation) || '—' }],
    }],
  },
  proverbs: {
    key: 'proverbs', section: 'proverbes', title: 'Proverbes', singular: 'proverbe', table: 'proverbs', kind: 'proverbs',
    label: (r) => r.text,
    fields: [
      language,
      { name: 'text', label: 'Proverbe (dans la langue)', type: 'textarea', required: true, onCreate: true, wide: true },
      { name: 'translation', label: 'Traduction', type: 'i18n-area', wide: true, help: 'Français et anglais obligatoires pour publier.' },
      { name: 'interpretation', label: 'Interprétation', type: 'i18n-area', wide: true, help: 'Ce que le proverbe veut dire. Français et anglais obligatoires pour publier.' },
      { name: 'audio_media_id', label: 'Audio', type: 'ref', ref: 'media:audio', help: 'Obligatoire pour publier.' },
      premium,
    ],
  },
  chapters: {
    key: 'chapters', section: 'parcours', title: 'Chapitres', singular: 'chapitre', table: 'chapters', kind: 'chapters',
    label: (r) => i18nText(r.title) || 'Sans titre',
    labelEn: (r) => r.title?.en ?? '',
    fields: [
      language,
      { name: 'title', label: 'Titre', type: 'i18n', required: true, onCreate: true, wide: true },
      { ...position, onCreate: true },
      level,
      { name: 'description', label: 'Description', type: 'i18n-area', wide: true },
    ],
    children: [{
      key: 'lessons', title: 'Leçons', singular: 'leçon', table: 'lessons', fk: 'chapter_id', positional: true,
      link: { section: 'parcours', kind: 'lessons' },
      fields: [position, { name: 'title', label: 'Titre', type: 'i18n', required: true, wide: true }],
      columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'LEÇON', value: (r) => i18nText(r.title) }, { label: 'STATUT', value: (r) => r.status }],
    }],
  },
  lessons: {
    key: 'lessons', section: 'parcours', title: 'Leçons', singular: 'leçon', feminine: true, table: 'lessons', kind: 'lessons',
    help: 'Pour publier : au moins 2 mots, 4 exercices d’apprentissage par mot et 5 exercices de fin de leçon sur ses mots (seuils dans Paramètres › Réglages). L’XP se gagne exercice par exercice (Paramètres › XP par exercice).',
    label: (r) => i18nText(r.title) || 'Sans titre',
    labelEn: (r) => r.title?.en ?? '',
    fields: [
      { name: 'chapter_id', label: 'Chapitre', type: 'ref', ref: 'chapters', required: true, onCreate: true },
      { name: 'title', label: 'Titre', type: 'i18n', required: true, onCreate: true, wide: true },
      { ...position, onCreate: true },
      { name: 'introduction', label: 'Introduction', type: 'i18n-area', wide: true, help: 'Obligatoire pour publier.' },
    ],
    children: [{
      key: 'lesson_words', title: 'Mots de la leçon', singular: 'mot', table: 'lesson_words', fk: 'lesson_id', positional: true,
      fields: [position, { name: 'word_id', label: 'Mot', type: 'ref', ref: 'words', required: true }],
      columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'MOT', value: (r) => r.__ref_word_id ?? r.word_id }],
    }],
  },
  challenges: {
    key: 'challenges', section: 'challenges', title: 'Challenges', singular: 'challenge', table: 'challenges', kind: 'challenges',
    label: (r) => i18nText(r.title) || 'Sans titre',
    labelEn: (r) => r.title?.en ?? '',
    help: 'Un challenge pose toutes ses questions, dans l’ordre. Chaque question : une histoire fr/en avec le mot visé entre [crochets], une consigne fr/en et un mot visé du dictionnaire ; les choix sont des mots en ligne avec leur audio. L’XP annoncée est la somme du barème de ses questions.',
    listColumns: [{ label: 'QUESTIONS', value: (r) => String(r.question_count ?? 0) }, { label: 'XP', value: (r) => String(r.xp_total ?? 0) }],
    computed: [{ label: 'Nombre de questions', value: (r) => String(r.question_count ?? 0) }, { label: 'XP annoncée (somme du barème)', value: (r) => String(r.xp_total ?? 0) }],
    fields: [
      language,
      { name: 'title', label: 'Titre', type: 'i18n', required: true, onCreate: true, wide: true },
      { ...position, onCreate: true },
      level,
      premium,
      { name: 'introduction', label: 'Introduction', type: 'i18n-area', wide: true, help: 'Français et anglais obligatoires pour publier.' },
    ],
  },
  languages: {
    key: 'languages', section: 'langues', title: 'Langues', singular: 'langue', feminine: true, table: 'languages',
    label: (r) => r.local_name,
    fields: [
      { name: 'local_name', label: 'Nom dans la langue', type: 'text', required: true, maxLength: 80, onCreate: true },
      { name: 'name', label: 'Nom', type: 'i18n', wide: true, onCreate: true, help: 'Français et anglais obligatoires pour activer.' },
      { name: 'iso_639_3', label: 'Code ISO 639-3', type: 'text', pattern: '[a-z]{3}', maxLength: 3 },
      { name: 'speakers_min', label: 'Locuteurs (minimum)', type: 'int', min: 0 },
      { name: 'speakers_max', label: 'Locuteurs (maximum)', type: 'int', min: 0 },
      { name: 'discovery_audio_media_id', label: 'Audio de découverte', type: 'ref', ref: 'media:audio' },
      { name: 'summary', label: 'Présentation (250 caractères au plus)', type: 'i18n-area', maxLength: 250, wide: true },
      { name: 'is_imminent', label: 'Imminente (bientôt disponible)', type: 'bool', help: 'Affichée « bientôt » sur le site et dans l’app ; décochée à l’activation.' },
    ],
    children: [
      {
        key: 'language_countries', title: 'Pays', singular: 'pays', table: 'language_countries', fk: 'language_id', pk: ['language_id', 'country_code'], positional: true,
        fields: [position, { name: 'country_code', label: 'Pays', type: 'ref', ref: 'countries', required: true }],
        columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'PAYS', value: (r) => r.__ref_country_code ?? r.country_code }],
      },
      {
        key: 'language_showcase_words', title: 'Mots vitrine (3 au plus)', singular: 'mot vitrine', table: 'language_showcase_words', fk: 'language_id',
        pk: ['language_id', 'word_id'], positional: true,
        fields: [{ ...position, max: 3 }, { name: 'word_id', label: 'Mot', type: 'ref', ref: 'words', required: true }],
        columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'MOT', value: (r) => r.__ref_word_id ?? r.word_id }],
      },
      {
        key: 'language_facts', title: 'Faits marquants', singular: 'fait', table: 'language_facts', fk: 'language_id', positional: true,
        hint: 'Le statut suit le circuit de publication : le relecteur va jusqu’à « Prêt à publier ». L’image est facultative (son texte alternatif est celui du média).',
        fields: [position, { name: 'body', label: 'Texte', type: 'i18n-area', required: true, wide: true }, { name: 'image_media_id', label: 'Image (facultative)', type: 'ref', ref: 'media:image' }, { name: 'status', label: 'Statut', type: 'select', options: contentStatuses, required: true, help: 'Un nouveau fait part en Brouillon.' }],
        columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'FAIT', value: (r) => i18nText(r.body) }, { label: 'IMAGE', value: (r) => (r.image_media_id ? 'oui' : '—') }, { label: 'STATUT', value: (r) => r.status }],
      },
      {
        key: 'language_history_sections', title: 'Histoire', singular: 'section', table: 'language_history_sections', fk: 'language_id', positional: true,
        hint: 'Texte simple (une ligne vide sépare deux paragraphes), sans couleur ni gras. Pour publier : titre, texte, image et texte alternatif en fr et en en.',
        fields: [position, { name: 'title', label: 'Titre', type: 'i18n', required: true, wide: true }, { name: 'body', label: 'Texte', type: 'i18n-area', wide: true },
                 { name: 'image_media_id', label: 'Image', type: 'ref', ref: 'media:image', help: 'Texte alternatif fr et en (sous l’aperçu) obligatoire pour publier.' },
                 { name: 'status', label: 'Statut', type: 'select', options: contentStatuses, required: true }],
        columns: [{ label: 'N°', value: (r) => String(r.position) }, { label: 'SECTION', value: (r) => i18nText(r.title) }, { label: 'STATUT', value: (r) => r.status }],
      },
    ],
  },
  faq_items: {
    key: 'faq_items', section: 'faq', title: 'Questions', singular: 'question', feminine: true, table: 'faq_items', kind: 'faq_items',
    label: (r) => i18nText(r.question) || 'Sans titre',
    labelEn: (r) => r.question?.en ?? '',
    fields: [
      { name: 'category', label: 'Catégorie', type: 'select', options: faqCategories, required: true, onCreate: true },
      { ...position, onCreate: true },
      { name: 'question', label: 'Question', type: 'i18n', required: true, onCreate: true, wide: true },
      { name: 'answer', label: 'Réponse', type: 'i18n-area', wide: true },
    ],
  },

  // ---------- Dictionnaire et contes : listes de référence ----------
  themes: {
    key: 'themes', section: 'dictionnaire', title: 'Thèmes', singular: 'thème', table: 'themes', order: 'name->>fr', search: 'name->>fr',
    label: (r) => i18nText(r.name) || 'Sans nom',
    labelEn: (r) => r.name?.en ?? '',
    listColumns: [{ label: 'ACCÈS', value: (r) => (r.is_premium ? 'Premium' : 'Gratuit') }],
    fields: [
      { name: 'name', label: 'Nom', type: 'i18n', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires.' },
      { name: 'description', label: 'Description (160 caractères au plus)', type: 'i18n-area', maxLength: 160, wide: true, required: true, onCreate: true, help: 'Français et anglais obligatoires.' },
      premium,
    ],
    // Série 2, lot 9 : mots et phrases du thème en pastilles, ajout et retrait du lien sur place.
    children: [
      {
        key: 'theme_words', title: 'Mots', singular: 'mot', table: 'word_themes', fk: 'theme_id', pk: ['word_id', 'theme_id'], order: 'word_id', pills: true,
        refLink: { field: 'word_id', section: 'dictionnaire', kind: 'words' }, quickCreateWord: 'word_id',
        hint: 'Les mots rangés dans ce thème. Mot absent ? Créez-le depuis la fenêtre d’ajout.',
        fields: [{ name: 'word_id', label: 'Mot', type: 'ref', ref: 'words', required: true, wide: true }],
        columns: [{ label: 'MOT', value: (r) => r.__ref_word_id ?? r.word_id }],
      },
      {
        key: 'theme_phrases', title: 'Phrases', singular: 'phrase', table: 'phrase_themes', fk: 'theme_id', pk: ['phrase_id', 'theme_id'], order: 'phrase_id', pills: true,
        refLink: { field: 'phrase_id', section: 'dictionnaire', kind: 'phrases' },
        hint: 'Les phrases rangées dans ce thème.',
        fields: [{ name: 'phrase_id', label: 'Phrase', type: 'ref', ref: 'phrases', required: true, wide: true }],
        columns: [{ label: 'PHRASE', value: (r) => r.__ref_phrase_id ?? r.phrase_id }],
      },
    ],
  },
  tale_categories: {
    key: 'tale_categories', section: 'contes', title: 'Catégories', singular: 'catégorie', feminine: true, table: 'tale_categories', order: 'name->>fr', search: 'name->>fr',
    label: (r) => i18nText(r.name) || 'Sans nom',
    labelEn: (r) => r.name?.en ?? '',
    fields: [
      { name: 'name', label: 'Nom', type: 'i18n', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires.' },
    ],
  },

  // ---------- Enseignants ----------
  teachers: {
    key: 'teachers', section: 'enseignants', title: 'Enseignants', singular: 'enseignant', table: 'teachers', order: 'full_name', search: 'full_name',
    statusOptions: teacherStatuses,
    label: (r) => r.full_name,
    listColumns: [
      { label: 'PROFIL', value: (r) => label(teacherProfileTypes, r.profile_type) },
      { label: 'VILLE', value: (r) => [r.city, r.country_code].filter(Boolean).join(', ') },
      { label: 'COURS', value: (r) => label(teachingModes, r.teaching_mode) },
    ],
    help: 'Une fiche publiée apparaît dans l’app et sur le site ; la présentation en français et en anglais est alors obligatoire.',
    fields: [
      { name: 'full_name', label: 'Nom complet', type: 'text', required: true, maxLength: 120, onCreate: true },
      { name: 'profile_type', label: 'Profil', type: 'select', options: teacherProfileTypes, required: true, onCreate: true },
      { name: 'status', label: 'Statut', type: 'select', options: teacherStatuses, required: true },
      { name: 'teaching_mode', label: 'Cours', type: 'select', options: teachingModes, required: true },
      { name: 'country_code', label: 'Pays', type: 'ref', ref: 'countries' },
      { name: 'city', label: 'Ville', type: 'text', maxLength: 120 },
      { name: 'photo_media_id', label: 'Photo', type: 'ref', ref: 'media:image' },
      { name: 'bio', label: 'Présentation', type: 'i18n-area', wide: true, help: 'Facultative ; si remplie, en français et en anglais.' },
      { name: 'teaching_topics', label: 'Sujets enseignés (un par ligne)', type: 'i18n-list', wide: true, help: 'Facultatifs ; pour publier, autant de sujets en français et en anglais.' },
      { name: 'lesson_mode', label: 'Déroulement des cours', type: 'i18n-area', wide: true },
      { name: 'credentials', label: 'Références', type: 'i18n-area', wide: true },
    ],
    children: [
      {
        key: 'teacher_languages', title: 'Langues enseignées', singular: 'langue', table: 'teacher_languages', fk: 'teacher_id',
        pk: ['teacher_id', 'language_id'], order: 'language_id',
        fields: [{ name: 'language_id', label: 'Langue', type: 'ref', ref: 'languages', required: true }, { name: 'proficiency', label: 'Niveau', type: 'select', options: proficiencies, required: true }],
        columns: [{ label: 'LANGUE', value: (r) => r.__ref_language_id ?? r.language_id }, { label: 'NIVEAU', value: (r) => label(proficiencies, r.proficiency) }],
      },
      {
        key: 'teacher_instruction_locales', title: 'Langues d’enseignement', singular: 'langue d’enseignement', table: 'teacher_instruction_locales', fk: 'teacher_id',
        pk: ['teacher_id', 'locale_code'], order: 'locale_code', hint: 'Les langues dans lesquelles l’enseignant donne ses explications.',
        fields: [{ name: 'locale_code', label: 'Langue', type: 'select', options: locales, required: true }, { name: 'proficiency', label: 'Niveau', type: 'select', options: proficiencies, required: true }],
        columns: [{ label: 'LANGUE', value: (r) => label(locales, r.locale_code) }, { label: 'NIVEAU', value: (r) => label(proficiencies, r.proficiency) }],
      },
      {
        key: 'teacher_rates', title: 'Tarifs', singular: 'tarif', table: 'teacher_rates', fk: 'teacher_id', order: 'hours_per_week',
        hint: 'Prix mensuel en unités mineures : centimes pour l’euro, francs pour le FCFA.',
        fields: [{ name: 'currency_code', label: 'Devise', type: 'ref', ref: 'currencies', required: true }, { name: 'hours_per_week', label: 'Heures par semaine', type: 'int', min: 1, max: 60, required: true }, { name: 'monthly_price_minor', label: 'Prix mensuel (unités mineures)', type: 'int', min: 1, required: true }],
        columns: [{ label: 'HEURES / SEMAINE', value: (r) => String(r.hours_per_week) }, { label: 'PRIX MENSUEL', value: (r) => formatMinor(r.monthly_price_minor, r.currency_code) }],
      },
      {
        key: 'teacher_contacts', title: 'Coordonnées', singular: 'coordonnées', table: 'teacher_contacts', fk: 'teacher_id', pk: ['teacher_id'], order: 'teacher_id',
        hint: 'Une seule fiche de coordonnées, l’e-mail et le WhatsApp sont donnés à l’apprenant qui choisit de contacter l’enseignant (contact journalisé). Numéros au format international (+237…).',
        fields: [{ name: 'phone', label: 'Téléphone', type: 'text', pattern: '\\+[1-9][0-9]{6,14}' }, { name: 'whatsapp', label: 'WhatsApp', type: 'text', pattern: '\\+[1-9][0-9]{6,14}' }, { name: 'email', label: 'E-mail', type: 'text', maxLength: 254 }],
        columns: [{ label: 'TÉLÉPHONE', value: (r) => r.phone ?? '' }, { label: 'WHATSAPP', value: (r) => r.whatsapp ?? '' }, { label: 'E-MAIL', value: (r) => r.email ?? '' }],
      },
    ],
  },

  // ---------- Badges et mascottes ----------
  badges: {
    key: 'badges', section: 'recompenses', title: 'Badges', singular: 'badge', table: 'badges', order: 'code', search: 'code',
    label: (r) => i18nText(r.name) || r.code,
    labelEn: (r) => r.name?.en ?? '',
    listColumns: [
      { label: 'CATÉGORIE', value: (r) => label(badgeCategories, r.category) },
      { label: 'CONDITION', value: (r) => `${label(badgeCriteria, r.criteria_type)} ≥ ${r.threshold}` },
      { label: 'ACTIF', value: (r) => (r.is_active ? 'Oui' : 'Non') },
    ],
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, pattern: '[a-z0-9]+(_[a-z0-9]+)*', onCreate: true, help: 'Minuscules, chiffres et tirets bas.' },
      { name: 'name', label: 'Nom', type: 'i18n', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires.' },
      { name: 'media_id', label: 'Image ou animation', type: 'ref', ref: 'media:visual', required: true, onCreate: true },
      { name: 'category', label: 'Catégorie', type: 'select', options: badgeCategories, required: true, onCreate: true },
      { name: 'criteria_type', label: 'Condition', type: 'select', options: badgeCriteria, required: true, onCreate: true },
      { name: 'threshold', label: 'Seuil', type: 'int', min: 1, required: true, onCreate: true },
      { name: 'is_language_scoped', label: 'Compté par langue', type: 'bool' },
      { name: 'is_active', label: 'Actif (description FR et EN obligatoire)', type: 'bool' },
      { name: 'description', label: 'Description', type: 'i18n-area', wide: true },
    ],
  },
  mascots: {
    key: 'mascots', section: 'recompenses', title: 'Mascottes', singular: 'mascotte', feminine: true, table: 'mascots', order: 'position', search: 'name->>fr',
    label: (r) => i18nText(r.name) || 'Sans nom',
    labelEn: (r) => r.name?.en ?? '',
    listColumns: [
      { label: 'OBTENTION', value: (r) => (r.unlock_type === 'xp' ? `${r.xp_cost} XP` : 'Gratuite') + (r.is_default ? ' · par défaut' : '') },
      { label: 'ACTIVE', value: (r) => (r.is_active ? 'Oui' : 'Non') },
    ],
    help: 'Chaque mascotte a une animation par émotion. Ses répliques propres remplacent les répliques communes pour le même moment.',
    fields: [
      { name: 'name', label: 'Nom', type: 'i18n', onCreate: true, wide: true },
      { name: 'default_media_id', label: 'Animation par défaut', type: 'ref', ref: 'media:visual', required: true, onCreate: true },
      { ...position, onCreate: true },
      { name: 'title', label: 'Titre', type: 'i18n', wide: true },
      { name: 'species', label: 'Espèce', type: 'i18n', wide: true },
      { name: 'description', label: 'Description (600 caractères au plus)', type: 'i18n-area', maxLength: 600, wide: true },
      { name: 'personality', label: 'Traits de caractère (un par ligne)', type: 'i18n-list', wide: true },
      { name: 'theme_color', label: 'Couleur', type: 'color', required: true },
      { name: 'pattern_media_id', label: 'Motif de fond', type: 'ref', ref: 'media:visual' },
      { name: 'unlock_type', label: 'Obtention', type: 'select', options: unlockTypes, required: true, onCreate: true },
      { name: 'xp_cost', label: 'Coût en XP', type: 'int', min: 1, onCreate: true, showIf: (r) => r.unlock_type === 'xp', help: 'Obligatoire si la mascotte s’obtient contre de l’XP.' },
      { name: 'is_default', label: 'Mascotte par défaut (gratuite)', type: 'bool' },
      { name: 'is_active', label: 'Active (nom, titre et espèce en FR et EN, et une animation pour chaque émotion)', type: 'bool' },
    ],
    children: [
      {
        key: 'mascot_emotional_states', title: 'Émotions', singular: 'émotion', table: 'mascot_emotional_states', fk: 'mascot_id', order: 'state',
        hint: 'Une animation par émotion.',
        fields: [{ name: 'state', label: 'Émotion', type: 'select', options: mascotStates, required: true }, { name: 'media_id', label: 'Animation', type: 'ref', ref: 'media:visual', required: true, wide: true }],
        columns: [{ label: 'ÉMOTION', value: (r) => label(mascotStates, r.state) }, { label: 'ANIMATION', value: (r) => r.__ref_media_id ?? r.media_id }],
      },
      {
        key: 'mascot_messages', title: 'Répliques propres', singular: 'réplique', table: 'mascot_messages', fk: 'mascot_id', order: 'event',
        hint: 'Pour un moment donné, les répliques de la mascotte remplacent les répliques communes (menu Répliques). L’app en tire une au hasard.',
        fields: messageFields,
        columns: messageColumns,
      },
    ],
  },

  mascot_messages: {
    key: 'mascot_messages', section: 'recompenses', title: 'Répliques', singular: 'réplique', feminine: true, table: 'mascot_messages',
    // Nom de la mascotte lu avec la réplique (affiché dans la liste, jamais renvoyé à l'enregistrement).
    order: 'event', search: 'text->>fr', columns: '*, mascots(name)',
    label: (r) => i18nText(r.text) || 'Sans texte',
    labelEn: (r) => r.text?.en ?? '',
    listColumns: [
      { label: 'MOMENT', value: (r) => label(mascotEvents, r.event) },
      { label: 'MASCOTTE', value: (r) => (r.mascot_id ? i18nText(r.mascots?.name) : 'Commune') },
      { label: 'POSE', value: (r) => label(mascotPoses, r.pose) },
      { label: 'ACTIVE', value: (r) => (r.is_active ? 'Oui' : 'Non') },
    ],
    help: 'Ce que dit la mascotte à chaque moment de l’app. Une réplique commune vaut pour toutes les mascottes ; celles d’une mascotte la remplacent pour le même moment. L’app en tire une au hasard.',
    fields: [{ name: 'mascot_id', label: 'Mascotte', type: 'ref', ref: 'mascots', onCreate: true, help: 'Vide : réplique commune à toutes les mascottes.' }, ...messageFields],
  },

  // ---------- Paramètres (super admin) ----------
  app_settings: {
    key: 'app_settings', section: 'parametres', title: 'Réglages', singular: 'réglage', table: 'app_settings', id: 'key', order: 'key', search: 'key',
    writeRole: 'super_admin', noCreate: true, noDelete: true,
    label: (r) => r.key,
    listColumns: [{ label: 'VALEUR', value: (r) => JSON.stringify(r.value) }, { label: 'DESCRIPTION', value: (r) => r.description ?? '' }],
    help: 'Les réglages lus par l’app et les fonctions serveur. Seule la valeur est modifiable ; chaque changement est tracé.',
    fields: [{ name: 'value', label: 'Valeur (JSON)', type: 'json', required: true, wide: true }],
  },
  exercise_type_xp: {
    key: 'exercise_type_xp', section: 'parametres', title: 'XP par exercice', singular: 'type d’exercice', table: 'exercise_type_xp',
    id: 'exercise_type', order: 'exercise_type', search: 'exercise_type',
    writeRole: 'super_admin', noCreate: true, noDelete: true,
    label: (r) => exerciseTypes.find((t) => t.value === r.exercise_type)?.label ?? r.exercise_type,
    listColumns: [{ label: 'XP', value: (r) => String(r.xp) }],
    help: 'XP gagnée la première fois qu’un apprenant réussit un exercice de ce type. Chaque changement est tracé.',
    fields: [{ name: 'xp', label: 'XP gagnée', type: 'int', min: 1, max: 100, required: true },
             { name: 'default_prompt', label: 'Énoncé standard', type: 'i18n', required: true, wide: true, help: 'Prérempli à la création d’un exercice de ce type.' }],
  },
  countries: {
    key: 'countries', section: 'parametres', title: 'Pays', singular: 'pays', table: 'countries', id: 'code', order: 'code', search: 'code',
    writeRole: 'super_admin', noCreate: true, noDelete: true,
    label: (r) => `${i18nText(r.name)} (${r.code})`,
    listColumns: [{ label: 'DEVISE', value: (r) => r.default_currency_code }, { label: 'ACTIF', value: (r) => (r.is_active ? 'Oui' : 'Non') }],
    help: 'Un pays actif est proposé à l’inscription et pour les paiements. La liste des pays est fixée par la base.',
    fields: [
      { name: 'is_active', label: 'Actif', type: 'bool' },
      { name: 'default_currency_code', label: 'Devise par défaut', type: 'ref', ref: 'currencies', required: true },
    ],
  },
  products: {
    key: 'products', section: 'parametres', title: 'Offres', singular: 'offre', feminine: true, table: 'products', order: 'duration_months', search: 'code',
    writeRole: 'super_admin',
    label: (r) => i18nText(r.name) || r.code,
    labelEn: (r) => r.name?.en ?? '',
    listColumns: [{ label: 'CODE', value: (r) => r.code }, { label: 'DURÉE', value: (r) => `${r.duration_months} mois` }, { label: 'ACTIVE', value: (r) => (r.is_active ? 'Oui' : 'Non') }],
    help: 'Les offres d’abonnement et leurs prix par devise et par canal (store ou web).',
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, pattern: '[a-z0-9]+(_[a-z0-9]+)*', onCreate: true, readOnlyAfterCreate: true, help: 'Minuscules, chiffres et tirets bas.' },
      { name: 'name', label: 'Nom', type: 'i18n', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires.' },
      { name: 'duration_months', label: 'Durée (mois)', type: 'int', min: 1, max: 24, required: true, onCreate: true },
      { name: 'is_active', label: 'Active', type: 'bool' },
      { name: 'description', label: 'Description', type: 'i18n-area', wide: true, help: 'Facultative ; si remplie, en français et en anglais.' },
    ],
    children: [{
      key: 'product_prices', title: 'Prix', singular: 'prix', table: 'product_prices', fk: 'product_id', order: 'currency_code',
      hint: 'Montants en unités mineures : centimes pour l’euro, francs pour le FCFA. Prix barré facultatif, plus élevé que le prix.',
      fields: [
        { name: 'currency_code', label: 'Devise', type: 'ref', ref: 'currencies', required: true },
        { name: 'channel', label: 'Canal', type: 'select', options: priceChannels, required: true },
        { name: 'amount_minor', label: 'Prix (unités mineures)', type: 'int', min: 1, required: true },
        { name: 'list_amount_minor', label: 'Prix barré (unités mineures)', type: 'int', min: 1 },
        { name: 'store_product_id', label: 'Identifiant produit du store', type: 'text', maxLength: 200, showIf: (r) => r.channel === 'store' },
        { name: 'is_active', label: 'Actif', type: 'bool' },
      ],
      columns: [
        { label: 'CANAL', value: (r) => label(priceChannels, r.channel) },
        { label: 'PRIX', value: (r) => formatMinor(r.amount_minor, r.currency_code) },
        { label: 'PRIX BARRÉ', value: (r) => (r.list_amount_minor ? formatMinor(r.list_amount_minor, r.currency_code) : '') },
        { label: 'ACTIF', value: (r) => (r.is_active ? 'Oui' : 'Non') },
      ],
    }],
  },
  payment_methods: {
    key: 'payment_methods', section: 'parametres', title: 'Moyens de paiement', singular: 'moyen de paiement', table: 'payment_methods', order: 'code', search: 'code',
    writeRole: 'super_admin',
    label: (r) => i18nText(r.name) || r.code,
    labelEn: (r) => r.name?.en ?? '',
    listColumns: [{ label: 'TYPE', value: (r) => label(paymentKinds, r.kind) }, { label: 'ACTIF', value: (r) => (r.is_active ? 'Oui' : 'Non') }],
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, pattern: '[a-z0-9]+(_[a-z0-9]+)*', onCreate: true, help: 'Minuscules, chiffres et tirets bas.' },
      { name: 'name', label: 'Nom', type: 'i18n', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires.' },
      { name: 'kind', label: 'Type', type: 'select', options: paymentKinds, required: true, onCreate: true },
      { name: 'logo_media_id', label: 'Logo', type: 'ref', ref: 'media:image' },
      { name: 'is_active', label: 'Actif', type: 'bool' },
    ],
    children: [{
      key: 'payment_method_countries', title: 'Pays', singular: 'pays', table: 'payment_method_countries', fk: 'method_id', pk: ['method_id', 'country_code'], order: 'country_code',
      hint: 'Pays où ce moyen de paiement est proposé.',
      fields: [{ name: 'country_code', label: 'Pays', type: 'ref', ref: 'countries', required: true }],
      columns: [{ label: 'PAYS', value: (r) => r.__ref_country_code ?? r.country_code }],
    }],
  },
  // Entrées du menu Langues & patrimoine (filtrées par langue dans la liste) ;
  // aussi visibles en sous-listes sur la fiche d'une langue.
  language_facts: {
    key: 'language_facts', section: 'faits-marquants', title: 'Faits marquants', singular: 'fait marquant', table: 'language_facts', kind: 'language_facts',
    label: (r) => i18nText(r.body) || 'Sans texte',
    labelEn: (r) => r.body?.en ?? '',
    help: 'Courtes anecdotes sur une langue, affichées sur le site par position. L’image est facultative ; son texte alternatif est celui du média.',
    fields: [
      language,
      { ...position, onCreate: true, help: 'Ordre d’affichage sur le site (1 = premier).' },
      { name: 'body', label: 'Texte', type: 'i18n-area', required: true, onCreate: true, wide: true, help: 'Français et anglais obligatoires pour publier.' },
      { name: 'image_media_id', label: 'Image (facultative)', type: 'ref', ref: 'media:image' },
    ],
  },
  language_history_sections: {
    key: 'language_history_sections', section: 'histoire', title: 'Histoire', singular: 'section d’histoire', feminine: true, table: 'language_history_sections', kind: 'language_history_sections',
    label: (r) => i18nText(r.title) || 'Sans titre',
    labelEn: (r) => r.title?.en ?? '',
    help: 'Les sections de l’histoire d’une langue, montrées pendant l’onboarding. Texte simple (une ligne vide sépare deux paragraphes), sans couleur ni gras.',
    fields: [
      language,
      { ...position, onCreate: true, help: 'Ordre des sections (1 = première).' },
      { name: 'title', label: 'Titre', type: 'i18n', required: true, onCreate: true, wide: true },
      { name: 'body', label: 'Texte', type: 'i18n-area', wide: true, help: 'Une ligne vide sépare deux paragraphes. Français et anglais obligatoires pour publier.' },
      { name: 'image_media_id', label: 'Image', type: 'ref', ref: 'media:image', help: 'Obligatoire pour publier, avec son texte alternatif fr et en (sous l’aperçu).' },
    ],
  },
};

// Onglets de chaque module de contenu.
export const sectionResources: Record<string, string[]> = {
  langues: ['languages'],
  dictionnaire: ['words', 'phrases', 'themes'],
  contes: ['tales', 'tale_categories'],
  proverbes: ['proverbs'],
  'faits-marquants': ['language_facts'],
  histoire: ['language_history_sections'],
  parcours: ['chapters', 'lessons'],
  challenges: ['challenges'],
  faq: ['faq_items'],
  enseignants: ['teachers'],
  recompenses: ['badges', 'mascots', 'mascot_messages'],
  parametres: ['app_settings', 'exercise_type_xp', 'countries', 'products', 'payment_methods'],
};
