// Page d'un module : garde de rôle, en-tête commun, contenu du module.
import { NotFoundPage } from './error-pages';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Lock, Wrench } from 'lucide-react';
import { sections } from '@/lib/sections';
import { atLeast, roleLabels, useStaff } from '@/lib/auth';

export function PageHeading({ eyebrow, title, count, subtitle, actions }: { eyebrow: string; title: string; count?: number | undefined; subtitle: string; actions?: ReactNode }) {
  return <div className="page-heading">
    <div><div className="eyebrow"><span />{eyebrow}</div><h1>{title}{count !== undefined && <span className="heading-count">{count}</span>}</h1><p>{subtitle}</p></div>
    {actions && <div className="heading-actions">{actions}</div>}
  </div>;
}

export function SectionGuard({ section, children }: { section: string; children: ReactNode }) {
  const staff = useStaff();
  const config = sections[section];
  if (!config) return <NotFoundPage />;
  if (!atLeast(staff.role, config.minRole)) {
    return <div className="panel empty-state"><Lock size={34} /><h1>Accès réservé</h1><p>Ce module est réservé au rôle « {roleLabels[config.minRole]} » ou plus. Votre rôle : {roleLabels[staff.role]}.</p><Link to="/">Revenir au tableau de bord</Link></div>;
  }
  return <>{children}</>;
}

export function PendingModule({ section }: { section: string }) {
  const config = sections[section];
  return <>
    <PageHeading eyebrow={config?.group ?? ''} title={config?.title ?? ''} subtitle={config?.subtitle ?? ''} />
    <div className="panel empty-state"><Wrench size={34} /><h2>Module en cours de branchement</h2><p>Ce module sera relié au backend à l’étape suivante.</p></div>
  </>;
}
