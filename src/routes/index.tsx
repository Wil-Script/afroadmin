import { createFileRoute } from '@tanstack/react-router';
import { ModulePage } from '@/components/admin/modules';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Tableau de bord · Back office Afrolingo' }] }),
  component: () => <ModulePage section="" />,
});
