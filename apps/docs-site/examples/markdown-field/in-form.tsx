'use client';

import { MarkdownField } from '@ship-it-ui/markdown';
import { Button, DescriptionItem, DescriptionList, Field, StatusRegion } from '@ship-it-ui/ui';
import { useState, type FormEvent } from 'react';

interface Posted {
  summary: string;
  details: string;
}

/** A posted value as it was sent. Empty text stays `''`, which the list shows as a dash. */
function postedValue(text: string) {
  return (
    text && <pre className="text-mono m-0 font-mono break-words whitespace-pre-wrap">{text}</pre>
  );
}

export default function Example() {
  const [posted, setPosted] = useState<Posted | null>(null);
  const [count, setCount] = useState(0);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read from the form itself: each field's value is there whichever tab it shows.
    const data = new FormData(event.currentTarget);
    setPosted({
      summary: String(data.get('summary') ?? ''),
      details: String(data.get('details') ?? ''),
    });
    setCount((n) => n + 1);
  }

  const message =
    count === 0 ? '' : `Posted ${count === 1 ? 'once' : `${count} times`}. The values are below.`;

  return (
    <div className="flex w-full max-w-[560px] flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Summary" hint="Markdown: # for a heading, - for a list.">
          <MarkdownField name="summary" rows={4} />
        </Field>
        <Field label="Details" required>
          <MarkdownField name="details" rows={4} required />
        </Field>
        <Button type="submit" variant="primary" className="self-start focus-visible:outline-hidden">
          Post
        </Button>
      </form>
      <StatusRegion message={message} />
      {posted && (
        <DescriptionList>
          <DescriptionItem term="summary">{postedValue(posted.summary)}</DescriptionItem>
          <DescriptionItem term="details">{postedValue(posted.details)}</DescriptionItem>
        </DescriptionList>
      )}
    </div>
  );
}
