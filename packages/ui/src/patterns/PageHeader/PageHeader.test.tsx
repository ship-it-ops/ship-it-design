import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Button } from '../../components/Button';
import { Breadcrumbs, Crumb } from '../Breadcrumbs';

import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('renders the title as a level-1 heading by default', () => {
    render(<PageHeader title="Services" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Services' })).toBeInTheDocument();
  });

  it('renders the title at the level given by titleAs', () => {
    render(<PageHeader title="Services" titleAs="h2" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Services' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it.each([
    ['sm', 'text-h4'],
    ['md', 'text-h3'],
    ['lg', 'text-h2'],
  ] as const)('size="%s" sets the title to %s', (size, cls) => {
    render(<PageHeader title="Services" size={size} />);
    const heading = screen.getByRole('heading', { name: 'Services' });
    expect(heading).toHaveClass(cls);
    for (const other of ['text-h4', 'text-h3', 'text-h2'].filter((c) => c !== cls)) {
      expect(heading).not.toHaveClass(other);
    }
  });

  it('uses the md title size by default', () => {
    render(<PageHeader title="Services" />);
    expect(screen.getByRole('heading', { name: 'Services' })).toHaveClass('text-h3');
  });

  it('renders every optional part when given', () => {
    render(
      <PageHeader
        title="payment-webhook"
        eyebrow="Service"
        description="Receives payment events and records them."
        breadcrumbs={
          <Breadcrumbs>
            <Crumb href="/">Workspace</Crumb>
            <Crumb>payment-webhook</Crumb>
          </Breadcrumbs>
        }
        backLink={<a href="/services">Back to services</a>}
        actions={<button type="button">Edit</button>}
        meta={<span>Updated today</span>}
      >
        <div>Tabs go here</div>
      </PageHeader>,
    );
    expect(screen.getByText('Service')).toBeInTheDocument();
    expect(screen.getByText('Receives payment events and records them.')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to services' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByText('Updated today')).toBeInTheDocument();
    expect(screen.getByText('Tabs go here')).toBeInTheDocument();
  });

  it('places the parts in order: back link, breadcrumbs, title row, children', () => {
    const { container } = render(
      <PageHeader
        title="payment-webhook"
        breadcrumbs={
          <Breadcrumbs noStructuredData>
            <Crumb href="/">Workspace</Crumb>
            <Crumb>payment-webhook</Crumb>
          </Breadcrumbs>
        }
        backLink={<a href="/services">Back to services</a>}
        actions={<button type="button">Edit</button>}
      >
        <div>Tabs go here</div>
      </PageHeader>,
    );
    const parts = Array.from(container.firstElementChild!.children);
    expect(parts).toHaveLength(4);
    expect(parts[0]).toContainElement(screen.getByRole('link', { name: 'Back to services' }));
    expect(parts[1]).toContainElement(screen.getByRole('navigation', { name: 'Breadcrumb' }));
    expect(parts[2]).toContainElement(screen.getByRole('heading', { name: 'payment-webhook' }));
    expect(parts[2]).toContainElement(screen.getByRole('button', { name: 'Edit' }));
    expect(parts[3]).toContainElement(screen.getByText('Tabs go here'));
  });

  it('renders no wrapper for a part that is not given', () => {
    const { container } = render(<PageHeader title="Services" />);
    const root = container.firstElementChild!;
    expect(root.children).toHaveLength(1);
    const row = root.firstElementChild!;
    expect(row.children).toHaveLength(1);
    const titleBlock = row.firstElementChild!;
    expect(titleBlock.children).toHaveLength(1);
    expect(titleBlock.firstElementChild).toBe(screen.getByRole('heading', { name: 'Services' }));
  });

  it('puts the eyebrow, description and meta in the title block and the actions beside it', () => {
    const { container } = render(
      <PageHeader
        title="Services"
        eyebrow="Workspace"
        description="Every service."
        meta={<span>12 services</span>}
        actions={<button type="button">New service</button>}
      />,
    );
    const row = container.firstElementChild!.firstElementChild!;
    expect(row.children).toHaveLength(2);
    const [titleBlock, actions] = Array.from(row.children);
    expect(titleBlock!.children).toHaveLength(4);
    expect(titleBlock).toContainElement(screen.getByText('Workspace'));
    expect(titleBlock).toContainElement(screen.getByText('Every service.'));
    expect(titleBlock).toContainElement(screen.getByText('12 services'));
    expect(actions).toContainElement(screen.getByRole('button', { name: 'New service' }));
  });

  it('lets the actions wrap under the title, and among themselves, when the row is narrow', () => {
    render(
      <PageHeader
        title="Services"
        actions={
          <>
            <Button variant="secondary">Edit</Button>
            <Button>New service</Button>
          </>
        }
      />,
    );
    const titleBlock = screen.getByRole('heading', { name: 'Services' }).parentElement!;
    const row = titleBlock.parentElement!;
    const actions = screen.getByRole('button', { name: 'Edit' }).parentElement!;
    expect(screen.getByRole('button', { name: 'New service' }).parentElement).toBe(actions);
    expect(actions.parentElement).toBe(row);
    expect(row).toHaveClass('flex-wrap');
    expect(titleBlock).toHaveClass('grow', 'basis-[20rem]', 'min-w-0');
    expect(actions).toHaveClass('flex-wrap', 'max-w-full', 'shrink-0');
  });

  it('divider adds a bottom border', () => {
    const { container } = render(<PageHeader title="Services" divider />);
    expect(container.firstElementChild).toHaveClass('border-b');
  });

  it('has no bottom border by default', () => {
    const { container } = render(<PageHeader title="Services" />);
    expect(container.firstElementChild).not.toHaveClass('border-b');
  });

  it('renders no banner landmark', () => {
    render(<PageHeader title="Services" actions={<button type="button">New service</button>} />);
    expect(screen.queryByRole('banner')).toBeNull();
  });

  it('forwards the ref to the root and merges className', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<PageHeader ref={ref} title="Services" className="custom" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveClass('custom', 'flex-col');
  });

  it('has no a11y violations with every part given', async () => {
    const { container } = render(
      <PageHeader
        title="payment-webhook"
        eyebrow="Service"
        description="Receives payment events and records them."
        breadcrumbs={
          <Breadcrumbs>
            <Crumb href="/">Workspace</Crumb>
            <Crumb href="/services">Services</Crumb>
            <Crumb>payment-webhook</Crumb>
          </Breadcrumbs>
        }
        backLink={<a href="/services">Back to services</a>}
        actions={
          <>
            <Button variant="secondary">Edit</Button>
            <Button>Deploy</Button>
          </>
        }
        meta={<span>Updated today</span>}
        divider
      >
        <p>Overview</p>
      </PageHeader>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
