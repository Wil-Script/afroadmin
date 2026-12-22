import { createFileRoute } from '@tanstack/react-router';
import { NotFoundPage, SectionError } from '@/components/admin/error-pages';
import { z } from 'zod';
import { sections } from '@/lib/sections';
import { SectionGuard } from '@/components/admin/module-page';
import { DetailModule } from '@/components/admin/modules';

export const Route = createFileRoute('/$section_/$id')({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: ({ params }) => ({ meta: [{ title: `${sections[params.section]?.title ?? 'Fiche'} · Back office Afrolingo` }] }),
  errorComponent: SectionError,
  notFoundComponent: () => <NotFoundPage />,
  component: DetailPage,
});

function DetailPage() {
  const { section, id } = Route.useParams();
  const { tab } = Route.useSearch();
  return <SectionGuard section={section}><DetailModule section={section} id={id} tab={tab} /></SectionGuard>;
}
