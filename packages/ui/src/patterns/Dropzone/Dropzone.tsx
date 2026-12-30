'use client';

import {
  forwardRef,
  useId,
  useState,
  type AriaAttributes,
  type DragEvent,
  type LabelHTMLAttributes,
  type ReactNode,
} from 'react';

import { useFieldControl, useFieldLabelId } from '../../components/Field';
import { cn } from '../../utils/cn';

/**
 * Dropzone — drag-and-drop file capture surface with a click-to-browse
 * fallback. Manages its own drag-over state and forwards file drops to
 * `onFiles`. Native `<input type="file">` covers keyboard / a11y, and binds to
 * the `Field` around it.
 */

export interface DropzoneProps extends Omit<
  LabelHTMLAttributes<HTMLLabelElement>,
  'onDrop' | 'onDragOver' | 'onDragLeave' | 'title'
> {
  /**
   * The id of the drop area, not of the file input. To set the input's id, use
   * `controlId` on the `Field` around it. An `id` equal to that one is left to
   * the input.
   */
  id?: string;
  /**
   * Fired with the selected files, or with the dropped files that `accept` and
   * `multiple` allow. Not called when a drop leaves none.
   */
  onFiles?: (files: File[]) => void;
  /**
   * Fired with the dropped files that `onFiles` does not get: those `accept`
   * refuses and, when `multiple` is false, those after the first it allows. The
   * component shows nothing itself, so use this to say why.
   */
  onReject?: (files: File[]) => void;
  /**
   * The files to accept, as a comma-separated list of extensions and MIME types,
   * such as `.pdf, image/*`. The browser's picker applies it, and dropped files
   * are filtered by their name and by the type the browser reports. A browser may
   * report no type, so list extensions beside MIME types. This is no check of a
   * file's content.
   */
  accept?: string;
  /** Allow multiple files. When false, a drop gives the first accepted file. Default true. */
  multiple?: boolean;
  /** Heading text. Default "Drop files to ingest". */
  title?: ReactNode;
  /** Subtitle / hint text rendered below the title. */
  description?: ReactNode;
  /** Glyph at the top of the surface. Default `↥`. */
  icon?: ReactNode;
  disabled?: boolean;
}

function listToArray(list: FileList | null): File[] {
  if (!list) return [];
  return Array.from(list);
}

/**
 * Whether `accept` allows a file, read as a file input reads it. A part that is
 * neither an extension nor a MIME type names no type and is ignored.
 */
function isAccepted(file: File, accept = ''): boolean {
  const parts = accept
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.startsWith('.') || part.includes('/'));
  if (parts.length === 0 || parts.includes('*/*')) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return parts.some((part) => {
    if (part.startsWith('.')) return name.endsWith(part);
    if (part.endsWith('/*')) return type.startsWith(part.slice(0, -1));
    return type === part;
  });
}

export const Dropzone = forwardRef<HTMLLabelElement, DropzoneProps>(function Dropzone(
  {
    id,
    onFiles,
    onReject,
    accept,
    multiple = true,
    title = 'Drop files to ingest',
    description,
    icon = '↥',
    disabled,
    className,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  const [isDragging, setIsDragging] = useState(false);
  const titleId = useId();
  const fieldLabelId = useFieldLabelId();
  const { controlProps, invalid, labelled } = useFieldControl({
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  });

  // The caller's name wins; then the field's label followed by the title; then the title.
  let ownName: Pick<AriaAttributes, 'aria-label' | 'aria-labelledby'> = {};
  if (!ariaLabel && !ariaLabelledBy) {
    ownName = labelled
      ? { 'aria-labelledby': `${fieldLabelId} ${titleId}` }
      : { 'aria-label': typeof title === 'string' ? title : 'Upload files' };
  }

  const onDragOver = (e: DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e: DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(false);
    const accepted: File[] = [];
    const rejected: File[] = [];
    for (const file of listToArray(e.dataTransfer.files)) {
      const hasRoom = multiple || accepted.length === 0;
      (hasRoom && isAccepted(file, accept) ? accepted : rejected).push(file);
    }
    if (accepted.length) onFiles?.(accepted);
    if (rejected.length) onReject?.(rejected);
  };

  return (
    <label
      ref={ref}
      // Two elements with one id would leave the field's label without its input.
      id={id === controlProps.id ? undefined : id}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'rounded-base flex max-w-[420px] cursor-pointer flex-col items-center border-[1.5px] border-dashed p-8 text-center',
        'transition-[background,border] duration-(--duration-micro)',
        'focus-within:ring-focus-ring focus-within:ring-[3px] focus-within:outline-hidden',
        isDragging
          ? 'border-accent bg-accent-dim'
          : cn('bg-panel hover:bg-panel-2', invalid ? 'border-err' : 'border-border-strong'),
        disabled && 'pointer-events-none cursor-not-allowed opacity-50',
        className,
      )}
      {...props}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        {...controlProps}
        {...ownName}
        className="sr-only"
        onChange={(e) => {
          const files = listToArray(e.target.files);
          if (files.length) onFiles?.(files);
          e.target.value = '';
        }}
      />
      <div
        aria-hidden
        className={cn('mb-2 text-[28px]', isDragging ? 'text-accent-text' : 'text-text-dim')}
      >
        {icon}
      </div>
      <div id={titleId} className="text-body mb-1 font-medium">
        {title}
      </div>
      {description && <div className="text-text-dim text-caption">{description}</div>}
    </label>
  );
});

Dropzone.displayName = 'Dropzone';
