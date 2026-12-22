// Création rapide d'un mot (brouillon) depuis la fenêtre d'ajout d'un synonyme
// ou d'un mot de phrase : écriture seule, même langue que la fiche. Le mot est
// complété ensuite depuis sa propre fiche.
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { errorText, insertRow } from '@/lib/api';

export function QuickWordCreate({ languageId, onCreated }: { languageId: string; onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState('');
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: () => insertRow<{ id: string }>('words', { language_id: languageId, writing: writing.trim() }, 'id'),
    onSuccess: async (w) => {
      await qc.invalidateQueries({ queryKey: ['ref', 'words'] });
      onCreated(w.id); setWriting(''); setOpen(false);
      toast.success('Mot créé en brouillon et sélectionné. Complétez-le depuis sa fiche.');
    },
    onError: (e) => toast.error(errorText(e)),
  });
  if (!open) return <button type="button" className="quick-create-link" onClick={() => setOpen(true)}><Plus size={13} />Le mot n’existe pas encore ? Le créer</button>;
  return <div className="quick-create">
    <label>Écriture du nouveau mot<input value={writing} maxLength={200} autoFocus onChange={(e) => setWriting(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (writing.trim()) create.mutate(); } }} /></label>
    <Button type="button" size="sm" disabled={!writing.trim() || create.isPending} onClick={() => create.mutate()}>Créer</Button>
    <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Annuler</Button>
  </div>;
}
