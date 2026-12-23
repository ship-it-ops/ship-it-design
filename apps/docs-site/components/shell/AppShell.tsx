'use client';

import { SkipLink } from '@ship-it-ui/ui';
import { useState, type ReactNode } from 'react';

import { AppSidebar, useDocsNavSections } from './AppSidebar';
import { AppTopbar } from './AppTopbar';
import { NavDrawer } from './NavDrawer';

import { DocsSearch } from '@/components/docs/DocsSearch';

/**
 * The chrome wrapping every docs page. Topbar (brand + search trigger + theme
 * toggle) on top, Sidebar on the left, content fills the rest. The middle
 * content column owns its own padding so MDX pages can choose their layout.
 *
 * Below `md` the sidebar is out of the page and the topbar's menu button opens
 * the same navigation in a drawer; both share one section open state.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const navSections = useDocsNavSections();

  return (
    <div className="flex h-svh flex-col">
      <SkipLink />
      <AppTopbar
        onOpenSearch={() => setSearchOpen(true)}
        navMenu={<NavDrawer sections={navSections} />}
      />
      <div className="flex min-h-0 flex-1">
        <AppSidebar sections={navSections} />
        <main id="main-content" className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
          {children}
        </main>
      </div>
      <DocsSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}
