'use client';

import { Board, type BoardColumn, type BoardMove } from '@ship-it-ui/boards';
import { Badge, Card } from '@ship-it-ui/ui';
import { useState } from 'react';

interface Task {
  id: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
}

const priorityVariant = { High: 'err', Medium: 'warn', Low: 'neutral' } as const;

/** How long after a move into Done the failed save puts the card back. */
const UNDO_MS = 600;

const initial: BoardColumn<Task>[] = [
  {
    id: 'todo',
    title: 'To do',
    items: [
      { id: 'rotate-keys', title: 'Rotate the signing keys', priority: 'High' },
      { id: 'release-notes', title: 'Write the release notes', priority: 'Low' },
    ],
  },
  {
    id: 'in-progress',
    title: 'In progress',
    items: [{ id: 'login', title: 'Fix the login redirect', priority: 'High' }],
  },
  { id: 'done', title: 'Done', items: [], empty: 'Nothing done yet.' },
  {
    id: 'archived',
    title: 'Archived',
    acceptsDrop: false,
    lead: (
      <p className="text-body-sm text-text-muted m-0">
        Cards can leave this column but not join it.
      </p>
    ),
    items: [{ id: 'old-flag', title: 'Remove the old feature flag', priority: 'Low' }],
  },
];

/** The columns with the move applied: the card taken out, and put at its new index. */
function applyMove<T extends { id: string }>(
  columns: readonly BoardColumn<T>[],
  move: BoardMove,
): BoardColumn<T>[] {
  const card = columns.flatMap((column) => column.items).find((item) => item.id === move.id);
  if (!card) return [...columns];
  return columns.map((column) => {
    const items = column.items.filter((item) => item.id !== move.id);
    if (column.id === move.toColumn) items.splice(move.index, 0, card);
    return { ...column, items };
  });
}

export default function Example() {
  const [columns, setColumns] = useState(initial);
  const [lastSaid, setLastSaid] = useState('');

  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-body-sm text-text-muted m-0">
        Moves into Done are refused on purpose: each one shows at once, and {UNDO_MS}ms later the
        card goes back where it came from, as it would after a failed save.
      </p>
      <Board
        aria-label="Board with a closed column"
        columns={columns.map((column) => ({
          ...column,
          header: <Badge size="sm">{column.items.length}</Badge>,
        }))}
        getId={(task) => task.id}
        getLabel={(task) => task.title}
        renderCard={(task, { handle }) => (
          <Card className="flex items-start gap-2 p-3">
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <span className="text-body text-text">{task.title}</span>
              <Badge size="sm" variant={priorityVariant[task.priority]}>
                {task.priority}
              </Badge>
            </div>
            {handle}
          </Card>
        )}
        onMove={(move) => {
          // Apply every move at once.
          setColumns((current) => applyMove(current, move));
          if (move.toColumn !== 'done') return;
          // The save of a move into Done fails: put the card back where it was.
          const from = columns.find((column) => column.id === move.fromColumn);
          const index = from ? from.items.findIndex((task) => task.id === move.id) : -1;
          if (index < 0) return;
          setTimeout(() => {
            setColumns((current) =>
              applyMove(current, { ...move, toColumn: move.fromColumn, index }),
            );
          }, UNDO_MS);
        }}
        // The board tells screen readers either way; this page shows the same sentence.
        onAnnounce={setLastSaid}
      />
      <p className="text-body-sm text-text-muted m-0">
        {lastSaid ? `Last announced: ${lastSaid}` : 'Move a card. Nothing has been announced yet.'}
      </p>
    </div>
  );
}
