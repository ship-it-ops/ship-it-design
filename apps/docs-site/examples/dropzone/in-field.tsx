'use client';

import { useState } from 'react';
import { Dropzone, Field, FileChip } from '@ship-it-ui/ui';

export default function Example() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-3">
      <Field label="Contract" hint="PDF files only." required>
        <Dropzone
          accept=".pdf"
          title="Drop the signed contract"
          description="or browse"
          onFiles={(added) => setFiles((prev) => [...prev, ...added])}
        />
      </Field>
      {files.map((file, i) => (
        <FileChip
          key={i}
          name={file.name}
          size={`${(file.size / 1024).toFixed(1)} KB`}
          onRemove={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
        />
      ))}
    </div>
  );
}
