import { describe, expect, it } from 'vitest';
import { paragraphsToJson, parseParagraphs } from '@/components/admin/content/tale-json';

describe('paragraphes de conte en JSON', () => {
  it('lit une liste [{texte, fr, en}]', () => {
    expect(parseParagraphs('[{"texte":" A ","fr":"a","en":"b"},{"text":"B"}]')).toEqual([
      { texte: 'A', fr: 'a', en: 'b' }, { texte: 'B', fr: '', en: '' },
    ]);
  });
  it('lit un objet {"ph1":…, "ph10":…} rangé par numéro', () => {
    const r = parseParagraphs('{"ph10":{"texte":"J"},"ph2":{"texte":"B"},"ph1":{"texte":"A"}}');
    expect(r.map((p) => p.texte)).toEqual(['A', 'B', 'J']);
  });
  it('refuse un JSON invalide, vide ou sans texte', () => {
    expect(() => parseParagraphs('[')).toThrow(/JSON invalide/);
    expect(() => parseParagraphs('[]')).toThrow(/Aucun/);
    expect(() => parseParagraphs('[{"fr":"x"}]')).toThrow(/Paragraphe 1/);
  });
  it('exporte dans l’ordre des positions, sans audio', () => {
    expect(paragraphsToJson([
      { position: 2, text: 'B', translation: { fr: 'b' } },
      { position: 1, text: 'A', translation: { fr: 'a', en: 'a2' } },
    ])).toEqual([{ texte: 'A', fr: 'a', en: 'a2' }, { texte: 'B', fr: 'b', en: '' }]);
  });
});
