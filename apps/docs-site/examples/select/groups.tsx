'use client';

import { Select } from '@ship-it-ui/ui';

const regions = [
  {
    label: 'Europe',
    options: [
      { value: 'dublin', label: 'Dublin' },
      { value: 'frankfurt', label: 'Frankfurt' },
    ],
  },
  {
    label: 'Asia Pacific',
    options: [
      { value: 'singapore', label: 'Singapore' },
      { value: 'sydney', label: 'Sydney (full)', disabled: true },
    ],
  },
];

export default function Example() {
  return <Select aria-label="Region" options={regions} placeholder="Choose a region" />;
}
