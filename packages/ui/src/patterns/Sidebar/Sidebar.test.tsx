import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';

import { NavItem, NavSection, Sidebar } from './Sidebar';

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

const navigate = vi.fn<(href: string) => void>();

// Behaves as a router's link does: it calls the `onClick` it is given first,
// leaves the click alone when that handler prevented its default, and
// otherwise navigates on the client instead of letting the browser load the
// page.
const NavigatingStub = forwardRef<HTMLAnchorElement, LinkComponentProps>(function NavigatingStub(
  { children, href, onClick, ...props },
  ref,
) {
  return (
    <a
      {...props}
      href={href}
      ref={ref}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

describe('Sidebar', () => {
  it('renders nav items', () => {
    render(
      <Sidebar>
        <NavSection label="Workspace">
          <NavItem icon="⌂" label="Home" active />
          <NavItem icon="◇" label="Graph" badge="3" />
        </NavSection>
      </Sidebar>,
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Graph')).toBeInTheDocument();
  });

  it('marks the active item with aria-current', () => {
    render(
      <Sidebar>
        <NavItem label="Home" active />
      </Sidebar>,
    );
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  it('fires onClick when activated', async () => {
    const onClick = vi.fn();
    render(
      <Sidebar>
        <NavItem label="Graph" onClick={onClick} />
      </Sidebar>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Graph' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Sidebar>
        <NavSection label="Workspace">
          <NavItem icon="⌂" label="Home" active />
          <NavItem icon="◇" label="Graph" badge="3" />
        </NavSection>
      </Sidebar>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('NavSection collapsible', () => {
    it('renders the eyebrow as a button when collapsible', () => {
      render(
        <NavSection label="Workspace" collapsible>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByRole('button', { name: /Workspace/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('toggles open state on click (uncontrolled)', async () => {
      render(
        <NavSection label="Workspace" collapsible>
          <NavItem label="Home" />
        </NavSection>,
      );
      const trigger = screen.getByRole('button', { name: /Workspace/ });
      expect(screen.getByText('Home')).toBeInTheDocument();
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Home')).toBeInTheDocument();
    });

    it('honors defaultOpen={false}', () => {
      render(
        <NavSection label="Workspace" collapsible defaultOpen={false}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByRole('button', { name: /Workspace/ })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
    });

    it('supports controlled open state', async () => {
      const onOpenChange = vi.fn();
      render(
        <NavSection label="Workspace" collapsible open={false} onOpenChange={onOpenChange}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Workspace/ }));
      expect(onOpenChange).toHaveBeenCalledWith(true);
      // Body stays hidden because the parent is the source of truth.
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
    });

    it('renders a static eyebrow when not collapsible (default)', () => {
      render(
        <NavSection label="Workspace">
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.queryByRole('button', { name: /Workspace/ })).not.toBeInTheDocument();
      expect(screen.getByText('Workspace')).toBeInTheDocument();
    });

    it('renders the leading icon', () => {
      render(
        <NavSection label="Workspace" icon={<span data-testid="glyph">⌂</span>}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByTestId('glyph')).toBeInTheDocument();
    });

    it('applies indent padding and rail when indent > 0', () => {
      render(
        <NavSection label="Workspace" indent={12}>
          <NavItem label="Home" />
        </NavSection>,
      );
      const home = screen.getByText('Home');
      // The body is the parent of the NavItem.
      const body = home.closest('button')?.parentElement;
      expect(body).toHaveStyle({ paddingLeft: '12px' });
      expect(body?.className).toContain('border-l');
    });

    it('does not indent or draw a rail when indent is 0', () => {
      render(
        <NavSection label="Workspace">
          <NavItem label="Home" />
        </NavSection>,
      );
      const home = screen.getByText('Home');
      const body = home.closest('button')?.parentElement;
      expect(body).not.toHaveStyle({ paddingLeft: '0px' });
      expect(body?.className).not.toContain('border-l');
    });

    it('has no a11y violations when collapsible', async () => {
      const { container } = render(
        <Sidebar>
          <NavSection label="Workspace" collapsible icon={<span aria-hidden>⌂</span>}>
            <NavItem label="Home" active />
          </NavSection>
        </Sidebar>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

describe('NavItem under a LinkProvider', () => {
  it('renders an internal href through the provider component', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Home" href="/home" active />
        </Sidebar>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/home');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('renders an external href as a plain anchor', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Docs" href="https://example.com/docs" />
        </Sidebar>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).not.toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', 'https://example.com/docs');
  });

  it('marks a disabled href item with aria-disabled', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Billing" href="/billing" disabled />
        </Sidebar>
      </LinkProvider>,
    );
    expect(screen.getByRole('link', { name: 'Billing' })).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('a NavItem link', () => {
  beforeEach(() => navigate.mockReset());

  function renderLink(props: { disabled?: boolean; onClick: () => void }) {
    render(
      <LinkProvider component={NavigatingStub}>
        <Sidebar>
          <NavItem label="Billing" href="/x" {...props} />
        </Sidebar>
      </LinkProvider>,
    );
    return screen.getByRole('link', { name: 'Billing' });
  }

  it('does not navigate or call onClick when it is disabled and clicked', async () => {
    const onClick = vi.fn();
    const link = renderLink({ disabled: true, onClick });
    expect(link).toHaveAttribute('href', '/x');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(link);
    expect(navigate).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not navigate or call onClick when it is disabled and Enter is pressed', async () => {
    const onClick = vi.fn();
    const link = renderLink({ disabled: true, onClick });
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(navigate).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('navigates and calls onClick once when it is enabled and clicked', async () => {
    const onClick = vi.fn();
    const link = renderLink({ onClick });
    expect(link).not.toHaveAttribute('aria-disabled');
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/x');
  });

  it('navigates and calls onClick once when it is enabled and Enter is pressed', async () => {
    const onClick = vi.fn();
    const link = renderLink({ onClick });
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/x');
  });
});

describe('NavItem focus outline', () => {
  // Forced colours drop the box-shadow ring; the transparent outline is
  // repainted there. It is drawn inside the item so a rail that scrolls with
  // no padding does not clip it.
  it('draws a focus outline inside a button item', () => {
    render(<NavItem label="Home" />);
    expect(screen.getByRole('button', { name: 'Home' })).toHaveClass(
      'focus-visible:outline-hidden',
      'focus-visible:-outline-offset-2',
    );
  });

  it('draws a focus outline inside a link item', () => {
    render(<NavItem label="Home" href="/home" />);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass(
      'focus-visible:outline-hidden',
      'focus-visible:-outline-offset-2',
    );
  });
});
