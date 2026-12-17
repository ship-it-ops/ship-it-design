import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@ship-it-ui/ui';
import type { KeyboardEvent } from 'react';

/**
 * A right-click is out of a keyboard user's reach, so the card is a button: Enter, Space, the
 * Menu key or Shift+F10 send it the `contextmenu` event a right-click would, at its centre, and
 * the trigger opens the same menu.
 */
function openFromKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
  const opens =
    event.key === 'Enter' ||
    event.key === ' ' ||
    event.key === 'ContextMenu' ||
    (event.key === 'F10' && event.shiftKey);
  if (!opens) return;
  event.preventDefault();
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    }),
  );
}

export default function Example() {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          type="button"
          aria-haspopup="menu"
          onKeyDown={openFromKeyboard}
          className="bg-panel border-border rounded-base text-text-muted grid h-[90px] w-[320px] cursor-context-menu place-items-center border border-dashed p-4 text-[12px]"
        >
          Right-click this card, or focus it and press Enter
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Open in graph</ContextMenuItem>
        <ContextMenuItem trailing="⌘C">Copy</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem destructive trailing="⌫">
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
