// The words the sortable list and the board show and say. Every default can be replaced through
// the component's `labels` prop, for another language or another wording.

/** Where an item is, for a sentence: its name, and its position counted from 1. */
export interface ItemPosition {
  /** The item's name, as `getLabel` gives it. */
  label: string;
  /** Its position in the list, counted from 1. */
  position: number;
  /** How many items the list holds. */
  total: number;
}

/** Where a card is on a board, for a sentence: its name, its column, and its place there. */
export interface CardPosition extends ItemPosition {
  /** The title of the column the card is in; `position` and `total` count that column's cards. */
  column: string;
}

/** The words of a `SortableList` and a `Board`. */
export interface SortableLabels {
  /** The name of a row's handle, which opens its menu: "Move {label}". */
  handle: (label: string) => string;
  /** The menu item that moves the row up one place. */
  moveUp: string;
  /** The menu item that moves the row down one place. */
  moveDown: string;
  /** The menu item that moves the row to the top of the list. */
  moveToTop: string;
  /** The menu item that moves the row to the bottom of the list. */
  moveToBottom: string;
  /** Announced once the data shows the item at its new place. */
  moved: (where: ItemPosition) => string;
  /** Announced when a move is refused, changed by other data, or not answered in time. */
  notMoved: (where: ItemPosition) => string;
  /** Announced when a later change returns a moved item to where it came from. */
  putBack: (where: ItemPosition) => string;
  /** On a board: the label of the menu's group of other columns, "Move to the top of". */
  columnGroup: string;
  /** On a board: the name of the menu item that moves a card to the top of another column. */
  moveToTopOf: (column: string) => string;
  /** On a board: announced once the data shows the card at its new place. */
  movedTo: (where: CardPosition) => string;
  /** On a board: announced when a move is refused, changed by other data, or not answered in time. */
  notMovedIn: (where: CardPosition) => string;
  /** On a board: announced when a later change returns a moved card to where it came from. */
  putBackIn: (where: CardPosition) => string;
  /** The menu's last item, which opens a dialog where the item's exact place is typed. */
  moveTo: string;
  /** The title of that dialog: "Move {label}". */
  dialogTitle: (label: string) => string;
  /** On a board: the label of the dialog's column field. */
  column: string;
  /** The label of the dialog's position field, counted from 1. */
  position: string;
  /** The hint under the position field, given the last position: "1 to {max}". */
  positionHint: (max: number) => string;
  /** The dialog's button that makes the move. */
  submit: string;
  /** The dialog's button that closes it without a move. */
  cancel: string;
}

/** The defaults, with each label the caller gave in place of its default. */
export function withDefaultLabels<Labels extends object>(
  defaults: Labels,
  overrides: Partial<Labels> | undefined,
): Labels {
  const given = Object.entries(overrides ?? {}).filter(([, value]) => value !== undefined);
  return { ...defaults, ...Object.fromEntries(given) };
}

export const defaultSortableLabels: SortableLabels = {
  handle: (label) => `Move ${label}`,
  moveUp: 'Move up',
  moveDown: 'Move down',
  moveToTop: 'Move to top',
  moveToBottom: 'Move to bottom',
  moved: ({ label, position, total }) => `Moved ${label} to position ${position} of ${total}.`,
  notMoved: ({ label, position, total }) =>
    `${label} was not moved. It is at position ${position} of ${total}.`,
  putBack: ({ label, position, total }) =>
    `${label} was put back at position ${position} of ${total}.`,
  columnGroup: 'Move to the top of',
  moveToTopOf: (column) => `Move to the top of ${column}`,
  movedTo: ({ label, column, position, total }) =>
    `Moved ${label} to ${column}, position ${position} of ${total}.`,
  notMovedIn: ({ label, column, position, total }) =>
    `${label} was not moved. It is in ${column}, position ${position} of ${total}.`,
  putBackIn: ({ label, column, position, total }) =>
    `${label} was put back in ${column}, position ${position} of ${total}.`,
  moveTo: 'Move to…',
  dialogTitle: (label) => `Move ${label}`,
  column: 'Column',
  position: 'Position',
  positionHint: (max) => `1 to ${max}`,
  submit: 'Move',
  cancel: 'Cancel',
};
