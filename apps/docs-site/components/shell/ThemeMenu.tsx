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
 * layout starts. The icon shows the theme on `<html>`. The markup holds both glyphs, and CSS
 * keyed on `data-theme` shows one, so the icon is right from the first paint, before
 * hydration, and the server and client markup match.
 */
export function ThemeMenu() {
  const { mode, setMode } = useThemeMode();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Theme"
          className="text-text-muted hover:text-text focus-visible:ring-focus-ring rounded-xs px-2 py-1 text-[14px] outline-none focus-visible:ring-[3px] focus-visible:outline-hidden"
        >
          <span aria-hidden className="inline-flex [html[data-theme=light]_&]:hidden">
            <IconGlyph name="moon" size={14} />
          </span>
          <span aria-hidden className="hidden [html[data-theme=light]_&]:inline-flex">
            <IconGlyph name="sun" size={14} />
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
