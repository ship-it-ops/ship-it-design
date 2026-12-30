import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { CodeBlock } from './CodeBlock';

const command = 'pnpm add @ship-it-ui/ui';

/**
 * Sets up `userEvent`, then puts a clipboard stub on `navigator`. The order
 * matters: `userEvent.setup()` attaches its own clipboard stub, which would
 * replace one defined before it.
 */
function setup() {
  const user = userEvent.setup();
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return { user, writeText };
}

/** The root element a render produced. */
function rootOf(container: HTMLElement): HTMLElement {
  return container.firstElementChild as HTMLElement;
}

describe('CodeBlock', () => {
  let originalClipboard: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  });

  afterEach(() => {
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('shows the code in a pre, inside a focusable group named "Code"', () => {
    render(<CodeBlock code={command} />);
    const group = screen.getByRole('group', { name: 'Code' });
    expect(group).toHaveAttribute('tabindex', '0');
    expect(group).toHaveAttribute('aria-label', 'Code');
    expect(group).not.toHaveAttribute('aria-labelledby');
    const pre = group.querySelector('pre');
    expect(pre).not.toBeNull();
    expect(pre).toHaveTextContent(command);
    expect(pre?.querySelector('code')?.closest('[dir]')).toHaveAttribute('dir', 'ltr');
  });

  it('lays the whole code area out left to right in a right-to-left page, and leaves the header to the page', () => {
    const { container } = render(
      <div dir="rtl">
        <CodeBlock code={'if (a) {\n  b();\n}'} title="ملف" language="ts" />
      </div>,
    );
    const group = screen.getByRole('group', { name: 'ملف' });
    expect(group).toHaveAttribute('dir', 'ltr');
    expect(group.querySelector('pre')?.closest('[dir]')).toBe(group);
    const header = rootOf(container.firstElementChild as HTMLElement).firstElementChild;
    expect(header).not.toBe(group);
    expect(header?.closest('[dir]')).toHaveAttribute('dir', 'rtl');
  });

  it('positions the code area, so that a hidden label inside it cannot widen the page', () => {
    render(<CodeBlock code="x" />);
    expect(screen.getByRole('group', { name: 'Code' })).toHaveClass('overflow-auto', 'relative');
  });

  it('is named by codeLabel when there is no title', () => {
    render(<CodeBlock code={command} codeLabel="Install command" />);
    expect(screen.getByRole('group')).toHaveAccessibleName('Install command');
    expect(screen.queryByRole('group', { name: 'Code' })).toBeNull();
  });

  it('is named by its title through aria-labelledby, with no aria-label', () => {
    render(<CodeBlock code="echo hi" title="install.sh" codeLabel="Unused" />);
    const group = screen.getByRole('group', { name: 'install.sh' });
    expect(group).not.toHaveAttribute('aria-label');
    const titleId = group.getAttribute('aria-labelledby');
    expect(titleId).toBeTruthy();
    expect(document.getElementById(titleId as string)).toHaveTextContent('install.sh');
    expect(group).toHaveAttribute('tabindex', '0');
  });

  it('shows the language and the title in the header, outside the code area', () => {
    const { container } = render(<CodeBlock code="echo hi" title="install.sh" language="bash" />);
    const root = rootOf(container);
    const group = screen.getByRole('group', { name: 'install.sh' });
    const header = root.firstElementChild as HTMLElement;
    expect(header).not.toBe(group);
    expect(within(header).getByText('install.sh')).toBeInTheDocument();
    expect(within(header).getByText('bash')).toBeInTheDocument();
    expect(group).not.toHaveTextContent('install.sh');
    expect(group).not.toHaveTextContent('bash');
  });

  it('puts the copy button outside the code area, and copies the code when pressed', async () => {
    const { user, writeText } = setup();
    render(<CodeBlock code={command} />);
    const group = screen.getByRole('group', { name: 'Code' });
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(group.contains(button)).toBe(false);
    await user.click(button);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(command);
  });

  it('shows children in place of the code, and still copies the code', async () => {
    const { user, writeText } = setup();
    render(
      <CodeBlock code="const a = 1;">
        <span data-testid="highlighted">highlighted markup</span>
      </CodeBlock>,
    );
    const group = screen.getByRole('group', { name: 'Code' });
    const pre = group.querySelector('pre');
    expect(within(group).getByTestId('highlighted')).toBeInTheDocument();
    expect(pre).toHaveTextContent('highlighted markup');
    expect(pre).not.toHaveTextContent('const a = 1;');
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
  });

  it('passes copyLabel to the copy button', () => {
    render(<CodeBlock code={command} copyLabel="Copy the install command" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Copy the install command');
  });

  it('has a header holding the copy button by default', () => {
    const { container } = render(<CodeBlock code={command} />);
    const root = rootOf(container);
    const group = screen.getByRole('group', { name: 'Code' });
    expect(root.childElementCount).toBe(2);
    expect(root.firstElementChild).not.toBe(group);
    expect(root.firstElementChild).toContainElement(screen.getByRole('button'));
  });

  it('has no header and no button with copyable={false} and no title or language', () => {
    const { container } = render(<CodeBlock code={command} copyable={false} />);
    const root = rootOf(container);
    expect(screen.queryByRole('button')).toBeNull();
    expect(root.childElementCount).toBe(1);
    expect(root.firstElementChild).toBe(screen.getByRole('group', { name: 'Code' }));
  });

  it('has a header and no button with copyable={false} and a language', () => {
    const { container } = render(<CodeBlock code={command} copyable={false} language="bash" />);
    const root = rootOf(container);
    const group = screen.getByRole('group', { name: 'Code' });
    expect(screen.queryByRole('button')).toBeNull();
    expect(root.childElementCount).toBe(2);
    expect(root.firstElementChild).not.toBe(group);
    expect(root.firstElementChild).toHaveTextContent('bash');
  });

  it('wraps long lines with wrap, and keeps them on one line without it', () => {
    const { rerender } = render(<CodeBlock code={command} />);
    let pre = screen.getByRole('group').querySelector('pre');
    expect(pre).toHaveClass('whitespace-pre');
    expect(pre).not.toHaveClass('whitespace-pre-wrap');

    rerender(<CodeBlock code={command} wrap />);
    pre = screen.getByRole('group').querySelector('pre');
    expect(pre).toHaveClass('whitespace-pre-wrap', 'break-words');
    expect(pre).not.toHaveClass('whitespace-pre');
  });

  it('bounds the height of the code area with maxHeight', () => {
    const { rerender } = render(<CodeBlock code={command} />);
    expect(screen.getByRole('group').style.maxHeight).toBe('');

    rerender(<CodeBlock code={command} maxHeight={200} />);
    expect(screen.getByRole('group')).toHaveStyle({ maxHeight: '200px' });

    rerender(<CodeBlock code={command} maxHeight="50vh" />);
    expect(screen.getByRole('group')).toHaveStyle({ maxHeight: '50vh' });
  });

  it('draws the focus indicators of the code area and the copy button inside them, where the root cannot clip them', () => {
    render(<CodeBlock code={command} />);
    // The root hides its overflow, so a ring or an outline drawn outside a
    // control would be cut off.
    expect(screen.getByRole('group', { name: 'Code' })).toHaveClass(
      'focus-visible:ring-inset',
      'focus-visible:-outline-offset-2',
    );
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveClass(
      'focus-visible:ring-inset',
      'focus-visible:-outline-offset-2',
    );
  });

  it('merges className onto the root, spreads other props on it, and forwards a ref', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <CodeBlock ref={ref} code={command} className="custom-block" data-testid="block" />,
    );
    const root = rootOf(container);
    expect(root).toHaveClass('custom-block', 'overflow-hidden', 'rounded-md', 'border');
    expect(root).toHaveAttribute('data-testid', 'block');
    expect(ref.current).toBe(root);
    expect(screen.getByRole('group')).not.toHaveClass('custom-block');
  });

  it('has no accessibility violations for one block', async () => {
    const { container } = render(<CodeBlock code="echo hi" title="install.sh" language="bash" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations for two blocks without a title in one container', async () => {
    const { container } = render(
      <div>
        <CodeBlock code="pnpm add @ship-it-ui/ui" language="bash" />
        <CodeBlock code="pnpm add @ship-it-ui/icons" language="bash" />
      </div>,
    );
    // Two landmarks with one name fail axe's `landmark-unique` rule; two groups do not.
    expect(await axe(container)).toHaveNoViolations();
    expect(screen.getAllByRole('group', { name: 'Code' })).toHaveLength(2);
  });
});
