'use client';

import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';

import { useFieldControl } from '../../components/Field';
import { FieldBoundary } from '../../components/Field/field-context';
import { Select } from '../../components/Select';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';

import { phoneCountries, type PhoneCountry } from './countries';

/**
 * PhoneInput — country-code Select + national-number text input. Emits
 * E.164-formatted strings (`+CC<NSN>`) via `onValueChange`.
 *
 * The country list is a curated subset of common origins. Pass a custom
 * `countries` prop to supply your own (e.g. via `libphonenumber-js`).
 *
 * As a plain child of a `Field`, the national-number input binds to it: the
 * field's label names it and the field's hint and error describe it.
 */

export interface PhoneInputProps {
  /** E.164 value (controlled), e.g. `+14155550100`. */
  value?: string;
  /** Default E.164 value (uncontrolled). */
  defaultValue?: string;
  /** Fires with the new E.164 value. Empty national number → empty string. */
  onValueChange?: (value: string) => void;
  /** Custom country list. Defaults to the bundled subset. */
  countries?: ReadonlyArray<PhoneCountry>;
  /** Default selected country code. Default `'US'`. */
  defaultCountry?: string;
  placeholder?: string;
  disabled?: boolean;
  /**
   * `id` for the national-number `<input>` so an external `<label htmlFor>`
   * (or a `Field` render-prop's generated id) can target it.
   */
  id?: string;
  /**
   * Accessible label for the national-number input. Default `'Phone number'`,
   * unless a `Field`'s label names the input.
   */
  'aria-label'?: string;
  /** Forwarded to the national-number input — e.g. a `Field`'s describedby id. */
  'aria-describedby'?: string;
  /**
   * Forwarded to the national-number input — e.g. a `Field`'s invalid flag.
   * Also draws the border around the input in the error colour.
   */
  'aria-invalid'?: boolean;
}

interface ParsedPhone {
  country: PhoneCountry;
  national: string;
}

function parseE164(value: string, list: ReadonlyArray<PhoneCountry>): ParsedPhone | null {
  if (!value.startsWith('+')) return null;
  const digits = value.slice(1);
  // Match the longest dial code first so `+1` doesn't shadow `+1242` (Bahamas).
  const sorted = [...list].sort((a, b) => b.dialCode.length - a.dialCode.length);
  const match = sorted.find((c) => digits.startsWith(c.dialCode));
  if (!match) return null;
  return { country: match, national: digits.slice(match.dialCode.length) };
}

function toE164(country: PhoneCountry, national: string): string {
  const cleaned = national.replace(/\D/g, '');
  if (cleaned.length === 0) return '';
  return `+${country.dialCode}${cleaned}`;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput(
  {
    value,
    defaultValue,
    onValueChange,
    countries = phoneCountries,
    defaultCountry = 'US',
    placeholder = 'Phone number',
    disabled,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
  },
  ref,
) {
  const [committed, setCommitted] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? '',
    onChange: onValueChange,
  });
  const { controlProps, invalid, labelled } = useFieldControl({
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
  });

  const parsed = useMemo(() => parseE164(committed ?? '', countries), [committed, countries]);

  const [country, setCountry] = useState<PhoneCountry>(
    parsed?.country ?? countries.find((c) => c.code === defaultCountry) ?? countries[0]!,
  );
  const [national, setNational] = useState<string>(parsed?.national ?? '');

  // Re-sync local country/national whenever the *external* committed value
  // changes — form resets, route restores, or any controlled-mode update
  // from above. Without this the visible inputs drift from `value`.
  //
  // We guard with `lastEmittedRef` so the effect skips its own emissions:
  // when the user types `4` the controller calls `setCommitted('+14')`,
  // which would otherwise re-parse and rewrite `national` to `'4'` on the
  // next render — fine for digits, but it strips formatting like spaces
  // and resets the caret. Tracking what we just wrote lets us tell apart
  // "user typed" from "parent reset the value".
  const lastEmittedRef = useRef<string>(committed ?? '');
  useEffect(() => {
    const current = committed ?? '';
    if (current === lastEmittedRef.current) return;
    lastEmittedRef.current = current;
    const next = parseE164(current, countries);
    if (next) {
      setCountry(next.country);
      setNational(next.national);
    } else if (current === '') {
      setNational('');
    }
  }, [committed, countries]);

  const handleCountry = (code: string) => {
    const next = countries.find((c) => c.code === code) ?? country;
    setCountry(next);
    const emitted = toE164(next, national);
    lastEmittedRef.current = emitted;
    setCommitted(emitted);
  };

  const handleNational = (raw: string) => {
    setNational(raw);
    const emitted = toE164(country, raw);
    lastEmittedRef.current = emitted;
    setCommitted(emitted);
  };

  const selectOptions = useMemo(
    () =>
      countries.map((c) => ({
        value: c.code,
        label: `${c.flag} +${c.dialCode}`,
      })),
    [countries],
  );

  return (
    <div
      // Comfortable so the Select matches the raw input; goes when PhoneInput gets touch sizes.
      data-density="comfortable"
      className={cn(
        'bg-panel inline-flex items-center overflow-hidden rounded-md border',
        'focus-within:ring-[3px] focus-within:outline-hidden',
        invalid
          ? 'border-err focus-within:border-err focus-within:ring-err/30'
          : 'border-border focus-within:border-focus-ring focus-within:ring-accent-dim',
        disabled && 'opacity-50',
      )}
    >
      {/* The field around a PhoneInput binds the number input, not the country trigger. */}
      <FieldBoundary>
        <Select
          options={selectOptions}
          value={country.code}
          onValueChange={handleCountry}
          disabled={disabled}
          aria-label="Country"
          // The frame hides its overflow, so the ring and outline are drawn inside the trigger.
          className="focus-visible:-outline-offset-2 focus-visible:ring-inset"
        />
      </FieldBoundary>
      <input
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        {...controlProps}
        // A field's `<label for>` names the input, so the default would only hide it.
        aria-label={controlProps['aria-label'] ?? (labelled ? undefined : 'Phone number')}
        value={national}
        onChange={(e) => handleNational(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="text-text placeholder:text-text-dim text-body min-w-0 flex-1 bg-transparent px-3 py-2 outline-none forced-colors:!outline-none"
      />
    </div>
  );
});

PhoneInput.displayName = 'PhoneInput';
