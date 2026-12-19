import { MermaidSandbox } from '@ship-it-ui/markdown/mermaid';
import { ThemeScript, ToastProvider } from '@ship-it-ui/ui';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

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

/** The same value as `basePath` in next.config.mjs; '' in dev and local builds. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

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
 * `MermaidSandbox` gives the Mermaid diagrams of every page the sandboxed frame they draw in;
 * without it, a diagram shows its source and is not drawn. It is a client component rendered here,
 * in a server component, as the Mermaid docs page tells readers to do. The `mermaid-frame` script,
 * which `prebuild` and `predev` run, copies the frame's files into `public/mermaid-frame`, so they
 * are served under the site's base path like any other static file. The frame is made only when a
 * page's first diagram draws, so a page with no diagram loads nothing.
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
          <MermaidSandbox src={`${basePath}/mermaid-frame/frame.html`}>{children}</MermaidSandbox>
        </ToastProvider>
      </body>
    </html>
  );
}
