// Modules du back office et rôle minimal de chacun. Le menu et les gardes de
// route lisent cette table ; la base refuse de toute façon ce que le rôle ne
// permet pas (require_staff dans chaque fonction admin_*, RLS du staff).
import {
  LayoutDashboard, Clock, Languages, BookA, ScrollText, Quote, GraduationCap, Trophy, ClipboardCheck,
  Users, UserRoundCheck, Inbox, Image, Award, CircleHelp, CreditCard, ShieldCheck,
  ChartNoAxesCombined, Settings, Sparkles, Landmark, ListTodo, type LucideIcon,
} from 'lucide-react';
import type { StaffRole } from './auth';

export type Section = { title: string; subtitle: string; minRole: StaffRole; icon: LucideIcon; group: string };

export const groups = ['VUE D’ENSEMBLE', 'LANGUES & PATRIMOINE', 'PÉDAGOGIE', 'COMMUNAUTÉ', 'GESTION & PILOTAGE'] as const;

export const sections: Record<string, Section> = {
  '': { title: 'Tableau de bord', subtitle: 'L’activité de la plateforme en un regard.', minRole: 'reviewer', icon: LayoutDashboard, group: 'VUE D’ENSEMBLE' },
  activite: { title: 'Activité récente', subtitle: 'Les dernières actions de l’équipe.', minRole: 'reviewer', icon: Clock, group: 'VUE D’ENSEMBLE' },
  relecture: { title: 'À relire', subtitle: 'Les contenus qui attendent une relecture.', minRole: 'reviewer', icon: ClipboardCheck, group: 'VUE D’ENSEMBLE' },
  'a-traiter': { title: 'À traiter', subtitle: 'Les contenus prêts à publier et les demandes reçues.', minRole: 'reviewer', icon: ListTodo, group: 'VUE D’ENSEMBLE' },
  langues: { title: 'Langues', subtitle: 'Les langues, leurs pays et leurs mots vitrine.', minRole: 'reviewer', icon: Languages, group: 'LANGUES & PATRIMOINE' },
  'faits-marquants': { title: 'Faits marquants', subtitle: 'Les anecdotes de chaque langue, affichées sur le site.', minRole: 'reviewer', icon: Sparkles, group: 'LANGUES & PATRIMOINE' },
  histoire: { title: 'Histoire', subtitle: 'L’histoire de chaque langue, montrée pendant l’onboarding.', minRole: 'reviewer', icon: Landmark, group: 'LANGUES & PATRIMOINE' },
  dictionnaire: { title: 'Dictionnaire', subtitle: 'Mots, traductions, synonymes et phrases.', minRole: 'reviewer', icon: BookA, group: 'LANGUES & PATRIMOINE' },
  contes: { title: 'Contes', subtitle: 'Les récits de la tradition orale.', minRole: 'reviewer', icon: ScrollText, group: 'LANGUES & PATRIMOINE' },
  proverbes: { title: 'Proverbes', subtitle: 'Les proverbes, leur sens et leur usage.', minRole: 'reviewer', icon: Quote, group: 'LANGUES & PATRIMOINE' },
  parcours: { title: 'Parcours', subtitle: 'Chapitres, leçons et exercices.', minRole: 'reviewer', icon: GraduationCap, group: 'PÉDAGOGIE' },
  challenges: { title: 'Challenges', subtitle: 'Les défis et leurs questions.', minRole: 'reviewer', icon: Trophy, group: 'PÉDAGOGIE' },
  utilisateurs: { title: 'Utilisateurs', subtitle: 'Les comptes apprenants et leurs abonnements.', minRole: 'super_admin', icon: Users, group: 'COMMUNAUTÉ' },
  enseignants: { title: 'Enseignants', subtitle: 'Les fiches des enseignants et des tuteurs.', minRole: 'content_admin', icon: UserRoundCheck, group: 'COMMUNAUTÉ' },
  demandes: { title: 'Demandes', subtitle: 'Langues demandées et mises en relation.', minRole: 'content_admin', icon: Inbox, group: 'COMMUNAUTÉ' },
  medias: { title: 'Médias', subtitle: 'Les sons et les images de la plateforme.', minRole: 'content_admin', icon: Image, group: 'GESTION & PILOTAGE' },
  recompenses: { title: 'Badges et mascottes', subtitle: 'Les récompenses et les répliques des mascottes.', minRole: 'content_admin', icon: Award, group: 'GESTION & PILOTAGE' },
  faq: { title: 'FAQ', subtitle: 'Les questions fréquentes du site.', minRole: 'content_admin', icon: CircleHelp, group: 'GESTION & PILOTAGE' },
  paiements: { title: 'Abonnements et paiements', subtitle: 'Les abonnements, les paiements et leur confirmation.', minRole: 'super_admin', icon: CreditCard, group: 'GESTION & PILOTAGE' },
  administrateurs: { title: 'Administrateurs', subtitle: 'Les comptes du back office, leur rôle et leur double authentification.', minRole: 'super_admin', icon: ShieldCheck, group: 'GESTION & PILOTAGE' },
  statistiques: { title: 'Statistiques', subtitle: 'Inscriptions, activité et revenus par jour.', minRole: 'reviewer', icon: ChartNoAxesCombined, group: 'GESTION & PILOTAGE' },
  parametres: { title: 'Paramètres', subtitle: 'Les réglages de l’application.', minRole: 'super_admin', icon: Settings, group: 'GESTION & PILOTAGE' },
};
