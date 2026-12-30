'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type AriaAttributes,
  type ReactNode,
} from 'react';

export interface FieldContextValue {
  /** The control's id: the field's `controlId`, else `field-` plus `useId`. */
  id: string;
  /** The label element's id, or `undefined` when the field has no label. */
  labelId: string | undefined;
  /** The ids of the hint and the error, joined by a space, or `undefined`. */
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  /** The field's control is itself a group, named by `aria-labelledby`. */
  group: boolean;
  /** The field's child is a render prop, so the caller chose the control. */
  explicit: boolean;
  /**
   * Registers a bound control with the field, for its development warnings.
   * `takesId` is whether the control takes the field's id, which only one can.
   * Returns the function that unregisters it. Called from an effect, for as
   * long as the control is mounted.
   */
  register: (takesId: boolean) => () => void;
}

/** `null` outside a `Field`, and inside a `FieldBoundary`. */
export const FieldContext = createContext<FieldContextValue | null>(null);

/**
 * Stops a field's context: a control rendered inside it does not bind to the
 * field around it. For a composite control that renders another control
 * inside itself, so only the outer one claims the field. Internal to this
 * package: import it from this file by path.
 */
export function FieldBoundary({ children }: { children?: ReactNode }) {
  return <FieldContext.Provider value={null}>{children}</FieldContext.Provider>;
}

FieldBoundary.displayName = 'FieldBoundary';

/**
 * How the control is named.
 *
 * - `'input'` is named by the field's `<label for>`. A select-like trigger
 *   with `role="combobox"` binds as `'input'`.
 * - `'button'` is for a button that shows its own value and is not otherwise
 *   a form control, such as a date picker's trigger. The field gives its
 *   `aria-labelledby` the label's id alone, so it is named by the label alone
 *   unless it appends the id of the element that shows its value, as
 *   `DatePicker` does. It is never given `aria-required`, which a button does
 *   not allow.
 * - `'group'` is for a group whose role allows `aria-required`, such as a
 *   `radiogroup`, named by `aria-labelledby` pointing at the label. In a
 *   required field `controlProps` holds `aria-required`; a plain
 *   `role="group"` does not allow it, so set `aria-required={undefined}` after
 *   spreading `controlProps`:
 *   `<div role="group" {...controlProps} aria-required={undefined} />`.
 * - `'choice'` is for a control with words of its own beside it, of which a
 *   field may hold several, such as a checkbox with a label. It takes no id
 *   from the field and is named by `aria-labelledby` pointing at the label;
 *   append the id of its own words. It is given `aria-required` only in a
 *   field without `group`.
 */
export type FieldControlKind = 'input' | 'button' | 'group' | 'choice';

/** The control's own props that a field fills in. */
export interface UseFieldControlOptions {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  'aria-required'?: AriaAttributes['aria-required'];
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export interface UseFieldControlResult {
  /**
   * Props to spread onto the control's element, after any it already has:
   * the control's own, merged with the field's. Never holds a key whose value
   * is `undefined`, so it cannot erase an attribute set before it.
   */
  controlProps: UseFieldControlOptions;
  /** The resulting `aria-invalid` is `true` or `'true'`. */
  invalid: boolean;
  /** The control is bound to a field that has a label. */
  labelled: boolean;
}

const OPTION_KEYS = [
  'id',
  'aria-describedby',
  'aria-invalid',
  'aria-required',
  'aria-label',
  'aria-labelledby',
] as const satisfies readonly (keyof UseFieldControlOptions)[];

function definedOnly(props: UseFieldControlOptions): UseFieldControlOptions {
  const result: Record<string, unknown> = {};
  for (const key of OPTION_KEYS) {
    if (props[key] !== undefined) result[key] = props[key];
  }
  return result as UseFieldControlOptions;
}

function joinIds(...lists: (string | undefined)[]): string | undefined {
  const ids = new Set(lists.flatMap((list) => list?.split(/\s+/).filter(Boolean) ?? []));
  return ids.size > 0 ? Array.from(ids).join(' ') : undefined;
}

/**
 * Binds a control to the `Field` around it. Pass the control's own `id` and
 * ARIA props; spread the returned `controlProps` onto the element that takes
 * them. The control's own props win; the field fills in the rest: its id, the
 * ids of its hint and error, its invalid and required state, and, for a
 * `button`, `group` or `choice`, `aria-labelledby` pointing at its label.
 *
 * Outside a `Field`, inside a `FieldBoundary`, with an `id` of its own that is
 * not the field's, or under a render-prop `Field` without the field's id, the
 * control is left alone: `controlProps` is its own props.
 *
 *   const { controlProps } = useFieldControl({ id, 'aria-describedby': describedBy });
 *   return <input ref={ref} {...rest} {...controlProps} />;
 */
export function useFieldControl(
  props: UseFieldControlOptions,
  kind: FieldControlKind = 'input',
): UseFieldControlResult {
  const field = useContext(FieldContext);
  const ownId = props.id;
  const bound = field !== null && (ownId === field.id || (ownId === undefined && !field.explicit));

  let controlProps: UseFieldControlOptions;
  if (bound) {
    const takesRequired = kind === 'choice' ? !field.group : kind !== 'button';
    const labelledBy =
      props['aria-labelledby'] ??
      (kind !== 'input' && props['aria-label'] === undefined ? field.labelId : undefined);
    controlProps = definedOnly({
      id: ownId ?? (kind === 'group' || kind === 'choice' ? undefined : field.id),
      'aria-describedby': joinIds(props['aria-describedby'], field.describedBy),
      'aria-invalid': props['aria-invalid'] ?? (field.invalid ? true : undefined),
      'aria-required':
        props['aria-required'] ?? (takesRequired && field.required ? true : undefined),
      'aria-label': props['aria-label'],
      'aria-labelledby': labelledBy,
    });
  } else {
    controlProps = definedOnly(props);
  }

  const register = bound ? field.register : null;
  const takesId = kind !== 'choice';
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !register) return;
    return register(takesId);
  }, [register, takesId]);

  // A `button` or a `choice` is named through `aria-labelledby` in either kind of
  // field, so only an `input` in a `group` field and a `group` outside one are wrong.
  const fieldGroup = bound ? field.group : null;
  const warnedKindRef = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || fieldGroup === null || warnedKindRef.current) {
      return;
    }
    const groupKind = kind === 'group';
    if (kind === 'button' || kind === 'choice' || groupKind === fieldGroup) return;
    warnedKindRef.current = true;
    console.warn(
      groupKind
        ? '[Field] A group control is bound to a field without `group`: the field names it with a `<label for>`, which cannot name a group. Add `group` to the `Field`.'
        : `[Field] A control of kind \`${kind}\` is bound to a field with \`group\`: the field renders its label without \`for\`, so the control is not named by it. Remove \`group\` from the \`Field\`.`,
    );
  }, [fieldGroup, kind]);

  const invalidValue = controlProps['aria-invalid'];
  return {
    controlProps,
    invalid: invalidValue === true || invalidValue === 'true',
    labelled: bound && field.labelId !== undefined,
  };
}

/**
 * The id of the label of the `Field` around the caller, or `undefined` when
 * there is no field or the field has no label. For a part of a composite
 * control that is named after the field without being its control: point its
 * `aria-labelledby` at this id, with the id of its own words after it. It
 * registers nothing with the field; the control itself still binds with
 * `useFieldControl`.
 */
export function useFieldLabelId(): string | undefined {
  return useContext(FieldContext)?.labelId;
}
