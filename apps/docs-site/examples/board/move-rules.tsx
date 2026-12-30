'use client';

import { Board, type BoardColumn, type BoardMove } from '@ship-it-ui/boards';
import { Badge, Card } from '@ship-it-ui/ui';
import { useState } from 'react';

interface Task {
  id: string;
  title: string;
  tested: boolean;
  /** When the task was done, as an ISO date; only for a task in Done. */
  doneAt?: string;
}

/** How long after a move into Done the column is sorted again. */
const SORT_MS = 600;

const initial: BoardColumn<Task>[] = [
  {
    id: 'todo',
    title: 'To do',
    items: [
      { id: 'rotate-keys', title: 'Rotate the signing keys', tested: true },
      { id: 'release-notes', title: 'Write the release notes', tested: false },
    ],
  },
  {
    id: 'review',
    title: 'In review',
    items: [{ id: 'login', title: 'Fix the login redirect', tested: true }],
    empty: 'Nothing to review.',
  },
  {
    id: 'done',
    title: 'Done',
    reorderable: false,
    items: [
      { id: 'router', title: 'Upgrade the router', tested: true, doneAt: '2026-03-12' },
      { id: 'build-cache', title: 'Move the build cache', tested: true, doneAt: '2026-03-09' },
      { id: 'old-flag', title: 'Remove the old feature flag', tested: true, doneAt: '2026-03-02' },
    ],
    empty: 'Nothing done yet.',
  },
];

/** Only tested cards may join In review. */
function canMove(task: Task, toColumn: string): boolean {
  return toColumn !== 'review' || task.tested;
}

/** The columns with the move applied. A card that joins Done is dated now; one that leaves is not. */
function applyMove(columns: readonly BoardColumn<Task>[], move: BoardMove): BoardColumn<Task>[] {
  const task = columns.flatMap((column) => column.items).find((item) => item.id === move.id);
  if (!task) return [...columns];
  const doneAt = move.toColumn === 'done' ? new Date().toISOString() : undefined;
  return columns.map((column) => {
    const items = column.items.filter((item) => item.id !== move.id);
    if (column.id === move.toColumn) items.splice(move.index, 0, { ...task, doneAt });
    return { ...column, items };
  });
}

/** The columns with Done sorted by date, newest first. */
function sortDone(columns: readonly BoardColumn<Task>[]): BoardColumn<Task>[] {
  return columns.map((column) =>
    column.id === 'done'
      ? {
          ...column,
          items: [...column.items].sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
        }
      : column,
  );
}

export default function Example() {
  const [columns, setColumns] = useState(initial);
  return (
    <Board
      aria-label="Board with move rules"
      className="w-full"
      columns={columns}
      getId={(task) => task.id}
      getLabel={(task) => task.title}
      canMove={canMove}
      renderCard={(task, { handle }) => (
        <Card className="flex items-start gap-2 p-3">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
            <span className="text-body text-text">{task.title}</span>
            {task.doneAt ? (
              <span className="text-body-sm text-text-muted">Done {task.doneAt.slice(0, 10)}</span>
            ) : (
              <Badge size="sm" variant={task.tested ? 'ok' : 'neutral'}>
                {task.tested ? 'Tested' : 'Not tested'}
              </Badge>
            )}
          </div>
          {handle}
        </Card>
      )}
      onMove={(move) => {
        // Apply the move as it was given, so the board announces it as made; then sort.
        setColumns((current) => applyMove(current, move));
        if (move.toColumn === 'done') setTimeout(() => setColumns(sortDone), SORT_MS);
      }}
    />
  );
}
