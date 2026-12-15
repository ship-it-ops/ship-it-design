'use client';

import { SortableList } from '@ship-it-ui/boards';
import { useState } from 'react';

interface Step {
  id: string;
  title: string;
}

const steps: Step[] = [
  { id: 'plan', title: 'Write the plan' },
  { id: 'review', title: 'Review the plan' },
  { id: 'build', title: 'Build it' },
  { id: 'test', title: 'Test it' },
  { id: 'ship', title: 'Ship it' },
];

/** The items in the order of `ids`. */
function inOrder<T extends { id: string }>(items: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export default function Example() {
  // The parent keeps the order: the list shows what it is given and reports each move.
  const [order, setOrder] = useState(steps);
  return (
    <SortableList
      aria-label="Release steps"
      className="w-full max-w-[420px]"
      items={order}
      getId={(step) => step.id}
      getLabel={(step) => step.title}
      renderItem={(step) => <span className="text-body text-text">{step.title}</span>}
      onReorder={(ids) => setOrder((current) => inOrder(current, ids))}
    />
  );
}
