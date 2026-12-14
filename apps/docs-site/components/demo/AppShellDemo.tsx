'use client';

import { IconGlyph, type GlyphName } from '@ship-it-ui/icons';
import {
  AppShell,
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  LinkProvider,
  MenuItem,
  MenuLinkItem,
  NavItem,
  NavSection,
  PageContainer,
  PageHeader,
  SectionNav,
  VisuallyHidden,
  cn,
  toast,
  useNavRail,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

/**
 * A small application built only from `@ship-it-ui/ui`, drawn as a whole
 * page in a route of its own so the docs can frame it: an `AppShell` with a
 * dark rail on a light page, a brand and an account menu that adapt to a
 * collapsed rail, and a page for each navigation item.
 */

interface DemoPage {
  id: string;
  label: string;
  href: string;
  description: string;
  icon?: GlyphName;
  badge?: number;
  badgeLabel?: string;
}

interface DemoSection {
  id: string;
  label: string;
  pages: DemoPage[];
}

const sections: DemoSection[] = [
  {
    id: 'workspace',
    label: 'Workspace',
    pages: [
      {
        id: 'home',
        label: 'Home',
        href: '/home',
        icon: 'home',
        description: 'What changed since you last looked.',
      },
      {
        id: 'inbox',
        label: 'Inbox',
        href: '/inbox',
        icon: 'inbox',
        badge: 3,
        badgeLabel: '3 unread',
        description: 'Messages and mentions waiting for you.',
      },
      {
        id: 'projects',
        label: 'Projects',
        href: '/projects',
        icon: 'folder',
        description: 'Every project in the workspace.',
      },
      {
        id: 'reports',
        label: 'Reports',
        href: '/reports',
        icon: 'chartBar',
        description: 'How the work is going, week by week.',
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    pages: [
      {
        id: 'team',
        label: 'Team',
        href: '/team',
        icon: 'person',
        description: 'Who belongs to the workspace.',
      },
      {
        id: 'settings',
        label: 'Settings',
        href: '/settings',
        icon: 'settings',
        description: 'How the workspace is set up.',
      },
      // No icon: a collapsed rail shows the first letter of the label.
      {
        id: 'changelog',
        label: 'Changelog',
        href: '/changelog',
        description: 'What is new in the application.',
      },
    ],
  },
];

// Reached from the account menu, not from the navigation.
const profilePage: DemoPage = {
  id: 'profile',
  label: 'Profile',
  href: '/profile',
  description: 'Your name, your photo and your email address.',
};

const pages: DemoPage[] = [...sections.flatMap((section) => section.pages), profilePage];

// Each link leads to a group of settings pages, so the current one marks the
// group the page is in (`ariaCurrent="true"`).
const settingsGroups = [
  {
    id: 'workspace',
    label: 'Workspace',
    href: '/settings/workspace',
    text: 'The workspace name, its address and its time zone.',
  },
  {
    id: 'security',
    label: 'Security',
    href: '/settings/security',
    text: 'Sign-in rules and the sessions that are open.',
  },
  {
    id: 'billing',
    label: 'Billing',
    href: '/settings/billing',
    text: 'The plan and the payment method.',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    href: '/settings/integrations',
    text: 'The services connected to the workspace.',
  },
];

function isAt(path: string, href: string): boolean {
  return path === href || path.startsWith(`${href}/`);
}

// The demo's router: following a link shows its page in place and never
// leaves the demo. An application passes its router's link instead, defined
// once at module scope, as this one is.
const NavigateContext = createContext<(href: string) => void>(() => {});

const DemoLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function DemoLink(
  { href, onClick, children, ...props },
  ref,
) {
  const navigate = useContext(NavigateContext);
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // Like a router's link, follow nothing when the click was cancelled,
        // as it is on a link that cannot act.
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

/** The logo: the glyph and the name, or only the glyph while the rail is collapsed. */
function Brand() {
  const { collapsed } = useNavRail();
  return (
    <div
      className={cn(
        'text-text text-title-sm flex h-[32px] items-center gap-2 font-semibold',
        collapsed && 'justify-center',
      )}
    >
      <span aria-hidden className="text-accent inline-flex shrink-0">
        <IconGlyph name="brand" size={20} />
      </span>
      {collapsed ? <VisuallyHidden>Acme</VisuallyHidden> : <span className="truncate">Acme</span>}
    </div>
  );
}

/** The account menu at the foot of the rail: the avatar and the name, or only the avatar while the rail is collapsed. */
function AccountMenu() {
  const { collapsed } = useNavRail();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" fullWidth className={collapsed ? 'px-0' : 'justify-start'}>
          <Avatar name="Dana Reyes" size="xs" aria-hidden />
          {collapsed ? (
            <VisuallyHidden>Dana Reyes</VisuallyHidden>
          ) : (
            <span className="truncate">Dana Reyes</span>
          )}
        </Button>
      </DropdownMenuTrigger>
      {/* The menu is portalled to the end of the page, out of the dark rail,
          so it takes the rail's theme itself. */}
      <DropdownMenuContent data-theme="dark" side="top">
        <MenuLinkItem href={profilePage.href}>Profile</MenuLinkItem>
        <MenuLinkItem href="/settings">Settings</MenuLinkItem>
        <MenuItem
          onSelect={() =>
            toast({ title: 'Signed out', description: 'In this demo, nothing else happens.' })
          }
        >
          Sign out
        </MenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShellDemo() {
  // The address the demo's router is at.
  const [path, setPath] = useState('/home');
  // A real application restores this from a cookie read on the server, so the
  // rail is drawn collapsed on the first paint, and writes the cookie in
  // `onCollapsedChange`.
  const [collapsed, setCollapsed] = useState(false);
  // Controlled, so the rail's copy of the navigation and the drawer's agree.
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    workspace: true,
    admin: true,
  });

  const page = pages.find((candidate) => isAt(path, candidate.href)) ?? pages[0]!;
  const group =
    settingsGroups.find((candidate) => isAt(path, candidate.href)) ?? settingsGroups[0]!;

  // Rendered twice, in the rail and in the phone drawer, so it holds no ids.
  const nav = sections.map((section) => (
    <NavSection
      key={section.id}
      label={section.label}
      collapsible
      open={openSections[section.id] ?? true}
      onOpenChange={(open) => setOpenSections((prev) => ({ ...prev, [section.id]: open }))}
    >
      {section.pages.map((item) => (
        <NavItem
          key={item.id}
          href={item.href}
          label={item.label}
          icon={item.icon ? <IconGlyph name={item.icon} size={14} /> : undefined}
          badge={item.badge}
          badgeLabel={item.badgeLabel}
          active={item.id === page.id}
        />
      ))}
    </NavSection>
  ));

  return (
    <NavigateContext.Provider value={setPath}>
      <LinkProvider component={DemoLink}>
        <div data-theme="light" className="bg-bg text-text min-h-svh">
          <AppShell
            railTheme="dark"
            brand={<Brand />}
            nav={nav}
            account={<AccountMenu />}
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
          >
            <PageContainer>
              <PageHeader title={page.label} description={page.description}>
                {page.id === 'settings' && (
                  <SectionNav
                    label="Settings groups"
                    ariaCurrent="true"
                    items={settingsGroups}
                    value={group.id}
                  />
                )}
              </PageHeader>
              {page.id === 'settings' ? (
                <p className="text-body text-text-muted">{group.text}</p>
              ) : (
                <div className="border-border text-body text-text-muted rounded-base flex flex-col gap-2 border p-4">
                  <p>
                    This page is a stand-in. Follow the links in the navigation, open the account
                    menu at the foot of the rail, or collapse the rail with the button below it.
                  </p>
                  <p>
                    Below 768px wide, the rail gives way to a bar with a button that opens the
                    navigation in a drawer.
                  </p>
                </div>
              )}
            </PageContainer>
          </AppShell>
        </div>
      </LinkProvider>
    </NavigateContext.Provider>
  );
}
