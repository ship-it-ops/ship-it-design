import { ToastProvider } from '@ship-it-ui/ui';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Ship-It Design System',
    template: '%s · Ship-It Design',
  },
  description:
    'Tokens, components, and patterns for Ship-It products — built on Radix UI and Tailwind v4.',
};

/**
 * Pre-paint inline script that reads the persisted theme from localStorage and
 * sets `data-theme` on `<html>` before the first frame. With static export
 * (`output: 'export'`) we can't read cookies in the server layout — every page
 * is generated at build time. The cost is one tiny synchronous script tag; the
 * benefit is no flash of dark→light when a user prefers light.
 *
 * We deliberately do NOT use `@ship-it-ui/next`'s `<ThemeBootstrap />` here:
 * it reads the `ship-it-theme` cookie (the right call for runtime apps), but
 * a static export has no per-request response to set that cookie from, so
 * persistence falls back to `localStorage`. Runtime consumers should pair
 * `<ThemeBootstrap />` with `getThemeFromCookies(await cookies())` (see
 * `/get-started/next`).
 */
const themeBootstrap = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'){document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;

/**
 * The document around every route. The docs shell (topbar, sidebar and
 * `<main>`) is not here: the docs pages' layout, the home page and the
 * not-found page each wrap themselves in it, so a route such as the AppShell
 * demo can draw a whole page of its own, with its own `<main>`.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
