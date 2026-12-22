// Écoute et aperçu des médias dans le back office : liens signés courts
// demandés à l'Edge Function admin-media-preview (staff avec MFA). Les liens
// expirent (5 min par défaut) : ils sont redemandés avant expiration.
// Économe en appels : un seul appel pour tous les aperçus affichés en même
// temps (liste ou champs d'une fiche), aucune nouvelle tentative, et si la
// fonction est absente ou injoignable, l'aperçu est coupé pour la session.
import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { invoke } from '@/lib/api';
import { LottiePlayer } from './lottie';

export type MediaUrl = { media_id: string; media_type: string; mime_type: string; url: string; expires_at: string; duration_ms: number | null; width: number | null; height: number | null };

export const fetchMediaUrls = (ids: string[]) =>
  invoke<{ items: MediaUrl[]; ttl_seconds: number }>('admin-media-preview', { media_ids: ids });

// ---------- Coupure pour la session ----------
let unavailable = false;
const listeners = new Set<() => void>();
export const previewUnavailable = () => unavailable;
function markUnavailable() { unavailable = true; listeners.forEach((l) => l()); }
export function resetPreviewForTests() { unavailable = false; pending.clear(); }
const usePreviewUnavailable = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, previewUnavailable, () => false);

// ---------- Regroupement des demandes ----------
// Les demandes faites dans le même instant partent en un seul appel (50 au plus).
type Waiter = { resolve: (m: MediaUrl | null) => void; reject: (e: unknown) => void };
const pending = new Map<string, Waiter[]>();
let timer: ReturnType<typeof setTimeout> | null = null;
export const BATCH_DELAY_MS = 15;

async function flush() {
  timer = null;
  const batch = [...pending.entries()].slice(0, 50);
  batch.forEach(([id]) => pending.delete(id));
  if (pending.size) timer = setTimeout(flush, BATCH_DELAY_MS);
  try {
    const { items } = await fetchMediaUrls(batch.map(([id]) => id));
    const byId = new Map(items.map((m) => [m.media_id, m]));
    batch.forEach(([id, ws]) => ws.forEach((w) => w.resolve(byId.get(id) ?? null)));
  } catch (e) {
    markUnavailable();
    batch.forEach(([, ws]) => ws.forEach((w) => w.reject(e)));
  }
}

export function loadMediaUrl(id: string): Promise<MediaUrl | null> {
  if (unavailable) return Promise.reject(new Error('Aperçu indisponible.'));
  return new Promise((resolve, reject) => {
    pending.set(id, [...(pending.get(id) ?? []), { resolve, reject }]);
    timer ??= setTimeout(flush, BATCH_DELAY_MS);
  });
}

const previewQuery = {
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  staleTime: 4 * 60_000,
  // Liens redemandés avant expiration, seulement tant que l'aperçu marche.
  refetchInterval: () => (unavailable ? false : 4 * 60_000),
} as const;

export function useMediaUrl(id: string | null | undefined) {
  const off = usePreviewUnavailable();
  const q = useQuery({ queryKey: ['media-preview', id], enabled: !!id && !off, queryFn: () => loadMediaUrl(id!), ...previewQuery });
  return { media: q.data ?? undefined, unavailable: off };
}

export function MediaPreview({ media, compact = false }: { media: MediaUrl | undefined; compact?: boolean }) {
  if (!media) return null;
  if (media.media_type === 'audio') return <audio className="media-audio" controls preload="none" src={media.url} aria-label="Écouter le fichier" />;
  if (media.media_type === 'lottie') return <LottiePlayer id={media.media_id} size={compact ? 72 : 120} />;
  if (media.media_type === 'image') return <a href={media.url} target="_blank" rel="noreferrer" aria-label="Voir l’image en grand"><img className={compact ? 'media-thumb small' : 'media-thumb'} src={media.url} alt="" loading="lazy" /></a>;
  return <a className="media-open" href={media.url} target="_blank" rel="noreferrer"><ExternalLink size={13} />Ouvrir</a>;
}

// Aperçu d'un média (ligne de la médiathèque, champ de formulaire).
export function MediaPreviewById({ id, compact = false }: { id: string | null | undefined; compact?: boolean }) {
  const { media, unavailable: off } = useMediaUrl(id);
  if (!id) return null;
  if (off) return <small className="table-date">Aperçu indisponible</small>;
  return <MediaPreview media={media} compact={compact} />;
}
export const SingleMediaPreview = ({ id }: { id: string | null | undefined }) => <MediaPreviewById id={id} compact />;
