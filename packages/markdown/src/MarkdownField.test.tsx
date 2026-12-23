import { Field } from '@ship-it-ui/ui';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { MarkdownField, type MarkdownFieldProps } from './MarkdownField';

function textarea(): HTMLTextAreaElement {
  return screen.getByRole('textbox') as HTMLTextAreaElement;
}

/** The textarea, found whether or not it is hidden, which a role query skips. */
function hiddenTextarea(container: HTMLElement): HTMLTextAreaElement {
  const found = container.querySelector('textarea');
  if (!found) throw new Error('No textarea in the document.');
  return found;
}

async function showPreview(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Preview' }));
}

async function showWrite(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('tab', { name: 'Write' }));
}

describe('MarkdownField: tabs', () => {
  it('renders a tab list with Write and Preview, Write selected first', () => {
    render(<MarkdownField />);
    const tablist = screen.getByRole('tablist');
    expect(tablist).toBeInTheDocument();
    const write = screen.getByRole('tab', { name: 'Write' });
    const preview = screen.getByRole('tab', { name: 'Preview' });
    expect(write).toHaveAttribute('aria-selected', 'true');
    expect(preview).toHaveAttribute('aria-selected', 'false');
  });

  it('gives each tab and the Preview panel an outline for forced colours', async () => {
    const user = userEvent.setup();
    render(<MarkdownField defaultValue="Some text" />);
    expect(screen.getByRole('tab', { name: 'Write' })).toHaveClass('focus-visible:outline-hidden');
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveClass(
      'focus-visible:outline-hidden',
    );
    await showPreview(user);
    expect(screen.getByRole('tabpanel', { name: 'Preview' })).toHaveClass(
      'focus-visible:outline-hidden',
    );
  });

  it('gives the Write panel tabindex -1, so it adds no tab stop before the textarea', () => {
    render(<MarkdownField />);
    expect(screen.getByRole('tabpanel', { name: 'Write' })).toHaveAttribute('tabindex', '-1');
  });

  it('moves from Write to Preview with ArrowRight', async () => {
    const user = userEvent.setup();
    render(<MarkdownField defaultValue="# Title" />);
    const write = screen.getByRole('tab', { name: 'Write' });
    const preview = screen.getByRole('tab', { name: 'Preview' });
    write.focus();
    await user.keyboard('{ArrowRight}');
    expect(preview).toHaveFocus();
    expect(preview).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
  });

  it('takes its tab and empty-preview words from labels', async () => {
    const user = userEvent.setup();
    render(
      <MarkdownField
        labels={{ write: 'Écrire', preview: 'Aperçu', mode: 'écrire ou aperçu', empty: 'Vide.' }}
      />,
    );
    expect(screen.getByRole('tablist')).toHaveAccessibleName('écrire ou aperçu');
    expect(screen.getByRole('tab', { name: 'Écrire' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Aperçu' }));
    expect(screen.getByText('Vide.')).toBeInTheDocument();
  });
});

describe('MarkdownField: in a Field', () => {
  it('is named by the field label, described by its hint and error, and invalid', () => {
    render(
      <Field label="Summary" hint="Markdown." error="Too short">
        <MarkdownField />
      </Field>,
    );
    const box = screen.getByRole('textbox', { name: 'Summary' });
    expect(box).toHaveAccessibleDescription('Markdown. Too short');
    expect(box).toHaveAttribute('aria-invalid', 'true');
  });

  it('names its tab list after the field: "Summary write or preview"', () => {
    render(
      <Field label="Summary">
        <MarkdownField />
      </Field>,
    );
    expect(screen.getByRole('tablist')).toHaveAccessibleName('Summary write or preview');
  });

  it('names its tab list "write or preview" outside a Field', () => {
    render(<MarkdownField />);
    expect(screen.getByRole('tablist')).toHaveAccessibleName('write or preview');
  });
});

describe('MarkdownField: preview', () => {
  it('previews what was typed and keeps the textarea in the document, hidden', async () => {
    const user = userEvent.setup();
    const { container } = render(<MarkdownField />);
    await user.type(textarea(), '# Title');
    expect(hiddenTextarea(container).closest('[hidden]')).toBeNull();

    await showPreview(user);
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
    const kept = hiddenTextarea(container);
    expect(kept).toBeInTheDocument();
    expect(kept.closest('[hidden]')).not.toBeNull();

    await showWrite(user);
    expect(textarea()).toHaveValue('# Title');
    expect(textarea().closest('[hidden]')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Title' })).not.toBeInTheDocument();
  });

  it('submits its value with the form while Preview is shown', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <MarkdownField name="notes" aria-label="Notes" />
      </form>,
    );
    await user.type(textarea(), 'Some *notes*');
    await showPreview(user);
    const form = container.querySelector('form')!;
    expect(new FormData(form).get('notes')).toBe('Some *notes*');
  });

  it('previews blank text as "Nothing to preview yet."', async () => {
    const user = userEvent.setup();
    render(<MarkdownField defaultValue={'  \n '} />);
    expect(screen.queryByText('Nothing to preview yet.')).not.toBeInTheDocument();
    await showPreview(user);
    expect(screen.getByText('Nothing to preview yet.')).toBeInTheDocument();
  });

  it('previews text that is not blank rather than the empty message', async () => {
    const user = userEvent.setup();
    render(<MarkdownField defaultValue="Hello" />);
    await showPreview(user);
    const preview = screen.getByRole('tabpanel', { name: 'Preview' });
    expect(within(preview).getByText('Hello')).toBeInTheDocument();
    expect(screen.queryByText('Nothing to preview yet.')).not.toBeInTheDocument();
  });

  it('uncontrolled: previews what was typed, then what a form reset restored', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <MarkdownField name="notes" aria-label="Notes" defaultValue="a" />
      </form>,
    );
    await user.type(textarea(), 'b');
    await showPreview(user);
    const preview = screen.getByRole('tabpanel', { name: 'Preview' });
    expect(preview).toHaveTextContent(/^ab$/);

    container.querySelector('form')!.reset();
    await showWrite(user);
    expect(textarea()).toHaveValue('a');
    await showPreview(user);
    expect(screen.getByRole('tabpanel', { name: 'Preview' })).toHaveTextContent(/^a$/);
  });

  it('controlled: takes value from a parent and calls onValueChange with the text', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    function Parent() {
      const [value, setValue] = useState('Start');
      return (
        <>
          <MarkdownField
            aria-label="Notes"
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              setValue(event.target.value);
            }}
            onValueChange={onValueChange}
          />
          <output data-testid="parent">{value}</output>
        </>
      );
    }
    render(<Parent />);
    expect(textarea()).toHaveValue('Start');
    await user.clear(textarea());
    await user.type(textarea(), '**Bold**');
    expect(onValueChange).toHaveBeenLastCalledWith('**Bold**');
    expect(onChange).toHaveBeenLastCalledWith('**Bold**');
    expect(screen.getByTestId('parent')).toHaveTextContent('**Bold**');
    await showPreview(user);
    const preview = screen.getByRole('tabpanel', { name: 'Preview' });
    expect(preview.querySelector('strong')).toHaveTextContent('Bold');
  });

  it('controlled: previews the value the parent gives, not what the textarea last held', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MarkdownField aria-label="Notes" value="First" readOnly />);
    rerender(<MarkdownField aria-label="Notes" value="Second" readOnly />);
    await showPreview(user);
    expect(screen.getByRole('tabpanel', { name: 'Preview' })).toHaveTextContent(/^Second$/);
  });

  it('draws the preview with renderPreview when given', async () => {
    const user = userEvent.setup();
    const renderPreview = vi.fn((value: string) => <p>Custom: {value}</p>);
    render(<MarkdownField defaultValue="# Title" renderPreview={renderPreview} />);
    await showPreview(user);
    expect(renderPreview).toHaveBeenCalledWith('# Title');
    expect(screen.getByText('Custom: # Title')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Title' })).not.toBeInTheDocument();
  });

  it('shows text Markdown cannot render as raw text, and keeps the textarea value', async () => {
    const user = userEvent.setup();
    const deep = '>'.repeat(5000);
    const { container } = render(<MarkdownField aria-label="Notes" defaultValue={deep} />);
    await showPreview(user);
    const pre = screen.getByRole('tabpanel', { name: 'Preview' }).querySelector('pre');
    expect(pre).not.toBeNull();
    expect(pre!.textContent).toBe(deep);
    expect(hiddenTextarea(container)).toBeInTheDocument();
    expect(hiddenTextarea(container).value).toBe(deep);
    await showWrite(user);
    expect(textarea()).toHaveValue(deep);
  });
});

describe('MarkdownField: validation', () => {
  it('shows Write when the textarea fires invalid while Preview is shown', async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    const { container } = render(
      <MarkdownField aria-label="Notes" required defaultValue="" onInvalid={onInvalid} />,
    );
    await showPreview(user);
    expect(screen.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'false');
    expect(hiddenTextarea(container).closest('[hidden]')).not.toBeNull();

    fireEvent.invalid(hiddenTextarea(container));
    expect(screen.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'true');
    expect(hiddenTextarea(container).closest('[hidden]')).toBeNull();
    expect(onInvalid).toHaveBeenCalledTimes(1);
  });

  it('has already shown the textarea when it calls the caller’s onInvalid, as the browser needs to show its message', async () => {
    const user = userEvent.setup();
    const hiddenWhenCalled: boolean[] = [];
    const { container } = render(
      <MarkdownField
        aria-label="Notes"
        required
        defaultValue=""
        onInvalid={(event) => {
          hiddenWhenCalled.push(event.currentTarget.closest('[hidden]') !== null);
        }}
      />,
    );
    await showPreview(user);
    expect(hiddenTextarea(container).closest('[hidden]')).not.toBeNull();

    fireEvent.invalid(hiddenTextarea(container));
    expect(hiddenWhenCalled).toEqual([false]);
  });
});

describe('MarkdownField: props', () => {
  it('gives the textarea 8 rows by default', () => {
    render(<MarkdownField aria-label="Notes" />);
    expect(textarea()).toHaveAttribute('rows', '8');
  });

  it('passes rows and placeholder to the textarea', () => {
    render(<MarkdownField aria-label="Notes" rows={3} placeholder="Write here" />);
    expect(textarea()).toHaveAttribute('rows', '3');
    expect(textarea()).toHaveAttribute('placeholder', 'Write here');
  });

  it('puts className on the root and the ref on the textarea', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { container } = render(
      <MarkdownField aria-label="Notes" ref={ref} className="custom-root" />,
    );
    expect(container.firstElementChild).toHaveClass('custom-root');
    expect(textarea()).not.toHaveClass('custom-root');
    expect(ref.current).toBe(textarea());
  });
});

describe('MarkdownField: accessibility', () => {
  function Example(props: Partial<MarkdownFieldProps>) {
    return (
      <Field label="Summary" hint="Markdown.">
        <MarkdownField defaultValue={'# Title\n\nSome *text*.'} {...props} />
      </Field>
    );
  }

  it('has no axe violations with Write shown', async () => {
    const { container } = render(<Example />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no axe violations with Preview shown', async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    await showPreview(user);
    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
