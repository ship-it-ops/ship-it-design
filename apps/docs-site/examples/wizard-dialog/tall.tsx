'use client';

import { Button, WizardDialog } from '@ship-it-ui/ui';
import { useState } from 'react';

const NUMBERS = Array.from({ length: 30 }, (_, index) => index + 1);

const LONG_DESCRIPTION = Array.from(
  { length: 60 },
  () => 'Moving a service to another region copies its data and changes where its requests go.',
).join(' ');

export default function Example() {
  const [open, setOpen] = useState<'tall' | 'described' | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Button variant="secondary" onClick={() => setOpen('tall')}>
        Open tall wizard
      </Button>
      <Button variant="secondary" onClick={() => setOpen('described')}>
        Open wizard with a long description
      </Button>
      <WizardDialog
        open={open === 'tall'}
        onOpenChange={close}
        onComplete={close}
        title="Move a service"
        steps={[
          {
            id: 'read',
            label: 'Read',
            content: (
              <div className="text-body flex flex-col gap-[12px]">
                {NUMBERS.map((number) => (
                  <p key={number}>
                    Note {number} describes one thing that changes when the service moves, and what
                    the team that owns it should check first.
                  </p>
                ))}
              </div>
            ),
          },
          {
            id: 'check',
            label: 'Check',
            content: (
              <div className="text-body flex flex-col gap-[12px]">
                {NUMBERS.map((number) => (
                  <p key={number}>
                    Check {number} names one thing to look at after the move, and who to tell when
                    it is not as expected.
                  </p>
                ))}
              </div>
            ),
          },
        ]}
      />
      <WizardDialog
        open={open === 'described'}
        onOpenChange={close}
        onComplete={close}
        title="Choose a region"
        description={LONG_DESCRIPTION}
        steps={[
          { id: 'region', label: 'Region', content: <p>The service moves to eu-west-1.</p> },
          { id: 'confirm', label: 'Confirm', content: <p>The move takes a few minutes.</p> },
        ]}
      />
    </div>
  );
}
