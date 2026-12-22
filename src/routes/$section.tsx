import { createFileRoute } from '@tanstack/react-router';
import { NotFoundPage, SectionError } from '@/components/admin/error-pages';
import { z } from 'zod';
import { sections } from '@/lib/sections';
import { SectionGuard } from '@/components/admin/module-page';
import { ModulePage } from '@/components/admin/modules';

export const Route = createFileRoute('/$section')({
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional(), page: z.number().optional(), tab: z.string().optional() }),
  head: ({ params }) => ({ meta: [{ title: `${sections[params.section]?.title ?? 'Module'} · Back office Afrolingo` }] }),
  errorComponent: SectionError,
  notFoundComponent: () => <NotFoundPage />,
  component: SectionPage,
});

function SectionPage() {
  const { section } = Route.useParams();
  return <SectionGuard section={section}><ModulePage section={section} /></SectionGuard>;
}
