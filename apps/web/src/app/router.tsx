import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from '@tanstack/react-router';
import type { RiskLevel } from '@/types/domain';
import { AppShell } from '@/components/layout/app-shell';
import { OverviewRoute } from '@/routes/overview';
import { TendersRoute } from '@/routes/tenders';
import { CommandCenterRoute } from '@/routes/command-center';
import { RelationshipsRoute } from '@/routes/relationships';
import { NotFoundRoute } from '@/routes/not-found';

/**
 * Routing, with all view state in the URL.
 *
 * The matrix filter and the selected bidder are typed search params rather
 * than component state, so a view is bookmarkable, the back button behaves,
 * and an officer can send a colleague a link to exactly what they are looking
 * at — which is how a second opinion actually gets asked for.
 */

const rootRoute = createRootRoute({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  notFoundComponent: NotFoundRoute,
});

const overviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: OverviewRoute,
});

const tendersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tenders',
  component: TendersRoute,
});

const RISK_LEVELS: RiskLevel[] = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];

export interface CommandCenterSearch {
  /** The bidder whose dossier drives the decision panel. */
  bidder?: string;
  /** Compliance × Risk matrix cell filter. */
  risk?: RiskLevel;
  band?: number;
}

const commandCenterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tenders/$tenderId',
  component: CommandCenterRoute,
  validateSearch: (search: Record<string, unknown>): CommandCenterSearch => {
    const risk = search.risk;
    const band = Number(search.band);
    return {
      bidder: typeof search.bidder === 'string' ? search.bidder : undefined,
      risk: RISK_LEVELS.includes(risk as RiskLevel) ? (risk as RiskLevel) : undefined,
      band: Number.isInteger(band) && band >= 0 && band <= 3 ? band : undefined,
    };
  },
});

const relationshipsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tenders/$tenderId/relationships',
  component: RelationshipsRoute,
});

const routeTree = rootRoute.addChildren([
  overviewRoute,
  tendersRoute,
  commandCenterRoute,
  relationshipsRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultNotFoundComponent: NotFoundRoute,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
