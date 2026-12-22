// Libellés français des valeurs du backend (statuts, tables, actions du journal).
export const statusLabels: Record<string, string> = {
  draft: 'Brouillon', in_review: 'À relire', approved: 'Prêt à publier', published: 'En ligne', archived: 'Retiré',
  in_preparation: 'En préparation', active: 'Active', hidden: 'Masqué',
  new: 'Nouvelle', in_progress: 'En cours', resolved: 'Traitée', rejected: 'Refusée', closed: 'Close',
  invited: 'Invité', deactivated: 'Désactivé', scheduled: 'Programmée', sent: 'Envoyée', cancelled: 'Annulée', sending: 'En cours d’envoi',
  pending: 'En attente', succeeded: 'Réussi', failed: 'Échoué', refunded: 'Remboursé', expired: 'Expiré', canceled: 'Annulé', trialing: 'Essai',
};

// Classe du badge de statut (couleurs du thème : published, review, draft/archived).
export function statusTone(status: string): string {
  if (['published', 'active', 'resolved', 'succeeded', 'sent'].includes(status)) return 'published';
  if (status === 'approved') return 'ready';
  if (['in_review', 'in_progress', 'new', 'invited', 'scheduled', 'pending', 'sending', 'in_preparation'].includes(status)) return 'review';
  return status === 'archived' ? 'archived' : 'draft';
}

export const tableLabels: Record<string, string> = {
  words: 'Mot', phrases: 'Phrase', tales: 'Conte', proverbs: 'Proverbe', lessons: 'Leçon', chapters: 'Chapitre', challenges: 'Challenge',
  exercises: 'Exercice', languages: 'Langue', media_assets: 'Média', teachers: 'Enseignant', staff_members: 'Membre de l’équipe',
  profiles: 'Apprenant', subscriptions: 'Abonnement', language_requests: 'Demande de langue',
  teacher_referrals: 'Contact d’enseignant', teacher_applications: 'Candidature d’enseignant', faq_items: 'Question de la FAQ',
  badges: 'Badge', mascots: 'Mascotte', products: 'Offre', payment_methods: 'Moyen de paiement', app_settings: 'Paramètre', exercise_type_xp: 'XP par exercice',
  language_facts: 'Fait sur la langue', language_history_sections: 'Section d’histoire', themes: 'Thème',
};

const verbLabels: Record<string, string> = {
  insert: 'ajout', update: 'modification', delete: 'suppression', grant: 'abonnement accordé', revoke: 'abonnement retiré',
  search: 'recherche d’apprenants', anonymized: 'compte anonymisé', publish: 'publication', invite: 'invitation',
};

export const contentLabels: Record<string, string> = {
  words: 'Mots', phrases: 'Phrases', tales: 'Contes', proverbs: 'Proverbes', lessons: 'Leçons', chapters: 'Chapitres', challenges: 'Challenges',
};

export type Activity = {
  id: number; occurred_at: string; category: 'content' | 'operations' | 'admin'; action: string;
  target_table: string | null; target_id: string | null;
  details: { old_status?: string; new_status?: string; changed_columns?: string[]; [k: string]: unknown } | null;
  actor: { staff_id: string | null; full_name: string | null; role: string | null } | null;
};

export function activityText(a: Activity): { title: string; detail: string } {
  const [table = '', verb = ''] = a.action.split('.');
  const what = tableLabels[table] ?? table;
  const d = a.details ?? {};
  if (d.old_status && d.new_status && d.old_status !== d.new_status) {
    return { title: `${what} : ${statusLabels[d.old_status] ?? d.old_status} → ${statusLabels[d.new_status] ?? d.new_status}`, detail: '' };
  }
  const cols = Array.isArray(d.changed_columns) ? ` (${d.changed_columns.join(', ')})` : '';
  return { title: `${what} : ${verbLabels[verb] ?? verb}`, detail: verb === 'update' ? cols.trim() : '' };
}

export const categoryLabels: Record<string, string> = { content: 'Contenus', operations: 'Opérations', admin: 'Administration' };

export const fmt = new Intl.NumberFormat('fr-FR');
export const formatNumber = (n: number | null | undefined) => fmt.format(n ?? 0);
export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', withTime ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
export function relativeTime(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  if (s < 86400 * 7) return `il y a ${Math.round(s / 86400)} j`;
  return formatDate(iso);
}
// Montant en unités mineures (amount_minor : centimes d'euro, francs CFA sans
// décimale) affiché dans sa devise : 999 EUR → 9,99 €, 15000 XAF → 15 000 FCFA.
export function formatMoney(amountMinor: number, currency: string): string {
  try {
    const f = new Intl.NumberFormat('fr-FR', { style: 'currency', currency });
    const digits = f.resolvedOptions().maximumFractionDigits ?? 0;
    return f.format(amountMinor / 10 ** digits);
  } catch { return `${fmt.format(amountMinor)} ${currency}`; }
}
