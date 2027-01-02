import { render, screen } from '@testing-library/react';
import type { InputHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { afterEach } from 'vitest';
import { axe } from 'vitest-axe';

import { Input } from '../Input';

import { Field } from './Field';
import { useFieldControl } from './field-context';
import { useFieldLabelId } from './field-context';

/** A control that binds to the field around it through `useFieldControl`. */
function BoundInput({ id, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const { controlProps } = useFieldControl({ id });
  return <input {...props} {...controlProps} />;
}

describe('Field', () => {
  it('associates label with the control', () => {
    render(<Field label="Email">{(p) => <input placeholder="email" {...p} />}</Field>);
    const input = screen.getByLabelText('Email');
    expect(input).toBeInTheDocument();
  });

  it('wires aria-describedby to the hint when no error', () => {
    render(
      <Field label="Domain" hint="Lowercase only">
        {(p) => <input {...p} />}
      </Field>,
    );
    const input = screen.getByLabelText('Domain');
    const hintId = input.getAttribute('aria-describedby');
    expect(hintId).toBeTruthy();
    expect(document.getElementById(hintId!)?.textContent).toBe('Lowercase only');
  });

  it('shows the hint and the error together, describes the control by both, and marks aria-invalid', () => {
    render(
      <Field label="Email" hint="We never share it" error="Invalid email">
        {(p) => <input {...p} />}
      </Field>,
    );
    expect(screen.getByText('We never share it')).toBeInTheDocument();
    expect(screen.getByText('Invalid email')).toBeInTheDocument();
    const input = screen.getByRole('textbox', { name: /Email/ });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toHaveLength(2);
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'We never share it',
      'Invalid email',
    ]);
    expect(input).toHaveAccessibleDescription('We never share it Invalid email');
  });

  it('shows the error after the hint', () => {
    render(
      <Field label="Email" hint="We never share it" error="Invalid email">
        {(p) => <input {...p} />}
      </Field>,
    );
    const hint = screen.getByText('We never share it');
    const error = screen.getByText('Invalid email');
    expect(hint.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders a plain child, and a control that binds takes the label', () => {
    render(
      <Field label="Email">
        <BoundInput placeholder="me@org.com" />
      </Field>,
    );
    expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
      'placeholder',
      'me@org.com',
    );
  });

  it('still calls a render prop with the id, aria-describedby and aria-invalid', () => {
    const renderControl = vi.fn(
      (p: {
        id: string;
        'aria-describedby': string | undefined;
        'aria-invalid': boolean | undefined;
      }) => <input {...p} />,
    );
    render(
      <Field label="Email" hint="We never share it" error="Invalid email">
        {renderControl}
      </Field>,
    );
    const input = screen.getByRole('textbox', { name: /Email/ });
    expect(renderControl).toHaveBeenCalled();
    const props = renderControl.mock.calls[0]![0];
    expect(Object.keys(props).sort()).toEqual(['aria-describedby', 'aria-invalid', 'id']);
    expect(props).toEqual({
      id: input.id,
      'aria-describedby': input.getAttribute('aria-describedby'),
      'aria-invalid': true,
    });
  });

  it('with group, renders the label as a span and no label element', () => {
    const { container } = render(
      <Field label="Channels" group>
        {(p) => <div role="group" {...p} />}
      </Field>,
    );
    const labelText = screen.getByText('Channels');
    expect(labelText.tagName).toBe('SPAN');
    expect(labelText).not.toHaveAttribute('for');
    expect(labelText.id).toBeTruthy();
    expect(container.querySelector('label')).toBeNull();
  });

  it('sets the asterisk of a required field off from the label on its start side', () => {
    render(
      <Field label="Email" required>
        {(p) => <input {...p} />}
      </Field>,
    );
    const asterisk = screen.getByText('*');
    expect(asterisk).toHaveClass('ms-1');
    expect(asterisk).not.toHaveClass('ml-1');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Field label="Workspace" hint="Lowercase only">
        {(p) => <input {...p} />}
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

/**
 * A second part of a composite control, named after the field without being
 * its control. It shows the id it was given in `data-label-id`.
 */
function NamedPart() {
  const labelId = useFieldLabelId();
  return <div role="group" aria-labelledby={labelId} data-label-id={labelId} />;
}

describe('useFieldLabelId', () => {
  afterEach(() => vi.restoreAllMocks());

  it('gives a part inside a field with a label the id of the rendered label element', () => {
    const { container } = render(
      <Field label="Notes">
        <NamedPart />
      </Field>,
    );
    const label = container.querySelector('label');
    expect(label).not.toBeNull();
    expect(label!.id).toBeTruthy();
    const part = screen.getByRole('group');
    expect(part).toHaveAttribute('data-label-id', label!.id);
    expect(part).toHaveAccessibleName('Notes');
  });

  it('gives a part inside a field without a label undefined', () => {
    render(
      <Field>
        <NamedPart />
      </Field>,
    );
    expect(screen.getByRole('group')).not.toHaveAttribute('data-label-id');
  });

  it('gives a part outside any field undefined', () => {
    render(<NamedPart />);
    expect(screen.getByRole('group')).not.toHaveAttribute('data-label-id');
  });

  it('registers nothing: a field holding an Input and a part that calls it does not warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field label="Notes">
        <Input />
        <NamedPart />
      </Field>,
    );
    expect(screen.getByRole('textbox', { name: 'Notes' })).toBeInTheDocument();
    expect(screen.getByRole('group')).toHaveAccessibleName('Notes');
    expect(warn).not.toHaveBeenCalled();
  });

  it('a field holding two Inputs still warns that two controls claim it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field label="Notes">
        <Input />
        <Input />
      </Field>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Two controls claim one field'));
  });
});
