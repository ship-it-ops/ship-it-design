'use client';

import { forwardRef, useEffect, useState, type HTMLAttributes } from 'react';

import { VisuallyHidden } from '../VisuallyHidden';

/**
 * How long the status region stays empty after it mounts. A screen reader
 * announces a status region reliably only when the region is already in the
 * page and its text changes later; text that arrives in the same moment as the
 * region can be read as part of a new region and not announced. The wait is
 * needed once, after mount: React Aria's live announcer likewise waits 100ms
 * before the first message after its region is inserted, and sends later
 * messages at once.
 */
const ANNOUNCE_DELAY_MS = 100;

export interface StatusRegionProps extends Omit<
  HTMLAttributes<HTMLSpanElement>,
  'children' | 'role'
> {
  /** The text to announce. An empty string announces nothing. */
  message: string;
  /**
   * When given, a message is removed this many milliseconds after it appears,
   * so a screen reader reading line by line does not meet it again. The wait
   * starts when `message` changes; rendering again with the same `message`
   * does not show it again. To say the same text twice, set a different
   * message, such as `''`, in between. A value of 0 or less is ignored.
   */
  clearAfter?: number;
}

/**
 * StatusRegion — a visually hidden `role="status"` region that tells a screen
 * reader about a change without moving focus: "Saved", "3 results", "Copied".
 * For something the user must see, show an `Alert` or a `Toast` instead.
 *
 * The region is empty on the first render, on the server and in the browser
 * alike, takes the current `message` 100ms after it mounts, and from then on
 * shows each new message in the same render as the change. A status region
 * filled in the same moment it is added to the page is often not announced,
 * so keep it in the page before its message changes: render it once, empty or
 * not, and change `message`, rather than mounting it when there is something
 * to say.
 *
 * The same text twice in a row is announced once, because the region's text
 * does not change. To say it again, set an empty message between the two
 * identical ones.
 */
export const StatusRegion = forwardRef<HTMLSpanElement, StatusRegionProps>(function StatusRegion(
  { message, clearAfter, ...props },
  ref,
) {
  const [ready, setReady] = useState(false);
  // Whether `clearAfter` has removed the current message. A new message
  // resets it during render, so it shows in the render that changes it.
  const [cleared, setCleared] = useState(false);
  const [prevMessage, setPrevMessage] = useState(message);
  if (message !== prevMessage) {
    setPrevMessage(message);
    setCleared(false);
  }

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // The wait starts once the message is in the region: 100ms after mount for
  // the first one, and in the render that changes it for each one after.
  useEffect(() => {
    if (!ready || message === '' || clearAfter === undefined || clearAfter <= 0) return;
    const timer = setTimeout(() => setCleared(true), clearAfter);
    return () => clearTimeout(timer);
  }, [ready, message, clearAfter]);

  return (
    <VisuallyHidden ref={ref} role="status" {...props}>
      {ready && !cleared ? message : ''}
    </VisuallyHidden>
  );
});

StatusRegion.displayName = 'StatusRegion';
