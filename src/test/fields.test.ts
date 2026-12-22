import { describe, expect, it } from 'vitest';
import { changedValues, fromForm, toForm } from '@/components/admin/content/fields';
import type { Field } from '@/lib/resources';

const i18n: Field = { name: 'title', label: 'Titre', type: 'i18n' };
const rich: Field = { name: 'body', label: 'Texte', type: 'i18n-rich' };
const tags: Field = { name: 'tags', label: 'Étiquettes', type: 'tags' };
const int: Field = { name: 'position', label: 'Position', type: 'int' };

describe('conversions des champs', () => {
  it('i18n : les langues vides disparaissent', () => {
    expect(fromForm(i18n, { fr: ' Bonjour ', en: '' })).toEqual({ fr: 'Bonjour' });
    expect(fromForm(i18n, { fr: '', en: '' })).toEqual({});
  });
  it('texte enrichi : un paragraphe TipTap par bloc séparé d’une ligne vide', () => {
    const doc = fromForm(rich, { fr: 'Un.\n\nDeux.', en: '' });
    expect(doc.fr.content).toHaveLength(2);
    expect(toForm(rich, doc)).toEqual({ fr: 'Un.\n\nDeux.', en: '' });
  });
  it('liste de caractères et entier', () => {
    expect(fromForm(tags, 'ə ɛ  ŋ')).toEqual(['ə', 'ɛ', 'ŋ']);
    expect(fromForm(tags, '')).toEqual([]);
    expect(fromForm(int, '')).toBeNull();
    expect(fromForm(int, '3')).toBe(3);
  });
  it('seuls les champs modifiés sont envoyés', () => {
    const row = { title: { fr: 'A', en: 'B' }, position: 2 };
    expect(changedValues([i18n, int], row, { title: { fr: 'A', en: 'B' }, position: '3' })).toEqual({ position: 3 });
  });
});
