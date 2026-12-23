'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  MenuCheckboxItem,
} from '@ship-it-ui/ui';
import { useState } from 'react';

const panels = ['Toolbar', 'Grid', 'Rulers'] as const;

type Panel = (typeof panels)[number];

export default function Example() {
  const [shown, setShown] = useState<Record<Panel, boolean>>({
    Toolbar: true,
    Grid: true,
    Rulers: false,
  });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" trailing={<span aria-hidden="true">▾</span>}>
          View
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {panels.map((panel) => (
          <MenuCheckboxItem
            key={panel}
            checked={shown[panel]}
            onCheckedChange={(checked) => setShown((current) => ({ ...current, [panel]: checked }))}
            // Keep the menu open, so several panels can be toggled in one visit.
            onSelect={(event) => event.preventDefault()}
          >
            {panel}
          </MenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
