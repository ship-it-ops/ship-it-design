import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type FormEvent, type ReactElement, type RefObject } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import {
  ComboboxField,
  DateField,
  NumberField,
  PasswordField,
  SelectField,
  TextareaField,
  TextField,
} from './FieldBundles';

const HINT = 'Shown on your profile';
const ERROR = 'Fix this';

/** The props these tests give every bundle, beside the label each case sets. */
interface SharedProps {
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  id?: string;
  name?: string;
}

interface BundleElement {
  element: ReactElement;
  /** The bundle's ref, for the six that forward one. */
  ref?: RefObject<HTMLElement | null>;
}

interface BundleCase {
  name: string;
  /** The bundle's label, which names its control. */
  label: string;
  /** The bundle with its label, `props`, and one prop of its control's own. */
  bundle: (props: SharedProps) => BundleElement;
  /** Finds the control the bundle rendered. */
  control: (ref: BundleElement['ref']) => HTMLElement;
  /** A required field announces the control with `aria-required`. */
  announcesRequired: boolean;
  /** Asserts the control's own prop that `bundle` gives reached the control. */
  expectControlProp: (control: HTMLElement) => void | Promise<void>;
}

const cases: BundleCase[] = [
  {
    name: 'TextField',
    label: 'Email',
    bundle: (props) => {
      const ref = createRef<HTMLInputElement>();
      return {
        element: <TextField label="Email" placeholder="you@example.com" ref={ref} {...props} />,
        ref,
      };
    },
    control: () => screen.getByRole('textbox'),
    announcesRequired: true,
    expectControlProp: (control) => {
      expect(control).toHaveAttribute('placeholder', 'you@example.com');
    },
  },
  {
    name: 'PasswordField',
    label: 'Password',
    bundle: (props) => {
      const ref = createRef<HTMLInputElement>();
      return {
        element: (
          <PasswordField
            label="Password"
            placeholder="At least 12 characters"
            ref={ref}
            {...props}
          />
        ),
        ref,
      };
    },
    // A password input has no role, so it is reached through the ref.
    control: (ref) => {
      if (!ref?.current) throw new Error('PasswordField did not forward its ref.');
      return ref.current;
    },
    announcesRequired: true,
    expectControlProp: (control) => {
      expect(control).toHaveAttribute('placeholder', 'At least 12 characters');
    },
  },
  {
    name: 'TextareaField',
    label: 'Bio',
    bundle: (props) => {
      const ref = createRef<HTMLTextAreaElement>();
      return {
        element: <TextareaField label="Bio" placeholder="A few words" ref={ref} {...props} />,
        ref,
      };
    },
    control: () => screen.getByRole('textbox'),
    announcesRequired: true,
    expectControlProp: (control) => {
      expect(control).toHaveAttribute('placeholder', 'A few words');
    },
  },
  {
    name: 'NumberField',
    label: 'Guests',
    bundle: (props) => {
      const ref = createRef<HTMLInputElement>();
      return { element: <NumberField label="Guests" min={2} ref={ref} {...props} />, ref };
    },
    control: () => screen.getByRole('spinbutton'),
    announcesRequired: true,
    expectControlProp: (control) => {
      expect(control).toHaveAttribute('aria-valuemin', '2');
      expect(control).toHaveValue(2);
    },
  },
  {
    name: 'SelectField',
    label: 'Status',
    bundle: (props) => ({
      element: <SelectField label="Status" options={['Active', 'Paused']} {...props} />,
    }),
    control: () => screen.getByRole('combobox'),
    announcesRequired: true,
    expectControlProp: async (control) => {
      await userEvent.click(control);
      expect(await screen.findByRole('option', { name: 'Paused' })).toBeInTheDocument();
    },
  },
  {
    name: 'ComboboxField',
    label: 'Country',
    bundle: (props) => {
      const ref = createRef<HTMLInputElement>();
      return {
        element: (
          <ComboboxField label="Country" options={['Canada', 'Mexico']} ref={ref} {...props} />
        ),
        ref,
      };
    },
    control: () => screen.getByRole('combobox'),
    announcesRequired: true,
    expectControlProp: async (control) => {
      await userEvent.click(control);
      expect(await screen.findByRole('option', { name: 'Mexico' })).toBeInTheDocument();
    },
  },
  {
    name: 'DateField',
    label: 'Start date',
    bundle: (props) => {
      const ref = createRef<HTMLButtonElement>();
      return {
        element: <DateField label="Start date" placeholder="Choose a day" ref={ref} {...props} />,
        ref,
      };
    },
    control: () => screen.getByRole('button', { name: /Start date/ }),
    // A date picker's button cannot carry `aria-required`: only the label shows it.
    announcesRequired: false,
    expectControlProp: (control) => {
      expect(control).toHaveTextContent('Choose a day');
    },
  },
];

function renderBundle(bundleCase: BundleCase, props: SharedProps = {}) {
  const { element, ref } = bundleCase.bundle(props);
  const { container } = render(element);
  return { container, control: bundleCase.control(ref) };
}

describe.each(cases)('$name', (bundleCase) => {
  const label = new RegExp(bundleCase.label);

  it('names the control by the label, describes it by the hint and the error, and marks it invalid', () => {
    const { control } = renderBundle(bundleCase, { hint: HINT, error: ERROR });
    expect(control).toHaveAccessibleName(label);
    expect(control).toHaveAccessibleDescription(`${HINT} ${ERROR}`);
    expect(control).toHaveAttribute('aria-invalid', 'true');
  });

  it('does not mark the control invalid without an error', () => {
    const { control } = renderBundle(bundleCase, { hint: HINT });
    expect(control).toHaveAccessibleDescription(HINT);
    expect(control).not.toHaveAttribute('aria-invalid');
  });

  it("shows the asterisk and announces the control as required, leaving the control's own required unset", () => {
    const { container, control } = renderBundle(bundleCase, { required: true });
    expect(container.querySelector('label')).toHaveTextContent('*');
    expect(control.getAttribute('aria-required')).toBe(
      bundleCase.announcesRequired ? 'true' : null,
    );
    expect(control).not.toHaveAttribute('required');
  });

  it('still submits its form when required and left empty', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const { element } = bundleCase.bundle({ required: true, name: 'answer' });
    render(
      <form onSubmit={onSubmit}>
        {element}
        <button type="submit">Send</button>
      </form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('gives the control an id of its own and keeps it bound to the field', () => {
    const { control } = renderBundle(bundleCase, { id: 'x', hint: HINT, error: ERROR });
    expect(control).toHaveAttribute('id', 'x');
    expect(control).toHaveAccessibleName(label);
    expect(control).toHaveAccessibleDescription(`${HINT} ${ERROR}`);
  });

  it("puts className on the field's wrapper only", () => {
    const { container } = renderBundle(bundleCase, { className: 'bundle-field' });
    expect(container.firstElementChild).toHaveClass('bundle-field');
    expect(container.querySelectorAll('.bundle-field')).toHaveLength(1);
  });

  it("passes the control's own props to the control", async () => {
    const { control } = renderBundle(bundleCase);
    await bundleCase.expectControlProp(control);
  });

  it('has no a11y violations', async () => {
    const { container } = renderBundle(bundleCase, { hint: HINT, error: ERROR, required: true });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('inputClassName', () => {
  it('TextField puts it on the input only', () => {
    const { container } = render(<TextField label="Colour" inputClassName="font-mono" />);
    const input = screen.getByRole('textbox', { name: 'Colour' });
    expect(input).toHaveClass('font-mono');
    expect(input).not.toHaveClass('font-sans');
    expect(container.querySelectorAll('.font-mono')).toHaveLength(1);
  });

  it('PasswordField puts it on the input only', () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <PasswordField label="Password" inputClassName="font-mono" ref={ref} />,
    );
    expect(ref.current).toHaveClass('font-mono');
    expect(ref.current).not.toHaveClass('font-sans');
    expect(container.querySelectorAll('.font-mono')).toHaveLength(1);
  });
});

describe('refs', () => {
  it('TextField forwards its ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField label="Email" ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('textbox', { name: 'Email' }));
  });

  it('PasswordField forwards its ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(<PasswordField label="Password" ref={ref} />);
    expect(ref.current).toBe(container.querySelector('input'));
    expect(ref.current).toHaveAttribute('type', 'password');
    expect(ref.current).toHaveAccessibleName('Password');
  });

  it('TextareaField forwards its ref to the textarea', () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextareaField label="Bio" ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('textbox', { name: 'Bio' }));
  });

  it('NumberField forwards its ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(<NumberField label="Guests" ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('spinbutton', { name: 'Guests' }));
  });

  it('ComboboxField forwards its ref to the input', () => {
    const ref = createRef<HTMLInputElement>();
    render(<ComboboxField label="Country" options={['Canada']} ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Country' }));
  });

  it('DateField forwards its ref to the button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<DateField label="Start date" ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('button', { name: /Start date/ }));
  });
});
