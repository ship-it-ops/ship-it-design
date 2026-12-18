import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Dialog } from '../../components/Dialog';

import { FileChip } from './FileChip';

describe('FileChip', () => {
  it('renders the file name and extension thumb', () => {
    render(<FileChip name="runbook.pdf" size="2.4 MB" />);
    expect(screen.getByText('runbook.pdf')).toBeInTheDocument();
    expect(screen.getByText('PDF')).toBeInTheDocument();
  });

  it('shows progress percent when uploading', () => {
    render(<FileChip name="diagram.md" size="18 KB" progress={62} />);
    expect(screen.getByText(/62%/)).toBeInTheDocument();
  });

  it('hides progress bar at 100%', () => {
    const { container } = render(<FileChip name="a.pdf" size="2.4 MB" progress={100} />);
    expect(container.querySelector('[style*="width"]')).toBeFalsy();
  });

  it('emits onRemove when × is clicked', async () => {
    const onRemove = vi.fn();
    render(<FileChip name="a.pdf" onRemove={onRemove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(<FileChip name="runbook.pdf" size="2.4 MB" onRemove={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('onRename', () => {
    it('calls onRename with the new name on Enter', async () => {
      const onRename = vi.fn();
      render(<FileChip name="notes.md" onRename={onRename} />);
      await userEvent.dblClick(screen.getByRole('button', { name: 'Rename notes.md' }));
      const input = screen.getByRole('textbox', { name: 'Rename notes.md' });
      await userEvent.clear(input);
      await userEvent.type(input, 'incident-notes.md{Enter}');
      expect(onRename).toHaveBeenCalledTimes(1);
      expect(onRename).toHaveBeenCalledWith('incident-notes.md');
    });

    it('opens the editor from the keyboard', async () => {
      const onRename = vi.fn();
      render(<FileChip name="notes.md" onRename={onRename} />);
      screen.getByRole('button', { name: 'Rename notes.md' }).focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('textbox', { name: 'Rename notes.md' })).toHaveFocus();
    });

    it('does not call onRename on Escape', async () => {
      const onRename = vi.fn();
      render(<FileChip name="notes.md" onRename={onRename} />);
      await userEvent.dblClick(screen.getByRole('button', { name: 'Rename notes.md' }));
      const input = screen.getByRole('textbox');
      await userEvent.clear(input);
      await userEvent.type(input, 'other.md{Escape}');
      expect(onRename).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Rename notes.md' })).toHaveTextContent('notes.md');
    });

    it('on Escape inside a dialog, cancels the rename and leaves the dialog open', async () => {
      const onOpenChange = vi.fn();
      const onRename = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange} title="Attachments">
          <FileChip name="notes.md" onRename={onRename} />
        </Dialog>,
      );
      await userEvent.dblClick(screen.getByRole('button', { name: 'Rename notes.md' }));
      const input = screen.getByRole('textbox');
      await userEvent.clear(input);
      await userEvent.type(input, 'other.md{Escape}');
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(onRename).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog', { name: 'Attachments' })).toBeInTheDocument();

      // The dialog does close on Escape once the name is not being edited.
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('does not call onRename when the name is unchanged', async () => {
      const onRename = vi.fn();
      render(<FileChip name="notes.md" onRename={onRename} />);
      await userEvent.dblClick(screen.getByRole('button', { name: 'Rename notes.md' }));
      await userEvent.type(screen.getByRole('textbox'), '{Enter}');
      expect(onRename).not.toHaveBeenCalled();
    });

    it('does not call onRename when the name is empty', async () => {
      const onRename = vi.fn();
      render(<FileChip name="notes.md" onRename={onRename} />);
      await userEvent.dblClick(screen.getByRole('button', { name: 'Rename notes.md' }));
      const input = screen.getByRole('textbox');
      await userEvent.clear(input);
      await userEvent.type(input, '{Enter}');
      expect(onRename).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Rename notes.md' })).toHaveTextContent('notes.md');
    });

    it('keeps a long name truncating', () => {
      render(<FileChip name="a-very-long-file-name.pdf" onRename={() => {}} />);
      expect(screen.getByRole('button', { name: 'Rename a-very-long-file-name.pdf' })).toHaveClass(
        'block',
        'max-w-full',
        'truncate',
      );
    });

    it('renders the name as plain text without onRename', () => {
      render(<FileChip name="notes.md" />);
      expect(screen.getByText('notes.md')).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('error', () => {
    it('keeps an empty status element mounted without an error', () => {
      render(<FileChip name="a.pdf" size="2.4 MB" />);
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
    });

    it('puts the error in the status element that was there before it', () => {
      const { rerender } = render(<FileChip name="a.pdf" size="2.4 MB" />);
      const status = screen.getByRole('status');
      rerender(<FileChip name="a.pdf" size="2.4 MB" error="File is larger than 10 MB" />);
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toHaveTextContent('File is larger than 10 MB');
    });

    it('applies the failed styling without `failed`', () => {
      const { container } = render(
        <FileChip name="a.pdf" size="2.4 MB" progress={40} error="Upload failed" />,
      );
      expect(screen.getByText('2.4 MB')).toHaveClass('text-err-text');
      expect(container.querySelector('[style*="width"]')).toHaveClass('bg-err');
    });

    it('keeps `failed` alone working as before', () => {
      render(<FileChip name="a.pdf" size="failed" failed />);
      expect(screen.getByText('failed')).toHaveClass('text-err-text');
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });
  });

  it('exposes the upload bar as a named progressbar', () => {
    render(<FileChip name="diagram.md" size="18 KB" progress={40} />);
    const bar = screen.getByRole('progressbar', { name: 'Uploading diagram.md' });
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('names the progressbar "Upload failed:" and the file name when `failed` is set', () => {
    const { rerender } = render(<FileChip name="diagram.md" size="18 KB" progress={40} failed />);
    expect(
      screen.getByRole('progressbar', { name: 'Upload failed: diagram.md' }),
    ).toBeInTheDocument();
    rerender(<FileChip name="diagram.md" size="18 KB" progress={40} />);
    expect(screen.getByRole('progressbar', { name: 'Uploading diagram.md' })).toBeInTheDocument();
  });

  it('names the progressbar "Upload failed:" and the file name when an error is given', () => {
    render(
      <FileChip name="diagram.md" size="18 KB" progress={40} error="File is larger than 2 MB" />,
    );
    expect(
      screen.getByRole('progressbar', { name: 'Upload failed: diagram.md' }),
    ).toBeInTheDocument();
  });

  it('rounds the progressbar value', () => {
    render(<FileChip name="diagram.md" progress={62.6} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '63');
  });

  it('has no a11y violations while uploading', async () => {
    const { container } = render(
      <FileChip name="diagram.md" size="18 KB" progress={40} onRemove={() => {}} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations with onRename and an error', async () => {
    const { container } = render(
      <FileChip
        name="diagram.xlsx"
        size="4.1 MB"
        error="File is larger than 2 MB"
        onRename={() => {}}
        onRemove={() => {}}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
