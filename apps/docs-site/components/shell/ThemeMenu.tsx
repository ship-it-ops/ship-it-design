'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
  MenuRadioItem,
  useThemeMode,
} from '@ship-it-ui/ui';

/**
 * The topbar's theme menu: Light, Dark or System, through the theme controller the root
 * layout starts. The icon shows the theme on `<html>`. On the server and while hydrating
 * `resolved` is `undefined`, which shows the moon, so the markup matches.
 */
export function ThemeMenu() {
  const { mode, resolved, setMode } = useThemeMode();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Theme"
          className="text-text-muted hover:text-text focus-visible:ring-focus-ring rounded-xs px-2 py-1 text-[14px] outline-none focus-visible:ring-[3px] focus-visible:outline-hidden"
        >
          <span aria-hidden className="inline-flex">
            <IconGlyph name={resolved === 'light' ? 'sun' : 'moon'} size={14} />
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          // '' keeps the group controlled with nothing checked until the controller has started.
          value={mode ?? ''}
          onValueChange={(value) => {
            if (value === 'light' || value === 'dark' || value === 'system') setMode(value);
          }}
        >
          <MenuRadioItem value="light">Light</MenuRadioItem>
          <MenuRadioItem value="dark">Dark</MenuRadioItem>
          <MenuRadioItem value="system">System</MenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
