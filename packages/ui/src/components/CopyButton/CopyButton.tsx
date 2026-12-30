'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { check as checkGlyph, copy as copyGlyph } from '@ship-it-ui/icons/glyphs';
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';
import { Button, IconButton } from '../Button';
import { StatusRegion } from '../StatusRegion';

type CopyButtonSize = 'sm' | 'md' | 'lg';

/** The glyph's size in pixels, for each size of button. */
const GLYPH_SIZE: Record<CopyButtonSize, number> = { sm: 12, md: 14, lg: 16 };

export interface CopyButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onCopy' | 'onError'
> {
  /**
   * The text to copy. A function is called when the button is pressed, so it
   * can read text that changes after the button renders.
   */
  value: string | (() => string);
  /**
   * Visible words beside the glyph, such as "Copy link". Without them the
   * button shows the glyph alone and is named by `copyLabel`.
   */
  children?: ReactNode;
  /** The name of a button that shows the glyph alone. */
  copyLabel?: string;
  /** What a screen reader hears once the text is copied. */
  copiedLabel?: string;
  /** What a screen reader hears when the text could not be copied. */
  failedLabel?: string;
  /** How long, in milliseconds, the confirmation stays. */
  resetAfter?: number;
  /** The button's size. */
  size?: CopyButtonSize;
  /** The button's look. */
  variant?: 'ghost' | 'secondary' | 'outline';
  /** Called with the text once it is on the clipboard. */
  onCopy?: (value: string) => void;
  /**
   * Called with the error when the text could not be copied: the write was
   * refused, or the page has no clipboard, as on a page served without HTTPS.
   */
  onError?: (error: unknown) => void;
}

/** True when `children` would render nothing, so the button shows the glyph alone. */
function isEmpty(children: ReactNode): boolean {
  return (
    children === undefined || children === null || typeof children === 'boolean' || children === ''
  );
}

/**
 * CopyButton — copies a piece of text to the clipboard and says so. On
 * success it shows a check for `resetAfter` milliseconds and a screen reader
 * hears `copiedLabel`; on failure a screen reader hears `failedLabel`. It
 * needs no toast provider: it announces through its own `StatusRegion`, and
 * its name does not change.
 *
 * Copying can fail, on a page served without HTTPS or when the browser refuses
 * permission, so keep the text itself on the page and selectable.
 */
export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(function CopyButton(
  {
    value,
    children,
    copyLabel = 'Copy',
    copiedLabel = 'Copied',
    failedLabel = 'Copy failed',
    resetAfter = 2000,
    size = 'sm',
    variant = 'ghost',
    onCopy,
    onError,
    onClick,
    className,
    'aria-label': ariaLabel,
    ...props
  },
  ref,
) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, []);

  /** Shows the outcome and starts the one timer that takes it away. */
  const show = (outcome: { copied: boolean; message: string }) => {
    if (!mounted.current) return;
    setCopied(outcome.copied);
    setMessage(outcome.message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setCopied(false);
      setMessage('');
    }, resetAfter);
  };

  const copy = async (text: string) => {
    try {
      const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
      if (typeof clipboard?.writeText !== 'function') {
        throw new Error('The clipboard is not available on this page.');
      }
      await clipboard.writeText(text);
    } catch (error) {
      show({ copied: false, message: failedLabel });
      onError?.(error);
      return;
    }
    show({ copied: true, message: copiedLabel });
    onCopy?.(text);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const text = typeof value === 'function' ? value() : value;
    // A new press restarts the timer, and an empty message between two
    // identical ones lets the second be announced too.
    clearTimeout(timer.current);
    timer.current = undefined;
    setMessage('');
    void copy(text);
  };

  const glyph = <Glyph icon={copied ? checkGlyph : copyGlyph} size={GLYPH_SIZE[size]} />;
  // `Button` and `IconButton` show focus with a shadow ring only, which forced
  // colours remove; the outline is what stays.
  const composedClassName = cn('focus-visible:outline-hidden', className);
  const state = copied ? 'copied' : 'idle';

  return (
    <>
      {isEmpty(children) ? (
        <IconButton
          ref={ref}
          {...props}
          aria-label={ariaLabel ?? copyLabel}
          size={size}
          variant={variant}
          icon={glyph}
          data-state={state}
          className={composedClassName}
          onClick={handleClick}
        />
      ) : (
        <Button
          ref={ref}
          {...props}
          aria-label={ariaLabel}
          size={size}
          variant={variant}
          icon={glyph}
          data-state={state}
          className={composedClassName}
          onClick={handleClick}
        >
          {children}
        </Button>
      )}
      <StatusRegion message={message} />
    </>
  );
});

CopyButton.displayName = 'CopyButton';
