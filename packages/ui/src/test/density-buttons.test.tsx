import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Button } from '../components/Button/Button';
import { IconButton } from '../components/Button/IconButton';
import { Pagination } from '../patterns/Pagination/Pagination';

import { resolvedSizes } from './resolve-styles';

/**
 * The sizes buttons render today, in pixels, per size and density. A change
 * that moves these sizes onto variables must keep every number here.
 */

describe('Button', () => {
  it.each([
    [
      'sm',
      {
        height: '26px',
        'padding-inline': '10px',
        'font-size': '11px',
        gap: '5px',
        'border-radius': '6px',
      },
    ],
    [
      'md',
      {
        height: '32px',
        'padding-inline': '12px',
        'font-size': '12px',
        gap: '6px',
        'border-radius': '8px',
      },
    ],
    [
      'lg',
      {
        height: '38px',
        'padding-inline': '16px',
        'font-size': '13px',
        gap: '7px',
        'border-radius': '8px',
      },
    ],
  ] as const)('comfortable %s', async (size, expected) => {
    render(<Button size={size}>Save</Button>);
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    [
      'sm',
      {
        height: '36px',
        'padding-inline': '14px',
        'font-size': '13px',
        gap: '7px',
        'border-radius': '10px',
      },
    ],
    [
      'md',
      {
        height: '44px',
        'padding-inline': '18px',
        'font-size': '15px',
        gap: '8px',
        'border-radius': '10px',
      },
    ],
    [
      'lg',
      {
        height: '52px',
        'padding-inline': '22px',
        'font-size': '16px',
        gap: '8px',
        'border-radius': '10px',
      },
    ],
  ] as const)('touch %s', async (size, expected) => {
    render(
      <Button size={size} density="touch">
        Save
      </Button>,
    );
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    [
      'sm',
      {
        height: '36px',
        'padding-inline': '14px',
        'font-size': '13px',
        gap: '7px',
        'border-radius': '10px',
      },
    ],
    [
      'md',
      {
        height: '44px',
        'padding-inline': '18px',
        'font-size': '15px',
        gap: '8px',
        'border-radius': '10px',
      },
    ],
    [
      'lg',
      {
        height: '52px',
        'padding-inline': '22px',
        'font-size': '16px',
        gap: '8px',
        'border-radius': '10px',
      },
    ],
  ] as const)('no prop inside a touch scope %s', async (size, expected) => {
    render(
      <div data-density="touch">
        <Button size={size}>Save</Button>
      </div>,
    );
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    [
      'sm',
      {
        height: '26px',
        'padding-inline': '10px',
        'font-size': '11px',
        gap: '5px',
        'border-radius': '6px',
      },
    ],
    [
      'md',
      {
        height: '32px',
        'padding-inline': '12px',
        'font-size': '12px',
        gap: '6px',
        'border-radius': '8px',
      },
    ],
    [
      'lg',
      {
        height: '38px',
        'padding-inline': '16px',
        'font-size': '13px',
        gap: '7px',
        'border-radius': '8px',
      },
    ],
  ] as const)('comfortable inside a touch scope %s', async (size, expected) => {
    render(
      <div data-density="touch">
        <Button size={size} density="comfortable">
          Save
        </Button>
      </div>,
    );
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it('a height in className replaces the token height', () => {
    render(<Button className="h-10">Save</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('h-10');
    expect(button).not.toHaveClass('h-[var(--control-h-md)]');
  });
});

describe('IconButton', () => {
  it.each([
    ['sm', { height: '26px', width: '26px', 'font-size': '12px', 'border-radius': '6px' }],
    ['md', { height: '32px', width: '32px', 'font-size': '13px', 'border-radius': '8px' }],
    ['lg', { height: '38px', width: '38px', 'font-size': '15px', 'border-radius': '8px' }],
  ] as const)('comfortable %s', async (size, expected) => {
    render(<IconButton size={size} icon="+" aria-label="Add" />);
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    ['sm', { height: '36px', width: '36px', 'font-size': '14px', 'border-radius': '9999px' }],
    ['md', { height: '44px', width: '44px', 'font-size': '16px', 'border-radius': '9999px' }],
    ['lg', { height: '52px', width: '52px', 'font-size': '18px', 'border-radius': '9999px' }],
  ] as const)('touch %s', async (size, expected) => {
    render(<IconButton size={size} density="touch" icon="+" aria-label="Add" />);
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    ['sm', { height: '36px', width: '36px', 'font-size': '14px', 'border-radius': '9999px' }],
    ['md', { height: '44px', width: '44px', 'font-size': '16px', 'border-radius': '9999px' }],
    ['lg', { height: '52px', width: '52px', 'font-size': '18px', 'border-radius': '9999px' }],
  ] as const)('no prop inside a touch scope %s', async (size, expected) => {
    render(
      <div data-density="touch">
        <IconButton size={size} icon="+" aria-label="Add" />
      </div>,
    );
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });

  it.each([
    ['sm', { height: '26px', width: '26px', 'font-size': '12px', 'border-radius': '6px' }],
    ['md', { height: '32px', width: '32px', 'font-size': '13px', 'border-radius': '8px' }],
    ['lg', { height: '38px', width: '38px', 'font-size': '15px', 'border-radius': '8px' }],
  ] as const)('comfortable inside a touch scope %s', async (size, expected) => {
    render(
      <div data-density="touch">
        <IconButton size={size} density="comfortable" icon="+" aria-label="Add" />
      </div>,
    );
    expect(await resolvedSizes(screen.getByRole('button'))).toMatchObject(expected);
  });
});

describe('Pagination', () => {
  it('page button', async () => {
    render(<Pagination page={1} total={5} onPageChange={() => {}} />);
    const pageButton = screen.getByRole('button', { name: 'Go to page 2' });
    expect(await resolvedSizes(pageButton)).toMatchObject({ height: '26px', 'min-width': '26px' });
  });

  it('page button inside a touch scope', async () => {
    render(
      <div data-density="touch">
        <Pagination page={1} total={5} onPageChange={() => {}} />
      </div>,
    );
    const pageButton = screen.getByRole('button', { name: 'Go to page 2' });
    expect(await resolvedSizes(pageButton)).toMatchObject({ height: '36px', 'min-width': '36px' });
  });
});
