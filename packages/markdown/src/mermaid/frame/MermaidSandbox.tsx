'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { FRAME_BUILD } from './build-id';
import { FRAME_LOAD_TIMEOUT_MS, createFrameClient, type FrameClient } from './client';

/** The frame client of the nearest `MermaidSandbox`, or null outside one. */
export const MermaidSandboxContext = createContext<FrameClient | null>(null);

/** The frame client of the nearest `MermaidSandbox`, or null outside one. */
export function useMermaidSandbox(): FrameClient | null {
  return useContext(MermaidSandboxContext);
}

/** The longest wait `setTimeout` takes, in milliseconds: with a longer one it fires at once. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/** The load limit `loadTimeoutMs` asks for, or the default for a number that is no limit. */
function loadLimit(loadTimeoutMs: number | undefined): number {
  if (loadTimeoutMs === undefined || !Number.isFinite(loadTimeoutMs) || loadTimeoutMs <= 0) {
    return FRAME_LOAD_TIMEOUT_MS;
  }
  return Math.min(loadTimeoutMs, MAX_TIMEOUT_MS);
}

/**
 * A client for the frame at `src` that makes its frame client on its first draw, so a page whose
 * diagrams never draw, or a server render, makes nothing. Disposing it removes the frame; its
 * next draw makes a new one, so the unmount and mount React's StrictMode adds still draw.
 */
function lazyClient(src: string, loadTimeoutMs: number): FrameClient {
  let client: FrameClient | null = null;
  const listeners = new Set<() => void>();
  return {
    draw(request) {
      if (!client) {
        client = createFrameClient({ src, build: FRAME_BUILD, loadTimeoutMs });
        client.onReady(() => {
          for (const listener of [...listeners]) listener();
        });
      }
      return client.draw(request);
    },
    onReady(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      client?.dispose();
    },
  };
}

export interface MermaidSandboxProps {
  /**
   * The address of the `frame.html` the app serves, absolute or relative to the page. Copy the
   * frame's files with `ship-it-mermaid-frame`. The frame is asked for with `v=<build id>` added
   * to the address.
   */
  src: string;
  /**
   * How long a new frame may take to say it is ready, in milliseconds, before the diagrams waiting
   * for it fail with `'load'`. They draw again if it is ready later. A value that is not finite, or
   * not above 0, gives the default, and one above 2147483647 gives that number. Changing it makes a
   * new frame, so keep it the same from render to render.
   * @default 60000
   */
  loadTimeoutMs?: number;
  children?: ReactNode;
}

/**
 * MermaidSandbox — gives the diagrams under it one hidden, sandboxed frame to draw in. The frame is
 * made when the first diagram draws, and removed when the sandbox unmounts, or `src` or
 * `loadTimeoutMs` changes. It renders nothing of its own.
 */
export function MermaidSandbox({ src, loadTimeoutMs, children }: MermaidSandboxProps) {
  const limit = loadLimit(loadTimeoutMs);
  const client = useMemo(() => lazyClient(src, limit), [src, limit]);
  useEffect(() => () => client.dispose(), [client]);
  return <MermaidSandboxContext.Provider value={client}>{children}</MermaidSandboxContext.Provider>;
}
