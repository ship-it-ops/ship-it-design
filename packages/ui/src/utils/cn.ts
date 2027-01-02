import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

export type { ClassValue } from 'clsx';

/**
 * tailwind-merge only knows Tailwind's default scale. Without these entries it
 * reads `text-m-body` as a text colour (and drops `text-on-accent` beside it),
 * and does not see `rounded-base` or `h-touch` as conflicting with
 * `rounded-md` or `h-[32px]`. The keys mirror the `--text-*`, `--radius-*` and
 * `--spacing-*` tokens in `styles/globals.core.css`; `cn.test.ts` fails when
 * the two drift apart. The named z-index layers (`z-modal`, `z-toast`) are
 * `@utility` rules in that file, which tailwind-merge does not know either:
 * without them a caller's `z-50` or `z-[2000]` is kept beside the layer, and
 * the layer, which comes later in the stylesheet, wins. Tailwind 4's
 * `outline-hidden` is listed as an outline style because tailwind-merge reads
 * it as an outline colour, so a later `outline-focus-ring` would delete it,
 * and the forced-colours outline it keeps, while an `outline-none` beside it
 * would survive. tailwind-merge does not see a left/right class (`ml-4`) and
 * its start/end twin (`ms-4`) as one slot, and a class for both sides (`mx-2`)
 * does not remove a start/end one. Tailwind writes the rule for both sides
 * first, then start/end, then left/right, so without `conflictingClassGroups`
 * a caller's `mx-2` would stay beside a component's `ms-4`, or its `ms-0`
 * beside an `ml-4`, and lose to it.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: [
        'touch',
        'touch-comfortable',
        'row',
        'row-lg',
        'tabbar',
        'navbar',
        'gutter',
        'gutter-lg',
      ],
      borderRadius: ['base', 'm-tab', 'm-card', 'm-sheet'],
    },
    classGroups: {
      'font-size': [
        {
          text: [
            'eyebrow',
            'mono',
            'caption',
            'body-sm',
            'body',
            'title-sm',
            'body-lg',
            'title',
            'h4',
            'h3',
            'h2',
            'h1',
            'display',
            'display-lg',
            'display-xl',
            'm-eyebrow',
            'm-mono',
            'm-body',
            'm-body-lg',
            'm-h4',
            'm-h3',
            'm-h2',
            'm-h1',
          ],
        },
      ],
      'outline-style': [{ outline: ['hidden'] }],
      z: [
        {
          z: [
            'base',
            'raised',
            'dropdown',
            'sticky',
            'overlay',
            'modal',
            'popover',
            'toast',
            'tooltip',
          ],
        },
      ],
    },
    // Each key, when it comes later, removes the groups in its array.
    conflictingClassGroups: {
      ms: ['ml'],
      ml: ['ms'],
      me: ['mr'],
      mr: ['me'],
      mx: ['ms', 'me'],
      ps: ['pl'],
      pl: ['ps'],
      pe: ['pr'],
      pr: ['pe'],
      px: ['ps', 'pe'],
      start: ['left'],
      left: ['start'],
      end: ['right'],
      right: ['end'],
      'inset-x': ['start', 'end'],
      'border-w-s': ['border-w-l'],
      'border-w-l': ['border-w-s'],
      'border-w-e': ['border-w-r'],
      'border-w-r': ['border-w-e'],
      'border-w-x': ['border-w-s', 'border-w-e'],
      'border-color-s': ['border-color-l'],
      'border-color-l': ['border-color-s'],
      'border-color-e': ['border-color-r'],
      'border-color-r': ['border-color-e'],
      'border-color-x': ['border-color-s', 'border-color-e'],
      'rounded-s': ['rounded-l', 'rounded-tl', 'rounded-bl'],
      'rounded-l': ['rounded-s', 'rounded-ss', 'rounded-es'],
      'rounded-e': ['rounded-r', 'rounded-tr', 'rounded-br'],
      'rounded-r': ['rounded-e', 'rounded-se', 'rounded-ee'],
      'rounded-ss': ['rounded-tl'],
      'rounded-tl': ['rounded-ss'],
      'rounded-se': ['rounded-tr'],
      'rounded-tr': ['rounded-se'],
      'rounded-ee': ['rounded-br'],
      'rounded-br': ['rounded-ee'],
      'rounded-es': ['rounded-bl'],
      'rounded-bl': ['rounded-es'],
      'scroll-ms': ['scroll-ml'],
      'scroll-ml': ['scroll-ms'],
      'scroll-me': ['scroll-mr'],
      'scroll-mr': ['scroll-me'],
      'scroll-mx': ['scroll-ms', 'scroll-me'],
      'scroll-ps': ['scroll-pl'],
      'scroll-pl': ['scroll-ps'],
      'scroll-pe': ['scroll-pr'],
      'scroll-pr': ['scroll-pe'],
      'scroll-px': ['scroll-ps', 'scroll-pe'],
    },
  },
});

/**
 * Combine class names with conflict-aware Tailwind merging.
 *
 *   cn('px-2 py-1', condition && 'px-4')   →   'py-1 px-4'
 *
 * Use anywhere you'd otherwise concatenate strings of Tailwind classes.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
