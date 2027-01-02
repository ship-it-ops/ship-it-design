import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Button } from './Button';
import { ButtonGroup } from './ButtonGroup';

describe('ButtonGroup', () => {
  it('renders children inside a role=group container', () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'One' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Two' })).toBeInTheDocument();
  });

  it('omits the connecting border on the first child', () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    );
    const [first, second] = screen.getAllByRole('button');
    expect(first).not.toHaveClass('border-s');
    expect(second).toHaveClass('border-s');
  });

  it('gives a button after the first the border classes of its start side, not of its left', () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    );
    const [, second] = screen.getAllByRole('button');
    expect(second).toHaveClass('border-s', 'border-s-border');
    expect(second).not.toHaveClass('border-l');
    expect(second).not.toHaveClass('border-l-border');
  });

  it('switches the seam to a top border in vertical orientation', () => {
    render(
      <ButtonGroup orientation="vertical">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    );
    const [, second] = screen.getAllByRole('button');
    expect(second).toHaveClass('border-t');
    expect(second).not.toHaveClass('border-s');
  });

  it('draws the focus indicators of each button inside it, where the group cannot clip them', () => {
    render(
      <ButtonGroup>
        <Button>One</Button>
        <Button>Two</Button>
        <Button>Three</Button>
      </ButtonGroup>,
    );
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('focus-visible:ring-inset', 'focus-visible:-outline-offset-2');
    }
  });

  it('skips non-element children (e.g., raw strings)', () => {
    render(
      <ButtonGroup>
        {'ignored-text'}
        <Button>Only</Button>
      </ButtonGroup>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <ButtonGroup aria-label="View toggle">
        <Button>List</Button>
        <Button>Grid</Button>
      </ButtonGroup>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
