'use client';

import { Button, Dialog } from '@ship-it-ui/ui';
import { useState } from 'react';

const PARAGRAPHS = Array.from({ length: 40 }, (_, index) => index + 1);

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open tall dialog
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Release notes"
        closeButton
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        <div className="text-body flex flex-col gap-[12px]">
          {PARAGRAPHS.map((number) => (
            <p key={number}>
              Paragraph {number} describes one change in this release: what is different, which
              services it affects, and what the team that owns them should check before the next
              deploy.
            </p>
          ))}
        </div>
      </Dialog>
    </>
  );
}
