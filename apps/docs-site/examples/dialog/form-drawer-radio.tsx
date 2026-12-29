'use client';

import { Button, Field, FormDrawer, Input, Radio, RadioGroup } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Change plan
      </Button>
      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title="Change plan"
        onSubmit={() => setOpen(false)}
      >
        <Field group label="Billing">
          <RadioGroup defaultValue="yearly">
            <Radio value="monthly" label="Monthly" />
            <Radio value="yearly" label="Yearly" />
          </RadioGroup>
        </Field>
        <Field label="Purchase order">
          <Input />
        </Field>
      </FormDrawer>
    </>
  );
}
