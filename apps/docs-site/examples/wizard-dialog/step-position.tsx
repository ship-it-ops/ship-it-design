'use client';

import { Button, Field, Input, WizardDialog } from '@ship-it-ui/ui';
import { useLayoutEffect, useRef, useState } from 'react';

const NUMBERS = Array.from({ length: 20 }, (_, index) => index + 1);

const Lines = ({ about }: { about: string }) =>
  NUMBERS.map((number) => (
    <p key={number}>
      {about} {number} takes a line or two, so that the step is taller than the window.
    </p>
  ));

function ConfirmStep() {
  return (
    <div className="text-body flex flex-col gap-[12px]">
      <Lines about="Consequence" />
      <Field label="Service name">
        {/* eslint-disable-next-line jsx-a11y/no-autofocus -- the example shows a step that focuses a field */}
        <Input autoFocus />
      </Field>
    </div>
  );
}

function ResultStep() {
  const errorRef = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => errorRef.current?.scrollIntoView({ block: 'center' }), []);
  return (
    <div className="text-body flex flex-col gap-[12px]">
      <Lines about="Result" />
      <p ref={errorRef} className="text-err-text">
        The backup could not be removed.
      </p>
      <Lines about="Later result" />
    </div>
  );
}

export default function Example() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Remove a service
      </Button>
      <WizardDialog
        open={open}
        onOpenChange={setOpen}
        onComplete={close}
        title="Remove a service"
        steps={[
          {
            id: 'read',
            label: 'Read',
            content: <p className="text-body mt-[24px]">Removing a service cannot be undone.</p>,
          },
          { id: 'confirm', label: 'Confirm', content: <ConfirmStep /> },
          { id: 'result', label: 'Result', content: <ResultStep /> },
        ]}
      />
    </>
  );
}
