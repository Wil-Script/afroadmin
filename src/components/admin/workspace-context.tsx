// Réglages d'affichage du back office (thème clair ou sombre).
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type WorkspaceContextValue = { dark: boolean; toggleTheme: () => void };
const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  return <WorkspaceContext.Provider value={{ dark, toggleTheme: () => setDark((v) => !v) }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('WorkspaceProvider manquant');
  return ctx;
}
