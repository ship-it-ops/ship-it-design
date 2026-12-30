'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { eye as eyeGlyph, eyeOff as eyeOffGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, useState } from 'react';

import { cn } from '../../utils/cn';
import { TAP_AREA } from '../../utils/tap-area';

import { Input, type InputProps } from './Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'trailing'> {
  /**
   * Accessible name of the button that shows and hides the value. It stays the
   * same either way; the button's `aria-pressed` says whether the value is shown.
   * Defaults to `'Show password'`.
   */
  toggleLabel?: string;
}

/**
 * An `Input` for passwords, with a trailing button that shows and hides the
 * value. The value starts hidden. Binds to a `Field` as a plain child, as
 * `Input` does.
 *
 *   <Field label="Password" hint="At least 12 characters">
 *     <PasswordInput autoComplete="new-password" />
 *   </Field>
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ toggleLabel = 'Show password', disabled, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    return (
      <Input
        ref={ref}
        disabled={disabled}
        {...props}
        type={visible ? 'text' : 'password'}
        trailing={
          <button
            type="button"
            aria-label={toggleLabel}
            aria-pressed={visible}
            disabled={disabled}
            // A pointer press leaves focus in the input, where the user is typing.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setVisible((shown) => !shown)}
            className={cn(
              'text-text-dim hover:text-text focus-visible:ring-focus-ring relative inline-grid cursor-pointer place-items-center rounded-xs border-0 bg-transparent p-0 leading-none outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed',
              TAP_AREA,
            )}
          >
            <Glyph icon={visible ? eyeOffGlyph : eyeGlyph} size={14} />
          </button>
        }
      />
    );
  },
);

PasswordInput.displayName = 'PasswordInput';
