'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import {
  caretLeft as caretLeftGlyph,
  caretRight as caretRightGlyph,
} from '@ship-it-ui/icons/glyphs';
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { directionOf, FLIP_IN_RTL } from '../../utils/direction';

/**
 * Carousel — a horizontal scroll-snap container with prev/next controls,
 * dot indicators, and an optional thumbnail strip. Native CSS scroll
 * behavior; no library.
 *
 * Pass an array of `items` and a `renderItem` function — the carousel
 * handles snapping, active-index tracking, and keyboard nav. Set
 * `loop` to make arrows / dots / native swipe wrap continuously.
 */

/**
 * Reposition the viewport to a DOM slide index on the HORIZONTAL axis
 * only, without disturbing the window's vertical scroll.
 *
 * Every looping reposition used `child.scrollIntoView({ block: 'nearest',
 * inline: 'start' })`. `inline: 'start'` is the intent (align the slide
 * at the horizontal snap point), but `scrollIntoView` acts on BOTH axes —
 * `block: 'nearest'` scrolls the nearest scrollable ancestor (the
 * document) vertically whenever the slide is outside the vertical
 * viewport. On a cold load a below-the-fold carousel is off-screen, so
 * seeding the initial real slide dragged the whole window down to the
 * carousel. `scrollTo` on the viewport element only moves its own scroll
 * box and never touches the window.
 *
 * `behavior: 'instant'` overrides the viewport's `scroll-smooth` CSS — a
 * bare `node.scrollLeft = X` setter translates to `behavior: 'auto'`,
 * which inherits `scroll-smooth` and animates the supposedly-instant jump.
 * `'smooth'` keeps user-initiated nav animated. Each slide is full
 * viewport width, so slide `domIdx` sits at `domIdx * clientWidth` from the
 * start. A right-to-left viewport starts at its right edge and scrolls
 * into negative `left`: a positive one would clamp to 0, the first frame.
 */
function scrollViewportToDom(node: HTMLElement, domIdx: number, behavior: ScrollBehavior) {
  const fromStart = domIdx * node.clientWidth;
  node.scrollTo({ left: directionOf(node) === 'rtl' ? -fromStart : fromStart, behavior });
}

/**
 * How far the viewport has scrolled from its start, in either direction:
 * `scrollLeft` is 0 at the start and negative further on in right-to-left.
 * Divide this, not `scrollLeft`, to get a slide index, because rounding a
 * negative ratio takes a half the other way.
 */
function positionOf(node: HTMLElement) {
  return Math.abs(node.scrollLeft);
}

export interface CarouselProps<T = unknown> extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /** Slide data. */
  items: ReadonlyArray<T>;
  /** Renderer for each slide. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Optional renderer for a thumbnail strip below the viewport. */
  renderThumbnail?: (item: T, index: number) => ReactNode;
  /** Active slide index (controlled). */
  index?: number;
  /** Default index (uncontrolled). Default `0`. */
  defaultIndex?: number;
  /** Fires when the active index changes. */
  onIndexChange?: (index: number) => void;
  /** Aspect ratio of each slide. Default `16/10`. */
  aspectRatio?: string | number;
  /** When false, hides the dot indicators. Default `true`. */
  showDots?: boolean;
  /** When false, hides the prev/next arrows. Default `true`. */
  showArrows?: boolean;
  /**
   * Wrap arrows / dots / native swipe past the boundaries. Default `false`.
   *
   * Variants:
   *  - `"circular"` (or `true`): boundary arrow clicks smooth-scroll a
   *    single slide width through a hidden clone of the opposite end, then
   *    invisibly snap to the real twin. Feels like an endless reel — the
   *    motion is always one slide, regardless of strip length.
   *  - `"sweep"`: boundary arrow clicks smooth-scroll the full distance
   *    across the strip back to the real first / last slide. The
   *    transition reads as a wide arc across every item between.
   *
   * Native swipe past the edge always uses the clone-snap (independent of
   * variant). `onIndexChange` only emits real indices in
   * `0..items.length - 1`.
   */
  loop?: boolean | 'circular' | 'sweep';
  /** Accessible label for the carousel region. */
  'aria-label'?: string;
}

export const Carousel = forwardRef<HTMLDivElement, CarouselProps<unknown>>(function Carousel(
  {
    items,
    renderItem,
    renderThumbnail,
    index: indexProp,
    defaultIndex,
    onIndexChange,
    aspectRatio = 16 / 10,
    showDots = true,
    showArrows = true,
    loop = false,
    className,
    'aria-label': ariaLabel = 'Carousel',
    ...props
  },
  ref,
) {
  const N = items.length;
  // `true` aliases to "circular" — the variant shipped as the default loop
  // behavior. `false` / undefined disables looping entirely.
  const loopMode: 'circular' | 'sweep' | null = !loop ? null : loop === true ? 'circular' : loop;
  const isLooping = loopMode !== null && N > 1;

  const [active, setActive] = useControllableState<number>({
    value: indexProp,
    defaultValue: defaultIndex ?? 0,
    onChange: onIndexChange,
  });
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // Set true immediately before any internal `scrollTo` call so the
  // controlled-sync effect below doesn't fight an animation that just
  // started — goTo's smooth scroll and the clone-jump's instant scroll
  // both claim ownership of the next scroll with this ref.
  const internalScrollRef = useRef(false);
  // Set true when goTo starts a smooth scroll. While set, onScroll's
  // non-edge branch suppresses setActive — the optimistic activeIdx that
  // goTo committed is the truth; the intermediate DOM indices the smooth
  // scroll passes through would otherwise overwrite it (visible as a
  // counter / indicator flicker, e.g. "2/5 → 1/5 → 2/5" on a single arrow
  // click because scrollLeft = 1.3*width rounds to domIdx 1 → realIdx 0).
  //
  // Cleared when the non-edge branch sees realIdx === activeIdx (the
  // smooth scroll has landed on the target), or when the wrap edge
  // branch performs the clone→real snap (the guaranteed terminator of a
  // wrap animation). A pointerdown listener on the viewport also clears
  // it, so a user-initiated swipe interrupting an in-flight goTo restores
  // position tracking immediately.
  //
  // Kept separate from `internalScrollRef` because that ref has a
  // different lifecycle (the controlled-sync effect resets it on the
  // next state-driven run, not on a scroll event).
  const goToInProgressRef = useRef(false);
  // Tracks the DOM index of an in-flight wrap target (N + 1 for a
  // forward wrap heading to clone-end, 0 for a backward wrap heading to
  // clone-start). null otherwise. Used by the next goTo to decide
  // whether to rebase scrollLeft through the clone bracket before
  // starting its own smooth scroll — direction-based detection here is
  // more robust than reading scrollLeft, because an ultra-fast
  // double-click may fire before the first animation has moved
  // scrollLeft past its starting integer multiple. Cleared by whichever
  // event terminates the wrap: the edge branch on natural settle, or
  // the next goTo when it consumes the rebase.
  const wrapInFlightRef = useRef<number | null>(null);
  // DOM index of a deliberate clone-position jump that goTo just made via
  // an instant `scrollTo` to consolidate consecutive wrap clicks. While
  // set, onScroll suppresses its edge branch at that
  // domIdx — otherwise the synthetic scroll event from the rebase (and
  // the first few frames of the new smooth scroll moving away from it,
  // which still round to the rebase DOM index) get misread as the tail
  // of a wrap-toward animation, snapping to the wrong twin and setting
  // activeIdx away from where the new smooth scroll is heading. Cleared
  // automatically once scrollLeft progresses into a different domIdx
  // slot, and on pointerdown (user takes over).
  const rebaseConsumeRef = useRef<number | null>(null);

  const activeIdx = active ?? 0;
  // Real slide index → DOM child index. Identity unless looping (a clone
  // of `last` sits at DOM 0 and a clone of `first` sits at DOM N+1).
  const domIndexFor = useCallback((real: number) => (isLooping ? real + 1 : real), [isLooping]);

  const goTo = useCallback(
    (i: number) => {
      const next = isLooping ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i));
      setActive(next);
      const node = viewportRef.current;
      if (node) {
        const width = node.clientWidth;
        // Consolidate an in-flight wrap before starting a new smooth
        // scroll. If a previous goTo started a wrap heading to a clone,
        // jump to the *opposite* clone (visually identical to where we
        // are: the source real slide sits next to one clone, its twin
        // sits next to the other) and then run the new smooth scroll
        // from there. Without this consolidation the new smooth scroll
        // would start from clone-end territory and sweep backward
        // across the entire strip to reach a mid-strip target.
        // (User-visible symptom: double-clicking next at the last slide
        // circles to slide 1, then sweeps backward to slide 2 instead
        // of continuing forward.) Uses an instant `scrollTo`, not
        // `node.scrollLeft = X`, because the viewport's `scroll-smooth`
        // CSS turns the latter into another animated scroll — and not
        // `scrollIntoView`, which would also drag the window vertically.
        // Direction comes from wrapInFlightRef rather than scrollLeft so
        // the rebase fires even on an ultra-fast double-click that beats
        // the first animation frame.
        if (isLooping && wrapInFlightRef.current !== null && width > 0) {
          const rebaseTarget =
            wrapInFlightRef.current === N + 1 ? 0 : wrapInFlightRef.current === 0 ? N + 1 : null;
          if (rebaseTarget !== null) {
            internalScrollRef.current = true;
            // Arm the onScroll-side rebase-consume guard BEFORE the
            // instant scroll fires, so the scroll event it generates
            // (and the first few frames of the smooth scroll below
            // moving away from this domIdx) don't trip the edge
            // branch's wrap-end snap.
            rebaseConsumeRef.current = rebaseTarget;
            scrollViewportToDom(node, rebaseTarget, 'instant');
          }
          wrapInFlightRef.current = null;
        }
        // Only the "circular" variant routes wrap clicks through the
        // adjacent clone. "Sweep" keeps the pre-fix behavior — the smooth
        // scroll lands directly on the real twin, traversing every
        // intermediate slide. Both modes still rely on the clone bracket
        // for the native-swipe path. Mid-strip jumps (dot clicks,
        // multi-step calls) target the real twin directly in both modes
        // so direction-of-travel matches user intent — clicking the
        // slide-0 dot from slide N-1 should long-sweep, not flick
        // through the end clone.
        const isNextWrap = loopMode === 'circular' && activeIdx === N - 1 && i === activeIdx + 1;
        const isPrevWrap = loopMode === 'circular' && activeIdx === 0 && i === activeIdx - 1;
        const targetDom = isNextWrap ? N + 1 : isPrevWrap ? 0 : domIndexFor(next);
        if (node.children[targetDom]) {
          internalScrollRef.current = true;
          goToInProgressRef.current = true;
          if (isNextWrap) wrapInFlightRef.current = N + 1;
          else if (isPrevWrap) wrapInFlightRef.current = 0;
          scrollViewportToDom(node, targetDom, 'smooth');
        }
      }
    },
    [N, isLooping, loopMode, domIndexFor, setActive, activeIdx],
  );

  // Track the active index from native scroll position. When looping,
  // detect when scroll-snap stopped on a clone and jump invisibly to
  // its real twin.
  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const onScroll = () => {
      const width = node.clientWidth;
      if (width === 0) return;
      const domIdx = Math.round(positionOf(node) / width);
      if (!isLooping) {
        if (goToInProgressRef.current) {
          if (domIdx === activeIdx) goToInProgressRef.current = false;
          return;
        }
        if (domIdx !== activeIdx) setActive(domIdx);
        return;
      }
      // Clones live at DOM 0 (mirror of last) and DOM N+1 (mirror of first).
      // `behavior: 'instant'` (not 'auto') because the viewport has
      // `scroll-smooth` CSS; per CSSOM-View, `'auto'` would inherit that
      // and animate the jump, defeating the invisible-loop illusion.
      //
      // During an in-flight wrap smooth-scroll the edge branch must wait
      // for the animation to LAND on the clone before snapping. Math.round
      // crosses the clone DOM index at scrollLeft ≈ (clone ± 0.5) * width
      // — i.e., halfway through the wrap animation. Snapping there cancels
      // the smooth scroll mid-flight and the user sees the slide-in get
      // cut off, then a teleport to the real twin. The tolerance check
      // does not apply to the native-swipe path (`goToInProgressRef` is
      // false there) — scroll-snap settles scrollLeft to an exact integer
      // multiple of width before firing, so the round threshold and the
      // settled position coincide.
      //
      // Rebase-consume guard: a goTo that consolidated a previous wrap
      // jumped scrollLeft to a clone via an instant scroll, then started
      // a forward smooth scroll from there. The resulting scroll events
      // sit at the rebase domIdx until the smooth scroll progresses far
      // enough to round into the next slot — we must NOT snap during
      // that window or activeIdx will jump to the wrong twin (e.g. user
      // sees slide 5 ↔ slide 1 oscillation after spam-clicking past the
      // end). Clears as soon as scrollLeft has moved to a different
      // domIdx.
      if (rebaseConsumeRef.current !== null) {
        if (domIdx === rebaseConsumeRef.current) return;
        rebaseConsumeRef.current = null;
      }
      if (domIdx === 0) {
        if (goToInProgressRef.current && positionOf(node) > 1) return;
        internalScrollRef.current = true;
        scrollViewportToDom(node, N, 'instant');
        if (activeIdx !== N - 1) setActive(N - 1);
        goToInProgressRef.current = false;
        wrapInFlightRef.current = null;
        return;
      }
      if (domIdx === N + 1) {
        if (goToInProgressRef.current && positionOf(node) < (N + 1) * width - 1) return;
        internalScrollRef.current = true;
        scrollViewportToDom(node, 1, 'instant');
        if (activeIdx !== 0) setActive(0);
        goToInProgressRef.current = false;
        wrapInFlightRef.current = null;
        return;
      }
      // Mid-strip: smooth scroll is traversing intermediate DOM indices.
      // While a goTo is in flight, suppress setActive so the optimistic
      // active (the goTo target) survives the trip — otherwise dot
      // indicators and consumer-rendered counters (e.g. `ListingCard`'s
      // X/Y pill) flicker between source and target as scrollLeft
      // crosses the round threshold. Cleared once realIdx catches up to
      // activeIdx (the smooth scroll has landed).
      const realIdx = domIdx - 1;
      if (goToInProgressRef.current) {
        if (realIdx === activeIdx) goToInProgressRef.current = false;
        return;
      }
      if (realIdx !== activeIdx) setActive(realIdx);
    };
    // Direct viewport interaction (touch/pointer/wheel-drag) means the
    // user is taking over from any in-flight goTo. Release both guards
    // so position tracking resumes immediately and the next goTo doesn't
    // mistake an abandoned wrap target for an active rebase candidate.
    // Without clearing wrapInFlightRef, a mid-wrap swipe that settles on
    // a real slide (neither edge branch fires) leaves the ref pointing
    // at a stale clone; the next arrow click then instant-jumps to the
    // opposite clone before its smooth scroll, visible as a flash.
    const onPointerDown = () => {
      goToInProgressRef.current = false;
      wrapInFlightRef.current = null;
      rebaseConsumeRef.current = null;
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    node.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      node.removeEventListener('scroll', onScroll);
      node.removeEventListener('pointerdown', onPointerDown);
    };
  }, [activeIdx, isLooping, N, setActive]);

  // Sync the viewport's scroll position when `active` changes from
  // outside (controlled `index` prop update — e.g. Lightbox close in
  // ListingDetail pushes back the index it left on). Skipped when the
  // change came from goTo / a clone-jump; those set internalScrollRef
  // first so their own scroll calls own the animation. `behavior:
  // 'instant'` (not 'auto') because `scroll-smooth` on the viewport
  // would otherwise animate the sync and make lightbox-close look laggy.
  useEffect(() => {
    if (internalScrollRef.current) {
      internalScrollRef.current = false;
      return;
    }
    const node = viewportRef.current;
    if (!node) return;
    const width = node.clientWidth;
    if (width === 0) return;
    const targetDom = domIndexFor(activeIdx);
    const currentDom = Math.round(positionOf(node) / width);
    if (currentDom === targetDom) return;
    scrollViewportToDom(node, targetDom, 'instant');
  }, [activeIdx, domIndexFor]);

  // On mount with loop, scroll past the leading clone so the user starts
  // on the real `activeIdx`, not the clone-of-last. Layout effect (not
  // useEffect) so the user never sees the wrong frame before paint.
  // Uses an instant horizontal `scrollTo` (not `scrollIntoView`): this is
  // the primary cold-load culprit — `scrollIntoView({block:'nearest'})`
  // would drag the whole window down to an off-screen carousel. The
  // viewport's own scroll box is all we move.
  useLayoutEffect(() => {
    if (!isLooping) return;
    const node = viewportRef.current;
    if (!node) return;
    internalScrollRef.current = true;
    scrollViewportToDom(node, domIndexFor(activeIdx), 'instant');
    // Mount-only; the controlled-sync effect above handles activeIdx
    // changes after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLooping]);

  return (
    <div
      ref={ref}
      role="region"
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      className={cn('relative w-full', className)}
      {...props}
    >
      <div className="relative overflow-hidden rounded-md">
        <div
          ref={viewportRef}
          className="flex w-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden"
          aria-live="polite"
        >
          {isLooping && (
            <div
              key="clone-start"
              aria-hidden="true"
              tabIndex={-1}
              className="w-full shrink-0 snap-start"
              style={{ aspectRatio: String(aspectRatio) }}
            >
              {renderItem(items[N - 1], N - 1)}
            </div>
          )}
          {items.map((item, i) => (
            <div
              key={i}
              className="w-full shrink-0 snap-start"
              style={{ aspectRatio: String(aspectRatio) }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${N}`}
            >
              {renderItem(item, i)}
            </div>
          ))}
          {isLooping && (
            <div
              key="clone-end"
              aria-hidden="true"
              tabIndex={-1}
              className="w-full shrink-0 snap-start"
              style={{ aspectRatio: String(aspectRatio) }}
            >
              {renderItem(items[0], 0)}
            </div>
          )}
        </div>

        {showArrows && N > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => goTo(activeIdx - 1)}
              disabled={!isLooping && activeIdx === 0}
              className="bg-panel/85 border-border text-text hover:bg-panel absolute start-2 top-1/2 inline-grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border shadow-md backdrop-blur disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Glyph icon={caretLeftGlyph} size={16} className={FLIP_IN_RTL} />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => goTo(activeIdx + 1)}
              disabled={!isLooping && activeIdx === N - 1}
              className="bg-panel/85 border-border text-text hover:bg-panel absolute end-2 top-1/2 inline-grid h-9 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full border shadow-md backdrop-blur disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Glyph icon={caretRightGlyph} size={16} className={FLIP_IN_RTL} />
            </button>
          </>
        )}

        {showDots && N > 1 && (
          /*
           * Plain `<button>` + `aria-current` rather than the tabs pattern
           * (`role="tablist" / "tab"`). The APG carousel pattern recommends
           * this lighter semantic; the viewport's `aria-live="polite"`
           * already announces slide changes, so the tabs relationship is
           * unnecessary — and incomplete here (slides aren't tabpanels and
           * there's no `aria-controls`).
           */
          <div
            role="group"
            aria-label="Choose slide"
            className="absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 gap-1.5 rounded-full bg-black/40 px-2 py-1.5 backdrop-blur"
          >
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-current={i === activeIdx ? 'true' : undefined}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => goTo(i)}
                className={cn(
                  'h-1.5 w-1.5 cursor-pointer rounded-full transition-all',
                  i === activeIdx ? 'w-4 bg-white' : 'bg-white/50 hover:bg-white/75',
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/*
        Thumbnail strip uses `p-0.5` so the active thumb's `ring-2` has room
        to render against the scroll container's edge — without padding the
        outer side of the ring gets clipped by `overflow-x-auto` (a non-
        visible overflow on one axis also clips the other), making the first
        / last selected thumb show only a thin line on one side. The
        `-mx-0.5` negative margin keeps the strip flush with the viewport's
        horizontal edges; `mt-1.5` compensates the 2px top padding so the
        visible gap to the viewport stays at 8px.
      */}
      {renderThumbnail && (
        <div className="relative -mx-0.5 mt-1.5 flex [scrollbar-width:none] gap-2 overflow-x-auto p-0.5 [&::-webkit-scrollbar]:hidden">
          {items.map((item, i) => (
            // The active ring is applied to the rendered thumbnail (the
            // button's first child) rather than the button itself, so it
            // traces whatever border-radius the consumer's thumbnail
            // already has. Picking a fixed radius here would always be
            // wrong for one consumer or another — `rounded-lg` thumbs got
            // a 4px-radius ring; future thumbs could be circular or
            // square. `box-shadow` (what `ring-2` compiles to) follows
            // the child's `border-radius` automatically, so this is
            // self-adjusting.
            <button
              key={i}
              type="button"
              aria-label={`Show slide ${i + 1}`}
              onClick={() => goTo(i)}
              data-active={i === activeIdx ? 'true' : undefined}
              className={cn(
                'shrink-0 cursor-pointer transition-opacity',
                // The strip's `p-0.5` has no room for the focus outline (2px
                // wide, 2px out), so the outline is drawn inside the button.
                'focus-visible:-outline-offset-2',
                '[&[data-active]>*]:ring-primary [&[data-active]>*]:ring-2',
                i === activeIdx ? 'opacity-100' : 'opacity-60 hover:opacity-100',
              )}
            >
              {renderThumbnail(item, i)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}) as <T>(p: CarouselProps<T> & { ref?: React.Ref<HTMLDivElement> }) => ReactNode;

// @ts-expect-error displayName on generic forwardRef
Carousel.displayName = 'Carousel';
