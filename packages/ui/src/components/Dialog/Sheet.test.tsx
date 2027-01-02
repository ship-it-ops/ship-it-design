import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Sheet } from './Sheet';

function Stateful({ initial = true }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Quick actions">
      <p>body</p>
    </Sheet>
  );
}

describe('Sheet', () => {
  it('renders title and body when open', () => {
    render(
      <Sheet open title="Quick actions">
        <p>body</p>
      </Sheet>,
    );
    expect(screen.getByText('Quick actions')).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
  });

  it('omits the title block when none is given', () => {
    render(
      <Sheet open>
        <p>just body</p>
      </Sheet>,
    );
    expect(screen.getByText('just body')).toBeInTheDocument();
  });

  it('rounds its two top corners with one class for the top side', () => {
    render(
      <Sheet open title="Quick actions">
        <p>body</p>
      </Sheet>,
    );
    const sheet = screen.getByRole('dialog', { name: 'Quick actions' });
    expect(sheet).toHaveClass('rounded-t-lg');
    expect(sheet).not.toHaveClass('rounded-tl-lg');
    expect(sheet).not.toHaveClass('rounded-tr-lg');
  });

  it('stays centred on the bottom edge', () => {
    render(
      <Sheet open title="Quick actions">
        <p>body</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Quick actions' })).toHaveClass(
      'bottom-0',
      'left-1/2',
      '-translate-x-1/2',
    );
  });

  it('hides when closed', () => {
    render(
      <Sheet open={false} title="x">
        <p>body</p>
      </Sheet>,
    );
    expect(screen.queryByText('body')).not.toBeInTheDocument();
  });

  it('closes via ESC', async () => {
    render(<Stateful />);
    expect(screen.getByText('body')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('body')).not.toBeInTheDocument();
  });

  it('has no a11y violations when open with a title', async () => {
    render(
      <Sheet open title="Quick actions">
        <p>body</p>
      </Sheet>,
    );
    // Radix portals `Content` outside the RTL render root, so scanning
    // `container` would walk an empty wrapper and pass trivially. Scan the
    // whole document body to exercise the open sheet.
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it('has no a11y violations when open without a title', async () => {
    render(
      <Sheet open>
        <p>body</p>
      </Sheet>,
    );
    // Radix portals `Content`, so scan the document body (see above).
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
