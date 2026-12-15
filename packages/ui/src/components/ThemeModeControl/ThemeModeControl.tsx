'use client';

import { forwardRef } from 'react';

import { useThemeMode } from '../../hooks/useThemeMode';
import { getThemeController } from '../../theme/controller';
import { parseThemeMode } from '../../theme/rules';
import type { ThemeMode } from '../../theme/types';
import {
  SegmentedControl,
  type SegmentedControlOption,
  type SegmentedControlProps,
} from '../SegmentedControl';

export interface ThemeModeControlLabels {
  /** The name of the light option. Default "Light". */
  light: string;
  /** The name of the dark option. Default "Dark". */
  dark: string;
  /** The name of the option that follows the system. Default "System". */
  system: string;
}

export interface ThemeModeControlProps extends Omit<
  SegmentedControlProps,
  'options' | 'value' | 'defaultValue' | 'onValueChange'
> {
  /** Replace the option names. */
  labels?: Partial<ThemeModeControlLabels>;
  /**
   * Called after the page's theme controller has stored and applied a mode the user chose.
   * Not called when the page has no controller, since nothing was stored.
   */
  onModeChange?: (mode: ThemeMode) => void;
}

/**
 * ThemeModeControl — a segmented control for choosing the theme mode: Light,
 * Dark or System. It shows and sets the mode of the page's theme controller
 * (`createThemeController(options).start()` from `@ship-it-ui/ui/theme`); it
 * reads no storage, `document` or `matchMedia` itself.
 *
 * Nothing is checked on the server, nor until a controller has started, so the
 * markup the server sends matches the first client render.
 */
export const ThemeModeControl = forwardRef<HTMLDivElement, ThemeModeControlProps>(
  function ThemeModeControl(
    { labels, onModeChange, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...props },
    ref,
  ) {
    const { mode, setMode } = useThemeMode();

    const options: SegmentedControlOption[] = [
      { value: 'light', label: labels?.light ?? 'Light', icon: 'sun' },
      { value: 'dark', label: labels?.dark ?? 'Dark', icon: 'moon' },
      { value: 'system', label: labels?.system ?? 'System', icon: 'monitor' },
    ];

    function handleValueChange(value: string) {
      const next = parseThemeMode(value);
      if (next === undefined) return;
      setMode(next);
      // Without a controller `setMode` only warned: nothing was stored, so there is no change.
      if (getThemeController()) onModeChange?.(next);
    }

    return (
      <SegmentedControl
        ref={ref}
        {...props}
        aria-label={ariaLabel ?? (ariaLabelledBy === undefined ? 'Theme' : undefined)}
        aria-labelledby={ariaLabelledBy}
        options={options}
        // '' keeps Radix's radio group controlled with nothing checked; `undefined` would
        // make it uncontrolled, so a click before a controller starts would check an option.
        value={mode ?? ''}
        onValueChange={handleValueChange}
      />
    );
  },
);

ThemeModeControl.displayName = 'ThemeModeControl';
