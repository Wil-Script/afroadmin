import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BACKEND_PROJECT, IS_LOCAL_BACKEND } from '@/lib/supabase';
import {
  Outlet,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import appCss from "../styles.css?url";
import { AdminShell } from "@/components/admin/shell";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { AuthGate } from "@/components/admin/auth-gate";
import { AppError, NotFoundPage } from "@/components/admin/error-pages";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "robots", content: "noindex, nofollow" },
      { title: "Back office Afrolingo" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => <NotFoundPage />,
  errorComponent: AppError,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {!IS_LOCAL_BACKEND && <div className="prod-banner" role="status">PRODUCTION — vous travaillez sur les vraies données du Supabase en ligne ({BACKEND_PROJECT}).</div>}
      <AuthProvider><AuthGate><AdminShell><Outlet /></AdminShell></AuthGate></AuthProvider>
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  );
}
