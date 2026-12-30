import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Button, buttonStyles } from './Button';

describe('Button', () => {
  it('renders its children', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('uses type="button" by default and allows explicit type overrides', () => {
    render(
      <>
        <Button>Default</Button>
        <Button type="submit">Submit</Button>
      </>,
    );

    expect(screen.getByRole('button', { name: 'Default' })).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute('type', 'submit');
  });

  it('forwards refs to the rendered button element', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Focusable</Button>);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Focusable' }));
  });

  it('fires onClick when clicked', async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('does not fire onClick when disabled', async () => {
    const handleClick = vi.fn();
    render(
      <Button onClick={handleClick} disabled>
        Click me
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('does not fire onClick while loading', async () => {
    const handleClick = vi.fn();
    render(
      <Button onClick={handleClick} loading>
        Running
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('marks aria-busy when loading', () => {
    render(<Button loading>Running</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('applies custom classes and does not leak variant/size as DOM attributes', () => {
    render(
      <Button variant="secondary" size="lg" className="custom-class">
        Styled
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Styled' });
    expect(button).toHaveClass('custom-class');
    expect(button).not.toHaveAttribute('variant');
    expect(button).not.toHaveAttribute('size');
  });

  it('renders the polymorphic child when asChild is set', () => {
    render(
      <Button asChild>
        <a href="/home">Home</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toHaveAttribute('href', '/home');
    expect(link).not.toHaveAttribute('type');
  });

  it('composes an icon into the asChild child without dropping its content', () => {
    render(
      <Button asChild icon={<svg data-testid="i" />}>
        <a href="/go">Go</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Go' });
    expect(link).toHaveAttribute('href', '/go');
    // The icon is cloned INTO the single anchor child, not dropped.
    const icon = screen.getByTestId('i');
    expect(link).toContainElement(icon);
  });

  it('composes a trailing node into the asChild child', () => {
    render(
      <Button asChild trailing={<span data-testid="t">→</span>}>
        <a href="/next">Next</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: /Next/ });
    expect(link).toContainElement(screen.getByTestId('t'));
  });

  it('swaps in a spinner inside the asChild child when loading', () => {
    render(
      <Button asChild loading>
        <a href="/wait">Wait</a>
      </Button>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('aria-busy', 'true');
    // Spinner is composed into the anchor — the anchor still renders its label.
    expect(link).toHaveTextContent('Wait');
  });

  it('renders just the anchor for asChild without icon/trailing/loading (unchanged)', () => {
    render(
      <Button asChild>
        <a href="/plain">Plain</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Plain' });
    expect(link).toHaveTextContent('Plain');
    expect(link.querySelector('span')).toBeNull();
  });

  it('renders an icon in the normal (non-asChild) path', () => {
    render(<Button icon={<svg data-testid="ni" />}>Labeled</Button>);
    const button = screen.getByRole('button', { name: 'Labeled' });
    expect(button).toContainElement(screen.getByTestId('ni'));
  });

  it('scopes itself to the density it is given', () => {
    render(
      <>
        <Button density="touch">Tap me</Button>
        <Button density="comfortable">Click me</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Tap me' })).toHaveAttribute('data-density', 'touch');
    expect(screen.getByRole('button', { name: 'Click me' })).toHaveAttribute(
      'data-density',
      'comfortable',
    );
  });

  it('sets no density of its own when it is given none, so it inherits one', () => {
    render(<Button>Inherit</Button>);
    expect(screen.getByRole('button', { name: 'Inherit' })).not.toHaveAttribute('data-density');
  });

  it('puts the density on the child when asChild is set', () => {
    render(
      <Button asChild density="touch">
        <a href="/x">Go</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('data-density', 'touch');
  });

  it('keeps a data-density attribute the caller passes', () => {
    render(<Button data-density="auto">Auto</Button>);
    expect(screen.getByRole('button', { name: 'Auto' })).toHaveAttribute('data-density', 'auto');
  });

  it('sizes the loading spinner from the button font size', () => {
    render(<Button loading>Running</Button>);
    const spinner = screen.getByRole('button').querySelector('span[aria-hidden="true"]');
    expect(spinner).toHaveClass('h-[1em]', 'w-[1em]');
  });

  it('fills the default button with the primary role', () => {
    render(<Button>Primary</Button>);
    const button = screen.getByRole('button', { name: 'Primary' });
    expect(button).toHaveClass('bg-primary', 'text-on-primary');
  });

  it('keeps the primary text colour at touch density', () => {
    render(<Button density="touch">Tap</Button>);
    expect(screen.getByRole('button', { name: 'Tap' })).toHaveClass('text-on-primary');
  });

  it('returns the same classes from `buttonStyles` at every density', () => {
    const withoutDensity = buttonStyles({ size: 'md' });
    expect(buttonStyles({ size: 'md', density: 'touch' })).toBe(withoutDensity);
    expect(buttonStyles({ size: 'md', density: 'comfortable' })).toBe(withoutDensity);
  });

  it('puts the error foreground on a destructive button', () => {
    render(<Button variant="destructive">Delete</Button>);
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('text-err-fg');
  });

  it('has no accessibility violations for button and asChild link variants', async () => {
    const { container } = render(
      <>
        <Button>Accessible</Button>
        <Button asChild>
          <a href="/docs">Docs</a>
        </Button>
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Button wrap', () => {
  const WRAP_CLASSES = ['h-auto', 'min-w-0', 'max-w-full', 'whitespace-normal', 'text-center'];

  it.each([
    ['sm', 'h-[var(--control-h-sm)]', 'min-h-[var(--control-h-sm)]', 'py-[2px]'],
    ['md', 'h-[var(--control-h-md)]', 'min-h-[var(--control-h-md)]', 'py-[4px]'],
    ['lg', 'h-[var(--control-h-lg)]', 'min-h-[var(--control-h-lg)]', 'py-[4px]'],
  ] as const)('turns the height of size %s into a minimum', (size, height, minHeight, padding) => {
    render(
      <Button wrap size={size}>
        Restart
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Restart' });
    expect(button).toHaveClass(...WRAP_CLASSES, minHeight, padding);
    expect(button).not.toHaveClass(height);
    expect(button).not.toHaveClass('whitespace-nowrap');
    expect(button).not.toHaveAttribute('wrap');
  });

  it('uses the minimum of the default size when it is given no size', () => {
    render(<Button wrap>Restart</Button>);
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveClass(
      'min-h-[var(--control-h-md)]',
    );
  });

  it.each(['primary', 'secondary', 'ghost', 'outline', 'destructive', 'success', 'link'] as const)(
    'wraps the %s variant and keeps its look',
    (variant) => {
      render(
        <Button wrap variant={variant}>
          Restart
        </Button>,
      );
      const button = screen.getByRole('button', { name: 'Restart' });
      const kept = buttonStyles({ variant })
        .split(' ')
        .filter((name) => name !== 'whitespace-nowrap' && name !== 'h-[var(--control-h-md)]');
      expect(button).toHaveClass(...kept, ...WRAP_CLASSES, 'py-[4px]');
    },
  );

  it('lets the classes of the caller win', () => {
    render(
      <Button wrap className="max-w-[200px] text-start">
        Restart
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Restart' });
    expect(button).toHaveClass('max-w-[200px]', 'text-start');
    expect(button).not.toHaveClass('max-w-full');
    expect(button).not.toHaveClass('text-center');
  });

  it('keeps the icon and the trailing slot at their size', () => {
    render(
      <Button wrap icon={<svg data-testid="icon" />} trailing={<svg data-testid="trailing" />}>
        Restart
      </Button>,
    );
    expect(screen.getByTestId('icon').parentElement).toHaveClass('shrink-0');
    expect(screen.getByTestId('trailing').parentElement).toHaveClass('shrink-0');
  });

  it('wraps the child when asChild is set, with its icon and trailing slot at their size', () => {
    render(
      <Button
        asChild
        wrap
        icon={<svg data-testid="icon" />}
        trailing={<svg data-testid="trailing" />}
      >
        <a href="/services">Services</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Services' });
    expect(link).toHaveClass(...WRAP_CLASSES, 'min-h-[var(--control-h-md)]', 'py-[4px]');
    expect(link).not.toHaveClass('whitespace-nowrap');
    expect(link).not.toHaveAttribute('wrap');
    expect(screen.getByTestId('icon').parentElement).toHaveClass('shrink-0');
    expect(screen.getByTestId('trailing').parentElement).toHaveClass('shrink-0');
  });

  it('leaves the classes as they were without wrap', () => {
    render(
      <Button icon={<svg data-testid="icon" />} trailing={<svg data-testid="trailing" />}>
        Restart
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Restart' })).toHaveAttribute(
      'class',
      buttonStyles({}),
    );
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('class', 'inline-flex');
    expect(screen.getByTestId('trailing').parentElement).toHaveAttribute(
      'class',
      'inline-flex opacity-60',
    );
  });
});
