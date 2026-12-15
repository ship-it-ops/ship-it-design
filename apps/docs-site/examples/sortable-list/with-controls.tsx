'use client';

import { SortableList } from '@ship-it-ui/boards';
import { Badge, Button, Switch } from '@ship-it-ui/ui';
import { useState } from 'react';

interface Ticket {
  id: string;
  title: string;
  status: 'Open' | 'Blocked' | 'Done';
}

const tickets: Ticket[] = [
  { id: 't1', title: 'Rotate the signing keys', status: 'Open' },
  { id: 't2', title: 'Move the build cache', status: 'Blocked' },
  { id: 't3', title: 'Upgrade the router', status: 'Open' },
  { id: 't4', title: 'Remove the old feature flag', status: 'Done' },
  { id: 't5', title: 'Write the release notes', status: 'Open' },
];

const variants = { Open: 'accent', Blocked: 'warn', Done: 'ok' } as const;

/** The items in the order of `ids`. */
function inOrder<T extends { id: string }>(items: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export default function Example() {
  const [order, setOrder] = useState(tickets);
  const [readOnly, setReadOnly] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-[520px] flex-col gap-3">
      <Switch label="Read only" checked={readOnly} onCheckedChange={setReadOnly} />
      <SortableList
        aria-label="Tickets"
        items={order}
        readOnly={readOnly}
        getId={(ticket) => ticket.id}
        getLabel={(ticket) => ticket.title}
        // Only the handle drags: the badge and the button in a row work as they always do.
        renderItem={(ticket) => (
          <div className="flex items-center gap-2">
            <span className="text-body text-text min-w-0 flex-1 truncate">{ticket.title}</span>
            <Badge variant={variants[ticket.status]}>{ticket.status}</Badge>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Open ${ticket.title}`}
              onClick={() => setOpened(ticket.title)}
            >
              Open
            </Button>
          </div>
        )}
        onReorder={(ids) => setOrder((current) => inOrder(current, ids))}
      />
      <p className="text-body-sm text-text-muted">
        {opened ? `Opened “${opened}”.` : 'Press a row’s Open button, or drag a row by its handle.'}
      </p>
    </div>
  );
}
