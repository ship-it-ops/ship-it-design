import type { ReactNode } from 'react';
import { Button, Input, SearchInput, Select } from '@ship-it-ui/ui';

function ControlRow({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-text-dim text-eyebrow font-mono tracking-wide uppercase">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button>Deploy</Button>
        <Input aria-label="Service" placeholder="checkout-svc" width={180} />
        <Select
          aria-label="Environment"
          options={['Production', 'Staging', 'Development']}
          placeholder="Environment"
        />
        {children}
      </div>
    </div>
  );
}

export default function Example() {
  return (
    <div className="flex flex-col gap-6">
      <ControlRow label="The page's density" />
      <div data-density="touch" className="flex flex-col gap-6">
        <ControlRow label='data-density="touch"' />
        <div data-density="comfortable">
          <ControlRow label='data-density="comfortable", inside the touch region' />
        </div>
      </div>
      <div data-density="auto">
        <ControlRow label='data-density="auto": follows the pointer'>
          <SearchInput aria-label="Search services" placeholder="Search services…" />
        </ControlRow>
      </div>
    </div>
  );
}
