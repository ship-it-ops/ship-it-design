import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { DialogDescription, DialogTitle } from '../Dialog';

import { VisuallyHidden } from './VisuallyHidden';

describe('VisuallyHidden', () => {
  it('renders its children in the document', () => {
    render(<VisuallyHidden>Close menu</VisuallyHidden>);
    expect(screen.getByText('Close menu')).toBeInTheDocument();
  });

  it('forwards a ref to the rendered span', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<VisuallyHidden ref={ref}>Hidden</VisuallyHidden>);
    expect(ref.current).toBe(screen.getByText('Hidden'));
    expect(ref.current?.tagName).toBe('SPAN');
  });

  it('applies the clip-based screen-reader-only styles', () => {
    render(<VisuallyHidden>Hidden</VisuallyHidden>);
    const span = screen.getByText('Hidden');
    expect(span).toHaveStyle({ position: 'absolute', width: '1px', height: '1px' });
  });

  it('sits at the top inline-start corner of its containing block, so it never lengthens the page', () => {
    // An absolute box with no offsets is laid out where it would have been, against the nearest
    // positioned ancestor or the page itself. In a layout that scrolls an inner, unpositioned
    // area, a hidden live region far down that area then made the whole page scrollable (seen in
    // Chrome: a docs page's document grew to 3,993px, and scrolling past the end of its content
    // slid the page into blank space). Pinned to the corner, it adds no height and no width.
    render(<VisuallyHidden>Hidden</VisuallyHidden>);
    const style = screen.getByText('Hidden').getAttribute('style') ?? '';
    expect(style).toMatch(/(^|;)\s*top:\s*0(px)?\s*;/);
    expect(style).toMatch(/inset-inline-start:\s*0(px)?\s*;/);
  });

  it('re-exports DialogTitle and DialogDescription from the Dialog barrel', () => {
    expect(DialogTitle).toBeDefined();
    expect(DialogDescription).toBeDefined();
  });
});
