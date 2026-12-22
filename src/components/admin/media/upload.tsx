// Envoi d'un fichier par l'Edge Function admin-media-upload (content_admin +
// MFA) : le serveur vérifie la signature binaire, les tailles maximales et
// génère le chemin dans R2. Durée (audio) et dimensions (image) sont lues dans
// le navigateur avant l'envoi.
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorText, invoke } from '@/lib/api';
import { atLeast, useStaff } from '@/lib/auth';

export type Uploaded = { media_id: string; storage_key: string; mime_type: string; size_bytes: number; access_level: string };

const MAX = { audio: 20, image: 5, lottie: 2 };
const MAX_TALE_AUDIO = 50; // audio d'un conte entier (purpose=tale_audio)

function measure(file: File): Promise<{ duration_ms?: number; width?: number; height?: number }> {
  const url = URL.createObjectURL(file);
  const done = <T,>(v: T) => { URL.revokeObjectURL(url); return v; };
  if (file.type.startsWith('audio/')) {
    return new Promise((resolve) => {
      const a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = () => resolve(done(Number.isFinite(a.duration) ? { duration_ms: Math.round(a.duration * 1000) } : {}));
      a.onerror = () => resolve(done({}));
      a.src = url;
    });
  }
  if (file.type.startsWith('image/') && file.type !== 'image/svg+xml') {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(done({ width: img.naturalWidth, height: img.naturalHeight }));
      img.onerror = () => resolve(done({}));
      img.src = url;
    });
  }
  return Promise.resolve(done({}));
}

export function UploadDialog({ open, onOpenChange, accept, onUploaded, initialFile, purpose }: {
  open: boolean; onOpenChange: (v: boolean) => void; accept?: string; onUploaded?: (m: Uploaded) => void; initialFile?: File | null; purpose?: 'tale_audio' | undefined;
}) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [over, setOver] = useState(false);
  const [access, setAccess] = useState('public');
  const [alt, setAlt] = useState({ fr: '', en: '' });
  const send = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choisissez un fichier.');
      const form = new FormData();
      form.append('file', file);
      form.append('access_level', access);
      if (purpose) form.append('purpose', purpose);
      if (alt.fr.trim() || alt.en.trim()) form.append('alt_text', JSON.stringify(Object.fromEntries(Object.entries(alt).filter(([, v]) => v.trim()))));
      const m = await measure(file);
      for (const [k, v] of Object.entries(m)) if (v !== undefined) form.append(k, String(v));
      return invoke<Uploaded>('admin-media-upload', form);
    },
    onSuccess: (m) => {
      toast.success(`Fichier envoyé : ${m.storage_key}`);
      void qc.invalidateQueries({ queryKey: ['media'] });
      void qc.invalidateQueries({ queryKey: ['ref'] });
      onUploaded?.(m);
      setFile(null); setAlt({ fr: '', en: '' });
      onOpenChange(false);
    },
    onError: (e) => toast.error(errorText(e)),
  });
  function submit(e: FormEvent) { e.preventDefault(); send.mutate(); }
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="record-dialog">
      <DialogTitle>Envoyer un fichier</DialogTitle>
      <DialogDescription>Audio (MP3, M4A, OGG, WAV : {purpose === 'tale_audio' ? MAX_TALE_AUDIO : MAX.audio} Mo au plus), image (PNG, JPEG, WebP, SVG sans script : {MAX.image} Mo) ou animation Lottie ({MAX.lottie} Mo). Le type est vérifié par le serveur.</DialogDescription>
      <form onSubmit={submit}>
        <div className="editor-fields"><div className="form-grid content-form">
          <label className={`wide drop-zone${over ? ' over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) setFile(f); }}>
            <span>Fichier * <small className="field-help">Glissez-déposez le fichier ici, ou choisissez-le.</small></span>
            <input type="file" required={!file} accept={accept ?? 'audio/*,image/*,application/json,.json,.lottie'} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file && <small className="field-help">Sélectionné : {file.name} ({Math.max(1, Math.round(file.size / 1e3))} Ko)</small>}
          </label>
          <label><span>Accès</span><select value={access} onChange={(e) => setAccess(e.target.value)}><option value="public">Public (tous les apprenants)</option><option value="premium">Premium (abonnés)</option></select></label>
          <fieldset className="i18n-field wide"><legend>Texte alternatif (images)</legend><div className="form-grid">
            {(['fr', 'en'] as const).map((k) => <label key={k}><span className="i18n-tag">{k.toUpperCase()}</span><input value={alt[k]} maxLength={300} onChange={(e) => setAlt({ ...alt, [k]: e.target.value })} /></label>)}
          </div></fieldset>
        </div></div>
        <div className="dialog-actions">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button type="submit" disabled={send.isPending || !file}><Upload size={15} />{send.isPending ? 'Envoi…' : 'Envoyer'}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

// Bouton à côté d'un champ média : envoie un fichier puis le sélectionne.
export function UploadButton({ accept, onUploaded, purpose }: { accept: string; onUploaded: (m: Uploaded) => void; purpose?: 'tale_audio' | undefined }) {
  const staff = useStaff();
  const [open, setOpen] = useState(false);
  const [dropped, setDropped] = useState<File | null>(null);
  if (!atLeast(staff.role, 'content_admin')) return null;
  return <>
    <button type="button" className="field-action" onClick={() => { setDropped(null); setOpen(true); }}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) { setDropped(f); setOpen(true); } }}
      title="Cliquez, ou déposez un fichier sur ce bouton"><Upload size={12} />Envoyer un fichier</button>
    {open && <UploadDialog open={open} onOpenChange={setOpen} accept={accept} onUploaded={onUploaded} initialFile={dropped} purpose={purpose} />}
  </>;
}
