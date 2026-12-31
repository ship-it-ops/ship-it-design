'use client';

import {
  Button,
  Checkbox,
  Field,
  Radio,
  RadioGroup,
  SegmentedControl,
  Switch,
  WizardDialog,
} from '@ship-it-ui/ui';
import { useState, type ReactNode } from 'react';

const STRATEGIES = [
  { value: 'rolling', label: 'Rolling' },
  { value: 'canary', label: 'Canary' },
];

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-2">
    <span>{label}</span>
    {children}
  </div>
);

export default function Example() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Set up deploys
      </Button>
      <WizardDialog
        open={open}
        onOpenChange={setOpen}
        onComplete={close}
        title="Set up deploys"
        steps={[
          {
            id: 'options',
            label: 'Options',
            content: (
              <form className="text-body flex flex-col gap-[16px]">
                <Field group label="Strategy">
                  <SegmentedControl options={STRATEGIES} defaultValue="rolling" />
                </Field>
                <Row label="Fallback strategy">
                  <SegmentedControl
                    aria-label="Fallback strategy"
                    options={STRATEGIES}
                    defaultValue="canary"
                  />
                </Row>
                <Row label="Deploy on merge">
                  <Switch aria-label="Deploy on merge" defaultChecked />
                </Row>
                <Row label="Notify the team">
                  <Checkbox aria-label="Notify the team" />
                </Row>
                <Row label="Use the default region">
                  <RadioGroup aria-label="Region" defaultValue="default">
                    <Radio value="default" aria-label="Default region" />
                  </RadioGroup>
                </Row>
              </form>
            ),
          },
          { id: 'review', label: 'Review', content: <p>Deploys start with the next merge.</p> },
        ]}
      />
    </>
  );
}
