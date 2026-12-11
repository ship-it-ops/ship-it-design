import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

export type { ClassValue } from 'clsx';

/**
 * tailwind-merge only knows Tailwind's default scale. Without these entries it
 * reads `text-m-body` as a text colour (and drops `text-on-accent` beside it),
 * and does not see `rounded-base` or `h-touch` as conflicting with
 * `rounded-md` or `h-[32px]`. The keys mirror the `--text-*`, `--radius-*` and
 * `--spacing-*` tokens in `styles/globals.base.css`; `cn.test.ts` fails when
 * the two drift apart.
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
