'use client';
import { useState } from 'react';
import { SegmentedControl } from '@ship-it-ui/ui';

// An icon the package has no name for, at the 14px the names are drawn at.
const splitIcon = (
  <svg width={14} height={14} viewBox="0 0 14 14" fill="none" stroke="currentColor">
    <rect x="1.5" y="2.5" width="11" height="9" rx="1" />
    <path d="M7 2.5v9" />
  </svg>
);

function Inner() {
  const [v, setV] = useState('list');
  return (
    <SegmentedControl
      options={[
        { value: 'list', label: 'List', icon: 'list' },
        { value: 'map', label: 'Map', icon: 'map' },
        { value: 'split', label: 'Split', icon: splitIcon },
      ]}
      value={v}
      onValueChange={setV}
      aria-label="View"
    />
  );
}

export default function Example() {
  return <Inner />;
}
