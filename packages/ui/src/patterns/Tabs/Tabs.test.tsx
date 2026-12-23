import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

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

type LayoutSampleProps = Pick<TabsProps, 'variant' | 'orientation' | 'collapseBelow'>;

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
    expect(tab.lastElementChild).toBe(badge);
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
    expect(tab.lastElementChild).toBe(within(tab).getByText('0'));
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
    expect(tab.childElementCount).toBe(0);
    expect(tab.innerHTML).toBe('Drafts');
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
    expect(tab.childElementCount).toBe(0);
    expect(tab.innerHTML).toBe('All');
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
    expect(row).not.toHaveClass('items-end', 'border-b');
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
