import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Input } from '../Input/Input';

import { Field } from './Field';
import { FieldBoundary, useFieldControl, type FieldControlKind } from './field-context';

interface TestControlProps extends InputHTMLAttributes<HTMLInputElement> {
  kind?: FieldControlKind;
}

/**
 * A control that binds through the hook. It writes what the hook returned on
 * data attributes: the keys of `controlProps` (so a test can tell a key that
 * is absent from one set to `undefined`), `labelled` and `invalid`.
 */
const TestControl = forwardRef<HTMLInputElement, TestControlProps>(function TestControl(
  {
    kind,
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...rest
  },
  ref,
) {
  const { controlProps, labelled, invalid } = useFieldControl(
    {
      id,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
    },
    kind,
  );
  return (
    <input
      ref={ref}
      data-keys={Object.keys(controlProps).sort().join(' ')}
      data-labelled={String(labelled)}
      data-invalid={String(invalid)}
      {...rest}
      {...controlProps}
    />
  );
});

const control = (testId = 'control') => screen.getByTestId(testId);

/** The element that holds the field's label text. */
const labelElement = (text: string) => screen.getByText(text).closest('label, span')!;

/** The messages of the calls to a `console.warn` spy that contain `text`. */
const warnings = (warn: { mock: { calls: unknown[][] } }, text: string) =>
  warn.mock.calls.map((args) => args.map(String).join(' ')).filter((m) => m.includes(text));

describe('useFieldControl', () => {
  // A few of these renders log a development warning on purpose; the spies
  // that silence or count them are restored here, not after the assertions.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('outside a Field', () => {
    it('returns no props for a control given none', () => {
      render(<TestControl data-testid="control" />);
      expect(control()).toHaveAttribute('data-keys', '');
      expect(control()).toHaveAttribute('data-labelled', 'false');
      expect(control()).toHaveAttribute('data-invalid', 'false');
    });

    it("returns only the control's own aria-label", () => {
      render(<TestControl data-testid="control" aria-label="Search" />);
      expect(control()).toHaveAttribute('data-keys', 'aria-label');
      expect(control()).toHaveAccessibleName('Search');
    });
  });

  describe('as a plain child of a Field', () => {
    it('takes the label, the hint and the error, and the invalid and required state', () => {
      render(
        <Field label="Email" hint="We never share it" error="Invalid email" required>
          <TestControl data-testid="control" />
        </Field>,
      );
      expect(screen.getByRole('textbox', { name: /Email/ })).toBe(control());
      expect(control()).toHaveAccessibleDescription('We never share it Invalid email');
      expect(control()).toHaveAttribute('aria-invalid', 'true');
      expect(control()).toHaveAttribute('aria-required', 'true');
      expect(control()).toHaveAttribute('data-labelled', 'true');
      expect(control()).toHaveAttribute('data-invalid', 'true');
    });

    it('adds no aria-required key in a field that is not required', () => {
      render(
        <Field label="Email">
          <TestControl data-testid="control" />
        </Field>,
      );
      expect(control().getAttribute('data-keys')!.split(' ')).not.toContain('aria-required');
      expect(control()).not.toHaveAttribute('aria-required');
    });

    it("keeps the control's own aria-describedby in front of the field's", () => {
      render(
        <Field label="Domain" hint="Lowercase only">
          <>
            <span id="own-note">Shown in the URL</span>
            <TestControl data-testid="control" aria-describedby="own-note" />
          </>
        </Field>,
      );
      expect(control().getAttribute('aria-describedby')!.split(' ')[0]).toBe('own-note');
      expect(control()).toHaveAccessibleDescription('Shown in the URL Lowercase only');
    });

    it("lets the control's own aria-invalid={false} win over the field's error", () => {
      render(
        <Field label="Email" error="Invalid email">
          <TestControl data-testid="control" aria-invalid={false} />
        </Field>,
      );
      expect(control()).toHaveAttribute('aria-invalid', 'false');
      expect(control()).toHaveAttribute('data-invalid', 'false');
      expect(control()).toHaveAccessibleDescription('Invalid email');
    });

    it('leaves a control with a different id of its own unbound', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Email" hint="We never share it" error="Invalid email" required>
          <TestControl data-testid="control" id="other" />
        </Field>,
      );
      expect(control()).toHaveAttribute('data-keys', 'id');
      expect(control()).toHaveAttribute('id', 'other');
      expect(control()).toHaveAccessibleName('');
      expect(control()).toHaveAccessibleDescription('');
      expect(control()).not.toHaveAttribute('aria-invalid');
      expect(control()).not.toHaveAttribute('aria-required');
      expect(control()).toHaveAttribute('data-labelled', 'false');
    });
  });

  describe("with the field's controlId", () => {
    it('gives a control with no id of its own that id', () => {
      render(
        <Field label="Email" controlId="email">
          <TestControl data-testid="control" />
        </Field>,
      );
      expect(control()).toHaveAttribute('id', 'email');
      expect(control()).toHaveAccessibleName(/Email/);
    });

    it('binds a control given that same id itself', () => {
      render(
        <Field label="Email" hint="We never share it" controlId="email">
          <TestControl data-testid="control" id="email" />
        </Field>,
      );
      expect(control()).toHaveAttribute('id', 'email');
      expect(control()).toHaveAccessibleName(/Email/);
      expect(control()).toHaveAccessibleDescription('We never share it');
      expect(control()).toHaveAttribute('data-labelled', 'true');
    });
  });

  it('under a render prop binds only the control the props were spread onto', () => {
    render(
      <Field label="Email" hint="We never share it" error="Invalid email">
        {(p) => (
          <>
            <TestControl data-testid="first" {...p} />
            <TestControl data-testid="second" />
          </>
        )}
      </Field>,
    );
    expect(control('first')).toHaveAccessibleName(/Email/);
    expect(control('first')).toHaveAccessibleDescription('We never share it Invalid email');
    expect(control('first')).toHaveAttribute('data-labelled', 'true');
    expect(control('second')).toHaveAttribute('data-keys', '');
    expect(control('second')).toHaveAttribute('data-labelled', 'false');
  });

  it('leaves a control inside FieldBoundary unbound', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field label="Email" hint="We never share it" error="Invalid email" required>
        <FieldBoundary>
          <TestControl data-testid="control" />
        </FieldBoundary>
      </Field>,
    );
    expect(control()).toHaveAttribute('data-keys', '');
    expect(control()).toHaveAttribute('data-labelled', 'false');
  });

  describe('by kind', () => {
    it('a button takes no aria-required and is labelled by the label', () => {
      render(
        <Field label="Environment" required>
          <TestControl data-testid="control" kind="button" />
        </Field>,
      );
      expect(control().getAttribute('data-keys')!.split(' ')).not.toContain('aria-required');
      expect(control()).toHaveAttribute('aria-labelledby', labelElement('Environment').id);
      expect(control()).toHaveAccessibleName(/Environment/);
      expect(control()).toHaveAttribute('data-labelled', 'true');
    });

    it('a button with an aria-label of its own is not given aria-labelledby', () => {
      render(
        <Field label="Environment">
          <TestControl data-testid="control" kind="button" aria-label="Pick one" />
        </Field>,
      );
      expect(control()).not.toHaveAttribute('aria-labelledby');
      expect(control()).toHaveAccessibleName('Pick one');
    });

    it.each([
      { kind: 'button' as const, group: false },
      { kind: 'group' as const, group: true },
    ])(
      'a control of kind $kind keeps an aria-labelledby of its own (group=$group)',
      ({ kind, group }) => {
        render(
          <Field label="Environment" group={group}>
            <>
              <span id="own">Target</span>
              <TestControl data-testid="control" kind={kind} aria-labelledby="own" />
            </>
          </Field>,
        );
        expect(control()).toHaveAttribute('aria-labelledby', 'own');
        expect(control()).toHaveAccessibleName('Target');
      },
    );

    it('a group takes no id from the field and is labelled by the label', () => {
      render(
        <Field label="Channels" group>
          <TestControl data-testid="control" kind="group" />
        </Field>,
      );
      expect(control()).not.toHaveAttribute('id');
      expect(control()).toHaveAttribute('aria-labelledby', labelElement('Channels').id);
      expect(control()).toHaveAccessibleName('Channels');
      expect(control()).toHaveAttribute('data-labelled', 'true');
    });

    it('a choice takes no id from the field and is labelled by the label', () => {
      render(
        <Field label="Channels" required>
          <TestControl data-testid="control" kind="choice" />
        </Field>,
      );
      expect(control()).not.toHaveAttribute('id');
      expect(control()).toHaveAttribute('aria-labelledby', labelElement('Channels').id);
      expect(control()).toHaveAttribute('aria-required', 'true');
      expect(control()).toHaveAttribute('data-labelled', 'true');
    });

    it('a choice takes no aria-required in a field with group', () => {
      render(
        <Field label="Channels" group required>
          <TestControl data-testid="control" kind="choice" />
        </Field>,
      );
      expect(control().getAttribute('data-keys')!.split(' ')).not.toContain('aria-required');
    });

    it.each(['input', 'button', 'group', 'choice'] as const)(
      'in a field without a label, a control of kind %s is not labelled',
      (kind) => {
        render(
          <Field hint="Pick one" group={kind === 'group'}>
            <TestControl data-testid="control" kind={kind} />
          </Field>,
        );
        expect(control()).not.toHaveAttribute('aria-labelledby');
        expect(control()).toHaveAttribute('data-labelled', 'false');
      },
    );
  });

  describe('development warnings', () => {
    it('warns once when two controls bind to one field', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Email">
          <TestControl />
          <TestControl />
        </Field>,
      );
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('warns once when three controls bind to one field', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Email">
          <TestControl />
          <TestControl />
          <TestControl />
        </Field>,
      );
      expect(warnings(warn, 'Two controls claim one field')).toHaveLength(1);
    });

    it.each([{ group: true }, { group: false }])(
      'does not warn for two controls of kind choice (group=$group)',
      ({ group }) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        render(
          <Field label="Channels" group={group}>
            <TestControl kind="choice" />
            <TestControl kind="choice" />
          </Field>,
        );
        expect(warn).not.toHaveBeenCalled();
      },
    );

    it('still warns when two controls take the id of a field that also holds a choice', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Channels">
          <TestControl kind="choice" />
          <TestControl />
          <TestControl />
        </Field>,
      );
      expect(warnings(warn, 'Two controls claim one field')).toHaveLength(1);
    });

    it('does not warn for one bound control', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Email">
          <TestControl />
        </Field>,
      );
      expect(warn).not.toHaveBeenCalled();
    });

    it('warns once when a labelled field with a plain child binds no control', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Email">
          <input />
        </Field>,
      );
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('does not warn while a control that binds has not mounted yet', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      function LateControl() {
        const [loaded, setLoaded] = useState(false);
        return (
          <>
            <button type="button" onClick={() => setLoaded(true)}>
              Load
            </button>
            <Field label="Environment">{loaded ? <Input /> : <div />}</Field>
          </>
        );
      }
      render(<LateControl />);
      expect(warnings(warn, 'No control bound')).toEqual([]);
      await userEvent.click(screen.getByRole('button', { name: 'Load' }));
      expect(warnings(warn, 'No control bound')).toEqual([]);
      expect(screen.getByRole('textbox', { name: 'Environment' })).toBeInTheDocument();
    });

    it('warns once when a control that does not bind replaces a placeholder', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { rerender } = render(
        <Field label="Email">
          <div />
        </Field>,
      );
      expect(warnings(warn, 'No control bound')).toEqual([]);
      rerender(
        <Field label="Email">
          <input />
        </Field>,
      );
      expect(warnings(warn, 'No control bound')).toHaveLength(1);
      rerender(
        <Field label="Email" hint="Work address">
          <input />
        </Field>,
      );
      expect(warnings(warn, 'No control bound')).toHaveLength(1);
    });

    it('does not warn for the same field with a render prop', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(<Field label="Email">{(p) => <input {...p} />}</Field>);
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      { kind: 'group' as const, group: false },
      { kind: 'input' as const, group: true },
    ])('warns once for a control of kind $kind in a field with group=$group', ({ kind, group }) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Channels" group={group}>
          <TestControl kind={kind} />
        </Field>,
      );
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it.each([
      { kind: 'group' as const, group: true },
      { kind: 'input' as const, group: false },
      { kind: 'button' as const, group: false },
    ])(
      'does not warn for a control of kind $kind in a field with group=$group',
      ({ kind, group }) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        render(
          <Field label="Channels" group={group}>
            <TestControl kind={kind} />
          </Field>,
        );
        expect(warn).not.toHaveBeenCalled();
      },
    );

    it('does not warn for a control of kind button in a field with group, which the label names', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Starts" group>
          <TestControl data-testid="control" kind="button" />
        </Field>,
      );
      expect(warn).not.toHaveBeenCalled();
      expect(control().getAttribute('aria-labelledby')!.split(' ')).toContain(
        labelElement('Starts').id,
      );
      expect(control()).toHaveAccessibleName('Starts');
    });
  });

  it('hydrates server markup without a mismatch', () => {
    const ui = (
      <Field label="Email" hint="We never share it" error="Invalid email" required>
        <TestControl />
      </Field>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);
    const error = vi.spyOn(console, 'error');
    render(ui, { container, hydrate: true });
    const messages = error.mock.calls.map((args) => args.map(String).join(' '));
    expect(messages.filter((message) => message.includes("didn't match"))).toEqual([]);
  });
});
