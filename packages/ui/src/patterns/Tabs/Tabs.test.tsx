import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../../components/DirectionProvider';

import { Tab, Tabs, TabsContent, TabsList, type TabsProps } from './Tabs';

function Sample({ variant }: { variant?: 'underline' | 'pill' }) {
  return (
    <Tabs defaultValue="overview" variant={variant}>
      <TabsList aria-label="Sections">
        <Tab value="overview">Overview</Tab>
        <Tab value="properties">Properties</Tab>
      </TabsList>
      <TabsContent value="overview">overview-panel</TabsContent>
      <TabsContent value="properties">properties-panel</TabsContent>
    </Tabs>
  );
}

describe('Tabs', () => {
  it('renders the active panel', () => {
    render(<Sample />);
    expect(screen.getByText('overview-panel')).toBeInTheDocument();
  });

  it('switches panels on click', async () => {
    render(<Sample />);
    await userEvent.click(screen.getByRole('tab', { name: 'Properties' }));
    expect(screen.getByText('properties-panel')).toBeInTheDocument();
  });

  it('has no a11y violations (underline)', async () => {
    const { container } = render(<Sample />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (pill)', async () => {
    const { container } = render(<Sample variant="pill" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

type LayoutSampleProps = Pick<
  TabsProps,
  'variant' | 'orientation' | 'collapseBelow' | 'overflow' | 'dir'
>;

function LayoutSample(props: LayoutSampleProps) {
  return (
    <Tabs defaultValue="overview" {...props}>
      <TabsList aria-label="Sections">
        <Tab value="overview">Overview</Tab>
        <Tab value="properties">Properties</Tab>
        <Tab value="history">History</Tab>
      </TabsList>
      <TabsContent value="overview">overview-panel</TabsContent>
      <TabsContent value="properties">properties-panel</TabsContent>
      <TabsContent value="history">history-panel</TabsContent>
    </Tabs>
  );
}

/** The parts of a rendered Tabs: the root, its tab list, the tabs and the active panel. */
function parts(container: HTMLElement) {
  const scope = within(container);
  return {
    root: container.firstElementChild as HTMLElement,
    list: scope.getByRole('tablist'),
    tabs: scope.getAllByRole('tab'),
    panel: scope.getByRole('tabpanel'),
  };
}

/** A `window.matchMedia` stand-in whose lists match only the exact query `matching`. */
function matchMediaMatching(matching: string | null) {
  return vi.fn((query: string) => ({
    matches: query === matching,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

/**
 * A `window.matchMedia` stand-in for a window that changes width: every call
 * returns the same list, whose `matches` the test sets, and the list keeps the
 * listener given to `addEventListener('change', …)` for the test to call.
 */
function changingMatchMedia() {
  const list = {
    matches: false,
    media: '',
    onchange: null,
    changeListener: undefined as (() => void) | undefined,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((type: string, listener: () => void) => {
      if (type === 'change') list.changeListener = listener;
    }),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  const matchMedia = vi.fn((query: string) => {
    list.media = query;
    return list;
  });
  return { list, matchMedia };
}

describe('Tabs layout', () => {
  const setupMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = setupMatchMedia;
  });

  describe('horizontal', () => {
    it('renders no data-tabs-layout and no tabs-vertical classes, and no wrapper around the list', () => {
      const { container } = render(<LayoutSample />);
      const { root, list } = parts(container);
      expect(container.querySelector('[data-tabs-layout]')).toBeNull();
      expect(container.innerHTML).not.toContain('tabs-vertical:');
      expect(list.parentElement).toBe(root);
      expect(list).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it.each([{ orientation: undefined }, { orientation: 'horizontal' as const }])(
      'ignores collapseBelow when orientation is $orientation',
      ({ orientation }) => {
        const { container } = render(<LayoutSample orientation={orientation} collapseBelow="md" />);
        const { root, list } = parts(container);
        expect(container.querySelector('[data-tabs-layout]')).toBeNull();
        expect(list.parentElement).toBe(root);
      },
    );
  });

  describe('orientation="vertical"', () => {
    it('marks the root, list, tabs and panel vertical and styles them with tabs-vertical classes', () => {
      const { container } = render(<LayoutSample orientation="vertical" />);
      const { root, list, tabs, panel } = parts(container);
      for (const element of [root, list, ...tabs, panel]) {
        expect(element).toHaveAttribute('data-tabs-layout', 'vertical');
      }
      expect(root).toHaveClass('tabs-vertical:flex-row', 'tabs-vertical:gap-6');
      expect(list).toHaveClass('tabs-vertical:flex-col', 'tabs-vertical:border-e');
      for (const tab of tabs) {
        expect(tab).toHaveClass('tabs-vertical:border-e-2', 'tabs-vertical:justify-start');
      }
      expect(panel).toHaveClass('tabs-vertical:flex-1', 'tabs-vertical:min-w-0');
    });

    it('puts no scroller around the list', () => {
      const { container } = render(<LayoutSample orientation="vertical" />);
      const { root, list } = parts(container);
      expect(list.parentElement).toBe(root);
      expect(list).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('lets the pill list keep its own height beside the panel', () => {
      const { container } = render(<LayoutSample orientation="vertical" variant="pill" />);
      const { list, tabs } = parts(container);
      expect(list).toHaveClass('tabs-vertical:flex-col', 'tabs-vertical:self-start');
      expect(tabs[0]).toHaveClass('tabs-vertical:justify-start');
    });

    it('moves focus with ArrowDown', async () => {
      const user = userEvent.setup();
      render(<LayoutSample orientation="vertical" />);
      await user.tab();
      expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('tab', { name: 'Properties' })).toHaveFocus();
    });

    it('has no a11y violations', async () => {
      const { container } = render(<LayoutSample orientation="vertical" />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('orientation="vertical" collapseBelow="md"', () => {
    describe.each([
      { stub: 'the setup stub, which never matches', matching: null },
      { stub: 'a stub matching (min-width: 48rem)', matching: '(min-width: 48rem)' },
    ])('with $stub', ({ matching }) => {
      beforeEach(() => {
        if (matching !== null) {
          window.matchMedia = matchMediaMatching(matching) as unknown as typeof window.matchMedia;
        }
      });

      it('marks every part vertical-md and keeps the tabs-vertical classes', () => {
        const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
        const { root, list, tabs, panel } = parts(container);
        for (const element of [root, list, ...tabs, panel]) {
          expect(element).toHaveAttribute('data-tabs-layout', 'vertical-md');
        }
        expect(root).toHaveClass('tabs-vertical:flex-row');
        expect(list).toHaveClass('tabs-vertical:flex-col');
        for (const tab of tabs) {
          expect(tab).toHaveClass('tabs-vertical:border-e-2', 'shrink-0', 'whitespace-nowrap');
        }
      });

      it('wraps the list in a scroller that is a child of the root', () => {
        const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
        const { root, list } = parts(container);
        const scroller = list.parentElement;
        expect(scroller).not.toBe(root);
        expect(scroller?.parentElement).toBe(root);
        expect(scroller).toHaveAttribute('data-tabs-layout', 'vertical-md');
        expect(scroller).toHaveClass('overflow-x-auto', 'tabs-vertical:overflow-visible');
        expect(list).toHaveClass('w-max', 'min-w-full', 'tabs-vertical:w-auto');
      });
    });

    it('keeps aria-label, className and ref on the tab list inside the scroller', () => {
      const ref = { current: null as HTMLDivElement | null };
      render(
        <Tabs defaultValue="a" orientation="vertical" collapseBelow="md">
          <TabsList ref={ref} aria-label="Sections" className="custom-list">
            <Tab value="a">A</Tab>
          </TabsList>
          <TabsContent value="a">a-panel</TabsContent>
        </Tabs>,
      );
      const list = screen.getByRole('tablist', { name: 'Sections' });
      expect(ref.current).toBe(list);
      expect(list).toHaveClass('custom-list');
      expect(list.parentElement).not.toHaveClass('custom-list');
    });

    it('gives a pill list no stretching width classes', () => {
      const { container } = render(
        <LayoutSample orientation="vertical" collapseBelow="md" variant="pill" />,
      );
      const { list } = parts(container);
      expect(list).not.toHaveClass('w-max');
      expect(list.parentElement).toHaveClass('overflow-x-auto');
    });

    it('is vertical for the keyboard when the 48rem query matches', async () => {
      window.matchMedia = matchMediaMatching(
        '(min-width: 48rem)',
      ) as unknown as typeof window.matchMedia;
      const user = userEvent.setup();
      const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
      expect(parts(container).list).toHaveAttribute('aria-orientation', 'vertical');
      await user.tab();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('tab', { name: 'Properties' })).toHaveFocus();
    });

    it('is horizontal for the keyboard when the query does not match', async () => {
      const user = userEvent.setup();
      const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
      expect(parts(container).list).toHaveAttribute('aria-orientation', 'horizontal');
      await user.tab();
      expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus();
      await user.keyboard('{ArrowRight}');
      expect(screen.getByRole('tab', { name: 'Properties' })).toHaveFocus();
    });

    it('turns vertical for the keyboard when the window widens past 48rem', async () => {
      const { list: mediaList, matchMedia } = changingMatchMedia();
      window.matchMedia = matchMedia as unknown as typeof window.matchMedia;
      const user = userEvent.setup();
      const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
      const { list } = parts(container);
      expect(list).toHaveAttribute('aria-orientation', 'horizontal');

      mediaList.matches = true;
      act(() => mediaList.changeListener?.());

      expect(list).toHaveAttribute('aria-orientation', 'vertical');
      await user.tab();
      expect(screen.getByRole('tab', { name: 'Overview' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('tab', { name: 'Properties' })).toHaveFocus();
    });

    it('renders horizontal on the server, whatever the window says', () => {
      window.matchMedia = matchMediaMatching(
        '(min-width: 48rem)',
      ) as unknown as typeof window.matchMedia;
      const markup = renderToString(<LayoutSample orientation="vertical" collapseBelow="md" />);
      expect(markup).toContain('aria-orientation="horizontal"');
      expect(markup).not.toContain('aria-orientation="vertical"');
      expect(markup).toContain('data-tabs-layout="vertical-md"');
    });

    it('has no a11y violations', async () => {
      const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('inside a flex row or a grid', () => {
    it.each([
      { collapseBelow: 'sm' as const },
      { collapseBelow: 'md' as const },
      { collapseBelow: 'lg' as const },
    ])(
      'lets a Tabs folding below $collapseBelow shrink, so its strip scrolls: the root has min-w-0',
      ({ collapseBelow }) => {
        const { container } = render(
          <LayoutSample orientation="vertical" collapseBelow={collapseBelow} />,
        );
        expect(parts(container).root).toHaveClass('min-w-0');
      },
    );

    it.each([
      { name: 'a horizontal Tabs', props: {} },
      {
        name: 'a horizontal Tabs given collapseBelow',
        props: { orientation: 'horizontal' as const, collapseBelow: 'md' as const },
      },
      { name: 'a plain vertical Tabs', props: { orientation: 'vertical' as const } },
    ])('gives $name no min-w-0 on its root', ({ props }) => {
      const { container } = render(<LayoutSample {...props} />);
      expect(parts(container).root).not.toHaveClass('min-w-0');
    });
  });

  describe('media queries', () => {
    it.each([
      { collapseBelow: 'sm' as const, query: '(min-width: 40rem)' },
      { collapseBelow: 'md' as const, query: '(min-width: 48rem)' },
      { collapseBelow: 'lg' as const, query: '(min-width: 64rem)' },
    ])(
      'collapseBelow="$collapseBelow" asks for $query and lays out as vertical-$collapseBelow',
      ({ collapseBelow, query }) => {
        const spy = matchMediaMatching(query);
        window.matchMedia = spy as unknown as typeof window.matchMedia;
        const { container } = render(
          <LayoutSample orientation="vertical" collapseBelow={collapseBelow} />,
        );
        expect(spy).toHaveBeenCalledWith(query);
        expect(spy.mock.calls.every(([asked]) => asked === query)).toBe(true);
        const { root, list } = parts(container);
        expect(root).toHaveAttribute('data-tabs-layout', `vertical-${collapseBelow}`);
        expect(list).toHaveAttribute('aria-orientation', 'vertical');
      },
    );

    it('never calls matchMedia for a horizontal Tabs or a plain vertical one', () => {
      const spy = matchMediaMatching(null);
      window.matchMedia = spy as unknown as typeof window.matchMedia;
      render(<LayoutSample />);
      render(<LayoutSample orientation="vertical" />);
      expect(spy).not.toHaveBeenCalled();
    });

    it('renders without matchMedia, folding a collapsible Tabs to horizontal', () => {
      window.matchMedia = undefined as unknown as typeof window.matchMedia;
      expect(() => render(<LayoutSample />)).not.toThrow();
      let collapsible: HTMLElement | undefined;
      expect(() => {
        collapsible = render(<LayoutSample orientation="vertical" collapseBelow="md" />).container;
      }).not.toThrow();
      expect(parts(collapsible as HTMLElement).list).toHaveAttribute(
        'aria-orientation',
        'horizontal',
      );
    });
  });
});

function IssuesSample(props: LayoutSampleProps) {
  return (
    <Tabs defaultValue="open" {...props}>
      <TabsList aria-label="Issues" actions={<button type="button">New issue</button>}>
        <Tab value="open" badge={12}>
          Open
        </Tab>
        <Tab value="closed" badge={3}>
          Closed
        </Tab>
        <Tab value="all">All</Tab>
      </TabsList>
      <TabsContent value="open">open-panel</TabsContent>
      <TabsContent value="closed">closed-panel</TabsContent>
      <TabsContent value="all">all-panel</TabsContent>
    </Tabs>
  );
}

/** The row that holds the list (or its scroller) and the actions, and the element holding the actions. */
function actionParts(container: HTMLElement) {
  const action = within(container).getByRole('button', { name: 'New issue' });
  const actions = action.parentElement as HTMLElement;
  return { action, actions, row: actions.parentElement as HTMLElement };
}

describe('Tab badge', () => {
  it('renders the badge inside its tab, after the label, and names the tab with it', () => {
    render(<IssuesSample />);
    const tab = screen.getByRole('tab', { name: 'Open 12' });
    const badge = within(tab).getByText('12');
    expect(tab.querySelector(':scope > span')).toBe(badge);
  });

  it('renders a badge of 0', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <Tab value="a" badge={0}>
            Drafts
          </Tab>
        </TabsList>
        <TabsContent value="a">a-panel</TabsContent>
      </Tabs>,
    );
    const tab = screen.getByRole('tab', { name: 'Drafts 0' });
    expect(tab.querySelector(':scope > span')).toBe(within(tab).getByText('0'));
  });

  it.each([
    { name: 'false, as badge={count > 0 && count} passes for 0', badge: false },
    { name: 'an empty string', badge: '' },
  ])('renders no badge for $name', ({ badge }) => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <Tab value="a" badge={badge}>
            Drafts
          </Tab>
        </TabsList>
        <TabsContent value="a">a-panel</TabsContent>
      </Tabs>,
    );
    const tab = screen.getByRole('tab', { name: 'Drafts' });
    // The tap area is the only element beside the label.
    expect(tab.querySelectorAll(':scope > :not([data-tap-area])')).toHaveLength(0);
    expect(tab.textContent).toBe('Drafts');
  });

  it('leaves the badge out with asChild, so the single child stays the tab', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <Tab value="a" asChild badge={3}>
            <button type="button" className="own-tab">
              A
            </button>
          </Tab>
        </TabsList>
        <TabsContent value="a">a-panel</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'A' })).toHaveClass('own-tab');
    expect(screen.queryByText('3')).toBeNull();
  });

  it('hands its single child to asChild when it has no badge', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <Tab value="a" asChild>
            <button type="button" className="own-tab">
              A
            </button>
          </Tab>
        </TabsList>
        <TabsContent value="a">a-panel</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'A' })).toHaveClass('own-tab');
  });

  it('renders no extra element in a tab without a badge', () => {
    render(<IssuesSample />);
    const tab = screen.getByRole('tab', { name: 'All' });
    // The tap area is the only element beside the label.
    expect(tab.querySelectorAll(':scope > :not([data-tap-area])')).toHaveLength(0);
    expect(tab.textContent).toBe('All');
  });
});

describe('TabsList actions', () => {
  const setupMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = setupMatchMedia;
  });

  it('renders the actions outside the tablist, which keeps ref and className', () => {
    const ref = { current: null as HTMLDivElement | null };
    const { container } = render(
      <Tabs defaultValue="a">
        <TabsList
          ref={ref}
          aria-label="Sections"
          className="custom-list"
          actions={<button type="button">New issue</button>}
        >
          <Tab value="a">A</Tab>
        </TabsList>
        <TabsContent value="a">a-panel</TabsContent>
      </Tabs>,
    );
    const list = screen.getByRole('tablist', { name: 'Sections' });
    const { action, actions, row } = actionParts(container);
    expect(list).not.toContainElement(action);
    expect(ref.current).toBe(list);
    expect(list).toHaveClass('custom-list');
    expect(row).not.toHaveClass('custom-list');
    expect(list.parentElement).toBe(row);
    expect(row.parentElement).toBe(container.firstElementChild);
    expect(row.lastElementChild).toBe(actions);
    expect(actions).toHaveClass('shrink-0');
  });

  it.each([{ variant: 'underline' as const }, { variant: 'pill' as const }])(
    'puts no row around a $variant list without actions',
    ({ variant }) => {
      const { container } = render(<LayoutSample variant={variant} />);
      const { root, list } = parts(container);
      expect(list.parentElement).toBe(root);
      expect(root.firstElementChild).toBe(list);
    },
  );

  it('puts no row around a folding list without actions, only its scroller', () => {
    const { container } = render(<LayoutSample orientation="vertical" collapseBelow="md" />);
    const { root, list } = parts(container);
    expect(list.parentElement?.parentElement).toBe(root);
  });

  it('runs the underline baseline under the actions: the row has border-b, the list border-b-0', () => {
    const { container } = render(<IssuesSample />);
    const { list } = parts(container);
    const { row } = actionParts(container);
    expect(row).toHaveClass('flex', 'items-end', 'justify-between', 'border-b', 'border-border');
    expect(list).toHaveClass('border-b-0');
    expect(list).not.toHaveClass('border-b');
  });

  it('centres the pill actions and draws no border', () => {
    const { container } = render(<IssuesSample variant="pill" />);
    const { list } = parts(container);
    const { row } = actionParts(container);
    expect(row).toHaveClass('flex', 'items-center', 'justify-between');
    expect(row).not.toHaveClass('items-end');
    expect(row).not.toHaveClass('border-b');
    expect(list).not.toHaveClass('border-b-0');
  });

  it('marks the row vertical and keeps the actions directly below the list', () => {
    const { container } = render(<IssuesSample orientation="vertical" />);
    const { root, list } = parts(container);
    const { actions, row } = actionParts(container);
    expect(row).toHaveAttribute('data-tabs-layout', 'vertical');
    expect(row.parentElement).toBe(root);
    expect(list.parentElement).toBe(row);
    expect(row).toHaveClass(
      'tabs-vertical:flex-col',
      'tabs-vertical:items-stretch',
      'tabs-vertical:justify-start',
      'tabs-vertical:border-b-0',
    );
    expect(list).toHaveClass('border-b-0', 'tabs-vertical:border-e');
    expect(actions).toHaveClass('tabs-vertical:pb-0');
  });

  it('puts the scroller inside the row when the layout folds', () => {
    const { container } = render(<IssuesSample orientation="vertical" collapseBelow="md" />);
    const { root, list } = parts(container);
    const { row } = actionParts(container);
    const scroller = list.parentElement as HTMLElement;
    expect(scroller).toHaveClass('overflow-x-auto', 'min-w-0', 'flex-1', 'tabs-vertical:flex-none');
    expect(scroller.parentElement).toBe(row);
    expect(row.parentElement).toBe(root);
    expect(row).toHaveAttribute('data-tabs-layout', 'vertical-md');
  });

  it.each([
    { name: 'underline', props: {} },
    { name: 'pill', props: { variant: 'pill' as const } },
    { name: 'vertical', props: { orientation: 'vertical' as const } },
    {
      name: 'vertical collapseBelow="md"',
      props: { orientation: 'vertical' as const, collapseBelow: 'md' as const },
    },
  ])('has no a11y violations with badges and actions ($name)', async ({ props }) => {
    const { container } = render(<IssuesSample {...props} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Tabs overflow="scroll"', () => {
  it.each([{ variant: 'underline' as const }, { variant: 'pill' as const }])(
    'puts the $variant list in one scroller under a root that can shrink',
    ({ variant }) => {
      const { container } = render(<LayoutSample overflow="scroll" variant={variant} />);
      const { root, list, tabs } = parts(container);
      const scroller = list.parentElement as HTMLElement;
      expect(scroller).not.toBe(root);
      expect(scroller.parentElement).toBe(root);
      expect(container.querySelectorAll('.overflow-x-auto')).toHaveLength(1);
      expect(scroller).toHaveClass('overflow-x-auto', 'relative');
      expect(root).toHaveClass('min-w-0');
      for (const tab of tabs) expect(tab).toHaveClass('shrink-0', 'whitespace-nowrap');
      expect(container.querySelector('[data-tabs-layout]')).toBeNull();
    },
  );

  it('does not let a Tabs of limited height squash the scroller', () => {
    const { container } = render(<LayoutSample overflow="scroll" />);
    const scroller = parts(container).list.parentElement;
    expect(scroller).toHaveClass('min-h-fit');
    // It would keep the width too, in a row the application puts the list in.
    expect(scroller).not.toHaveClass('shrink-0');
  });

  it('runs the underline under every tab', () => {
    const { container } = render(<LayoutSample overflow="scroll" />);
    expect(parts(container).list).toHaveClass('w-max', 'min-w-full', 'border-b');
  });

  it('puts the scroller beside the actions, which do not scroll', () => {
    const { container } = render(<IssuesSample overflow="scroll" />);
    const { list } = parts(container);
    const { actions, row } = actionParts(container);
    const scroller = list.parentElement as HTMLElement;
    expect(scroller).toHaveClass('overflow-x-auto', 'min-w-0', 'flex-1');
    expect(scroller).not.toContainElement(actions);
    expect(scroller.parentElement).toBe(row);
  });

  it('renders the same markup for overflow="visible" as without it, and no scroller', () => {
    // Radix numbers its ids per render, so they are left out of the comparison.
    const markup = (container: HTMLElement) =>
      container.innerHTML.replace(/ (id|aria-controls|aria-labelledby)="[^"]*"/g, '');
    const plain = render(<LayoutSample />).container;
    const visible = render(<LayoutSample overflow="visible" />).container;
    expect(markup(visible)).toBe(markup(plain));
    expect(visible.querySelector('.overflow-x-auto')).toBeNull();
  });

  it('has no effect on a vertical Tabs', () => {
    const { container } = render(<LayoutSample orientation="vertical" overflow="scroll" />);
    const { root, list, tabs } = parts(container);
    expect(list.parentElement).toBe(root);
    expect(root).not.toHaveClass('min-w-0');
    expect(tabs[0]).not.toHaveClass('shrink-0');
  });

  it('has no a11y violations with badges and actions', async () => {
    const { container } = render(<IssuesSample overflow="scroll" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Tabs space under the list', () => {
  const gapClasses = (element: HTMLElement) =>
    Array.from(element.classList).filter((name) => name.includes('gap-'));

  it.each([
    { variant: 'underline' as const, gap: 'gap-[var(--strip-space,12px)]' },
    { variant: 'pill' as const, gap: 'gap-[var(--strip-space,0px)]' },
  ])('comes from --strip-space, with a default for $variant', ({ variant, gap }) => {
    const { container } = render(<LayoutSample variant={variant} />);
    expect(gapClasses(parts(container).root)).toEqual([gap]);
  });

  it.each([{ variant: 'underline' as const }, { variant: 'pill' as const }])(
    "is replaced by a caller's gap class for $variant",
    ({ variant }) => {
      const { container } = render(<Tabs variant={variant} className="gap-8" />);
      expect(gapClasses(container.firstElementChild as HTMLElement)).toEqual(['gap-8']);
    },
  );

  it.each([{ variant: 'underline' as const }, { variant: 'pill' as const }])(
    'keeps the fixed gap beside the column of a vertical $variant Tabs',
    ({ variant }) => {
      const { container } = render(<LayoutSample variant={variant} orientation="vertical" />);
      expect(parts(container).root).toHaveClass('tabs-vertical:gap-6');
    },
  );
});

describe('Tabs bringing the active tab into view', () => {
  /*
   * jsdom lays nothing out: every tab is 80px wide and starts 100px after the
   * one before it, in a strip `stripWidth` wide.
   */
  const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
  let stripWidth = 200;

  /** The callbacks of the live resize observers. `resize()` stands for a change of size. */
  const resizeCallbacks = new Set<() => void>();
  const resize = () => act(() => resizeCallbacks.forEach((callback) => callback()));

  class ResizeObserverStub {
    constructor(private callback: () => void) {}
    observe() {
      resizeCallbacks.add(this.callback);
    }
    unobserve() {}
    disconnect() {
      resizeCallbacks.delete(this.callback);
    }
  }

  const tabIndexOf = (element: HTMLElement) =>
    Array.from(element.closest('[role="tablist"]')?.querySelectorAll('[role="tab"]') ?? []).indexOf(
      element,
    );

  beforeEach(() => {
    stripWidth = 200;
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => stripWidth);
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return Math.max(tabIndexOf(this), 0) * 100;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resizeCallbacks.clear();
  });

  type StripProps = Omit<TabsProps, 'children'> & { tabs?: string[]; badge?: number };

  function Strip({ tabs = names, badge, ...props }: StripProps) {
    return (
      <Tabs overflow="scroll" {...props}>
        <TabsList aria-label="Sections">
          {tabs.map((name) => (
            <Tab key={name} value={name} badge={badge}>
              {name}
            </Tab>
          ))}
        </TabsList>
        {tabs.map((name) => (
          <TabsContent key={name} value={name}>
            {name} panel
          </TabsContent>
        ))}
      </Tabs>
    );
  }

  const strip = () => screen.getByRole('tablist').parentElement as HTMLElement;
  /** Lets the mutation observers, which run in a microtask, answer what just changed. */
  const observed = () => act(async () => {});

  it.each([
    { name: 'a horizontal Tabs', props: {} },
    {
      name: 'the folded strip of a vertical one',
      props: { orientation: 'vertical' as const, collapseBelow: 'md' as const },
    },
  ])('centres the active tab of $name on mount, without scrollIntoView', ({ props }) => {
    const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    render(<Strip defaultValue="Four" {...props} />);
    // The tab runs from 300 to 380, so its middle, 340, goes to the middle of 200.
    expect(strip().scrollLeft).toBe(240);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('moves the strip when an uncontrolled tab is chosen', async () => {
    render(<Strip defaultValue="One" />);
    expect(strip().scrollLeft).toBe(0);
    await userEvent.click(screen.getByRole('tab', { name: 'Four' }));
    await waitFor(() => expect(strip().scrollLeft).toBe(240));
  });

  it('moves the strip when the value of a controlled Tabs changes', async () => {
    const { rerender } = render(<Strip value="One" />);
    rerender(<Strip value="Six" />);
    // Clamped to the end of the strip.
    await waitFor(() => expect(strip().scrollLeft).toBe(400));
  });

  it('stays where the user scrolled it when only a data-state changes', async () => {
    render(<Strip defaultValue="Four" />);
    strip().scrollLeft = 0;
    // As a tooltip trigger wrapped around a tab does on hover.
    screen.getByRole('tab', { name: 'One' }).setAttribute('data-state', 'delayed-open');
    screen.getByRole('tab', { name: 'Four' }).setAttribute('data-state', 'delayed-open');
    await observed();
    expect(strip().scrollLeft).toBe(0);
  });

  it('brings the active tab back into view when a tab is added or removed', async () => {
    const { rerender } = render(<Strip defaultValue="Four" />);
    strip().scrollLeft = 0;
    rerender(<Strip defaultValue="Four" tabs={['Zero', ...names]} />);
    await waitFor(() => expect(strip().scrollLeft).toBe(340));
    strip().scrollLeft = 0;
    rerender(<Strip defaultValue="Four" />);
    await waitFor(() => expect(strip().scrollLeft).toBe(240));
  });

  it('stays where the user scrolled it when a tab only gets a badge', async () => {
    const { rerender } = render(<Strip defaultValue="Four" />);
    strip().scrollLeft = 0;
    rerender(<Strip defaultValue="Four" badge={3} />);
    await observed();
    expect(screen.getByRole('tab', { name: 'Four 3' })).toBeInTheDocument();
    expect(strip().scrollLeft).toBe(0);
  });

  it('brings the active tab into view when the strip changes width, and only then', () => {
    stripWidth = 600;
    render(<Strip defaultValue="Four" />);
    expect(strip().scrollLeft).toBe(0);
    stripWidth = 200;
    resize();
    expect(strip().scrollLeft).toBe(240);
    strip().scrollLeft = 0;
    resize();
    expect(strip().scrollLeft).toBe(0);
  });

  it('works where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    render(<Strip defaultValue="Four" />);
    expect(strip().scrollLeft).toBe(240);
  });

  it('stops watching when it unmounts', () => {
    const { unmount } = render(<Strip defaultValue="Four" />);
    expect(resizeCallbacks.size).toBeGreaterThan(0);
    unmount();
    expect(resizeCallbacks.size).toBe(0);
  });

  it('watches nothing without a strip that scrolls', () => {
    render(<Strip overflow="visible" defaultValue="Four" />);
    expect(resizeCallbacks.size).toBe(0);
  });
});

describe('Tabs reading direction', () => {
  afterEach(() => {
    // Unmount first: a Tabs still mounted would follow the attribute as it goes, outside `act`.
    cleanup();
    document.documentElement.removeAttribute('dir');
  });

  /** The Tabs root, which Radix writes `dir` on. With no scroller the tab list is its child. */
  const root = () => screen.getByRole('tablist').parentElement;

  it('is left-to-right with no provider and no dir on html', () => {
    render(<LayoutSample />);
    expect(root()).toHaveAttribute('dir', 'ltr');
  });

  it('follows a DirectionProvider', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <LayoutSample />
        </DirectionProvider>
      </div>,
    );
    expect(root()).toHaveAttribute('dir', 'rtl');
  });

  it('follows dir on html with no provider', () => {
    document.documentElement.dir = 'rtl';
    render(<LayoutSample />);
    expect(root()).toHaveAttribute('dir', 'rtl');
  });

  it("keeps a caller's dir inside a provider of the other direction", () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <LayoutSample dir="ltr" />
        </DirectionProvider>
      </div>,
    );
    expect(root()).toHaveAttribute('dir', 'ltr');
  });
});

describe('Tabs at touch density', () => {
  it.each(['underline', 'pill'] as const)(
    'gives every %s tab the minimum height, and a tap area that does not draw it wider',
    (variant) => {
      render(<Sample variant={variant} />);
      for (const tab of screen.getAllByRole('tab')) {
        expect(tab).toHaveClass('min-h-[var(--tap-min)]', 'items-center', 'relative', 'isolate');
        // Behind the label, so what the label holds still gets the pointer.
        expect(tab.querySelector('[data-tap-area]')).toHaveClass(
          'absolute',
          '-z-1',
          'w-[max(100%,var(--tap-area))]',
        );
        // Last and no `span`, so a caller's `[&>span]` or `:first-child` does not find it.
        expect(tab.lastElementChild).toHaveAttribute('data-tap-area');
        expect(tab.querySelector(':scope > span')).toBeNull();
        // The caller may draw with it.
        expect(tab.className).not.toContain('after:');
        // A tab stretched by its caller keeps its label at the start.
        expect(tab).not.toHaveClass('min-w-[var(--tap-min)]');
        expect(tab).not.toHaveClass('justify-center');
      }
    },
  );
});
