import { describe, expect, it } from 'vitest';
import { atLeast, type StaffRole } from '@/lib/auth';
import { sections } from '@/lib/sections';

const visible = (role: StaffRole) => Object.entries(sections).filter(([, s]) => atLeast(role, s.minRole)).map(([k]) => k);

describe('Menu par rôle', () => {
  it('le relecteur ne voit ni les administrateurs, ni les utilisateurs, ni les médias', () => {
    const v = visible('reviewer');
    expect(v).toContain('relecture');
    expect(v).not.toContain('administrateurs');
    expect(v).not.toContain('utilisateurs');
    expect(v).not.toContain('medias');
  });
  it('l’administrateur de contenu voit les médias et les demandes, pas les administrateurs', () => {
    const v = visible('content_admin');
    expect(v).toEqual(expect.arrayContaining(['medias', 'demandes']));
    expect(v).not.toContain('administrateurs');
    expect(v).not.toContain('paiements');
  });
  it('le super administrateur voit tout', () => {
    expect(visible('super_admin')).toHaveLength(Object.keys(sections).length);
  });
});
