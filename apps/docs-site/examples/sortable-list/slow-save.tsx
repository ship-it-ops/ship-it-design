'use client';

import { SortableList } from '@ship-it-ui/boards';
import { Badge } from '@ship-it-ui/ui';
import { useRef, useState } from 'react';

interface Task {
  id: string;
  title: string;
  locked?: boolean;
}

const tasks: Task[] = [
  { id: 'a', title: 'Triage new reports' },
  { id: 'b', title: 'Fix the login redirect' },
  { id: 'c', title: 'Quarterly audit', locked: true },
  { id: 'd', title: 'Update the runbook' },
  { id: 'e', title: 'Review the dashboards' },
];

/** How long a save takes before the move is applied. */
const SAVE_MS = 800;
/** How long after a failing save the old place comes back. */
const UNDO_MS = 600;

/** The items in the order of `ids`. */
function inOrder<T extends { id: string }>(items: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** The items with `id` put back at `index`. */
function putBack<T extends { id: string }>(items: readonly T[], id: string, index: number): T[] {
  const item = items.find((other) => other.id === id);
  if (!item) return [...items];
  const rest = items.filter((other) => other.id !== id);
  rest.splice(index, 0, item);
  return rest;
}

export default function Example() {
  const [order, setOrder] = useState(tasks);
  const [lastSaid, setLastSaid] = useState('');
  const saves = useRef(0);

  return (
    <div className="flex w-full max-w-[460px] flex-col gap-3">
      <SortableList
        aria-label="Tasks"
        items={order}
        getId={(task) => task.id}
        getLabel={(task) => task.title}
        renderItem={(task) => (
          <div className="flex items-center gap-2">
            <span className="text-body text-text min-w-0 flex-1 truncate">{task.title}</span>
            {task.locked && <Badge variant="warn">Locked</Badge>}
          </div>
        )}
        onReorder={(ids, move) => {
          // A locked row cannot move: refuse at once, and the list puts a dragged row back.
          if (order.find((task) => task.id === move.id)?.locked) return false;
          saves.current += 1;
          const fails = saves.current % 3 === 0;
          // Apply the move once it is saved. Every third save fails: the move shows, then
          // goes back to where it was.
          setTimeout(() => {
            setOrder((current) => inOrder(current, ids));
            if (fails) {
              setTimeout(
                () => setOrder((current) => putBack(current, move.id, move.from)),
                UNDO_MS,
              );
            }
          }, SAVE_MS);
        }}
        // The list tells screen readers either way; this page shows the same sentence.
        onAnnounce={setLastSaid}
      />
      <p className="text-body-sm text-text-muted">
        {lastSaid ? `Last announced: ${lastSaid}` : 'Move a row. Nothing has been announced yet.'}
      </p>
    </div>
  );
}
