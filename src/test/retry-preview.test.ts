// Pas de rafale d'appels : politique de nouvelle tentative et aperçus des médias.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, isClientError, retryPolicy } from '@/lib/api';

const invokeMock = vi.fn();
vi.mock('@/lib/api', async (orig) => ({ ...(await orig<typeof import('@/lib/api')>()), invoke: (...a: unknown[]) => invokeMock(...a) }));

describe('retryPolicy', () => {
  it('jamais sur une erreur 4xx (refus, droits, fonction absente)', () => {
    for (const e of [new ApiError('FONCTION_ABSENTE', '404', '', 404), new ApiError('MFA_REQUISE', 'PT403', ''), new ApiError('x', '42501', ''), new ApiError('x', '23505', '')]) {
      expect(isClientError(e)).toBe(true);
      expect(retryPolicy(0, e)).toBe(false);
    }
  });
  it('une seule nouvelle tentative sur une erreur réseau ou serveur', () => {
    const e = new ApiError('ERREUR_RESEAU', '', '');
    expect(retryPolicy(0, e)).toBe(true);
    expect(retryPolicy(1, e)).toBe(false);
    expect(retryPolicy(0, new ApiError('x', '500', '', 500))).toBe(true);
  });
});

describe('aperçus des médias', () => {
  beforeEach(async () => { invokeMock.mockReset(); (await import('@/components/admin/media/preview')).resetPreviewForTests(); });

  it('les demandes simultanées partent en un seul appel', async () => {
    const p = await import('@/components/admin/media/preview');
    invokeMock.mockResolvedValue({ items: [{ media_id: 'a', url: 'u-a' }, { media_id: 'b', url: 'u-b' }], ttl_seconds: 300 });
    const [a, b, a2] = await Promise.all([p.loadMediaUrl('a'), p.loadMediaUrl('b'), p.loadMediaUrl('a')]);
    expect(invokeMock).toHaveBeenCalledTimes(1);
    expect(invokeMock.mock.calls[0]![1]).toEqual({ media_ids: ['a', 'b'] });
    expect([a?.url, b?.url, a2?.url]).toEqual(['u-a', 'u-b', 'u-a']);
  });

  it('fonction absente (404) : aperçu coupé pour la session, plus aucun appel', async () => {
    const p = await import('@/components/admin/media/preview');
    invokeMock.mockRejectedValue(new ApiError('FONCTION_ABSENTE', '404', '', 404));
    await expect(Promise.all([p.loadMediaUrl('a'), p.loadMediaUrl('b')])).rejects.toBeTruthy();
    expect(p.previewUnavailable()).toBe(true);
    await expect(p.loadMediaUrl('c')).rejects.toBeTruthy();
    expect(invokeMock).toHaveBeenCalledTimes(1);
  });
});
