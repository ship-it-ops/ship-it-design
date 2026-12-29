'use client';

import { Select } from '@ship-it-ui/ui';

const owners = [
  { value: 'long', label: 'Infrastructure and platform operations' },
  { value: 'short', label: 'Web' },
];

export default function Example() {
  return (
    <div className="w-[120px]">
      <Select aria-label="Owner" className="w-full" defaultValue="long" options={owners} />
    </div>
  );
}
