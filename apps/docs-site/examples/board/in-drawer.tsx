'use client';

import { Board, type BoardColumn, type BoardMove } from '@ship-it-ui/boards';
import { Button, Drawer } from '@ship-it-ui/ui';
import { useState } from 'react';

interface Task {
  id: string;
  title: string;
}

const initial: BoardColumn<Task>[] = [
  {
    id: 'todo',
    title: 'To do',
    items: [
      { id: 'rotate-keys', title: 'Rotate the signing keys' },
      { id: 'release-notes', title: 'Write the release notes' },
    ],
  },
  {
    id: 'in-progress',
    title: 'In progress',
    items: [{ id: 'login', title: 'Fix the login redirect' }],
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
  const [open, setOpen] = useState(false);
  const [columns, setColumns] = useState(initial);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open board
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="right"
        size="xl"
        theme="dark"
        title="Board in a drawer"
        description="Press Escape during a drag: the drag stops and the drawer stays open. A card's menu opens dark, like the drawer."
      >
        <Board
          aria-label="Board in a drawer"
          columns={columns}
          getId={(task) => task.id}
          getLabel={(task) => task.title}
          renderCard={(task, { handle }) => (
            <div className="border-border bg-panel flex items-center gap-2 rounded-md border ps-3">
              <span className="text-body text-text min-w-0 flex-1 py-2">{task.title}</span>
              {handle}
            </div>
          )}
          onMove={(move) => setColumns((current) => applyMove(current, move))}
        />
      </Drawer>
    </>
  );
}
