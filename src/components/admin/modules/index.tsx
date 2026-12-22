// Table des modules branchés : section → composant. Les autres affichent
// encore « Module en cours de branchement ».
import type { ComponentType } from 'react';
import { PendingModule } from '../module-page';
import { Dashboard } from './dashboard';
import { Statistics } from './statistics';
import { ActivityLog } from './activity';
import { ContentList } from '../content/list';
import { ContentDetail } from '../content/detail';
import { ReviewQueue } from '../content/review';
import { ToHandle } from '../content/to-handle';
import { MediaLibrary } from '../media/library';
import { Admins } from './admins';
import { UserDetail, UsersList } from './users';
import { Payments } from './payments';
import { Requests } from './requests';
import { sectionResources } from '@/lib/resources';

const modules: Record<string, ComponentType> = {
  '': Dashboard,
  statistiques: Statistics,
  activite: ActivityLog,
  relecture: ReviewQueue,
  'a-traiter': ToHandle,
  medias: MediaLibrary,
  administrateurs: Admins,
  utilisateurs: UsersList,
  paiements: Payments,
  demandes: Requests,
};

export function ModulePage({ section }: { section: string }) {
  const M = modules[section];
  if (M) return <M />;
  if (sectionResources[section]) return <ContentList key={section} section={section} />;
  return <PendingModule section={section} />;
}

export function DetailModule({ section, id, tab }: { section: string; id: string; tab?: string | undefined }) {
  if (section === 'utilisateurs') return <UserDetail key={id} id={id} />;
  if (sectionResources[section]) return <ContentDetail key={`${tab}:${id}`} section={section} id={id} tab={tab} />;
  return <PendingModule section={section} />;
}
