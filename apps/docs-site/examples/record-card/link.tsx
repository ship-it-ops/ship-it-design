'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import {
  Badge,
  IconButton,
  LinkProvider,
  RecordCard,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

interface Service {
  id: string;
  name: string;
  owner: string;
  status: 'ok' | 'warn';
  statusLabel: string;
}

const services: Service[] = [
  { id: 's1', name: 'payment-webhook-v2', owner: 'Payments', status: 'ok', statusLabel: 'Healthy' },
  { id: 's2', name: 'ledger-core', owner: 'Payments', status: 'ok', statusLabel: 'Healthy' },
  { id: 's3', name: 'notify-dispatch', owner: 'Platform', status: 'warn', statusLabel: 'Degraded' },
];

// Stands in for an app's router link, so the preview shows the record a card
// opens instead of leaving the page. An app defines its own adapter once, at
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
  // The open record is the current one, as it would be beside a detail pane.
  const [opened, setOpened] = useState('/services/s2');
  const [note, setNote] = useState('Click a card, or Tab to a service name and press Enter.');

  function open(href: string) {
    setOpened(href);
    setNote(`Opened ${href}`);
  }

  return (
    <OpenContext.Provider value={open}>
      <LinkProvider component={PreviewLink}>
        <div className="flex w-full flex-col gap-3">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {services.map((service) => {
              const href = `/services/${service.id}`;
              return (
                <RecordCard
                  key={service.id}
                  title={service.name}
                  titleAs="h3"
                  href={href}
                  current={opened === href}
                  subtitle={service.owner}
                  status={
                    <Badge variant={service.status} size="sm" dot>
                      {service.statusLabel}
                    </Badge>
                  }
                  actions={
                    <IconButton
                      size="sm"
                      variant="ghost"
                      aria-label={`Restart ${service.name}`}
                      icon={<IconGlyph name="refresh" size={12} />}
                      onClick={() => setNote(`Restarted ${service.name}`)}
                    />
                  }
                />
              );
            })}
          </div>
          <p role="status" className="text-body-sm text-text-muted">
            {note}
          </p>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}
