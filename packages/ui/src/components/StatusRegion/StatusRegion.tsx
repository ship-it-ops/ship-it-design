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
  { message, ...props },
  ref,
) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <VisuallyHidden ref={ref} role="status" {...props}>
      {ready ? message : ''}
    </VisuallyHidden>
  );
});

StatusRegion.displayName = 'StatusRegion';
