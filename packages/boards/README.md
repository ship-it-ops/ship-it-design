# @ship-it-ui/boards

`<SortableList>`, a list whose rows a person puts in order, and `<Board>`, columns of cards that move within a column and between columns. Each item has one handle: dragging it with a pointer or a finger moves the item, and a click on it opens a menu of the same moves, for a keyboard, a screen reader, and anyone who cannot drag. Both are controlled: they report each move and show the order they are given.

## How this fits in

An optional package of the [Ship-It Design System](../../docs/architecture.md), built on `@ship-it-ui/ui` and `@ship-it-ui/icons`. The dragging is done by dnd-kit inside the package; none of its types is part of the package's API.

## Install

```bash
pnpm add @ship-it-ui/boards
```

Its peers are `@ship-it-ui/ui`, `@ship-it-ui/icons`, `react` and `react-dom` 19. Install every `@ship-it-ui/*` package from the same release: each names, as a peer, the exact `@ship-it-ui/ui` version it was built with.

## Compile its classes

In the CSS file where your app sets Tailwind up, after the `ui` stylesheet:

```css
@import '@ship-it-ui/ui/styles/globals.css';
@import '@ship-it-ui/boards/tailwind.css';
```

It must be a CSS `@import` in the file where Tailwind is set up, after the `ui` stylesheet. Importing the file from JavaScript compiles nothing, and the list and the board then render unstyled without an error.

## Quick start

```tsx
'use client';

import { SortableList } from '@ship-it-ui/boards';
import { useState } from 'react';

const STEPS = [
  { id: 'draft', title: 'Draft the notes' },
  { id: 'check', title: 'Run the checks' },
  { id: 'tag', title: 'Tag the release' },
];

export function ReleaseSteps() {
  const [steps, setSteps] = useState(STEPS);
  return (
    <SortableList
      aria-label="Release steps"
      items={steps}
      getId={(step) => step.id}
      getLabel={(step) => step.title}
      renderItem={(step) => step.title}
      onReorder={(ids) =>
        setSteps((current) => ids.flatMap((id) => current.filter((step) => step.id === id)))
      }
    />
  );
}
```

The list is controlled: it shows the order it is given, and reports each completed move once, through `onReorder(ids, move)`, with the whole new order and `{ id, from, to, afterId, beforeId }`. Apply the move at once, and put the old order back if saving fails; the list then tells a screen reader the item was put back. Return `false` from `onReorder` to refuse a move; the list says the item was not moved. Ids must be unique and stable.

`Board` works the same way with columns and `onMove`; see its docs page.

## Moving without dragging

Each item's handle is a button named "Move {label}". Dragging it with a pointer or a finger moves the item. A click on it, or Enter, Space or ArrowDown, opens a menu: "Move up", "Move down", "Move to top" and "Move to bottom"; on a board also "Move to the top of" each other column that takes cards; and "Move to…", a dialog where the exact position (and, on a board, the column) is typed.

There is no keyboard dragging mode. WCAG 2.5.7 asks for a way to move things without dragging, and a menu with ordinary menu behaviour serves keyboard users, screen-reader users and anyone who cannot drag.

A move is announced once the data shows it ("Moved B to position 3 of 5."), and the component also says when an item was not moved or was put back.

## Docs

For every prop and live examples:

- [SortableList](https://ship-it-ops.github.io/ship-it-design/patterns/sortable-list/)
- [Board](https://ship-it-ops.github.io/ship-it-design/patterns/board/)
