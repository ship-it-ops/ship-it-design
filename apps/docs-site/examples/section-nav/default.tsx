'use client';

import { LinkProvider, SectionNav, type LinkComponentProps } from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

const sections = [
  { id: 'general', label: 'General', href: '/settings/general' },
  { id: 'members', label: 'Members', href: '/settings/members' },
  { id: 'billing', label: 'Billing', href: '/settings/billing', badge: 2 },
  { id: 'integrations', label: 'Integrations', href: '/settings/integrations' },
  { id: 'danger', label: 'Danger zone', href: '/settings/danger' },
];

// Stands in for an app's router link, so the preview shows the page a link
// opens instead of leaving this one. An app defines its own adapter once, at
// module scope, and wraps the whole app in `LinkProvider`.
const OpenContext = createContext<(href: string) => void>(() => {});

const PreviewLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function PreviewLink(
  { href, onClick, children, ...props },
  ref,
) {
  const open = useContext(OpenContext);
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // Like a router link, follow nothing when the click was cancelled, as
        // it is on a disabled link.
        if (event.defaultPrevented) return;
        // Like a router link, leave a modified click to the browser.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(href);
      }}
    >
      {children}
    </a>
  );
});

export default function Example() {
  // The page's route. The page decides the current section from it.
  const [path, setPath] = useState('/settings/billing');
  const current = sections.find((section) => section.href === path);

  return (
    <OpenContext.Provider value={setPath}>
      <LinkProvider component={PreviewLink}>
        <div className="flex w-full flex-col gap-3">
          <SectionNav label="Settings" items={sections} value={current?.id} />
          <p role="status" className="text-body-sm text-text-muted">
            Opened {path}
          </p>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}
