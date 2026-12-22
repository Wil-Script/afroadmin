import { describe, expect, it } from 'vitest';

import { sameTabPlaceholder } from '@/components/admin/content/list';
import { resources, sectionResources } from '@/lib/resources';

// Changement d'onglet (Dictionnaire → Thèmes, Contes → Catégories) : la page
// précédente ne doit jamais être affichée avec les colonnes du nouvel onglet.
describe('Onglets des listes de contenus', () => {
  it('garde la page précédente seulement sur le même onglet', () => {
    const prev = { items: [{ id: 'x' }] };
    expect(sameTabPlaceholder('themes')(prev, { queryKey: ['content-list', 'themes', {}] })).toBe(prev);
    expect(sameTabPlaceholder('themes')(prev, { queryKey: ['content-list', 'words', {}] })).toBeUndefined();
    expect(sameTabPlaceholder('themes')(undefined, undefined)).toBeUndefined();
  });

  for (const [section, keys] of Object.entries(sectionResources)) {
    for (const key of keys) {
      it(`${section} → ${key} : les colonnes supportent une ligne vide`, () => {
        for (const c of resources[key]?.listColumns ?? []) expect(() => c.value({})).not.toThrow();
      });
    }
  }
});
