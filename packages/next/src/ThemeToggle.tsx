'use client';

import { Switch, useTheme, type Theme } from '@ship-it-ui/ui';
import { createThemeController, getThemeController } from '@ship-it-ui/ui/theme';
import { useCallback, type JSX, type ReactNode } from 'react';

/**
 * ThemeToggle — token-styled `Switch` bound to the active theme: on is light, off is dark.
 * It shows the theme on `<html>`, and sets the mode through the page's theme controller,
 * which stores the choice where it was told to. The toggle writes no cookie of its own.
 *
 * On a page with no controller, the first click makes one for the theme cookie with the
 * default options, the ones `<ThemeBootstrap />` without props reads, so the next request
 * paints the chosen theme. An app that passes options to `ThemeBootstrap` makes its own
 * controller with the same options (`createThemeController` from `@ship-it-ui/ui/theme`), and
 * the toggle uses that one.
 *
 * Where the mode is System the switch shows the theme the system resolves to, and a click
 * replaces System with the other theme. To offer System itself, use `ThemeModeControl` from
 * `@ship-it-ui/ui`.
 *
 * Pass `label` for a visible labelled control, or supply your own wrapper if
 * you want a chip / menu-item layout.
 */

export interface ThemeToggleProps {
  /** Visible label rendered next to the switch. */
  label?: ReactNode;
  /** Override the accessible name. Falls back to `label` when it is a string. */
  'aria-label'?: string;
  /** Fires after the theme has been persisted. Useful for analytics. */
  onThemeChange?: (next: Theme) => void;
}

export function ThemeToggle({
  label,
  'aria-label': ariaLabel,
  onThemeChange,
}: ThemeToggleProps): JSX.Element {
  const { theme, setTheme } = useTheme();

  const handleChange = useCallback(
    (next: boolean) => {
      const target: Theme = next ? 'light' : 'dark';
      // `setTheme` stores the choice only through a controller. Made here, on the click, and
      // not on mount: by now an app that makes its own controller in an effect has done so,
      // and the first one made is the one the page keeps.
      if (!getThemeController()) createThemeController({ storage: 'cookie' });
      setTheme(target);
      onThemeChange?.(target);
    },
    [setTheme, onThemeChange],
  );

  const accessibleName = ariaLabel ?? (typeof label === 'string' ? label : 'Toggle theme');

  return (
    <span className="inline-flex items-center gap-2">
      <Switch
        checked={theme === 'light'}
        onCheckedChange={handleChange}
        aria-label={accessibleName}
      />
      {label && <span className="text-text-muted text-body-sm">{label}</span>}
    </span>
  );
}

ThemeToggle.displayName = 'ThemeToggle';
