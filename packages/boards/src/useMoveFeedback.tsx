'use client';

// Tells the user what became of each move, through the `feedback.ts` state machine: one timer
// per item for a move nobody answers, a refusal said at once, and a sentence for each change of
// the data that answers a move. The sortable list and the board both use it.
import { useEffect, useRef, useState } from 'react';

import {
  dataChanged,
  expired,
  idle,
  refused,
  reported,
  type FeedbackEvent,
  type FeedbackState,
  type PendingMove,
} from './feedback';
import { signature, type ColumnIds } from './move';

/** How long a move may go unanswered before it is announced as not moved. */
export const ANSWER_TIMEOUT_MS = 10_000;

export interface MoveFeedbackOptions {
  /** The data, as the component's columns of ids: one column for a list. */
  columns: readonly ColumnIds[];
  /** The sentence that announces an event. */
  sentence: (event: FeedbackEvent) => string;
  /** Focuses the handle of the item with this id. */
  focusHandle: (id: string) => void;
  /** Whether the element is one of this component's handles. */
  isOwnHandle: (element: Element) => boolean;
  /** Whether the item's handle was the last element in the page to take focus. */
  hadFocus: (id: string) => boolean;
  /** Called with an item's id when its move goes unanswered for ten seconds. */
  onUnanswered: (id: string) => void;
  /** Called with every sentence announced, at the moment it is set. */
  onAnnounce?: (message: string) => void;
}

export interface MoveFeedback {
  /** The status region's text: empty until the first event. */
  message: string;
  /** A move was reported to the caller and not refused. Announces nothing. */
  report: (move: PendingMove) => void;
  /** The caller refused the move. Announces it, once the region has been emptied. */
  refuse: (move: PendingMove) => void;
  /** Moves reported and not yet answered, by item id. */
  pending: ReadonlyMap<string, PendingMove>;
}

type Timer = ReturnType<typeof setTimeout>;

/** Whether the two maps hold the same moves for the same ids, in the same order. */
function samePending(
  a: ReadonlyMap<string, PendingMove>,
  b: ReadonlyMap<string, PendingMove>,
): boolean {
  if (a.size !== b.size) return false;
  const others = [...b.entries()];
  return [...a.entries()].every(([id, move], index) => {
    const other = others[index];
    return other !== undefined && other[0] === id && other[1] === move;
  });
}

export function useMoveFeedback(options: MoveFeedbackOptions): MoveFeedback {
  const latest = useRef(options);
  const state = useRef<FeedbackState>(idle);
  const timers = useRef(new Map<string, Timer>());
  const refusals = useRef(new Set<Timer>());
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<ReadonlyMap<string, PendingMove>>(idle.pending);
  // The events of the last refusal or expiry, a new object each time: their focus is set once
  // the page shows the answer, a dragged item back where it was.
  const [answered, setAnswered] = useState<{ events: readonly FeedbackEvent[] } | null>(null);

  // The handlers, the timers and the effect below read the latest options.
  useEffect(() => {
    latest.current = options;
  });

  /** Takes on the new state, and re-renders when its pending moves change. */
  function apply(next: FeedbackState) {
    const before = state.current.pending;
    state.current = next;
    if (!samePending(before, next.pending)) setPending(next.pending);
  }

  /** Sets the region's text, and passes a sentence to `onAnnounce`. */
  function say(text: string) {
    setMessage(text);
    if (text) latest.current.onAnnounce?.(text);
  }

  function sentences(events: readonly FeedbackEvent[]): string {
    return events.map((event) => latest.current.sentence(event)).join(' ');
  }

  /** Moves focus as the events of an answer say, once the page shows it. */
  function focusFor(events: readonly FeedbackEvent[]) {
    // A menu move takes focus along with its item. An item put back or not moved keeps focus its
    // handle had: the handle lost it as its row moved, or as its card went back to another
    // column, or was shown in another during a drag, and the handle there left the page.
    const focusing =
      events.filter((event) => event.focus).pop() ??
      events.filter((event) => event.kind !== 'moved' && latest.current.hadFocus(event.id)).pop();
    if (!focusing) return;
    // Only from the page itself or from one of this component's handles, never from another
    // control.
    const active = document.activeElement;
    if (!active || active === document.body || latest.current.isOwnHandle(active)) {
      latest.current.focusHandle(focusing.id);
    }
  }

  function clearTimer(id: string) {
    const timer = timers.current.get(id);
    if (timer === undefined) return;
    clearTimeout(timer);
    timers.current.delete(id);
  }

  function report(move: PendingMove) {
    clearTimer(move.id);
    setMessage('');
    apply(reported(state.current, move));
    const timer = setTimeout(() => {
      timers.current.delete(move.id);
      const result = expired(state.current, move.id, latest.current.columns);
      apply(result.state);
      if (result.events.length > 0) {
        say(sentences(result.events));
        setAnswered({ events: result.events });
      }
      latest.current.onUnanswered(move.id);
    }, ANSWER_TIMEOUT_MS);
    timers.current.set(move.id, timer);
  }

  function refuse(move: PendingMove) {
    clearTimer(move.id);
    setMessage('');
    const result = refused(reported(state.current, move), move.id, latest.current.columns);
    apply(result.state);
    if (result.events.length === 0) return;
    setAnswered({ events: result.events });
    const text = sentences(result.events);
    // The empty message renders first, so a second refusal of the same item changes the
    // region's text and is announced again.
    const timer = setTimeout(() => {
      refusals.current.delete(timer);
      say(text);
    }, 0);
    refusals.current.add(timer);
  }

  const dataSignature = signature(options.columns);
  useEffect(() => {
    const before = state.current;
    const result = dataChanged(before, latest.current.columns);
    for (const id of before.pending.keys()) {
      if (!result.state.pending.has(id)) clearTimer(id);
    }
    // Setting state here is what this effect is for: the data change is the event it answers.
    apply(result.state);
    if (result.events.length === 0) return;
    say(sentences(result.events));
    focusFor(result.events);
    // The signature stands for the columns: the effect runs when the data changes.
  }, [dataSignature]);

  // A refusal or an expiry, once the page shows it: the same focus as for a change of the data.
  useEffect(() => {
    if (answered) focusFor(answered.events);
  }, [answered]);

  useEffect(() => {
    const own = timers.current;
    const later = refusals.current;
    return () => {
      for (const timer of own.values()) clearTimeout(timer);
      for (const timer of later) clearTimeout(timer);
      own.clear();
      later.clear();
    };
  }, []);

  return { message, report, refuse, pending };
}
