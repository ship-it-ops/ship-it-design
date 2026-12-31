'use client';

import { Select } from '@ship-it-ui/ui';

const options = Array.from({ length: 100 }, (_, index) => `Option ${index + 1}`);

export default function Example() {
  return <Select aria-label="Option" options={options} placeholder="Choose an option" />;
}
