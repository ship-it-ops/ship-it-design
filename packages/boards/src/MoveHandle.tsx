'use client';

// One element that is both a drag handle and a menu button. The handle is a plain button that
// takes dnd-kit's pointer listeners, so a press on it can start a drag; a click on it (which is
// also what Enter and Space give) or ArrowDown opens its menu. The menu is the way to move a row
// for a keyboard, a screen reader, and anyone who cannot drag. No menu exists until one is open:
// one per row would cost time on every keystroke on a page with a long list.
import type { DraggableSyntheticListeners } from '@dnd-kit/core';
import { IconGlyph } from '@ship-it-ui/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  MenuItem,
  MenuSeparator,
} from '@ship-it-ui/ui';
import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

import type { SortableLabels } from './labels';

/**
 * Marks the highlighted menu item. Its background alone is too faint to see: a ring in the focus
 * colour shows it, and a transparent outline, which forced colours draw in place of the ring and
 * the background they remove. Both are drawn inside the item, so the menu does not clip them.
 */
export const MENU_ITEM_FOCUS =
  'data-[highlighted]:ring-2 data-[highlighted]:ring-inset data-[highlighted]:ring-focus-ring data-[highlighted]:outline-hidden data-[highlighted]:-outline-offset-2';

/** The moves the menu offers. */
export type MenuMove = 'up' | 'down' | 'top' | 'bottom';

/** Keys that open the menu from the handle. Enter and Space do it through the button's click. */
const OPENING_KEYS = new Set(['Enter', ' ', 'ArrowDown']);

export interface MoveHandleProps {
  /** The item's id. */
  id: string;
  /** The item's name, read aloud in the handle's name. */
  label: string;
  labels: SortableLabels;
  /** Whether this handle's menu is open. */
  open: boolean;
  /** The moves that can apply to the item now. */
  enabled: Readonly<Record<MenuMove, boolean>>;
  /** Opens this handle's menu. */
  onOpen: (id: string) => void;
  /** Closes the menu. */
  onClose: () => void;
  /** Makes a move chosen from the menu. */
  onMove: (id: string, move: MenuMove) => void;
  /**
   * On a board: the other columns the item can move to the top of, in order. With at least one,
   * the menu shows them after its four moves, as "Move to the top of" each column.
   */
  columnTargets?: readonly { id: string; title: string }[];
  /** On a board: moves the item to the top of the column with this id. */
  onMoveToColumn?: (column: string) => void;
  /**
   * Opens the dialog where the item's exact place is typed, with the `data-theme` of the scope
   * the handle is in (the dialog is rendered at the end of the body, as the menu is). With it,
   * the menu ends with "Move to…".
   */
  onMoveTo?: (theme: string | undefined) => void;
  /** Focuses the item's handle, wherever its row now is. */
  focusHandle: (id: string) => void;
  /** Keeps the list's map of handles: called with the button, and with `null` when it goes. */
  registerHandle: (id: string, node: HTMLButtonElement | null) => void;
  /** dnd-kit's pointer listeners for the drag handle. */
  listeners: DraggableSyntheticListeners;
  /** dnd-kit's ref for the element that starts a drag. */
  setActivatorNodeRef: (node: HTMLElement | null) => void;
}

/** The handle and, while it is open, its menu. The ref points at the wrapper around them. */
export const MoveHandle = forwardRef<HTMLDivElement, MoveHandleProps>(function MoveHandle(
  {
    id,
    label,
    labels,
    open,
    enabled,
    onOpen,
    onClose,
    onMove,
    columnTargets,
    onMoveToColumn,
    onMoveTo,
    focusHandle,
    registerHandle,
    listeners,
    setActivatorNodeRef,
  },
  ref,
) {
  const handleId = useId();
  const menuId = useId();
  const groupLabelId = useId();
  const [theme, setTheme] = useState<string | undefined>(undefined);
  // Whether the last press on the handle was a key, so the menu can put focus on its first item.
  const openedByKey = useRef(false);
  // Whether the menu closed to open the "Move to…" dialog, which then holds focus.
  const openingDialog = useRef(false);

  const setButton = useCallback(
    (node: HTMLButtonElement | null) => {
      setActivatorNodeRef(node);
      registerHandle(id, node);
    },
    [id, registerHandle, setActivatorNodeRef],
  );

  function openMenu(button: HTMLButtonElement) {
    // The menu is rendered at the end of the body: give it the theme of the scope the handle is
    // in, or a menu opened inside a dark region would take the page's theme.
    setTheme(button.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined);
    onOpen(id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (OPENING_KEYS.has(event.key)) openedByKey.current = true;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openMenu(event.currentTarget);
    }
  }

  function onMenuFocus(event: FocusEvent<HTMLDivElement>) {
    // Radix focuses the menu itself as it opens. Opened from a key, move on to the first item a
    // person can choose.
    if (!openedByKey.current || event.target !== event.currentTarget) return;
    openedByKey.current = false;
    event.currentTarget
      .querySelector<HTMLElement>('[role="menuitem"]:not([data-disabled])')
      ?.focus();
  }

  const items: { move: MenuMove; text: string }[] = [
    { move: 'up', text: labels.moveUp },
    { move: 'down', text: labels.moveDown },
    { move: 'top', text: labels.moveToTop },
    { move: 'bottom', text: labels.moveToBottom },
  ];

  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        id={handleId}
        ref={setButton}
        aria-label={labels.handle(label)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className="text-text-muted hover:text-text focus-visible:ring-focus-ring inline-flex size-[var(--control-h-md)] shrink-0 cursor-grab touch-none items-center justify-center rounded-xs outline-none focus-visible:ring-[3px] focus-visible:outline-hidden active:cursor-grabbing"
        {...listeners}
        onPointerDownCapture={() => {
          openedByKey.current = false;
        }}
        onClick={(event) => openMenu(event.currentTarget)}
        onKeyDown={onKeyDown}
      >
        <IconGlyph name="grip" size={14} />
      </button>
      {open && (
        <DropdownMenu
          open
          onOpenChange={(next) => {
            if (!next) onClose();
          }}
        >
          {/* Places the menu against the handle. The button itself is never the Radix trigger,
              so a press on it can start a drag. */}
          <DropdownMenuTrigger asChild>
            <span aria-hidden className="pointer-events-none absolute inset-0" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            id={menuId}
            aria-labelledby={handleId}
            data-theme={theme}
            onCloseAutoFocus={(event) => {
              // Radix would focus its trigger, the hidden span.
              event.preventDefault();
              // Radix calls this from a timer, once the "Move to…" dialog is already open: focusing
              // the handle behind it would fight the dialog's focus trap.
              if (openingDialog.current) {
                openingDialog.current = false;
                return;
              }
              focusHandle(id);
            }}
            onFocus={onMenuFocus}
          >
            {items.map(({ move, text }) => (
              <MenuItem
                key={move}
                className={MENU_ITEM_FOCUS}
                disabled={!enabled[move]}
                onSelect={() => {
                  // Close first: while the menu is open, Radix hides the rest of the page from
                  // screen readers, and the move's announcement with it.
                  onClose();
                  onMove(id, move);
                }}
              >
                {text}
              </MenuItem>
            ))}
            {columnTargets && columnTargets.length > 0 && (
              <>
                <MenuSeparator />
                <DropdownMenuGroup aria-labelledby={groupLabelId}>
                  <DropdownMenuLabel
                    id={groupLabelId}
                    className="text-text-dim text-caption px-[10px] py-[4px] font-medium"
                  >
                    {labels.columnGroup}
                  </DropdownMenuLabel>
                  {columnTargets.map((column) => (
                    <MenuItem
                      key={column.id}
                      className={MENU_ITEM_FOCUS}
                      // Each item says what it does: screen readers do not reliably read a
                      // group's label when moving between its items.
                      aria-label={labels.moveToTopOf(column.title)}
                      onSelect={() => {
                        // Close first, as the four moves do: on a board the moved card mounts
                        // again in its new column, and must not mount with its menu open.
                        onClose();
                        onMoveToColumn?.(column.id);
                      }}
                    >
                      {column.title}
                    </MenuItem>
                  ))}
                </DropdownMenuGroup>
              </>
            )}
            {onMoveTo && (
              <>
                <MenuSeparator />
                <MenuItem
                  className={MENU_ITEM_FOCUS}
                  onSelect={() => {
                    // Close first, as every move does; the dialog then opens in the same render.
                    onClose();
                    openingDialog.current = true;
                    onMoveTo(theme);
                  }}
                >
                  {labels.moveTo}
                </MenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
});

MoveHandle.displayName = 'MoveHandle';
