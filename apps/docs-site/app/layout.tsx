import { ThemeScript, ToastProvider } from '@ship-it-ui/ui';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

import { MermaidSandboxProvider } from '@/components/docs/MermaidSandboxProvider';
import { StartThemeController } from '@/components/shell/StartThemeController';
import { THEME_OPTIONS } from '@/lib/theme';

export const metadata: Metadata = {
  title: {
    default: 'Ship-It Design System',
    template: '%s · Ship-It Design',
  },
  description:
    'Tokens, components, and patterns for Ship-It products — built on Radix UI and Tailwind v4.',
};

/**
 * The document around every route. The docs shell (topbar, sidebar and
 * `<main>`) is not here: the docs pages' layout, the home page and the
 * not-found page each wrap themselves in it, so a route such as the AppShell
 * demo can draw a whole page of its own, with its own `<main>`.
 *
 * The theme controller from `@ship-it-ui/ui` sets the theme before paint
 * (`<ThemeScript>` in `<head>`) and keeps it (`<StartThemeController>`), both
 * with `THEME_OPTIONS`. The choice is kept in localStorage because a static
 * export (`output: 'export'`) has no per-request cookies: every page is
 * generated at build time. `suppressHydrationWarning` on `<html>` is needed
 * because the script sets `data-theme` there before React hydrates.
 *
 * `MermaidSandboxProvider` gives the Mermaid diagrams of every page the sandboxed frame they draw
 * in; without it, a diagram shows its source and is not drawn.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript {...THEME_OPTIONS} />
      </head>
      <body className="antialiased">
        <StartThemeController />
        <ToastProvider>
          <MermaidSandboxProvider>{children}</MermaidSandboxProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
