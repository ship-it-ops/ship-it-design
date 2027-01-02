import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../../components/DirectionProvider';
import { FLIP_IN_RTL } from '../../utils/direction';

import { Lightbox } from './Lightbox';

const photos = ['p1', 'p2', 'p3'];

describe('Lightbox', () => {
  it('renders the active photo when open', () => {
    render(<Lightbox open items={photos} renderItem={(p) => <img alt={`Slide ${p}`} />} />);
    expect(screen.getByAltText('Slide p1')).toBeInTheDocument();
  });

  it('advances on right-arrow click', async () => {
    const handle = vi.fn();
    render(
      <Lightbox
        open
        items={photos}
        defaultIndex={0}
        onIndexChange={handle}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(handle).toHaveBeenLastCalledWith(1);
  });

  it('disables Prev at index 0 and Next at the last index', () => {
    render(
      <Lightbox
        open
        items={photos}
        defaultIndex={0}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    expect(screen.getByRole('button', { name: 'Previous photo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next photo' })).not.toBeDisabled();
  });

  it('shows a counter overlay', () => {
    render(
      <Lightbox
        open
        items={photos}
        defaultIndex={1}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    expect(screen.getByText('2 / 3')).toBeInTheDocument();
  });

  it('wraps next past the last item when loop is on', async () => {
    render(
      <Lightbox
        open
        loop
        items={photos}
        defaultIndex={2}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('wraps prev past index 0 when loop is on', async () => {
    render(
      <Lightbox
        open
        loop
        items={photos}
        defaultIndex={0}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
  });

  it('wraps ←/→ keyboard navigation when loop is on', () => {
    render(
      <Lightbox
        open
        loop
        items={photos}
        defaultIndex={0}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('keeps prev/next enabled at the boundaries when loop is on', () => {
    render(
      <Lightbox
        open
        loop
        items={photos}
        defaultIndex={0}
        renderItem={(p) => <img alt={`Slide ${p}`} />}
      />,
    );
    expect(screen.getByRole('button', { name: 'Previous photo' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next photo' })).not.toBeDisabled();
  });

  it('places its buttons by the reading direction and mirrors the carets in right-to-left', () => {
    render(<Lightbox open items={photos} renderItem={(p) => <img alt={`Slide ${p}`} />} />);
    const previous = screen.getByRole('button', { name: 'Previous photo' });
    const next = screen.getByRole('button', { name: 'Next photo' });
    const close = screen.getByRole('button', { name: 'Close photo viewer' });
    expect(previous).toHaveClass('start-4');
    expect(previous).not.toHaveClass('left-4');
    for (const atTheEnd of [next, close]) {
      expect(atTheEnd).toHaveClass('end-4');
      expect(atTheEnd).not.toHaveClass('right-4');
    }
    for (const arrow of [previous, next]) {
      expect(arrow.querySelector('svg')).toHaveClass(FLIP_IN_RTL);
    }
    // A cross reads the same both ways.
    expect(close.querySelector('svg')).not.toHaveClass(FLIP_IN_RTL);
  });

  // The lightbox is drawn in `<body>`, outside whatever opened it, so the
  // direction its keys follow is the page's.
  describe('Left and Right arrows follow the direction the lightbox is drawn in', () => {
    afterEach(() => {
      // Unmount first, so nothing still mounted follows the attribute as it goes.
      cleanup();
      document.documentElement.removeAttribute('dir');
    });

    it('in a right-to-left page, ArrowLeft shows the next photo and ArrowRight the previous one', () => {
      document.documentElement.dir = 'rtl';
      render(<Lightbox open items={photos} renderItem={(p) => <img alt={`Slide ${p}`} />} />);
      const dialog = screen.getByRole('dialog');
      fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
      expect(screen.getByAltText('Slide p2')).toBeInTheDocument();
      fireEvent.keyDown(dialog, { key: 'ArrowRight' });
      expect(screen.getByAltText('Slide p1')).toBeInTheDocument();
    });

    it('opened from a right-to-left region of a left-to-right page, ArrowRight still shows the next photo', () => {
      render(
        <div dir="rtl">
          <DirectionProvider dir="rtl">
            <Lightbox open items={photos} renderItem={(p) => <img alt={`Slide ${p}`} />} />
          </DirectionProvider>
        </div>,
      );
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
      expect(screen.getByAltText('Slide p2')).toBeInTheDocument();
    });
  });

  it('has no a11y violations when open', async () => {
    const { container } = render(
      <Lightbox open items={photos} renderItem={(p) => <img alt={`Slide ${p}`} />} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
