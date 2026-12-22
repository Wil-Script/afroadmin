// Navigation du back office (série 2, lot 9) : mémoire des filtres des listes
// (le retour depuis une fiche les retrouve), langue de travail commune à
// toutes les listes, libellé de la fiche ouverte pour le fil d'Ariane.
// Gardés pour l'onglet du navigateur (sessionStorage), jamais envoyés au serveur.
import { useSyncExternalStore } from 'react';

export type ListFilters = { q: string; status: string; lang: string; sort: string; offset: number };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const read = (key: string) => { try { return typeof window === 'undefined' ? null : window.sessionStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => {
  try { if (value === null) window.sessionStorage.removeItem(key); else window.sessionStorage.setItem(key, value); } catch { /* stockage indisponible */ }
  emit();
};

// ---------- Langue de travail ----------
const LANG_KEY = 'bo.working-language';
export const getWorkingLanguage = () => read(LANG_KEY) ?? '';
export const setWorkingLanguage = (id: string) => write(LANG_KEY, id || null);
export function useWorkingLanguage(): [string, (id: string) => void] {
  return [useSyncExternalStore(subscribe, getWorkingLanguage, () => ''), setWorkingLanguage];
}

// ---------- Filtres et onglet des listes ----------
const filtersKey = (tab: string) => `bo.filters.${tab}`;
const tabKey = (section: string) => `bo.tab.${section}`;
export function loadFilters(tab: string): ListFilters {
  const base = { q: '', status: '', lang: getWorkingLanguage(), sort: 'updated_desc', offset: 0 };
  const raw = read(filtersKey(tab));
  if (!raw) return base;
  // La langue enregistrée est gardée : la liste la compare à la langue de travail pour revenir en page 1 si elle a changé.
  try { return { ...base, ...JSON.parse(raw) }; } catch { return base; }
}
export const saveFilters = (tab: string, f: ListFilters) => write(filtersKey(tab), JSON.stringify(f));
export const loadTab = (section: string) => read(tabKey(section));
export const saveTab = (section: string, tab: string) => write(tabKey(section), tab);

// ---------- Fiche ouverte (fil d'Ariane) ----------
let crumb: { section: string; tab: string; label: string } | null = null;
export function setCrumb(c: typeof crumb) { crumb = c; emit(); }
export function useCrumb() { return useSyncExternalStore(subscribe, () => crumb, () => null); }
/** Résumé des filtres enregistrés d'une liste : « Brouillons, « dz » », vide sans filtre. */
export function useFiltersSummary(tab: string, statusLabel: (s: string) => string) {
  const raw = useSyncExternalStore(subscribe, () => read(filtersKey(tab)) ?? '', () => '');
  if (!raw) return '';
  try {
    const f = JSON.parse(raw) as Partial<ListFilters>;
    return [f.status ? statusLabel(f.status) : '', f.q ? `« ${f.q} »` : ''].filter(Boolean).join(', ');
  } catch { return ''; }
}
