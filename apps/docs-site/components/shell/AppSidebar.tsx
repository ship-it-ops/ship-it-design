'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import { NavItem, NavSection, Sidebar } from '@ship-it-ui/ui';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type MouseEvent } from 'react';

import { navigation } from '@/content/navigation';

/** Which top-level sections of the navigation are open, shared by the sidebar and the drawer. */
export interface DocsNavSections {
  isOpen: (sectionId: string) => boolean;
  setOpen: (sectionId: string, open: boolean) => void;
}

/**
 * The open state of the navigation's top-level sections. The shell calls it
 * once and hands the result to both copies of the navigation (the sidebar from
 * `md` up, the drawer below it), so a section opened or closed in one is the
 * same in the other.
 *
 * The state is tracked here (not via `defaultOpen`) so that SPA navigations
 * between top-level sections re-open the new current section — the shell is a
 * persistent client component in App Router and would otherwise hold the
 * first-mount state forever. The user's manual collapses are preserved across
 * renders; only a route change into a different section flips that section
 * back open.
 */
export function useDocsNavSections(): DocsNavSections {
  const pathname = usePathname() ?? '/';
  const currentSectionId = navigation.find((s) => pathname.startsWith(`/${s.id}`))?.id;

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    currentSectionId ? { [currentSectionId]: true } : {},
  );
  // Sections the user has explicitly collapsed. Tracked in a ref (not state)
  // so the auto-open effect doesn't re-fire on every section toggle — the
  // only thing the effect needs is to read `has(currentSectionId)` at the
  // moment a new route lands, which a ref provides without a dep entry.
  // Mutated synchronously in setOpen below; reads in the effect see the
  // latest value because route changes always run after click handlers commit.
  const userClosedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!currentSectionId || userClosedRef.current.has(currentSectionId)) return;
    setOpenSections((prev) =>
      prev[currentSectionId] ? prev : { ...prev, [currentSectionId]: true },
    );
  }, [currentSectionId]);

  return {
    isOpen: (sectionId) => openSections[sectionId] ?? sectionId === currentSectionId,
    setOpen: (sectionId, open) => {
      setOpenSections((prev) => ({ ...prev, [sectionId]: open }));
      if (open) userClosedRef.current.delete(sectionId);
      else userClosedRef.current.add(sectionId);
    },
  };
}

interface DocsNavProps {
  sections: DocsNavSections;
  /** Called after a plain click on a link has started the client-side navigation. */
  onNavigate?: () => void;
}

/**
 * The docs navigation, driven entirely by `content/navigation.ts`. Each
 * top-level section is a collapsible `NavSection`, open or closed as
 * `sections` says; inner groups stay as static-eyebrow `NavSection`s. Leaves
 * become `NavItem`s. NavItem renders a real `<a>` when `href` is set, so we
 * pass `href` directly and intercept the click for client-side navigation.
 */
export function DocsNav({ sections, onNavigate }: DocsNavProps) {
  const router = useRouter();
  const pathname = usePathname() ?? '/';

  return (
    <>
      {navigation.map((section) => (
        <NavSection
          key={section.id}
          label={section.label}
          collapsible
          open={sections.isOpen(section.id)}
          onOpenChange={(o) => sections.setOpen(section.id, o)}
          indent={10}
          icon={section.icon ? <IconGlyph name={section.icon} size={12} /> : undefined}
        >
          {section.groups.map((group, gi) => (
            <NavSection key={`${section.id}-${gi}`} label={group.label} indent={8}>
              {group.items.map((leaf) => {
                const href = `/${leaf.slug}`;
                const active = pathname === href || pathname === `${href}/`;
                return (
                  <NavItem
                    key={leaf.slug}
                    label={leaf.title}
                    active={active}
                    badge={leaf.badge}
                    href={href}
                    onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                      // Plain left-click (or Enter) → SPA navigation. Modifier keys
                      // and middle-click fall through to the browser's default,
                      // which leaves this page where it is.
                      if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        router.push(href);
                        onNavigate?.();
                      }
                    }}
                  />
                );
              })}
            </NavSection>
          ))}
        </NavSection>
      ))}
    </>
  );
}

/**
 * The navigation column from `md` up. Below `md` it is out of the page
 * (`display: none`), and the topbar's menu button opens the same navigation in
 * a drawer (`NavDrawer`).
 */
export function AppSidebar({ sections }: { sections: DocsNavSections }) {
  return (
    <Sidebar width={260} className="hidden overflow-y-auto md:flex">
      <DocsNav sections={sections} />
    </Sidebar>
  );
}
