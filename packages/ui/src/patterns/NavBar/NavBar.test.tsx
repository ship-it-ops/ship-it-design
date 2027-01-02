import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../../components/DirectionProvider';
import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { FLIP_IN_RTL } from '../../utils/direction';

import { NavBar, type NavBarItem } from './NavBar';

const Stub = forwardRef<HTMLAnchorElement, LinkComponentProps>(function Stub(
  { children, ...props },
  ref,
) {
  return (
    <a data-router="" {...props} ref={ref}>
      {children}
    </a>
  );
});

const items: NavBarItem[] = [
  { id: 'home', label: 'Home', icon: '⌂', href: '#home' },
  { id: 'graph', label: 'Graph', icon: '◇', badge: '3' },
  {
    id: 'settings',
    label: 'Settings',
    children: [
      { id: 'profile', label: 'Profile', href: '#profile' },
      { id: 'team', label: 'Team' },
    ],
  },
];

describe('NavBar', () => {
  describe('horizontal', () => {
    it('renders all top-level items', () => {
      render(<NavBar items={items} />);
      // Mobile and desktop trees both render — assert on the desktop one.
      expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Graph').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Settings').length).toBeGreaterThan(0);
    });

    it('marks the controlled active item with aria-current', () => {
      render(<NavBar items={items} value="graph" />);
      const graph = screen.getAllByRole('button', { name: /Graph/ })[0]!;
      expect(graph).toHaveAttribute('aria-current', 'page');
    });

    it('fires onValueChange when an item is clicked (uncontrolled)', async () => {
      const onValueChange = vi.fn();
      render(<NavBar items={items} onValueChange={onValueChange} />);
      const graph = screen.getAllByRole('button', { name: /Graph/ })[0]!;
      await userEvent.click(graph);
      expect(onValueChange).toHaveBeenCalledWith('graph');
    });

    it('opens the drawer when the hamburger is clicked', async () => {
      render(<NavBar items={items} brand="Ship-It" />);
      const hamburger = screen.getByRole('button', { name: 'Open navigation' });
      await userEvent.click(hamburger);
      // Drawer renders as a Radix dialog. Look for its role + accessible name.
      expect(await screen.findByRole('dialog', { name: 'Ship-It' })).toBeInTheDocument();
    });

    it('renders a brand slot and an actions slot', () => {
      render(
        <NavBar
          items={items}
          brand={<span>BrandX</span>}
          actions={<button type="button">Account</button>}
        />,
      );
      expect(screen.getAllByText('BrandX').length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: 'Account' }).length).toBeGreaterThan(0);
    });

    it('moves focus between top-level items with arrow keys', async () => {
      render(<NavBar items={items} responsive={false} />);
      // Radix NavigationMenu owns roving tabindex on its top-level items;
      // ArrowRight from a focused item moves focus to the next sibling.
      const home = screen.getByRole('link', { name: /Home/ });
      home.focus();
      expect(home).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      expect(screen.getByRole('button', { name: /Graph/ })).toHaveFocus();
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <NavBar items={items} brand="Ship-It" actions={<button type="button">A</button>} />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('vertical', () => {
    it('renders an aside landmark', () => {
      const { container } = render(<NavBar orientation="vertical" items={items} />);
      // <aside> is the desktop layout; mobile-fallback <header> is also present.
      expect(container.querySelector('aside')).not.toBeNull();
    });

    it('expands a group when its trigger is clicked', async () => {
      render(<NavBar orientation="vertical" items={items} />);
      const settingsGroup = screen.getAllByRole('button', { name: /Settings/ })[0]!;
      expect(settingsGroup).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(settingsGroup);
      expect(settingsGroup).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Profile')).toBeInTheDocument();
    });

    it('auto-expands a group when a descendant is the active item', () => {
      render(<NavBar orientation="vertical" items={items} value="profile" />);
      // Settings group should have aria-expanded=true on first paint.
      const settingsTriggers = screen.getAllByRole('button', { name: /Settings/ });
      const desktopTrigger = settingsTriggers.find(
        (el) => el.getAttribute('aria-expanded') !== null,
      );
      expect(desktopTrigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Profile')).toBeInTheDocument();
    });

    it('auto-expands a previously-collapsed group when value moves into it after mount', () => {
      // Covers the post-mount sync path in `VerticalItem` — the useEffect
      // that opens a group when an external `value` change pushes the
      // active item into a previously-collapsed subtree (e.g. SPA route
      // change). The other auto-expand test only verifies first-paint.
      const { rerender } = render(<NavBar orientation="vertical" items={items} value="home" />);
      const settingsTrigger = screen.getAllByRole('button', { name: /Settings/ })[0]!;
      expect(settingsTrigger).toHaveAttribute('aria-expanded', 'false');

      rerender(<NavBar orientation="vertical" items={items} value="profile" />);
      expect(settingsTrigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Profile')).toBeInTheDocument();
    });

    it('respects controlled value and surfaces aria-current on the active leaf', () => {
      render(<NavBar orientation="vertical" items={items} value="graph" />);
      const graph = screen.getAllByRole('button', { name: /Graph/ })[0]!;
      expect(graph).toHaveAttribute('aria-current', 'page');
    });

    it('skips activation for disabled items', async () => {
      const onValueChange = vi.fn();
      const disabledItems: NavBarItem[] = [
        { id: 'a', label: 'Active' },
        { id: 'b', label: 'Disabled', disabled: true },
      ];
      render(<NavBar orientation="vertical" items={disabledItems} onValueChange={onValueChange} />);
      const disabled = screen.getAllByRole('button', { name: 'Disabled' })[0]!;
      expect(disabled).toBeDisabled();
      await userEvent.click(disabled);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('gives the sidebar list room for the focus rings of its items, and draws the outline of a group button inside it', () => {
      render(<NavBar orientation="vertical" items={items} />);
      // The list scrolls, so it clips whatever overhangs it: the padding holds
      // the 3px rings, and the negative margin gives the room back.
      expect(screen.getByRole('navigation', { name: 'Sidebar navigation' })).toHaveClass(
        'overflow-y-auto',
        'p-[3px]',
        '-m-[3px]',
      );
      const group = screen
        .getAllByRole('button', { name: /Settings/ })
        .find((el) => el.hasAttribute('aria-expanded'));
      expect(group).toHaveClass('focus-visible:-outline-offset-2');
    });

    it('positions the sidebar list, so that a hidden label in it cannot widen the page', () => {
      render(<NavBar orientation="vertical" items={items} />);
      expect(screen.getByRole('navigation', { name: 'Sidebar navigation' })).toHaveClass(
        'relative',
      );
    });

    it("lets a group button's icon slot grow with its icon and not shrink", () => {
      const group = { id: 'a', label: 'Group', icon: '◆', children: [{ id: 'b', label: 'Item' }] };
      render(<NavBar orientation="vertical" items={[group]} />);
      const slot = screen.getByText('◆');
      expect(slot).toHaveClass('min-w-[14px]', 'shrink-0');
      expect(slot).not.toHaveClass('w-[14px]');
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <NavBar
          orientation="vertical"
          items={items}
          brand="Ship-It"
          actions={<button type="button">A</button>}
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it('renders an anchor for href items and a button otherwise', () => {
    render(<NavBar items={items} responsive={false} />);
    const home = screen.getByRole('link', { name: /Home/ });
    expect(home).toHaveAttribute('href', '#home');
    const graph = screen.getByRole('button', { name: /Graph/ });
    expect(graph.tagName).toBe('BUTTON');
  });

  it('omits the mobile fallback when responsive is false', () => {
    render(<NavBar items={items} responsive={false} />);
    expect(screen.queryByRole('button', { name: 'Open navigation' })).not.toBeInTheDocument();
  });

  it('renders dropdown children as anchors with aria-current on the active one', async () => {
    render(<NavBar items={items} responsive={false} value="profile" />);
    const settingsTrigger = screen.getByRole('button', { name: /Settings/ });
    await userEvent.click(settingsTrigger);
    const profile = await screen.findByRole('link', { name: 'Profile' });
    expect(profile).toHaveAttribute('href', '#profile');
    expect(profile).toHaveAttribute('aria-current', 'page');
  });
});

describe('NavBar badges', () => {
  // One item for each place a badge is drawn. Each finds the element that
  // holds the badge.
  const places: [string, (badge: ReactNode) => Promise<HTMLElement>][] = [
    [
      'a horizontal item',
      async (badge) => {
        render(<NavBar items={[{ id: 'inbox', label: 'Inbox', badge }]} responsive={false} />);
        return screen.getByRole('button', { name: /Inbox/ });
      },
    ],
    [
      'a horizontal item with children',
      async (badge) => {
        const children = [{ id: 'unread', label: 'Unread' }];
        const items = [{ id: 'inbox', label: 'Inbox', badge, children }];
        render(<NavBar items={items} responsive={false} />);
        return screen.getByRole('button', { name: /Inbox/ });
      },
    ],
    [
      'a dropdown item',
      async (badge) => {
        const children = [{ id: 'inbox', label: 'Inbox', badge }];
        render(<NavBar items={[{ id: 'mail', label: 'Mail', children }]} responsive={false} />);
        await userEvent.click(screen.getByRole('button', { name: /Mail/ }));
        return screen.findByRole('button', { name: /Inbox/ });
      },
    ],
    [
      'a vertical item',
      async (badge) => {
        const items = [{ id: 'inbox', label: 'Inbox', badge }];
        render(<NavBar orientation="vertical" items={items} responsive={false} />);
        return screen.getByRole('button', { name: /Inbox/ });
      },
    ],
    [
      'a vertical group',
      async (badge) => {
        const children = [{ id: 'unread', label: 'Unread' }];
        const items = [{ id: 'inbox', label: 'Inbox', badge, children }];
        render(<NavBar orientation="vertical" items={items} responsive={false} />);
        return screen.getByRole('button', { name: /Inbox/ });
      },
    ],
  ];

  describe.each(places)('on %s', (_place, renderItem) => {
    it.each([
      ['false', false],
      ['an empty string', ''],
    ])('draws no pill for %s', async (_name, badge) => {
      const item = await renderItem(badge);
      expect(item.querySelector('.font-mono')).toBeNull();
    });

    it('draws 0', async () => {
      const item = await renderItem(0);
      expect(within(item).getByText('0')).toHaveClass('font-mono');
    });
  });
});

describe('NavBar under a LinkProvider', () => {
  const routedItems: NavBarItem[] = [
    { id: 'home', label: 'Home', href: '/home' },
    { id: 'docs', label: 'Docs', href: 'https://example.com/docs' },
    {
      id: 'settings',
      label: 'Settings',
      children: [{ id: 'profile', label: 'Profile', href: '/settings/profile' }],
    },
  ];

  it('renders an internal top-level href through the provider component', () => {
    render(
      <LinkProvider component={Stub}>
        <NavBar items={routedItems} responsive={false} value="home" />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/home');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('renders an internal dropdown href through the provider component', async () => {
    render(
      <LinkProvider component={Stub}>
        <NavBar items={routedItems} responsive={false} value="profile" />
      </LinkProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: /Settings/ }));
    const link = await screen.findByRole('link', { name: 'Profile' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/settings/profile');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('renders an external href as a plain anchor', () => {
    render(
      <LinkProvider component={Stub}>
        <NavBar items={routedItems} responsive={false} />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).not.toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', 'https://example.com/docs');
  });

  it('marks a disabled href item with aria-disabled and prevents its click', async () => {
    const onValueChange = vi.fn();
    render(
      <LinkProvider component={Stub}>
        <NavBar
          items={[{ id: 'billing', label: 'Billing', href: '/billing', disabled: true }]}
          responsive={false}
          onValueChange={onValueChange}
        />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Billing' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    const clicks: MouseEvent[] = [];
    const record = (event: MouseEvent) => clicks.push(event);
    document.addEventListener('click', record);
    try {
      await userEvent.click(link);
    } finally {
      document.removeEventListener('click', record);
    }
    expect(clicks).toHaveLength(1);
    expect(clicks[0]!.defaultPrevented).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('NavBar and the reading direction', () => {
  // Radix writes the direction on the <nav> of its navigation menu.
  const menu = () => within(screen.getByRole('banner')).getByRole('navigation');

  it('draws the horizontal menu right-to-left under a right-to-left DirectionProvider', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <NavBar items={items} responsive={false} />
        </DirectionProvider>
      </div>,
    );
    expect(menu()).toHaveAttribute('dir', 'rtl');
  });

  it('moves to the next top-level item on ArrowLeft under a right-to-left DirectionProvider', async () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <NavBar items={items} responsive={false} />
        </DirectionProvider>
      </div>,
    );
    const home = screen.getByRole('link', { name: /Home/ });
    home.focus();
    expect(home).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('button', { name: /Graph/ })).toHaveFocus();
  });

  it('draws the horizontal menu left-to-right without a provider', () => {
    render(<NavBar items={items} responsive={false} />);
    expect(menu()).toHaveAttribute('dir', 'ltr');
  });

  it("lets the caller's dir win over the provider", () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <NavBar items={items} responsive={false} dir="ltr" />
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('banner')).toHaveAttribute('dir', 'ltr');
    expect(menu()).toHaveAttribute('dir', 'ltr');
  });

  it.each(['horizontal', 'vertical'] as const)(
    'opens the phone drawer of the %s bar on the side reading begins on',
    async (orientation) => {
      render(<NavBar orientation={orientation} items={items} brand="Ship-It" />);
      await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
      const dialog = await screen.findByRole('dialog', { name: 'Ship-It' });
      expect(dialog).toHaveClass('start-0');
      expect(dialog).not.toHaveClass('left-0');
    },
  );

  it('pins the dropdown to the start of the horizontal menu, whichever side that is', async () => {
    render(<NavBar items={items} responsive={false} />);
    await userEvent.click(screen.getByRole('button', { name: /Settings/ }));
    const profile = await screen.findByRole('link', { name: 'Profile' });
    // The viewport's wrapper is the positioned box the dropdown opens in.
    const wrapper = profile.closest('.absolute');
    expect(wrapper).toHaveClass('start-0');
    expect(wrapper).not.toHaveClass('left-0');
    expect(profile).toHaveClass('text-start');
    expect(profile).not.toHaveClass('text-left');
  });

  it('puts the caret of a dropdown after its label, whichever side that is', () => {
    render(<NavBar items={items} responsive={false} />);
    const caret = within(screen.getByRole('button', { name: /Settings/ })).getByText('▾');
    expect(caret).toHaveClass('ms-1');
    expect(caret).not.toHaveClass('ml-1');
  });

  it('draws the border of the vertical bar on its end edge', () => {
    render(<NavBar orientation="vertical" items={items} responsive={false} />);
    const bar = screen.getByRole('complementary', { name: 'Primary navigation' });
    expect(bar).toHaveClass('border-e');
    expect(bar).not.toHaveClass('border-r');
  });

  it('indents a nested list from the start, and mirrors the marker of its group in right-to-left', async () => {
    render(<NavBar orientation="vertical" items={items} responsive={false} />);
    const group = screen.getByRole('button', { name: /Settings/ });
    expect(group).toHaveClass('text-start');
    expect(group).not.toHaveClass('text-left');
    // A transform does not apply to a plain inline box: the marker is an item
    // of the button's flex row.
    expect(group).toHaveClass('flex');
    expect(within(group).getByText('▸')).toHaveClass(FLIP_IN_RTL);

    await userEvent.click(group);
    expect(within(group).getByText('▾')).toHaveClass(FLIP_IN_RTL);
    const list = screen.getByRole('link', { name: 'Profile' }).parentElement;
    expect(list).toHaveClass('ms-[18px]', 'border-s', 'ps-3');
    // One class per negated call: with several, the call passes as soon as one
    // of them is missing.
    expect(list).not.toHaveClass('ml-[18px]');
    expect(list).not.toHaveClass('border-l');
    expect(list).not.toHaveClass('pl-3');
  });
});

describe('NavBar at touch density', () => {
  it('gives the horizontal links, buttons and dropdown items the minimum height', async () => {
    render(<NavBar items={items} responsive={false} />);
    const dropdown = screen.getByRole('button', { name: 'Settings' });
    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass('min-h-[var(--tap-min)]');
    expect(screen.getByRole('button', { name: /Graph/ })).toHaveClass('min-h-[var(--tap-min)]');
    expect(dropdown).toHaveClass('min-h-[var(--tap-min)]');
    await userEvent.click(dropdown);
    expect(await screen.findByRole('link', { name: 'Profile' })).toHaveClass(
      'min-h-[var(--tap-min)]',
    );
    expect(screen.getByRole('button', { name: 'Team' })).toHaveClass('min-h-[var(--tap-min)]');
  });

  it('gives the group buttons of the vertical layout the minimum height', () => {
    render(<NavBar items={items} orientation="vertical" responsive={false} />);
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveClass('min-h-[var(--tap-min)]');
  });
});
