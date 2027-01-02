'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';

import { FieldContext, type FieldContextValue } from './field-context';

/**
 * The elements a field's control can be. A field that holds none of them has
 * nothing to bind yet, such as a placeholder shown while options load.
 */
const FORM_CONTROL_SELECTOR =
  'input, select, textarea, button, [role="combobox"], [role="radiogroup"], [role="listbox"], [role="slider"], [role="spinbutton"], [contenteditable="true"]';

/** What a field records about the controls bound to it, for its development warnings. */
interface FieldRegistry {
  /** Bound controls currently mounted. */
  count: number;
  /** Those of them that take the field's id. */
  idCount: number;
  /** The "two controls claim one field" warning has been logged. */
  warnedMany: boolean;
  /** The "no control bound" warning has been logged. */
  warnedNone: boolean;
}

export interface FieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Visible label rendered above the control. */
  label?: ReactNode;
  /** Helper text shown below the control, above the error when both are set. */
  hint?: ReactNode;
  /** Error message shown below the control and the hint. Marks the control invalid. */
  error?: ReactNode;
  /**
   * Marks the field with a visual asterisk, and a control that binds to the
   * field with `aria-required` (does not enforce validity).
   */
  required?: boolean;
  /**
   * The id the control takes, for a caller who needs a particular one (an `id`
   * on `Field` itself goes to its wrapper `div`). The label, hint and error
   * ids are generated either way. A plain child given this same id as its own
   * still binds to the field.
   */
  controlId?: string;
  /**
   * The control is itself a group, such as a radio group, which a
   * `<label for>` cannot name. The label is rendered as a `<span>` and a
   * control that binds is named by it through `aria-labelledby`.
   */
  group?: boolean;
  /**
   * The control. A plain child that binds (a control of this package, or a
   * custom one calling `useFieldControl`) picks up the field's id, label,
   * messages and state by itself. A render prop receives `id`,
   * `aria-describedby` and `aria-invalid` to spread onto the control.
   */
  children:
    | ReactNode
    | ((props: {
        id: string;
        'aria-describedby': string | undefined;
        'aria-invalid': boolean | undefined;
      }) => ReactNode);
}

/**
 * Form-field wrapper: label + control + hint and error. Wires up the IDs so
 * screen readers connect the label and helper text to the control.
 *
 *   <Field label="Email" hint="We never share it">
 *     <Input type="email" placeholder="me@org.com" />
 *   </Field>
 *
 *   <Field label="Email" hint="We never share it">
 *     {(p) => <input type="email" {...p} />}
 *   </Field>
 */
export function Field({
  label,
  hint,
  error,
  required,
  controlId,
  group,
  className,
  children,
  ...props
}: FieldProps) {
  const reactId = useId();
  const baseId = `field-${reactId}`;
  const id = controlId ?? baseId;
  const hasLabel = Boolean(label);
  const labelId = hasLabel ? `${baseId}-label` : undefined;
  const hintId = hint ? `${baseId}-hint` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
  const invalid = Boolean(error);
  const explicit = typeof children === 'function';

  const rootRef = useRef<HTMLDivElement>(null);
  const registry = useRef<FieldRegistry>({
    count: 0,
    idCount: 0,
    warnedMany: false,
    warnedNone: false,
  });
  const register = useCallback((takesId: boolean) => {
    const state = registry.current;
    state.count += 1;
    if (takesId) state.idCount += 1;
    if (state.idCount > 1 && !state.warnedMany) {
      state.warnedMany = true;
      console.warn(
        '[Field] Two controls claim one field: both took its id, label and messages. Give the second control an `id` of its own, or wrap it in its own `Field`.',
      );
    }
    return () => {
      state.count -= 1;
      if (takesId) state.idCount -= 1;
    };
  }, []);
  const context = useMemo<FieldContextValue>(
    () => ({
      id,
      labelId,
      describedBy,
      invalid,
      required: Boolean(required),
      group: Boolean(group),
      explicit,
      register,
    }),
    [id, labelId, describedBy, invalid, required, group, explicit, register],
  );

  // Runs after the children's effects, so every control that binds has
  // registered by now. Runs after every render until it has warned, so a
  // control that mounts late, after a placeholder, is checked when it does.
  useEffect(() => {
    const state = registry.current;
    if (process.env.NODE_ENV === 'production' || state.warnedNone) return;
    if (!hasLabel || explicit || state.count > 0) return;
    if (!rootRef.current?.querySelector(FORM_CONTROL_SELECTOR)) return;
    state.warnedNone = true;
    console.warn(
      "[Field] No control bound to this field, so its label and messages reach no control. Use a control that binds, the render prop, or `useFieldControl` in a custom control, and check the control was not given an `id` of its own other than the field's `controlId`.",
    );
  });

  const labelClassName = 'text-text-muted text-caption font-medium';
  const labelContent = (
    <>
      {label}
      {required && <span className="text-err-text ms-1">*</span>}
    </>
  );

  return (
    <div ref={rootRef} className={cn('flex flex-col gap-[6px]', className)} {...props}>
      {label &&
        (group ? (
          <span id={labelId} className={labelClassName}>
            {labelContent}
          </span>
        ) : (
          <label htmlFor={id} id={labelId} className={labelClassName}>
            {labelContent}
          </label>
        ))}
      <FieldContext.Provider value={context}>
        {typeof children === 'function'
          ? children({
              id,
              'aria-describedby': describedBy,
              'aria-invalid': error ? true : undefined,
            })
          : children}
      </FieldContext.Provider>
      {hint && (
        <div id={hintId} className="text-text-dim text-caption">
          {hint}
        </div>
      )}
      {error && (
        <div id={errorId} className="text-err-text text-caption">
          {error}
        </div>
      )}
    </div>
  );
}

Field.displayName = 'Field';
