'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import {
  Avatar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  IconButton,
  MenuItem,
  MenuSeparator,
  RecordCard,
} from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [selected, setSelected] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);
  const name = 'Order 48213 · three items for Ada Lovelace, express delivery to Lisbon';

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-2">
      <RecordCard
        title={name}
        titleAs="h3"
        onClick={() => setSelected((value) => !value)}
        media={<Avatar name="Ada Lovelace" size="md" />}
        subtitle="Placed today at 09:14"
        description="Click the card, or Tab to its title and press Enter, to select it. The menu is a separate control."
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                size="sm"
                variant="ghost"
                aria-label="More actions for order 48213"
                icon={<IconGlyph name="more" size={12} />}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <MenuItem onSelect={() => setLastAction('Copied the order number')}>
                Copy order number
              </MenuItem>
              <MenuItem onSelect={() => setLastAction('Opened the invoice')}>Open invoice</MenuItem>
              <MenuSeparator />
              <MenuItem destructive onSelect={() => setLastAction('Cancelled the order')}>
                Cancel order
              </MenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
      <p role="status" className="text-body-sm text-text-muted">
        {selected ? 'Order 48213 is selected.' : 'No order is selected.'}
        {lastAction ? ` ${lastAction}.` : ''}
      </p>
    </div>
  );
}
