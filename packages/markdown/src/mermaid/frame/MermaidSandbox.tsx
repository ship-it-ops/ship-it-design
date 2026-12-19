'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { FRAME_BUILD } from './build-id';
import { createFrameClient, type FrameClient } from './client';

/** The frame client of the nearest `MermaidSandbox`, or null outside one. */
export const MermaidSandboxContext = createContext<FrameClient | null>(null);

/** The frame client of the nearest `MermaidSandbox`, or null outside one. */
export function useMermaidSandbox(): FrameClient | null {
  return useContext(MermaidSandboxContext);
}

/**
 * A client for the frame at `src` that makes its frame client on its first draw, so a page whose
 * diagrams never draw, or a server render, makes nothing. Disposing it removes the frame; its
 * next draw makes a new one, so the unmount and mount React's StrictMode adds still draw.
 */
function lazyClient(src: string): FrameClient {
  let client: FrameClient | null = null;
  const listeners = new Set<() => void>();
  return {
    draw(request) {
      if (!client) {
        client = createFrameClient({ src, build: FRAME_BUILD });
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
  children?: ReactNode;
}

/**
 * MermaidSandbox — gives the diagrams under it one hidden, sandboxed frame to draw in. The frame is
 * made when the first diagram draws, and removed when the sandbox unmounts or `src` changes. It
 * renders nothing of its own.
 */
export function MermaidSandbox({ src, children }: MermaidSandboxProps) {
  const client = useMemo(() => lazyClient(src), [src]);
  useEffect(() => () => client.dispose(), [client]);
  return <MermaidSandboxContext.Provider value={client}>{children}</MermaidSandboxContext.Provider>;
}
