import { describe, expect, it } from 'vitest';
import { formatMoney } from '@/lib/labels';

describe('formatMoney (unités mineures)', () => {
  it('euro : centimes', () => expect(formatMoney(999, 'EUR').replace(/\s/g, ' ')).toBe('9,99 €'));
  it('franc CFA : sans décimale', () => expect(formatMoney(15000, 'XAF').replace(/\s/g, ' ')).toBe('15 000 FCFA'));
});
