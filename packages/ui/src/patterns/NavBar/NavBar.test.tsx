import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';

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
