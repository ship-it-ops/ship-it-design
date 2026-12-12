import { render, screen } from '@testing-library/react';
import type { InputHTMLAttributes } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from './Field';
import { useFieldControl } from './field-context';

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

  it('has no a11y violations', async () => {
    const { container } = render(
      <Field label="Workspace" hint="Lowercase only">
        {(p) => <input {...p} />}
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
