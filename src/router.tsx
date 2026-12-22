import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { retryPolicy } from "./lib/api";
import { AppError, NotFoundPage } from "./components/admin/error-pages";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // Une seule nouvelle tentative, jamais sur une erreur 4xx (refus, droits,
  // fonction absente) : réessayer ne ferait que répéter la même erreur.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: retryPolicy }, mutations: { retry: false } } });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Jamais l'écran brut « Something went wrong! » de TanStack : nos pages en français.
    defaultErrorComponent: AppError,
    defaultNotFoundComponent: () => <NotFoundPage />,
  });

  return router;
};
