'use client';

import { FileChip } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [notesName, setNotesName] = useState('incident-notes.md');
  const [sheetName, setSheetName] = useState('capacity-plan.xlsx');
  return (
    <div className="flex flex-col gap-2">
      <FileChip name={notesName} size="18 KB" onRename={setNotesName} onRemove={() => {}} />
      <FileChip
        name={sheetName}
        size="4.1 MB"
        error="Too large: files can be up to 2 MB."
        onRename={setSheetName}
        onRemove={() => {}}
      />
    </div>
  );
}
