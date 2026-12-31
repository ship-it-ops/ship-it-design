import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { Glyph } from './glyph';
import { caretDown, package as packageIcon } from './glyphs';
import { IconGlyph } from './IconGlyph';
import { github } from './logos';

describe('Glyph', () => {
  it('draws the icon it is given, hidden from assistive tech and 1em in size by default', () => {
    render(<Glyph icon={caretDown} data-testid="icon" />);
    const svg = screen.getByTestId('icon');
    expect(svg).toHaveAttribute('viewBox', caretDown.viewBox);
    expect(svg).toHaveAttribute('width', '1em');
    expect(svg).toHaveAttribute('height', '1em');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg.querySelector('g > *')).not.toBeNull();
    expect(svg.querySelector('title')).toBeNull();
  });

  it('is a labelled image with a <title> when it has a label', () => {
    render(<Glyph icon={packageIcon} label="Parcel" />);
    const svg = screen.getByRole('img', { name: 'Parcel' });
    expect(svg.querySelector('title')?.textContent).toBe('Parcel');
  });

  it('passes on the ref, the style and other svg attributes', () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <Glyph ref={ref} icon={github} size={20} className="text-accent" style={{ color: 'red' }} />,
    );
    expect(ref.current).toHaveAttribute('width', '20px');
    expect(ref.current).toHaveClass('text-accent');
    expect(ref.current?.style.color).toBe('red');
    expect(ref.current?.style.display).toBe('inline-block');
  });

  it.each([undefined, 'Open the menu'])('gives the same HTML as IconGlyph (label: %s)', (label) => {
    const byIcon = render(<Glyph icon={caretDown} size={14} label={label} className="x" />);
    const byName = render(<IconGlyph name="caretDown" size={14} label={label} className="x" />);
    expect(byIcon.container.innerHTML).toMatch(/^<svg/);
    expect(byIcon.container.innerHTML).toBe(byName.container.innerHTML);
  });

  it('gives the same HTML as IconGlyph for a logo', () => {
    const byIcon = render(<Glyph icon={github} />);
    const byName = render(<IconGlyph kind="logo" name="github" />);
    expect(byIcon.container.innerHTML).toBe(byName.container.innerHTML);
  });
});
