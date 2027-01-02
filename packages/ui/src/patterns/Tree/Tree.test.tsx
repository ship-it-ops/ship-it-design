import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { FLIP_IN_RTL } from '../../utils/direction';

import { Tree, type TreeItem } from './Tree';

// Tree's roving-tabindex pattern calls `setActiveId` from the `onFocus`
// handler. When a test focuses an element directly with `element.focus()`,
// that synchronous setState happens outside any test-wide act wrapper. Wrap
// the focus call here so the resulting state update is tracked.
function focusInAct(element: HTMLElement): void {
  act(() => {
    element.focus();
  });
}

const items: TreeItem[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'src/index.ts', label: 'index.ts' },
      {
        id: 'src/components',
        label: 'components',
        children: [{ id: 'src/components/Button.tsx', label: 'Button.tsx' }],
      },
    ],
  },
  { id: 'README.md', label: 'README.md' },
];

describe('Tree', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders top-level nodes', () => {
    render(<Tree items={items} />);
    expect(screen.getByText('src')).toBeInTheDocument();
    expect(screen.getByText('README.md')).toBeInTheDocument();
  });

  it('expands nodes via the defaultExpanded prop', () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    expect(screen.getByText('index.ts')).toBeInTheDocument();
  });

  it('toggles expansion on click', async () => {
    render(<Tree items={items} />);
    expect(screen.queryByText('index.ts')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('src'));
    expect(screen.getByText('index.ts')).toBeInTheDocument();
  });

  it('emits onValueChange when a node is activated', async () => {
    const onValueChange = vi.fn();
    render(<Tree items={items} defaultExpanded={['src']} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByText('index.ts'));
    expect(onValueChange).toHaveBeenCalledWith('src/index.ts');
  });

  it('makes the first treeitem reachable by Tab when nothing is selected', async () => {
    render(<Tree items={items} />);
    const treeitems = screen.getAllByRole('treeitem');
    // First visible treeitem is the roving tab stop.
    expect(treeitems[0]).toHaveAttribute('tabindex', '0');
    expect(treeitems[1]).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    expect(treeitems[0]).toHaveFocus();
  });

  it('expands with ArrowRight, collapses with ArrowLeft', async () => {
    render(<Tree items={items} defaultValue="src" />);
    const node = screen.getByRole('treeitem', { name: /src/ });
    focusInAct(node);
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByText('index.ts')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.queryByText('index.ts')).not.toBeInTheDocument();
  });

  it('moves focus down and up the visible flat list with Arrow keys', async () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    // Visible order: src, src/index.ts, src/components, README.md
    const src = screen.getByRole('treeitem', { name: /^src/ });
    focusInAct(src);

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: /index\.ts/ })).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: /components/ })).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: /README\.md/ })).toHaveFocus();

    // Stops at the last item.
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: /README\.md/ })).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('treeitem', { name: /components/ })).toHaveFocus();
  });

  it('moves focus without `CSS.escape`, to an id that a selector would have to escape', async () => {
    // jest-dom, which these tests load, brings `CSS.escape`. An app's tests may not.
    vi.stubGlobal('CSS', undefined);
    const quoted = [
      { id: 'a', label: 'A' },
      { id: 'b"]\\', label: 'B' },
    ];
    render(<Tree items={quoted} aria-label="files" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('treeitem', { name: 'B' })).toHaveFocus();
  });

  it('ArrowRight on an expanded parent moves focus to the first child', async () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    const src = screen.getByRole('treeitem', { name: /^src/ });
    focusInAct(src);
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('treeitem', { name: /index\.ts/ })).toHaveFocus();
  });

  it('ArrowLeft on a leaf moves focus to its parent', async () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    const child = screen.getByRole('treeitem', { name: /index\.ts/ });
    focusInAct(child);
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('treeitem', { name: /^src/ })).toHaveFocus();
  });

  // A right-to-left tree is drawn mirrored: a branch opens towards the left.
  // The document stays left-to-right here, so only the direction drawn at the
  // tree can tell the two apart.
  describe('Left and Right arrows follow the direction the tree is drawn in', () => {
    it('in right-to-left, ArrowLeft opens a closed branch', async () => {
      render(
        <div dir="rtl">
          <Tree items={items} />
        </div>,
      );
      const src = screen.getByRole('treeitem', { name: /^src/ });
      focusInAct(src);
      await userEvent.keyboard('{ArrowLeft}');
      expect(src).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('treeitem', { name: /index\.ts/ })).toBeInTheDocument();
    });

    it('in left-to-right, ArrowLeft leaves a closed branch closed', async () => {
      render(<Tree items={items} />);
      const src = screen.getByRole('treeitem', { name: /^src/ });
      focusInAct(src);
      await userEvent.keyboard('{ArrowLeft}');
      expect(src).toHaveAttribute('aria-expanded', 'false');
    });

    it('in right-to-left, ArrowRight closes an open branch', async () => {
      render(
        <div dir="rtl">
          <Tree items={items} defaultExpanded={['src']} />
        </div>,
      );
      const src = screen.getByRole('treeitem', { name: /^src/ });
      focusInAct(src);
      await userEvent.keyboard('{ArrowRight}');
      expect(src).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('treeitem', { name: /index\.ts/ })).not.toBeInTheDocument();
    });

    it('in left-to-right, ArrowRight leaves an open branch open', async () => {
      render(<Tree items={items} defaultExpanded={['src']} />);
      const src = screen.getByRole('treeitem', { name: /^src/ });
      focusInAct(src);
      await userEvent.keyboard('{ArrowRight}');
      expect(src).toHaveAttribute('aria-expanded', 'true');
    });

    it('in right-to-left, ArrowLeft on an open branch moves to its first child and ArrowRight back to the parent', async () => {
      render(
        <div dir="rtl">
          <Tree items={items} defaultExpanded={['src']} />
        </div>,
      );
      const src = screen.getByRole('treeitem', { name: /^src/ });
      focusInAct(src);
      await userEvent.keyboard('{ArrowLeft}');
      expect(screen.getByRole('treeitem', { name: /index\.ts/ })).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      expect(src).toHaveFocus();
      expect(src).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('indents a row, and pads its far end, on the sides the reading direction gives', () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    // The second level: 4px, and 16px for the level above it.
    const child = screen.getByRole('treeitem', { name: /index\.ts/ });
    expect(child.style.paddingInlineStart).toBe('20px');
    expect(child.style.paddingLeft).toBe('');
    expect(child).toHaveClass('pe-2');
    expect(child).not.toHaveClass('pr-2');
  });

  it('mirrors the marker of a branch in right-to-left', () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    const open = screen.getByRole('treeitem', { name: /^src/ });
    const closed = screen.getByRole('treeitem', { name: /components/ });
    expect(within(open).getByText('▾')).toHaveClass(FLIP_IN_RTL);
    expect(within(closed).getByText('▸')).toHaveClass(FLIP_IN_RTL);
  });

  it('Home / End jump to first / last visible item', async () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    const src = screen.getByRole('treeitem', { name: /^src/ });
    focusInAct(src);
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('treeitem', { name: /README\.md/ })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('treeitem', { name: /^src/ })).toHaveFocus();
  });

  it('Enter selects the active treeitem', async () => {
    const onValueChange = vi.fn();
    render(<Tree items={items} defaultExpanded={['src']} onValueChange={onValueChange} />);
    const child = screen.getByRole('treeitem', { name: /index\.ts/ });
    focusInAct(child);
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('src/index.ts');
  });

  // Forced colours drop the selected item's background. An outline is how focus
  // shows there, so selection underlines the label instead, to look unlike focus.
  it('in forced colours, outlines the focused row: its ring is a shadow, which that mode drops', () => {
    render(<Tree items={items} defaultExpanded={['src']} />);
    for (const row of screen.getAllByRole('treeitem')) {
      expect(row).toHaveClass('focus-visible:outline-hidden', 'focus-visible:-outline-offset-2');
    }
  });

  it("in forced colours, underlines the selected item's label only", () => {
    render(<Tree items={items} defaultValue="README.md" />);
    expect(screen.getByText('README.md')).toHaveClass('forced-colors:underline');
    expect(screen.getByText('src')).not.toHaveClass('forced-colors:underline');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Tree items={items} defaultExpanded={['src']} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
