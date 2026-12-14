'use client';

import { createContext, useContext, type ReactNode } from 'react';

/** How the navigation rail around a `NavItem` or `NavSection` is drawn. */
export interface NavRailState {
  /** The rail is collapsed to icons: items show their mark and name themselves in a tooltip. */
  collapsed: boolean;
  /** The navigation is shown in the drawer that opens on a phone. The drawer never collapses. */
  inDrawer: boolean;
}

const NavRailContext = createContext<NavRailState | null>(null);

const OUTSIDE_A_RAIL: NavRailState = { collapsed: false, inDrawer: false };

/**
 * Internal: the application shell wraps its rail and its drawer in this, so
 * `NavItem` and `NavSection` can draw themselves for a collapsed rail. It is
 * not exported from the package.
 */
export function NavRailProvider({ value, children }: { value: NavRailState; children: ReactNode }) {
  return <NavRailContext.Provider value={value}>{children}</NavRailContext.Provider>;
}

/**
 * Internal: the rail's state, or `null` outside an application shell, so a
 * component can tell "no shell" apart from "an expanded rail".
 */
export function useNavRailContext(): NavRailState | null {
  return useContext(NavRailContext);
}

/**
 * Whether the navigation around this component is a collapsed rail, and
 * whether it is shown in the phone drawer. Use it to let the brand, the
 * account slot or an application's own rail rows adapt to a collapsed rail,
 * for example to show a logo mark instead of the full logo.
 *
 * Outside an application shell it returns `{ collapsed: false, inDrawer: false }`.
 */
export function useNavRail(): NavRailState {
  return useContext(NavRailContext) ?? OUTSIDE_A_RAIL;
}
