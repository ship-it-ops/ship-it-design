'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import { Drawer } from '@ship-it-ui/ui';
import { useId, useRef, useState } from 'react';

import { DocsNav, type DocsNavSections } from './AppSidebar';

/**
 * The topbar's menu button and the drawer it opens, below `md` only: there the
 * sidebar is out of the page, and the drawer shows the same navigation. From
 * `md` up the button is hidden and the sidebar is back.
 *
 * Following a link closes the drawer. Radix would return focus to a trigger of
 * its own; the drawer has none, so `onCloseAutoFocus` puts focus back on the
 * button, after Escape, a click outside or a followed link. Focusing it in
 * `onOpenChange` would not do: the focus trap is still active then.
 *
 * Like `AppShell` in `@ship-it-ui/ui`, CSS alone picks the layout, so a drawer
 * left open while the window widens past `md` stays open over the sidebar;
 * closing it then leaves focus on the page, as the button is hidden.
 */
export function NavDrawer({ sections }: { sections: DocsNavSections }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-expanded={open}
        // The drawer's content, and so this id, exists only while it is open.
        aria-controls={navId}
        onClick={() => setOpen(true)}
        className="text-text-muted hover:text-text focus-visible:ring-focus-ring inline-grid h-[36px] w-[36px] shrink-0 place-items-center rounded-xs outline-none focus-visible:ring-[3px] focus-visible:outline-hidden md:hidden"
      >
        <IconGlyph name="menu" size={18} />
      </button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="left"
        title="Navigation"
        width={280}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          buttonRef.current?.focus();
        }}
      >
        <nav id={navId} aria-label="Docs" className="flex flex-col gap-2">
          <DocsNav sections={sections} onNavigate={() => setOpen(false)} />
        </nav>
      </Drawer>
    </>
  );
}
