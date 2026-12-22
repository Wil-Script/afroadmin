// Médiathèque : fichiers enregistrés (media_assets, lecture seule pour le
// staff) en onglets Images / Audios / Animations / Autres, filtres, aperçu
// (lecteur Lottie pour les animations), envoi par admin-media-upload.
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Film, Image as ImageIcon, Music, Search, Shapes, SlidersHorizontal, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { selectPage } from '@/lib/api';
import { formatDate, formatNumber } from '@/lib/labels';
import { i18nText } from '@/lib/resources';
import { PageHeading } from '../module-page';
import { Empty, ErrorNotice, Loading, Pagination } from '../modules/common';
import { UploadDialog } from './upload';
import { MediaPreviewById } from './preview';

const LIMIT = 25;
const types: Record<string, string> = { audio: 'Audio', image: 'Image', lottie: 'Lottie', animation: 'Animation' };
const known = ['image', 'audio', 'lottie', 'animation'];
const tabs = [
  { key: 'image', label: 'Images', icon: ImageIcon, types: ['image'] },
  { key: 'audio', label: 'Audios', icon: Music, types: ['audio'] },
  { key: 'animation', label: 'Animations', icon: Film, types: ['lottie', 'animation'] },
  { key: 'other', label: 'Autres', icon: Shapes, types: [] as string[] },
] as const;
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} Mo` : `${Math.max(1, Math.round(b / 1e3))} Ko`);

export function MediaLibrary() {
  const [f, setF] = useState({ tab: 'image' as (typeof tabs)[number]['key'], q: '', access: '', offset: 0 });
  const tab = tabs.find((t) => t.key === f.tab)!;
  const [open, setOpen] = useState(false);
  const q = useQuery({
    queryKey: ['media', f],
    placeholderData: keepPreviousData,
    queryFn: () => selectPage('media_assets', (q) => {
      let b = q.order('created_at', { ascending: false }).range(f.offset, f.offset + LIMIT - 1);
      b = tab.key === 'other' ? b.not('media_type', 'in', `(${known.join(',')})`) : b.in('media_type', [...tab.types]);
      if (f.access) b = b.eq('access_level', f.access);
      if (f.q) b = b.ilike('storage_key', `%${f.q.replace(/[%_]/g, '\\$&')}%`);
      return b;
    }),
  });
  const set = (p: Partial<typeof f>) => setF({ ...f, offset: 0, ...p });
  return <>
    <PageHeading eyebrow="GESTION & PILOTAGE" title="Médias" count={q.data?.total} subtitle="Les sons, images et animations stockés dans R2. Les fichiers ne sont lisibles par l’app que par liens signés."
      actions={<Button onClick={() => setOpen(true)}><Upload size={16} />Envoyer un fichier</Button>} />
    <div className="tabs-row" role="tablist" aria-label="Types de médias">
      {tabs.map((t) => <button key={t.key} type="button" role="tab" aria-selected={f.tab === t.key} className={f.tab === t.key ? 'selected' : ''}
        onClick={() => setF({ ...f, tab: t.key, offset: 0 })}><t.icon size={15} />{t.label}</button>)}
    </div>
    <div className="workspace-toolbar">
      <div className="search-field"><Search size={17} /><input aria-label="Rechercher un chemin" placeholder="Rechercher un chemin…" value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
      <div className="workspace-filters"><span><SlidersHorizontal size={15} /></span>
        <select aria-label="Filtrer par accès" value={f.access} onChange={(e) => set({ access: e.target.value })}><option value="">Tous les accès</option><option value="public">Public</option><option value="premium">Premium</option></select>
      </div>
    </div>
    {q.isPending ? <Loading /> : q.isError ? <ErrorNotice error={q.error} retry={() => q.refetch()} /> :
      q.data.items.length === 0 ? <Empty icon={<ImageIcon size={34} />} title="Aucun média" text={`Aucun fichier dans « ${tab.label} » pour ces filtres.`} /> : <>
        <div className="panel table-wrap"><table>
          <thead><tr><th>FICHIER</th><th>APERÇU</th><th>TYPE</th><th>ACCÈS</th><th>TAILLE</th><th>DÉTAILS</th><th>AJOUTÉ LE</th></tr></thead>
          <tbody>{q.data.items.map((m) => <tr key={m.id}>
            <td><div className="media-cell"><span className={`content-icon ${m.media_type === 'audio' ? 'green' : 'gold'}`}>{m.media_type === 'audio' ? <Music size={16} /> : <ImageIcon size={16} />}</span><span><strong>{m.storage_key}</strong><small>{m.mime_type}</small></span></div></td>
            <td><MediaPreviewById id={m.id} /></td>
            <td>{types[m.media_type] ?? m.media_type}</td>
            <td><span className="language-tag">{m.access_level === 'premium' ? 'Premium' : 'Public'}</span></td>
            <td>{size(m.size_bytes)}</td>
            <td>{m.duration_ms ? `${formatNumber(Math.round(m.duration_ms / 100) / 10)} s` : m.width ? `${m.width} × ${m.height}` : '—'}{i18nText(m.alt_text) ? ` · « ${i18nText(m.alt_text)} »` : ''}</td>
            <td className="table-date">{formatDate(m.created_at)}</td>
          </tr>)}</tbody>
        </table></div>
        <Pagination offset={f.offset} limit={LIMIT} total={q.data.total} onChange={(offset) => setF({ ...f, offset })} />
      </>}
    {open && <UploadDialog open={open} onOpenChange={setOpen} />}
  </>;
}
