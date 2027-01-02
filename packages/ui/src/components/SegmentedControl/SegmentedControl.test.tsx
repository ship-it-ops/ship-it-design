import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';
import { Field } from '../Field';

import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
] as const;

describe('SegmentedControl', () => {
  it('renders all options as radios', () => {
    render(<SegmentedControl options={[...options]} aria-label="Rate period" />);
    expect(screen.getByRole('radio', { name: 'Daily' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Weekly' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Monthly' })).toBeInTheDocument();
  });

  it('fires onValueChange on click', async () => {
    const handle = vi.fn();
    render(
      <SegmentedControl
        options={[...options]}
        defaultValue="day"
        onValueChange={handle}
        aria-label="Rate period"
      />,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Weekly' }));
    expect(handle).toHaveBeenCalledWith('week');
  });

  it('respects disabled options', async () => {
    const handle = vi.fn();
    render(
      <SegmentedControl
        options={[
          { value: 'day', label: 'Daily' },
          { value: 'week', label: 'Weekly', disabled: true },
        ]}
        onValueChange={handle}
        aria-label="Rate period"
      />,
    );
    const disabled = screen.getByRole('radio', { name: 'Weekly' });
    expect(disabled).toBeDisabled();
  });

  // Forced colours drop the checked item's background and every box-shadow,
  // the focus ring included, so the item draws itself in system colours there.
  it('in forced colours, draws a checked item in highlight colours and a focused one with an outline', () => {
    render(<SegmentedControl options={[...options]} defaultValue="day" aria-label="Rate period" />);
    expect(screen.getByRole('radio', { name: 'Daily' })).toHaveClass(
      'forced-colors:data-[state=checked]:bg-[Highlight]',
      'forced-colors:data-[state=checked]:text-[HighlightText]',
      'forced-colors:data-[state=checked]:forced-color-adjust-none',
      'focus-visible:outline-hidden',
    );
  });

  // The checked item opts out of forced colours, so the transparent outline that
  // `outline-hidden` draws there stays transparent on it: arrow keys check the item
  // they focus, so that is where focus usually is. It takes a CanvasText outline.
  it('in forced colours, outlines the focused checked item in CanvasText', () => {
    render(<SegmentedControl options={[...options]} defaultValue="day" aria-label="Rate period" />);
    for (const name of ['Daily', 'Weekly']) {
      expect(screen.getByRole('radio', { name })).toHaveClass(
        'forced-colors:data-[state=checked]:focus-visible:outline-[CanvasText]',
      );
    }
  });

  // Colours ease between states, outline colour included, so without this the CanvasText
  // outline would fade in from the item's own colour for the length of the transition.
  it('in forced colours, shows the focus outline at once, without a transition', () => {
    render(<SegmentedControl options={[...options]} defaultValue="day" aria-label="Rate period" />);
    expect(screen.getByRole('radio', { name: 'Daily' })).toHaveClass(
      'forced-colors:transition-none',
    );
  });

  // Radix shifts the native input it renders in a form by its own width, which puts it
  // outside the control. jsdom has no layout: the Chrome check `rtl-controls-fit` measures this.
  it('does not shift the hidden input it renders in a form', () => {
    const { container } = render(
      <form>
        <SegmentedControl options={[...options]} aria-label="Rate period" />
      </form>,
    );
    expect(container.querySelector('input')!.parentElement).toHaveClass(
      '[&>input]:transform-none!',
    );
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <SegmentedControl options={[...options]} defaultValue="day" aria-label="Rate period" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('SegmentedControl reading direction', () => {
  it('is left-to-right with no provider and no dir on html', () => {
    render(<SegmentedControl options={[...options]} aria-label="Rate period" />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'ltr');
  });

  it('follows a DirectionProvider', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <SegmentedControl options={[...options]} aria-label="Rate period" />
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'rtl');
  });

  it("keeps a caller's dir inside a provider of the other direction", () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <SegmentedControl dir="ltr" options={[...options]} aria-label="Rate period" />
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'ltr');
  });
});

describe('SegmentedControl option icons', () => {
  it('looks a string up as an icon name', () => {
    render(
      <SegmentedControl
        options={[{ value: 'list', label: 'List', icon: 'list' }]}
        aria-label="View"
      />,
    );
    const option = screen.getByRole('radio', { name: 'List' });
    // The glyph is a direct child of the option, with no wrapper around it.
    const glyph = option.querySelector(':scope > svg');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(glyph).toHaveAttribute('width', '14px');
  });

  it('draws an element, hidden from screen readers and out of the name', async () => {
    const { container } = render(
      <SegmentedControl
        options={[
          {
            value: 'map',
            label: 'Map',
            icon: (
              <svg data-testid="own-icon" role="img" width={14} height={14}>
                <title>Folded paper</title>
              </svg>
            ),
          },
        ]}
        aria-label="View"
      />,
    );
    expect(screen.getByRole('radio')).toHaveAccessibleName('Map');
    const wrapper = screen.getByTestId('own-icon').parentElement;
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    expect(wrapper).toHaveClass('inline-flex', 'shrink-0');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('SegmentedControl in a Field', () => {
  // One of these renders logs a development warning on purpose; the spy that
  // counts it is restored here, not after the assertions.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is named by the label of a Field with group and described by its hint', () => {
    render(
      <Field group label="Plan" hint="You can change it later">
        <SegmentedControl options={[...options]} />
      </Field>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAccessibleName(/Plan/);
    expect(group).toHaveAccessibleDescription('You can change it later');
    const fieldId = screen.getByText('Plan').id.replace(/-label$/, '');
    expect(fieldId).not.toBe('');
    expect(group.id.startsWith(fieldId)).toBe(false);
  });

  it('is marked invalid and described by the error of the Field', () => {
    render(
      <Field group label="Plan" hint="You can change it later" error="Choose a plan">
        <SegmentedControl options={[...options]} />
      </Field>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('You can change it later Choose a plan');
  });

  it('is marked required by a required Field', () => {
    render(
      <Field group label="Plan" required>
        <SegmentedControl options={[...options]} />
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('keeps an aria-label of its own', () => {
    render(
      <Field group label="Plan">
        <SegmentedControl options={[...options]} aria-label="Rate period" />
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Rate period');
  });

  it('with required, is aria-required outside a Field', () => {
    render(<SegmentedControl options={[...options]} required aria-label="Rate period" />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('with required, is aria-required in a Field with group that is not required', () => {
    render(
      <Field group label="Plan">
        <SegmentedControl options={[...options]} required />
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('outside a Field, keeps its own id and ARIA props and adds none', () => {
    render(
      <>
        <span id="period-note">Rates refresh hourly</span>
        <SegmentedControl
          options={[...options]}
          id="period"
          aria-label="Rate period"
          aria-describedby="period-note"
        />
      </>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAttribute('id', 'period');
    expect(group).toHaveAccessibleName('Rate period');
    expect(group).toHaveAccessibleDescription('Rates refresh hourly');
    expect(group).not.toHaveAttribute('aria-labelledby');
    expect(group).not.toHaveAttribute('aria-invalid');
  });

  it('outside a Field, given no id or ARIA props, has none', () => {
    render(<SegmentedControl options={[...options]} />);
    const group = screen.getByRole('radiogroup');
    for (const name of [
      'id',
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-invalid',
    ]) {
      expect(group).not.toHaveAttribute(name);
    }
  });

  it('logs one warning in a Field without group', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field label="Plan">
        <SegmentedControl options={[...options]} />
      </Field>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/without `group`/));
  });

  it('has no a11y violations in a Field with group', async () => {
    const { container } = render(
      <Field group label="Plan" hint="You can change it later" error="Choose a plan" required>
        <SegmentedControl options={[...options]} defaultValue="day" />
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('SegmentedControl at touch density', () => {
  it.each([
    ['sm', 'h-7'],
    ['md', 'h-9'],
  ] as const)('gives the segments the minimum size and lets the %s box grow', (size, height) => {
    render(<SegmentedControl options={[...options]} size={size} aria-label="Rate period" />);
    // The height stays a height, so a taller neighbour in a row does not stretch the box.
    expect(screen.getByRole('radiogroup')).toHaveClass(height, 'min-h-fit');
    for (const segment of screen.getAllByRole('radio')) {
      expect(segment).toHaveClass(
        'min-h-[var(--tap-min)]',
        'min-w-[var(--tap-min)]',
        'justify-center',
      );
    }
  });

  it('keeps a height the caller gives', () => {
    render(<SegmentedControl options={[...options]} className="h-12" aria-label="Rate period" />);
    expect(screen.getByRole('radiogroup')).toHaveClass('h-12', 'min-h-fit');
    expect(screen.getByRole('radiogroup')).not.toHaveClass('h-9');
  });
});
