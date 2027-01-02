# @ship-it-ui/boards

## 0.0.3

### Patch Changes

- 23d91f4: Nothing changes for apps: a test now keeps the package's classes following the reading direction.
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
  - @ship-it-ui/ui@0.0.24

## 0.0.2

### Patch Changes

- fe52b16: `Board` takes `canMove(item, toColumn)`, which refuses moves card by card. A column it refuses is closed to that card: a drag passes over it, and the card's menu and its "Move to…" dialog leave it out. A move it refuses only as it is made, since the answer changed, is announced as not moved. For the column the card is in, `false` keeps the card at its place there; it can still leave.

  `BoardColumn` takes `reorderable`. With `reorderable: false`, the column's cards keep their order, by dragging and from the menu, and nothing moves aside while one is dragged over the others. They can still leave the column, and a card from another column enters where it is dropped.

  A board that uses neither works as before.

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.
- fe52b16: The components import the icons they draw one by one, from `@ship-it-ui/icons/glyphs`, where they used to look each one up by name among all the icons. They look the same as before.

  `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail` and `ComparisonTable` can draw an icon that the app names, so they still look that one up, which needs all the icons.

- fe52b16: Behaviour change: a visually hidden label inside a scroll box no longer makes the page around the box scroll sideways. This covers the thumbnail strip of `Carousel`, the code area of `CodeBlock`, the panel of `MoreFilters`, a table in `Markdown`, and `Board`.

  These boxes are now positioned (`relative`). An absolutely positioned element of yours inside one, with no positioned parent of its own, is now placed from the box and scrolls with it.

  In a scroll box of your own, make a hidden label a `VisuallyHidden`, and give the box the class `relative`.

- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
  - @ship-it-ui/ui@0.0.23
  - @ship-it-ui/icons@0.0.17

## 0.0.1

### Patch Changes

- a9b2787: Initial release of `@ship-it-ui/boards`, an optional package for boards and sortable lists. Its components are described in the entries that follow.
- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: Add `Board`, a board of columns whose cards a person moves by dragging a card's handle, or from the handle's menu with a keyboard or a screen reader: within a column, to another column, or into an empty one. A column with `acceptsDrop: false` refuses cards from other columns, while its own cards can still leave it. The board is controlled: each move is reported once through `onMove` with both columns, the new index and the card's new neighbours, and may be refused by returning `false`. After a drop the board keeps the card where it was dropped while the caller saves, and announces each move once the data shows it, or that it was not moved or was put back; `onAnnounce` lets a page show the same sentence. `header`, `lead`, `footer` and `empty` fill each column, `columnHeadingAs` sets the level of its heading, and `readOnly` shows the cards without handles. On entering another column, a card held over the lower half of the first card it meets, judged from the dragged card's middle, goes after that card, and over the upper half before it; the card always lands where it is shown. A drop is judged from where the pointer is, and during a drag neither the board nor anything around it scrolls further than it could when the drag began; the board does not scroll up and down. "Was put back", and the return of focus to a card's handle, follow the same rules as in `SortableList`. Below the medium breakpoint a column is 85% of the board's width, so the first column is in view in a narrow board beside a sidebar. It also exports the `BoardCardState` type, `renderCard`'s second argument, and `CardPosition`, which the board's label functions take.
- a9b2787: Add `SortableList`, a list whose rows a person can put in order by dragging a row's handle, or from the handle's menu ("Move up", "Move down", "Move to top", "Move to bottom") with a keyboard or a screen reader. The list is controlled: `onReorder(ids, move)` reports each move with the new order and the item's new neighbours, and may return `false` to refuse it. After a drop the list keeps the row where it was dropped while the caller saves, and announces whether each move was made, not made or put back; `onAnnounce` lets a page show the same sentence. `readOnly`, `empty`, `itemClassName` and `labels` cover a list that cannot be reordered now, no items, row styling and other wording. A drop is judged from where the pointer is, so a page or a container that scrolls during the drag does not cancel it, and during a drag nothing around the list scrolls further than it could when the drag began. "Was put back" is said only when a row is back between the rows it left and no other row has moved beside it since. When a row is put back, or announced as not moved, after a change of the data, a refusal or 10 seconds without an answer, focus returns to its handle if the handle had it and the person has not moved focus elsewhere.
- a9b2787: `SortableList` and `Board`: "Move to…", the last item of an item's move menu, opens a dialog where its exact place is typed: a position, and on a board a column. "Move" reports the move once, as the menu does, through `onReorder` or `onMove`; "Cancel" and Escape report nothing, and focus returns to the item's handle. Its words can be replaced through `labels` (`moveTo`, `dialogTitle`, `column`, `position`, `positionHint`, `submit`, `cancel`).
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
  - @ship-it-ui/ui@0.0.22
  - @ship-it-ui/icons@0.0.16
