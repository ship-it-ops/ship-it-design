'use client';

import { forwardRef, type ReactNode } from 'react';

import { Field } from '../../components/Field';
import {
  Input,
  PasswordInput,
  type InputProps,
  type PasswordInputProps,
} from '../../components/Input';
import { NumberInput, type NumberInputProps } from '../../components/NumberInput';
import { Select, type SelectProps } from '../../components/Select';
import { Textarea, type TextareaProps } from '../../components/Textarea';
import { Combobox, type ComboboxProps } from '../Combobox';
import { DatePicker, type DatePickerProps } from '../DatePicker';

/**
 * Field bundles — a `Field` around one control, written as one element:
 *
 *   <TextField label="Email" hint="Work address" error={msg} required type="email" />
 *
 * is `<Field label="Email" hint="Work address" error={msg} required><Input type="email" /></Field>`.
 * The field's props go to the `Field` and every other prop to the control,
 * whose ref the bundle forwards. An `id` goes to both: the field takes it as
 * its `controlId`, so the control keeps it and stays bound to the field.
 */

/** The props a field bundle takes for its `Field`, beside its control's own. */
export interface FieldBundleProps {
  /** Visible label rendered above the control. It names the control. */
  label?: ReactNode;
  /** Helper text shown below the control, above the error. It describes the control. */
  hint?: ReactNode;
  /**
   * Error message shown below the control and the hint. Giving it marks the
   * control invalid, and it describes the control.
   */
  error?: ReactNode;
  /**
   * Marks the label with an asterisk and announces the control as required
   * (`aria-required`). A date picker's button cannot carry that attribute, so
   * for `DateField` only the label shows it. The control's own `required` is
   * never set: it would switch on the browser's own validation and block the
   * form, so checking the value is the caller's job.
   */
  required?: boolean;
  /** Class name for the field's wrapper, not the control. */
  className?: string;
}

/**
 * Renders the `Field` from a bundle's props and hands every other prop to the
 * control `renderControl` returns. The bundle's `id` goes to the field as its
 * `controlId` and stays in the control's props.
 */
function renderInField<P extends FieldBundleProps & { id?: string }>(
  props: P,
  renderControl: (controlProps: Omit<P, keyof FieldBundleProps>) => ReactNode,
) {
  const { label, hint, error, required, className, ...controlProps } = props;
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
      controlId={props.id}
    >
      {renderControl(controlProps)}
    </Field>
  );
}

export type TextFieldProps = FieldBundleProps &
  Omit<InputProps, 'className' | 'required' | 'error'>;

/**
 * An `Input` in a `Field`. Its ref goes to the `<input>`. `required` marks the
 * label and announces the input as required, but never sets the input's own
 * `required`.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(props, ref) {
    return renderInField(props, (controlProps) => <Input ref={ref} {...controlProps} />);
  },
);

TextField.displayName = 'TextField';

export type PasswordFieldProps = FieldBundleProps &
  Omit<PasswordInputProps, 'className' | 'required' | 'error'>;

/**
 * A `PasswordInput` in a `Field`. Its ref goes to the `<input>`. `required`
 * marks the label and announces the input as required, but never sets the
 * input's own `required`.
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(props, ref) {
    return renderInField(props, (controlProps) => <PasswordInput ref={ref} {...controlProps} />);
  },
);

PasswordField.displayName = 'PasswordField';

export type TextareaFieldProps = FieldBundleProps &
  Omit<TextareaProps, 'className' | 'required' | 'error'>;

/**
 * A `Textarea` in a `Field`. Its ref goes to the `<textarea>`. `required`
 * marks the label and announces the textarea as required, but never sets the
 * textarea's own `required`.
 */
export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  function TextareaField(props, ref) {
    return renderInField(props, (controlProps) => <Textarea ref={ref} {...controlProps} />);
  },
);

TextareaField.displayName = 'TextareaField';

export type NumberFieldProps = FieldBundleProps & Omit<NumberInputProps, 'className' | 'required'>;

/**
 * A `NumberInput` in a `Field`. Its ref goes to the `<input>`. `required`
 * marks the label and announces the input as required, but never sets the
 * input's own `required`.
 */
export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  function NumberField(props, ref) {
    return renderInField(props, (controlProps) => <NumberInput ref={ref} {...controlProps} />);
  },
);

NumberField.displayName = 'NumberField';

export type SelectFieldProps = FieldBundleProps & Omit<SelectProps, 'className' | 'required'>;

/**
 * A `Select` in a `Field`. It takes no ref, because `Select` takes none.
 * `required` marks the label and announces the select as required, but never
 * makes the select required, so a form around it still submits when nothing
 * is chosen.
 */
export function SelectField(props: SelectFieldProps) {
  return renderInField(props, (controlProps) => <Select {...controlProps} />);
}

SelectField.displayName = 'SelectField';

export type ComboboxFieldProps = FieldBundleProps & ComboboxProps;

/**
 * A `Combobox` in a `Field`. Its ref goes to the `<input>`. `required` marks
 * the label and announces the input as required, but never sets the input's
 * own `required`.
 */
export const ComboboxField = forwardRef<HTMLInputElement, ComboboxFieldProps>(
  function ComboboxField(props, ref) {
    return renderInField(props, (controlProps) => <Combobox ref={ref} {...controlProps} />);
  },
);

ComboboxField.displayName = 'ComboboxField';

export type DateFieldProps = FieldBundleProps & DatePickerProps;

/**
 * A `DatePicker` in a `Field`. Its ref goes to the picker's button.
 * `required` only marks the label: a button cannot carry `aria-required`.
 */
export const DateField = forwardRef<HTMLButtonElement, DateFieldProps>(
  function DateField(props, ref) {
    return renderInField(props, (controlProps) => <DatePicker ref={ref} {...controlProps} />);
  },
);

DateField.displayName = 'DateField';
