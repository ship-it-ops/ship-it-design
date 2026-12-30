'use client';

// The dialog behind "Move to…", the last item of every move menu: the item's exact place, typed.
// The quick way to a place far away, such as position 37 of a long column, which the menu's
// one-step moves would take dozens of steps to reach. The list and the board each render one,
// for the item whose menu chose it. Internal: not exported from the package.
import {
  Button,
  DialogContent,
  DialogRoot,
  DialogTitle,
  Field,
  Heading,
  NumberInput,
  Select,
} from '@ship-it-ui/ui';
import { forwardRef, useRef, useState, type FormEvent } from 'react';

import type { SortableLabels } from './labels';
import type { Place } from './move';

export interface MoveDialogProps {
  /** The item's label, for the title. */
  label: string;
  /** Where the item is now. */
  current: Place;
  /**
   * Board only: the columns the item may go to, at least one, its own first when its place there
   * can change. A list passes none.
   */
  columns?: readonly { id: string; title: string }[];
  /** How many places the item can take in a column. */
  placesIn: (column: string) => number;
  /** The `data-theme` of the handle's scope, or `undefined`. */
  theme: string | undefined;
  labels: SortableLabels;
  /** Makes the move to the place chosen, `index` counted from 0. */
  onSubmit: (to: Place) => void;
  /** Closes the dialog without a move: "Cancel", Escape or a click outside. */
  onCancel: () => void;
  /**
   * Called after every close, from a timer once the dialog is gone. The dialog has no trigger
   * for Radix to return focus to: prevent the default and focus the item's handle.
   */
  onCloseAutoFocus: (event: Event) => void;
}

/** Shows focus in forced colours, which remove the shadow ring these controls draw. */
const FOCUS_OUTLINE = 'focus-visible:outline-hidden';

/** The dialog of one item. The ref points at the dialog's panel. */
export const MoveDialog = forwardRef<HTMLDivElement, MoveDialogProps>(function MoveDialog(
  { label, current, columns, placesIn, theme, labels, onSubmit, onCancel, onCloseAutoFocus },
  ref,
) {
  const [chosen, setChosen] = useState({ column: current.column, position: current.index + 1 });
  const positionRef = useRef<HTMLInputElement>(null);
  // The columns can change while the dialog is open: when they do not hold the one chosen, or the
  // item's own at the start, the fields show the top of the first.
  const first = columns?.[0];
  const { column, position } =
    first && !columns.some((c) => c.id === chosen.column)
      ? { column: first.id, position: 1 }
      : chosen;
  // The range follows the column chosen.
  const max = placesIn(column);

  function changeColumn(next: string) {
    // Back to where the item is in its own column; the top of any other.
    setChosen({ column: next, position: next === current.column ? current.index + 1 : 1 });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The field keeps its value in 1 to `max`, but takes a decimal.
    onSubmit({ column, index: Math.round(position) - 1 });
  }

  return (
    <DialogRoot
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent
        ref={ref}
        width={360}
        // No description, on purpose: tells Radix the omission is meant.
        aria-describedby={undefined}
        data-theme={theme}
        // On a board, Radix's default puts focus on the first field, the column. In a list, the
        // first focusable element would be the position's "Decrement" button: start on the field.
        onOpenAutoFocus={
          columns
            ? undefined
            : (event) => {
                event.preventDefault();
                positionRef.current?.focus();
                positionRef.current?.select();
              }
        }
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle asChild>
          <Heading as="h2" className="text-title text-text mb-4 font-medium">
            {labels.dialogTitle(label)}
          </Heading>
        </DialogTitle>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          {columns && (
            <Field label={labels.column}>
              <Select
                className={FOCUS_OUTLINE}
                options={columns.map((c) => ({ value: c.id, label: c.title }))}
                value={column}
                onValueChange={changeColumn}
              />
            </Field>
          )}
          <Field label={labels.position} hint={labels.positionHint(max)}>
            <NumberInput
              ref={positionRef}
              min={1}
              max={max}
              value={position}
              onValueChange={(next) => setChosen({ column, position: next })}
            />
          </Field>
          <div className="mt-1 flex justify-end gap-2">
            <Button variant="secondary" className={FOCUS_OUTLINE} onClick={onCancel}>
              {labels.cancel}
            </Button>
            {/* `Button` is `type="button"` by default: without `submit`, neither it nor Enter
                in the field would submit. */}
            <Button type="submit" className={FOCUS_OUTLINE}>
              {labels.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </DialogRoot>
  );
});

MoveDialog.displayName = 'MoveDialog';
