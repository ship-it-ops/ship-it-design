import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { PageContainer } from './PageContainer';

const PADDING = ['px-4', 'py-[24px]', 'sm:px-[24px]'];

function maxWidthClasses(el: Element) {
  return Array.from(el.classList).filter((c) => c.startsWith('max-w-'));
}

describe('PageContainer', () => {
  it('renders its children', () => {
    render(
      <PageContainer>
        <p>Service list</p>
      </PageContainer>,
    );
    expect(screen.getByText('Service list')).toBeInTheDocument();
  });

  it('centres a full-width column', () => {
    const { container } = render(<PageContainer>Body</PageContainer>);
    expect(container.firstElementChild).toHaveClass('mx-auto', 'flex', 'w-full', 'flex-col');
  });

  it('align="center" is the default', () => {
    const { container } = render(<PageContainer align="center">Body</PageContainer>);
    expect(container.firstElementChild).toHaveClass('mx-auto');
    expect(container.firstElementChild).not.toHaveClass('me-auto');
  });

  it('align="start" lines a capped column up with the start edge', () => {
    const { container } = render(<PageContainer align="start">Body</PageContainer>);
    const root = container.firstElementChild!;
    expect(root).toHaveClass('me-auto', 'max-w-[67.5rem]');
    expect(root).not.toHaveClass('mx-auto');
    expect(root).not.toHaveAttribute('align');
  });

  it.each([
    ['narrow', 'max-w-[45rem]'],
    ['default', 'max-w-[67.5rem]'],
    ['wide', 'max-w-[90rem]'],
  ] as const)('width="%s" caps the column with %s', (width, cls) => {
    const { container } = render(<PageContainer width={width}>Body</PageContainer>);
    expect(maxWidthClasses(container.firstElementChild!)).toEqual([cls]);
  });

  it('uses the default cap when no width is given', () => {
    const { container } = render(<PageContainer>Body</PageContainer>);
    expect(maxWidthClasses(container.firstElementChild!)).toEqual(['max-w-[67.5rem]']);
  });

  it('width="full" gives no max-width class', () => {
    const { container } = render(<PageContainer width="full">Body</PageContainer>);
    expect(maxWidthClasses(container.firstElementChild!)).toEqual([]);
  });

  it('is padded by default', () => {
    const { container } = render(<PageContainer>Body</PageContainer>);
    expect(container.firstElementChild).toHaveClass(...PADDING);
  });

  it('padded={false} removes the padding', () => {
    const { container } = render(<PageContainer padded={false}>Body</PageContainer>);
    const root = container.firstElementChild!;
    for (const cls of PADDING) expect(root).not.toHaveClass(cls);
  });

  it('renders no main landmark', () => {
    render(<PageContainer>Body</PageContainer>);
    expect(screen.queryByRole('main')).toBeNull();
  });

  it('forwards the ref to the root and merges className', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <PageContainer ref={ref} className="custom-class">
        Body
      </PageContainer>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current).toHaveClass('custom-class', 'mx-auto');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <PageContainer>
        <h1>Services</h1>
        <p>Every service in the workspace.</p>
      </PageContainer>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
