import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field';

import { Dropzone, type DropzoneProps } from './Dropzone';

function makeFile(name: string, type = 'text/plain') {
  return new File(['x'], name, { type });
}

/** A file as text, so that a failed comparison shows which file it was. */
const describeFile = (file: File) => `${file.name} (${file.type || 'no type'})`;

describe('Dropzone', () => {
  it('renders the title', () => {
    render(<Dropzone title="Drop files to ingest" />);
    expect(screen.getByText('Drop files to ingest')).toBeInTheDocument();
  });

  it('emits onFiles when files are dropped', () => {
    const onFiles = vi.fn();
    const { container } = render(<Dropzone onFiles={onFiles} />);
    const zone = container.querySelector('label')!;
    const file = makeFile('runbook.pdf');
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it('emits onFiles on file input change', () => {
    const onFiles = vi.fn();
    render(<Dropzone onFiles={onFiles} title="Drop files to ingest" />);
    const input = screen.getByLabelText('Drop files to ingest');
    const file = makeFile('a.pdf');
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it('shows drag-over state on dragover', () => {
    const { container } = render(<Dropzone />);
    const zone = container.querySelector('label')!;
    fireEvent.dragOver(zone);
    expect(zone.className).toContain('border-accent');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Dropzone title="Drop files to ingest" description=".pdf, .md up to 50MB" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the forced-colours focus outline on the drop area, since its input is visually hidden', () => {
    render(<Dropzone title="Drop files to ingest" />);
    const input = screen.getByLabelText('Drop files to ingest');
    expect(input).toHaveClass('sr-only');
    expect(input.closest('label')).toHaveClass(
      'focus-within:ring-[3px]',
      'focus-within:outline-hidden',
    );
  });

  describe('the files it accepts', () => {
    const exe = makeFile('a.exe', 'application/x-msdownload');
    const png = makeFile('b.png', 'image/png');
    const pdf = makeFile('b.pdf', 'application/pdf');
    const secondPdf = makeFile('c.pdf', 'application/pdf');
    const upperCasePdf = makeFile('B.PDF', 'application/pdf');
    const untypedPdf = makeFile('b.pdf', '');
    const text = makeFile('notes.txt', 'text/plain');

    interface DropCase {
      name: string;
      props: Pick<DropzoneProps, 'accept' | 'multiple'>;
      dropped: File[];
      accepted: File[];
      rejected: File[];
    }

    it.each<DropCase>([
      {
        name: 'no file that matches',
        props: { accept: '.pdf', multiple: false },
        dropped: [exe, png],
        accepted: [],
        rejected: [exe, png],
      },
      {
        name: 'an extension in another case',
        props: { accept: '.pdf' },
        dropped: [exe, upperCasePdf],
        accepted: [upperCasePdf],
        rejected: [exe],
      },
      {
        name: 'a type wildcard and an extension',
        props: { accept: 'image/*, .pdf' },
        dropped: [png, untypedPdf, text],
        accepted: [png, untypedPdf],
        rejected: [text],
      },
      {
        name: 'a whole type, which an untyped file does not match',
        props: { accept: 'application/pdf' },
        dropped: [pdf, untypedPdf],
        accepted: [pdf],
        rejected: [untypedPdf],
      },
      {
        name: 'a type written in upper case',
        props: { accept: 'IMAGE/PNG' },
        dropped: [png, pdf],
        accepted: [png],
        rejected: [pdf],
      },
      {
        name: 'one file only',
        props: { multiple: false },
        dropped: [text, png],
        accepted: [text],
        rejected: [png],
      },
      {
        name: 'one file only, the first that matches',
        props: { accept: '.pdf', multiple: false },
        dropped: [exe, pdf, secondPdf],
        accepted: [pdf],
        rejected: [exe, secondPdf],
      },
      {
        name: 'a part that names no type beside one that does',
        props: { accept: 'pdf, .png' },
        dropped: [pdf, png],
        accepted: [png],
        rejected: [pdf],
      },
      ...[undefined, ' , ', '*', '*/*', '.pdf, */*'].map((accept) => ({
        name: `everything for accept=${JSON.stringify(accept)}`,
        props: { accept },
        dropped: [exe, png, untypedPdf],
        accepted: [exe, png, untypedPdf],
        rejected: [],
      })),
    ])('drops: $name', ({ props, dropped, accepted, rejected }) => {
      const onFiles = vi.fn();
      const onReject = vi.fn();
      const { container } = render(<Dropzone {...props} onFiles={onFiles} onReject={onReject} />);
      fireEvent.drop(container.querySelector('label')!, { dataTransfer: { files: dropped } });

      // Compared as text: `toEqual` finds two different `File`s equal.
      const calls = (files: File[]) => (files.length ? [[files.map(describeFile)]] : []);
      const received = (spy: typeof onFiles) =>
        spy.mock.calls.map(([files]) => [(files as File[]).map(describeFile)]);
      expect(received(onFiles)).toEqual(calls(accepted));
      expect(received(onReject)).toEqual(calls(rejected));
    });

    it('does not filter the files chosen in the browser picker', () => {
      const onFiles = vi.fn();
      const onReject = vi.fn();
      render(<Dropzone title="Drop a PDF" accept=".pdf" onFiles={onFiles} onReject={onReject} />);
      fireEvent.change(screen.getByLabelText('Drop a PDF'), { target: { files: [exe] } });
      expect(onFiles).toHaveBeenCalledExactlyOnceWith([exe]);
      expect(onReject).not.toHaveBeenCalled();
    });
  });

  describe('in a Field', () => {
    const fileInput = (container: HTMLElement) =>
      container.querySelector<HTMLInputElement>('input[type="file"]')!;

    it('gives the file input the label, messages and states of the field', async () => {
      const { container } = render(
        <Field label="Contract" hint="One PDF" error="Add the contract" required>
          <Dropzone id="drop-area" title="Drop a PDF" />
        </Field>,
      );
      const input = fileInput(container);
      expect(input).toHaveAccessibleName(/^Contract\s?\* Drop a PDF$/);
      expect(input).toHaveAccessibleDescription('One PDF Add the contract');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAttribute('aria-required', 'true');
      expect(input).not.toHaveAttribute('aria-label');
      expect(input).toHaveAttribute('id', screen.getByText('Contract').getAttribute('for'));
      expect(input.closest('label')).toHaveAttribute('id', 'drop-area');
      expect(await axe(container)).toHaveNoViolations();
    });

    it('shows the error border, except while files are dragged over it', () => {
      const { container } = render(
        <Field label="Contract" error="Add the contract">
          <Dropzone />
        </Field>,
      );
      const zone = fileInput(container).closest('label')!;
      expect(zone).toHaveClass('border-err');
      expect(zone).not.toHaveClass('border-border-strong');
      fireEvent.dragOver(zone);
      expect(zone).toHaveClass('border-accent');
      expect(zone).not.toHaveClass('border-err');
    });

    it('keeps the neutral border without an error', () => {
      const { container } = render(
        <Field label="Contract">
          <Dropzone />
        </Field>,
      );
      const zone = fileInput(container).closest('label')!;
      expect(zone).toHaveClass('border-border-strong');
      expect(zone).not.toHaveClass('border-err');
    });

    it('is named by its title in a field without a label', () => {
      const { container } = render(
        <Field hint="One PDF">
          <Dropzone title="Drop a PDF" />
        </Field>,
      );
      expect(fileInput(container)).toHaveAccessibleName('Drop a PDF');
    });

    it("keeps a caller's aria-label", () => {
      const { container } = render(
        <Field label="Contract">
          <Dropzone aria-label="Signed contract" />
        </Field>,
      );
      expect(fileInput(container)).toHaveAccessibleName('Signed contract');
    });
  });

  it('puts naming and describing props on the file input outside a field', () => {
    render(
      <>
        <span id="name">Signed contract</span>
        <span id="help">One PDF</span>
        <Dropzone aria-labelledby="name" aria-describedby="help" aria-invalid />
      </>,
    );
    const input = screen.getByLabelText('Signed contract');
    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAccessibleName('Signed contract');
    expect(input).toHaveAccessibleDescription('One PDF');
    expect(input.closest('label')).toHaveClass('border-err');
    expect(input.closest('label')).not.toHaveAttribute('aria-describedby');
  });

  it('leaves an id that is also the controlId of its Field to the input', () => {
    const { container, rerender } = render(
      <Field label="Report" controlId="report">
        <Dropzone id="report" />
      </Field>,
    );
    const input = container.querySelector('input')!;
    expect([...container.querySelectorAll('#report')]).toEqual([input]);

    rerender(
      <Field label="Report" controlId="report">
        <Dropzone id="area" />
      </Field>,
    );
    expect(container.querySelector('#area')).toBe(input.closest('label'));
    expect(input).toHaveAttribute('id', 'report');
  });
});
