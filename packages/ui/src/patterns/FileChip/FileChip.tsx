'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { InlineEdit } from '../../components/InlineEdit';
import { cn } from '../../utils/cn';
import { TAP_AREA } from '../../utils/tap-area';

/**
 * FileChip — file attachment chip with thumb, name, size, optional progress
 * bar, and a remove affordance. The thumb defaults to the file extension; pass
 * `icon` to override. Pass `onRename` to make the name editable in place, and
 * `error` to say why an upload failed.
 */

export interface FileChipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Filename to display. */
  name: string;
  /** Label under the name (size, status). Often `2.4 MB` or `failed`. */
  size?: ReactNode;
  /** When set, renders a progress bar at the bottom (0..100). Used for upload UX. */
  progress?: number;
  /** Replace the file-extension thumb. */
  icon?: ReactNode;
  /** When provided, renders a remove (×) button. */
  onRemove?: () => void;
  /** When true, signals an error state (red status text + red bar). `error` implies it. */
  failed?: boolean;
  /**
   * When provided, the name is editable in place (double-click it, or focus it
   * and press Enter). Called with the new name when a changed, non-empty name
   * is committed. The chip does not keep the new name: pass it back as `name`.
   */
  onRename?: (name: string) => void;
  /**
   * Why the upload failed, shown under the size line in a status message that
   * screen readers announce. Also applies the failed styling.
   */
  error?: ReactNode;
}

function deriveExt(name: string) {
  const dot = name.lastIndexOf('.');
  if (dot < 0) return 'FILE';
  return name
    .slice(dot + 1)
    .slice(0, 4)
    .toUpperCase();
}

export const FileChip = forwardRef<HTMLDivElement, FileChipProps>(function FileChip(
  { name, size, progress, icon, onRemove, failed, onRename, error, className, ...props },
  ref,
) {
  const ext = deriveExt(name);
  const showProgress = typeof progress === 'number';
  const isComplete = showProgress && progress >= 100;
  const barPercent = showProgress ? Math.max(0, Math.min(100, progress)) : 0;
  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  const isFailed = failed || hasError;

  return (
    <div
      ref={ref}
      className={cn(
        'border-border bg-panel-2 flex max-w-[320px] items-center gap-[10px] rounded-md border px-3 py-2',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="border-border bg-panel text-text-dim grid h-6 w-6 shrink-0 place-items-center rounded-xs border font-mono text-[9px]"
      >
        {icon ?? ext}
      </span>
      <div className="min-w-0 flex-1">
        {onRename ? (
          <InlineEdit
            size="sm"
            value={name}
            onValueChange={(next) => {
              if (next.trim() !== '') onRename(next);
            }}
            aria-label={`Rename ${name}`}
            className="block max-w-full truncate font-medium"
          />
        ) : (
          <div className="text-body-sm truncate font-medium">{name}</div>
        )}
        <div className={cn('text-eyebrow font-mono', isFailed ? 'text-err-text' : 'text-text-dim')}>
          {size}
          {showProgress && !isComplete && <span> · {Math.round(progress)}%</span>}
        </div>
        {/* Mounted for the chip's whole life so an error that arrives later is announced. */}
        <div role="status" className="text-err-text text-caption">
          {hasError ? error : null}
        </div>
        {showProgress && !isComplete && (
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(barPercent)}
            aria-label={isFailed ? `Upload failed: ${name}` : `Uploading ${name}`}
            className="bg-panel mt-1 h-[2px] overflow-hidden rounded-full"
          >
            <div
              className={cn(
                'h-full transition-[width] duration-(--duration-step)',
                isFailed ? 'bg-err' : 'bg-accent',
              )}
              style={{ width: `${barPercent}%` }}
            />
          </div>
        )}
      </div>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className={cn(
            'text-text-dim relative cursor-pointer border-0 bg-transparent p-0 text-[14px] leading-none',
            'hover:text-text focus-visible:ring-focus-ring rounded-xs outline-none focus-visible:ring-[3px]',
            TAP_AREA,
            // At touch density, room for the area beside the name, which is a button too.
            onRename && 'ms-[max(0px,calc(var(--tap-area)/2-13px))]',
          )}
        >
          ×
        </button>
      )}
    </div>
  );
});

FileChip.displayName = 'FileChip';
