'use client';

import { useState } from 'react';
import { Dropzone, Field, FileChip } from '@ship-it-ui/ui';

export default function Example() {
  const [files, setFiles] = useState<File[]>([]);
  const [refused, setRefused] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-3">
      <Field
        label="Contract"
        hint="PDF files only."
        error={refused.length > 0 && `Not added, because only PDF files are: ${refused.join(', ')}`}
        required
      >
        <Dropzone
          accept=".pdf"
          title="Drop the signed contract"
          description="or browse"
          onFiles={(added) => {
            setFiles((prev) => [...prev, ...added]);
            setRefused([]);
          }}
          // Called after `onFiles` when a drop holds files of both kinds.
          onReject={(rejected) => setRefused(rejected.map((file) => file.name))}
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
