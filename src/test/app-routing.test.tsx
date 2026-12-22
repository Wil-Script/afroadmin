import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

// Chaque entrée du menu doit ouvrir une vraie page (module branché ou liste de
// contenus), jamais la page introuvable ni « Module en cours de branchement ».
import { sections } from "@/lib/sections";
import { sectionResources } from "@/lib/resources";
import { friendlyError } from "@/components/admin/error-pages";

describe("Menu", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
  for (const key of Object.keys(sections)) {
    it(`/${key} correspond à une route`, () => {
      expect(router.matchRoutes(`/${key}`).at(-1)?.routeId).not.toBe(rootRouteId);
    });
  }
  it("« À traiter » suit « À relire »", () => {
    const keys = Object.keys(sections);
    expect(keys.indexOf("a-traiter")).toBe(keys.indexOf("relecture") + 1);
  });
  it("parcours et challenges sont des listes de contenus", () => {
    expect(sectionResources["parcours"]).toBeTruthy();
    expect(sectionResources["challenges"]).toBeTruthy();
  });
});

describe("Pages d'erreur", () => {
  it("explique en français une double copie de React après mise à jour", () => {
    expect(friendlyError(new TypeError("Cannot read properties of null (reading 'useContext')"))).toMatch(/Rechargez la page/);
  });
  it("explique une panne réseau", () => {
    expect(friendlyError(new TypeError("Failed to fetch"))).toMatch(/serveur ne répond pas/);
  });
});
