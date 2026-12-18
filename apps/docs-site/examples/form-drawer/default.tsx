'use client';

import { Button, Field, FormDrawer, Input, Select } from '@ship-it-ui/ui';
import { useEffect, useRef, useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('checkout-api');
  const [environment, setEnvironment] = useState('Production');
  const [submitting, setSubmitting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex flex-col items-center gap-3">
      <Button ref={buttonRef} variant="primary" onClick={() => setOpen(true)}>
        Edit service
      </Button>
      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title="Edit service"
        description="Changes apply on the next deploy."
        submitting={submitting}
        // The drawer has no trigger of its own to return focus to.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          buttonRef.current?.focus();
        }}
        onSubmit={() => {
          // Stands in for a request: busy for a second, then close.
          setSubmitting(true);
          timer.current = setTimeout(() => {
            setSubmitting(false);
            setOpen(false);
          }, 1000);
        }}
      >
        <div className="flex flex-col gap-4">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Environment">
            <Select
              options={['Production', 'Staging', 'Development']}
              value={environment}
              onValueChange={setEnvironment}
            />
          </Field>
        </div>
      </FormDrawer>
    </div>
  );
}
