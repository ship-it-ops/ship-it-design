'use client';

import { LinkProvider, SectionNav, type LinkComponentProps } from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

interface Page {
  id: string;
  label: string;
  text: string;
}

interface Group {
  id: string;
  label: string;
  pages: Page[];
}

const groups: Group[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    pages: [
      {
        id: 'general',
        label: 'General',
        text: 'The workspace name, its address and its time zone.',
      },
      { id: 'members', label: 'Members', text: 'Who belongs to the workspace.' },
      { id: 'billing', label: 'Billing', text: 'The plan and the payment method.' },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    pages: [
      { id: 'connected', label: 'Connected', text: 'The services connected to the workspace.' },
      { id: 'webhooks', label: 'Webhooks', text: 'Addresses told about events as they happen.' },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    pages: [
      { id: 'profile', label: 'Profile', text: 'Your name, your photo and your email address.' },
      { id: 'security', label: 'Security', text: 'Your password and two-step sign-in.' },
    ],
  },
];

const pageHref = (group: Group, page: Page) => `/settings/${group.id}/${page.id}`;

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
  // The page's route, such as /settings/workspace/general. The page decides
  // from it which group and which page are current.
  const [path, setPath] = useState('/settings/workspace/general');
  const [, , groupId, pageId] = path.split('/');
  const group = groups.find((candidate) => candidate.id === groupId) ?? groups[0]!;
  const page = group.pages.find((candidate) => candidate.id === pageId) ?? group.pages[0]!;

  return (
    <OpenContext.Provider value={setPath}>
      <LinkProvider component={PreviewLink}>
        <div className="flex w-full flex-col gap-4">
          {/* Each group link opens the group's first page. */}
          <SectionNav
            label="Settings groups"
            ariaCurrent="true"
            items={groups.map((candidate) => ({
              id: candidate.id,
              label: candidate.label,
              href: pageHref(candidate, candidate.pages[0]!),
            }))}
            value={group.id}
          />
          {/* Stacks below `md`, the width at which the column folds to a row. */}
          <div className="flex flex-col gap-4 md:flex-row">
            <SectionNav
              label={`${group.label} settings`}
              orientation="vertical"
              collapseBelow="md"
              items={group.pages.map((candidate) => ({
                id: candidate.id,
                label: candidate.label,
                href: pageHref(group, candidate),
              }))}
              value={page.id}
            />
            <div className="text-body text-text-muted min-w-0 flex-1">
              <p className="text-text font-medium">{page.label}</p>
              <p>{page.text}</p>
            </div>
          </div>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}
