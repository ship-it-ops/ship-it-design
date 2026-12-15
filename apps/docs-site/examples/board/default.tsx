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

const initial: BoardColumn<Task>[] = [
  {
    id: 'todo',
    title: 'To do',
    items: [
      { id: 'rotate-keys', title: 'Rotate the signing keys', priority: 'High' },
      { id: 'release-notes', title: 'Write the release notes', priority: 'Low' },
      { id: 'router', title: 'Upgrade the router', priority: 'Medium' },
    ],
  },
  {
    id: 'in-progress',
    title: 'In progress',
    items: [
      { id: 'build-cache', title: 'Move the build cache', priority: 'Medium' },
      { id: 'login', title: 'Fix the login redirect', priority: 'High' },
    ],
  },
  { id: 'done', title: 'Done', items: [], empty: 'Nothing done yet.' },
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
  // The parent keeps the columns: the board shows what it is given and reports each move.
  const [columns, setColumns] = useState(initial);
  return (
    <Board
      aria-label="Release board"
      className="w-full"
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
      onMove={(move) => setColumns((current) => applyMove(current, move))}
    />
  );
}
