// Pièces communes aux modules : chargement, erreur, badge de statut, pagination,
// ligne « libellé : valeur » des fiches (Fact), fenêtre de confirmation commune
// (useConfirm, série 2 lot 9 : impacts listés, écriture à retaper).
import { LottiePlayer, useDefaultMascotMedia } from '../media/lottie';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, Loader2, TriangleAlert } from 'lucide-react';
import { errorText } from '@/lib/api';
import { statusLabels, statusTone } from '@/lib/labels';

export function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return <div><span>{label}</span><strong>{value || '—'}</strong></div>;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge ${statusTone(status)}`}><i />{statusLabels[status] ?? status}</span>;
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return <div className="loading-notice"><Loader2 size={16} className="animate-spin" />{label}</div>;
}

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="editor-notice" role="alert"><TriangleAlert size={16} />{errorText(error)}{retry && <button type="button" onClick={retry}>Réessayer</button>}</div>;
}

// État vide : Roro (animation « encouraging ») et sa bulle, comme sur mobile.
// Sans animation disponible, l'icône du module sert d'image fixe.
export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  const media = useDefaultMascotMedia('encouraging');
  const still = <span className="mascot-still" aria-hidden="true">{icon}</span>;
  return <div className="panel empty-state mascot-empty">
    <div className="mascot-figure">{media.isPending ? still : <LottiePlayer id={media.data} size={120} label="Roro, la mascotte, encourage" fallback={still} />}</div>
    <div className="mascot-bubble"><h2>{title}</h2><p>{text}</p></div>
  </div>;
}

export function Pagination({ offset, limit, total, onChange }: { offset: number; limit: number; total: number; onChange: (offset: number) => void }) {
  const page = Math.floor(offset / limit) + 1;
  return <div className="pagination">
    <span>{total ? `${offset + 1}–${Math.min(offset + limit, total)}` : '0'} sur {total} éléments</span>
    <div>
      <button aria-label="Page précédente" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}><ChevronLeft size={16} /></button>
      <span>{page}</span>
      <button aria-label="Page suivante" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}><ChevronRight size={16} /></button>
    </div>
  </div>;
}

// ---------- Fenêtre de confirmation commune ----------
export type UsageGroup = { key: string; label: string; count: number; blocking: boolean; examples: { id: string; kind: string; label: string | null }[] };
export type ConfirmRequest = {
  title: string;
  text: string;
  confirmLabel: string;
  /** « danger » : suppression ; « soft » : retrait d'un lien, rien n'est supprimé. */
  tone?: 'danger' | 'soft';
  /** Ce qui dépend de l'élément (api.admin_content_usage) : ce qui bloque, ce qui sera retiré. */
  impacts?: UsageGroup[];
  /** Texte à retaper pour confirmer (élément très utilisé). */
  retype?: string;
};

/** Fenêtre de confirmation aux couleurs du back office : `const [confirmUi, ask] = useConfirm()`, rendre `confirmUi`, puis `if (await ask({...}))`. */
export function useConfirm(): [ReactNode, (r: ConfirmRequest) => Promise<boolean>] {
  const [req, setReq] = useState<ConfirmRequest | null>(null);
  const [typed, setTyped] = useState('');
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const close = (ok: boolean) => { resolver.current?.(ok); resolver.current = null; setReq(null); setTyped(''); };
  const ask = (r: ConfirmRequest) => new Promise<boolean>((resolve) => { resolver.current = resolve; setTyped(''); setReq(r); });
  const blocking = (req?.impacts ?? []).filter((g) => g.blocking && g.count > 0);
  const removed = (req?.impacts ?? []).filter((g) => !g.blocking && g.count > 0);
  const okDisabled = blocking.length > 0 || (!!req?.retype && typed.trim() !== req.retype);
  const line = (g: UsageGroup) => <li key={g.key}><strong>{g.count}</strong> {g.label}{g.examples.length > 0 && <small>{` : ${g.examples.map((e) => e.label ?? '—').join(', ')}${g.count > g.examples.length ? '…' : ''}`}</small>}</li>;
  const ui = <Dialog open={!!req} onOpenChange={(v) => { if (!v) close(false); }}>
    {req && <DialogContent className="record-dialog confirm-dialog">
      <DialogTitle>{req.title}</DialogTitle>
      <DialogDescription>{req.text}</DialogDescription>
      {blocking.length > 0 && <div className="editor-notice confirm-impacts" role="alert"><div><p>Suppression impossible tant que ces liens existent ; retirez-les d’abord :</p><ul>{blocking.map(line)}</ul></div></div>}
      {blocking.length === 0 && removed.length > 0 && <div className="confirm-impacts"><p>Sera retiré en même temps :</p><ul>{removed.map(line)}</ul></div>}
      {req.retype && blocking.length === 0 && <div className="editor-fields"><label>{`Pour confirmer, tapez « ${req.retype} »`}<input autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} /></label></div>}
      <div className="dialog-actions">
        <Button type="button" variant="outline" onClick={() => close(false)}>Annuler</Button>
        <Button type="button" variant={req.tone === 'soft' ? 'default' : 'destructive'} disabled={okDisabled} onClick={() => close(true)}>{req.confirmLabel}</Button>
      </div>
    </DialogContent>}
  </Dialog>;
  return [ui, ask];
}
