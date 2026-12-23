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
  const [open, setOpen] = useState(false);
  const name = 'Order 48213 · three items for Ada Lovelace, express delivery to Lisbon';

  return (
    <div className="flex w-full max-w-[380px] flex-col gap-2">
      <RecordCard
        title={name}
        titleAs="h3"
        onClick={() => setOpen(true)}
        current={open}
        media={<Avatar name="Ada Lovelace" size="md" />}
        subtitle="Placed today at 09:14"
        description="Click the card, or Tab to its title and press Enter, to open the order. The menu is a separate control."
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
              <MenuItem>Copy order number</MenuItem>
              <MenuItem>Open invoice</MenuItem>
              <MenuSeparator />
              <MenuItem destructive>Cancel order</MenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
      <p role="status" className="text-body-sm text-text-muted">
        {open ? 'Order 48213 is open.' : 'No order is open.'}
      </p>
    </div>
  );
}
