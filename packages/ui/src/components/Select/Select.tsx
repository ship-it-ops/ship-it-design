'use client';

import * as RadixSelect from '@radix-ui/react-select';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { caretDown as caretDownGlyph, caretUp as caretUpGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, type AriaAttributes, type ReactNode } from 'react';

import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { FIELD_SIZE_CLASSES, type FieldSize } from '../../utils/field-size';
import { useDirection } from '../DirectionProvider';
import { useFieldControl } from '../Field';

/* ───── Atomic Radix wrappers (advanced API) ───── */

/**
 * Radix's select root, with Radix's props. It reads in the direction of the
 * `DirectionProvider` around it, else of `dir` on `<html>`; its own `dir` wins.
 */
export function SelectRoot({ dir, ...props }: RadixSelect.SelectProps) {
  const direction = useDirection(dir);
  return <RadixSelect.Root {...props} dir={direction} />;
}

SelectRoot.displayName = 'SelectRoot';

export const SelectValue = RadixSelect.Value;
export const SelectGroup = RadixSelect.Group;

/**
 * The select's focusable element. As a plain child of a `Field`, directly or
 * inside a `SelectRoot`, it binds to the field: it takes the field's id, so the
 * label names it, is described by the hint and error, and is marked invalid
 * and required from the field. Its own `id` and ARIA props win. It shows the
 * error colour whenever it is `aria-invalid`, open or closed.
 */
export const SelectTrigger = forwardRef<
  HTMLButtonElement,
  RadixSelect.SelectTriggerProps & { size?: FieldSize }
>(function SelectTrigger(
  {
    size = 'md',
    className,
    children,
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  // Radix writes `aria-required` from the root's `required`; `controlProps`
  // holds no undefined value, so spreading it leaves that attribute alone.
  const { controlProps, invalid } = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  });
  return (
    <RadixSelect.Trigger
      ref={ref}
      className={cn(
        'text-text bg-panel inline-flex items-center justify-between gap-2 rounded-[var(--field-radius)] border font-sans',
        // The open state sets its own border colour, so an invalid trigger keeps the error colour there too.
        invalid
          ? 'border-err focus-visible:ring-err/30 data-[state=open]:border-err'
          : 'border-border focus-visible:ring-focus-ring data-[state=open]:border-focus-ring',
        'outline-none focus-visible:ring-[3px]',
        'data-[disabled]:bg-panel-2 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        'transition-[border-color,box-shadow] duration-(--duration-micro)',
        FIELD_SIZE_CLASSES[size],
        className,
      )}
      {...props}
      {...controlProps}
    >
      {children}
      <RadixSelect.Icon className="text-text-dim inline-flex shrink-0">
        <Glyph icon={caretDownGlyph} size={12} />
      </RadixSelect.Icon>
    </RadixSelect.Trigger>
  );
});

SelectTrigger.displayName = 'SelectTrigger';

// Radix hides the viewport's scrollbar and renders each button only while the
// list can scroll that way, so an arrow is the sign that there are more options.
const scrollButtonClasses =
  'text-text-dim flex h-[20px] cursor-default items-center justify-center';

export const SelectContent = forwardRef<HTMLDivElement, RadixSelect.SelectContentProps>(
  function SelectContent(
    { className, children, position = 'popper', sideOffset = 6, ...props },
    ref,
  ) {
    return (
      <RadixSelect.Portal>
        <RadixSelect.Content
          ref={ref}
          position={position}
          sideOffset={sideOffset}
          className={cn(
            'bg-panel border-border z-popover min-w-[var(--radix-select-trigger-width)] rounded-md border p-1 shadow',
            'max-h-(--radix-select-content-available-height)',
            'data-[state=open]:animate-[ship-pop-in_140ms_var(--easing-out)]',
            className,
          )}
          {...props}
        >
          <RadixSelect.ScrollUpButton className={scrollButtonClasses}>
            <Glyph icon={caretUpGlyph} size={12} />
          </RadixSelect.ScrollUpButton>
          <RadixSelect.Viewport>{children}</RadixSelect.Viewport>
          <RadixSelect.ScrollDownButton className={scrollButtonClasses}>
            <Glyph icon={caretDownGlyph} size={12} />
          </RadixSelect.ScrollDownButton>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    );
  },
);

SelectContent.displayName = 'SelectContent';

export const SelectItem = forwardRef<HTMLDivElement, RadixSelect.SelectItemProps>(
  function SelectItem({ className, children, ...props }, ref) {
    return (
      <RadixSelect.Item
        ref={ref}
        className={cn(
          'text-body relative flex min-h-[var(--tap-min)] cursor-pointer items-center rounded-sm px-2 py-[6px] outline-none',
          // The background alone is too faint to see, so a ring in the focus
          // colour, drawn inside the item, marks the highlighted item too.
          'data-[highlighted]:bg-accent-dim data-[highlighted]:text-accent-text',
          'data-[highlighted]:ring-focus-ring data-[highlighted]:ring-2 data-[highlighted]:ring-inset',
          // Forced colours drop the background and the ring above; there
          // `outline-hidden` draws an outline the browser repaints visibly, kept
          // inside the item by the offset.
          'data-[highlighted]:outline-hidden data-[highlighted]:-outline-offset-2',
          'data-[state=checked]:font-medium',
          'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
          className,
        )}
        {...props}
      >
        <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
      </RadixSelect.Item>
    );
  },
);

SelectItem.displayName = 'SelectItem';

/** The heading of a `SelectGroup`, which it names. Render it inside one. */
export const SelectLabel = forwardRef<HTMLDivElement, RadixSelect.SelectLabelProps>(
  function SelectLabel({ className, ...props }, ref) {
    return (
      <RadixSelect.Label
        ref={ref}
        className={cn('text-text-dim text-caption px-2 py-[6px]', className)}
        {...props}
      />
    );
  },
);

SelectLabel.displayName = 'SelectLabel';

/** A line between items or groups in a `SelectContent`. */
export const SelectSeparator = forwardRef<HTMLDivElement, RadixSelect.SelectSeparatorProps>(
  function SelectSeparator({ className, ...props }, ref) {
    return (
      <RadixSelect.Separator
        ref={ref}
        className={cn('bg-border -mx-1 my-1 h-px', className)}
        {...props}
      />
    );
  },
);

SelectSeparator.displayName = 'SelectSeparator';

/* ───── Convenience wrapper ───── */

export type SelectOption =
  | string
  | {
      value: string;
      label: ReactNode;
      /** Shows the option dimmed; it cannot be chosen. */
      disabled?: boolean;
    };

/** Options shown together under a heading. */
export interface SelectOptionGroup {
  /** The heading, which names the group. */
  label: ReactNode;
  /** The options under the heading. */
  options: SelectOption[];
}

export interface SelectProps extends Omit<RadixSelect.SelectProps, 'children'> {
  /**
   * The choices, in order. Each entry is an option, a string or a
   * `{value, label, disabled?}` object, or a `{label, options}` group, which
   * shows its options under a heading. One option, in a group or not, may have
   * the value `''`, such as an "All" choice that clears a filter: it is a
   * normal choice, shown in the trigger when the value is `''`, and reported
   * to `onValueChange` and submitted with a form as `''`.
   */
  options: Array<SelectOption | SelectOptionGroup>;
  /** Placeholder shown when nothing is selected. */
  placeholder?: string;
  /** Trigger size. */
  size?: FieldSize;
  /** Optional className for the trigger. */
  className?: string;
  /** ID for the trigger button, so a `<label htmlFor>` (such as `Field`'s) names it. */
  id?: string;
  /** Accessible label forwarded to the trigger button. */
  'aria-label'?: string;
  /** ID of an element labelling the trigger. */
  'aria-labelledby'?: string;
  /** IDs of the elements describing the trigger, such as a `Field`'s hint or error. */
  'aria-describedby'?: string;
  /**
   * Marks the trigger's value as invalid, as a `Field` with an error does, and
   * draws its border in the error colour.
   */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
}

/**
 * Radix reads `''` on its root as "nothing selected": it shows the
 * placeholder, so a Radix item with `value=""` never shows its label in the
 * trigger. The option whose value is `''` gets this value inside the
 * component instead; it is translated back before it reaches `onValueChange`
 * or `FormData`. One case remains, and Radix cannot be stopped from it: inside
 * a `<form>`, when the user chooses that option, Radix's own hidden native
 * select fires a bubbling `change` event whose `target.value` is this value,
 * so a form-level listener reading `event.target.value` sees it. A value the
 * caller sets fires no bubbling `change`.
 */
const EMPTY_OPTION_VALUE = '__ship-it-select-empty__';

function optionValue(opt: SelectOption): string {
  return typeof opt === 'string' ? opt : opt.value;
}

function isOptionGroup(entry: SelectOption | SelectOptionGroup): entry is SelectOptionGroup {
  return typeof entry === 'object' && 'options' in entry;
}

function renderOption(opt: SelectOption) {
  const value = optionValue(opt);
  const { label, disabled } = typeof opt === 'string' ? { label: opt, disabled: undefined } : opt;
  return (
    <SelectItem key={value} value={value === '' ? EMPTY_OPTION_VALUE : value} disabled={disabled}>
      {label}
    </SelectItem>
  );
}

/**
 * One-line Select, with disabled options and groups through `options`. For
 * other composition, such as separators, use the lower-level
 * `SelectRoot/Trigger/Content/Item/Separator` exports directly. Those pass values to
 * Radix as they are, so choosing a `SelectItem` with `value=""` shows the
 * placeholder, not its label: use this component for a choice whose value is
 * `''`.
 *
 * As a plain child of a `Field`, its trigger binds to the field:
 * `<Field label="Status" error="Choose one"><Select options={…} /></Field>`.
 */
export function Select({
  options,
  placeholder = 'Select…',
  size,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  disabled,
  form,
  ...rootProps
}: SelectProps) {
  const direction = useDirection(rootProps.dir);

  // The real value, so that an uncontrolled Select with an empty-valued option
  // knows what to show and submit. Called on every render to keep the hook
  // order, but it drives Radix only when there is such an option.
  const [value, setValue] = useControllableState<string>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  // A Select whose options gain or lose the empty-valued option while mounted
  // switches between the two ways of driving Radix below: Radix goes from
  // uncontrolled to controlled (or back). If the caller does not control the
  // value, the Select may show a different choice after the switch, because
  // each way keeps its own: Radix's state without the option, this
  // component's with it.
  const hasEmptyOption = options
    .flatMap((entry) => (isOptionGroup(entry) ? entry.options : entry))
    .some((opt) => optionValue(opt) === '');

  const radixValueProps: Pick<
    RadixSelect.SelectProps,
    'value' | 'defaultValue' | 'onValueChange' | 'name'
  > = hasEmptyOption
    ? {
        // Controlled and translated. `''` is Radix's "nothing selected", which
        // shows the placeholder. `name` stays off Radix: its hidden native
        // select would submit the stand-in, so the hidden input below submits
        // the real value instead. A form reset sets Radix back to the value it
        // mounted with, `''` or the stand-in, and both arrive here as `''`: a
        // Select that mounted with nothing chosen shows the empty-valued
        // option after a reset, since `''` is all `onValueChange` can report.
        value: value === undefined ? '' : value === '' ? EMPTY_OPTION_VALUE : value,
        onValueChange: (next) => setValue(next === EMPTY_OPTION_VALUE ? '' : next),
      }
    : {
        // Driven as Radix would be without this wrapper, so a Select the
        // caller does not control stays uncontrolled in Radix (an unset value
        // turned into `''` would control it). A form reset sets Radix back to
        // the value it mounted with and reports it, `undefined` when nothing
        // was chosen; that is reported as `''`, which Radix also reads as
        // "nothing chosen": it shows the placeholder, its native select adds a
        // blank option and submits `''`, and `required` blocks the form.
        value: valueProp,
        defaultValue,
        onValueChange: onValueChange && ((next: string | undefined) => onValueChange(next ?? '')),
        name,
      };

  return (
    <>
      <RadixSelect.Root
        {...rootProps}
        {...radixValueProps}
        disabled={disabled}
        form={form}
        dir={direction}
      >
        <SelectTrigger
          size={size}
          className={cn('min-w-0', className)}
          id={id}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
        >
          {/* Radix's value drops `className`, so a wrapper keeps it on one line. */}
          <span className="min-w-0 flex-1 truncate text-start">
            <SelectValue placeholder={placeholder} />
          </span>
        </SelectTrigger>
        <SelectContent>
          {options.map((entry, index) =>
            isOptionGroup(entry) ? (
              // The prefix keeps the index apart from an option whose value is a number.
              <SelectGroup key={`group-${index}`}>
                <SelectLabel>{entry.label}</SelectLabel>
                {entry.options.map(renderOption)}
              </SelectGroup>
            ) : (
              renderOption(entry)
            ),
          )}
        </SelectContent>
      </RadixSelect.Root>
      {hasEmptyOption && name !== undefined && (
        // Submits the real value, `''` for the empty-valued option, under the
        // Select's name. A disabled field submits nothing, as Radix's own
        // does. `required` cannot apply to a hidden input; Radix's own native
        // select, which has no name, carries it, and blocks the form until an
        // option, the empty-valued one included, is chosen.
        <input type="hidden" name={name} value={value ?? ''} disabled={disabled} form={form} />
      )}
    </>
  );
}

Select.displayName = 'Select';
