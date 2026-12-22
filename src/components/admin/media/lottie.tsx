// Lecteur d'animations Lottie (mascottes, badges). Le JSON est demandé à
// admin-media-preview ({ lottie_id }) : le bucket R2 n'est pas lisible depuis
// le navigateur. Build « light » de lottie-web : rendu SVG sans expressions
// (pas d'eval du contenu du fichier). Chargé à la demande.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pause, Play } from 'lucide-react';
import { errorText, invoke, select } from '@/lib/api';

// Animation de la mascotte par défaut pour un état (ex. « encouraging ») :
// média lu dans mascot_emotional_states, sans identifiant écrit en dur.
export function useDefaultMascotMedia(state: string) {
  return useQuery({
    queryKey: ['mascot-media', 'default', state],
    staleTime: 30 * 60_000,
    retry: false,
    queryFn: async () => (await select<{ media_id: string }>('mascot_emotional_states', (q) => q.eq('state', state).eq('mascots.is_default', true).limit(1), 'media_id, mascots!inner(is_default)'))[0]?.media_id ?? null,
  });
}

type AnimationItem = { play(): void; pause(): void; destroy(): void };

export function useLottieJson(id: string | null | undefined) {
  return useQuery({
    queryKey: ['lottie', id],
    enabled: !!id,
    retry: false,
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: () => invoke<{ media_id: string; animation: unknown }>('admin-media-preview', { lottie_id: id }).then((r) => r.animation),
  });
}

export function LottiePlayer({ id, size = 160, label = 'Animation', fallback }: { id: string | null | undefined; size?: number; label?: string; fallback?: ReactNode }) {
  const q = useLottieJson(id);
  const box = useRef<HTMLDivElement>(null);
  const anim = useRef<AnimationItem | null>(null);
  const [playing, setPlaying] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!q.data || !box.current) return;
    let cancelled = false;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    void import('lottie-web/build/player/lottie_light').then(({ default: lottie }) => {
      if (cancelled || !box.current) return;
      try {
        // Copie : lottie-web modifie l'objet reçu, qui reste en cache.
        anim.current = lottie.loadAnimation({ container: box.current, renderer: 'svg', loop: true, autoplay: !reduce, animationData: structuredClone(q.data) });
        setPlaying(!reduce);
      } catch { setFailed(true); }
    });
    return () => { cancelled = true; anim.current?.destroy(); anim.current = null; };
  }, [q.data]);

  if (!id) return fallback ? <>{fallback}</> : null;
  if (fallback && (q.isError || failed)) return <>{fallback}</>;
  if (q.isError) return <small className="table-date" title={errorText(q.error)}>Aperçu indisponible</small>;
  if (failed) return <small className="table-date">Animation illisible</small>;
  return <div className="lottie-player" style={{ width: size }}>
    <div ref={box} className="lottie-stage" style={{ width: size, height: size }} role="img" aria-label={label}>
      {q.isPending && <span className="table-date">Chargement…</span>}
    </div>
    {q.data != null && <button type="button" className="lottie-toggle" aria-label={playing ? 'Mettre en pause' : 'Lire'}
      onClick={() => { if (!anim.current) return; if (playing) anim.current.pause(); else anim.current.play(); setPlaying(!playing); }}>
      {playing ? <Pause size={12} /> : <Play size={12} />}
    </button>}
  </div>;
}
