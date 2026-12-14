'use client';

import { LinkProvider, SectionNav, type LinkComponentProps } from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

const sections = [
  {
    id: 'general',
    label: 'General',
    href: '/settings/general',
    text: 'The workspace name, its address and its time zone.',
  },
  {
    id: 'members',
    label: 'Members',
    href: '/settings/members',
    text: 'Who belongs to the workspace, and what each person may do.',
  },
  {
    id: 'billing',
    label: 'Billing',
    href: '/settings/billing',
    badge: 2,
    text: 'The plan, the payment method and two unpaid invoices.',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    href: '/settings/integrations',
    text: 'The services connected to the workspace.',
  },
  {
    id: 'danger',
    label: 'Danger zone',
    href: '/settings/danger',
    text: 'Transfer the workspace to another owner, or delete it.',
  },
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
  const current = sections.find((section) => section.href === path) ?? sections[0]!;

  return (
    <OpenContext.Provider value={setPath}>
      <LinkProvider component={PreviewLink}>
        {/* Stacks below `md`, the width at which the column folds to a row. */}
        <div className="flex w-full flex-col gap-4 md:flex-row">
          <SectionNav
            label="Project settings"
            items={sections}
            value={current.id}
            orientation="vertical"
            collapseBelow="md"
          />
          <div className="text-body text-text-muted min-w-0 flex-1">
            <p className="text-text font-medium">{current.label}</p>
            <p>{current.text}</p>
          </div>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}
