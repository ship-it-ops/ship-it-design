'use client';

import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  LinkProvider,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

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
        // it is on a disabled menu item.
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
  const [note, setNote] = useState('Open the menu, then choose a page with Enter or a click.');

  return (
    <OpenContext.Provider value={(href) => setNote(`Opened ${href}`)}>
      <LinkProvider component={PreviewLink}>
        <div className="flex flex-col items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost">
                <Avatar name="Ada Lovelace" size="sm" aria-hidden="true" />
                Ada Lovelace
                <span aria-hidden="true">▾</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuLinkItem href="/account/profile">Profile</MenuLinkItem>
              <MenuLinkItem href="/account/settings">Settings</MenuLinkItem>
              <MenuSeparator />
              <MenuItem onSelect={() => setNote('Signed out')}>Sign out</MenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <p role="status" className="text-body-sm text-text-muted">
            {note}
          </p>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}
