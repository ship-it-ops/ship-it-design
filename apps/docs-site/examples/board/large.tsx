'use client';

import { Board, type BoardColumn, type BoardMove } from '@ship-it-ui/boards';
import { Field, Input } from '@ship-it-ui/ui';
import { useCallback, useState, type ReactNode } from 'react';

interface Item {
  id: string;
  title: string;
}

const TITLES = ['Backlog', 'Ready', 'In progress', 'Review', 'Testing', 'Done'];
const CARDS_PER_COLUMN = 200;

// Built once, when the module loads: 6 columns of 200 cards.
const initial: BoardColumn<Item>[] = TITLES.map((title, column) => ({
  id: `column-${column + 1}`,
  title,
  items: Array.from({ length: CARDS_PER_COLUMN }, (_, index) => ({
    id: `card-${column + 1}-${index + 1}`,
    title: `${title} ${index + 1}`,
  })),
}));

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

// Defined outside the component, so every render gives the board the same functions.
function getId(item: Item) {
  return item.id;
}

function getLabel(item: Item) {
  return item.title;
}

/** A light card, title and handle only, so the check measures the board and not the cards. */
function renderCard(item: Item, { handle }: { handle: ReactNode; dragging: boolean }) {
  return (
    <div className="border-border bg-panel flex items-center gap-2 rounded-md border ps-3">
      <span className="text-body text-text min-w-0 flex-1 truncate">{item.title}</span>
      {handle}
    </div>
  );
}

/** Uncontrolled and in its own component: typing renders the field, never the board. */
function TypingField() {
  return (
    <Field label="Type here while the board is on the page">
      <Input placeholder="Typing should not lag" />
    </Field>
  );
}

function LargeBoard() {
  const [columns, setColumns] = useState(initial);
  const onMove = useCallback(
    (move: BoardMove) => setColumns((current) => applyMove(current, move)),
    [],
  );
  return (
    <div className="max-h-[480px] overflow-y-auto">
      <Board
        aria-label="Large board"
        columns={columns}
        getId={getId}
        getLabel={getLabel}
        renderCard={renderCard}
        onMove={onMove}
      />
    </div>
  );
}

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <TypingField />
      <LargeBoard />
    </div>
  );
}
