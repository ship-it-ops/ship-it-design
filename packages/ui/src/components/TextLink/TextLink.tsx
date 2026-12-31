'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { external as externalGlyph } from '@ship-it-ui/icons/glyphs';
import { cva } from 'class-variance-authority';
import { forwardRef, type AnchorHTMLAttributes } from 'react';

import { cn } from '../../utils/cn';
import { useDefaultLabels } from '../LabelsProvider/LabelsProvider';
import { Anchor } from '../LinkProvider';
import { VisuallyHidden } from '../VisuallyHidden';

const textLinkStyles = cva(
  'rounded-xs outline-none transition-colors duration-(--duration-micro) focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden',
  {
    variants: {
      variant: {
        // A link in running text is underlined, so it does not rely on colour.
        default: 'text-accent-text underline underline-offset-[3px] hover:brightness-110',
        muted: 'text-text-muted no-underline hover:text-text hover:underline',
        plain: 'text-inherit no-underline hover:underline',
        underlined: 'text-inherit underline underline-offset-[3px] hover:decoration-2',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Destination URL. An internal path goes through the app's `LinkProvider`, if any. */
  href: string;
  /**
   * How the link looks. `default` is accent-coloured and underlined, for a
   * link in running text; `muted` is quiet until hovered, for secondary links;
   * `plain` takes the colour of the text around it and is underlined on hover,
   * for a link that should look like its surroundings, such as a title;
   * `underlined` takes the colour of the text around it and is always
   * underlined, for a link in running text that should not draw the eye, since
   * it does not rely on colour. `muted` and `plain` are not underlined until
   * hovered, so inside a sentence they are told from the text around them by
   * colour alone or not at all: use `default` or `underlined` for a link in
   * running text, and `muted` or `plain` for a link that stands alone (a title,
   * a table cell, a row of navigation). Defaults to `'default'`.
   */
  variant?: 'default' | 'muted' | 'plain' | 'underlined';
  /**
   * Marks a link to another site: it opens in a new tab with
   * `rel="noopener noreferrer"` and shows an external-link mark after its
   * text. A `target` or `rel` passed by the caller is kept instead. While the
   * link opens in a new tab, its accessible name ends with `externalLabel` in
   * brackets. Defaults to `false`.
   */
  external?: boolean;
  /**
   * Words added, in brackets and visually hidden, to the name of an `external`
   * link that opens in a new tab. Defaults to the `externalLink` word of the
   * nearest `LabelsProvider`, else `'opens in a new tab'`.
   */
  externalLabel?: string;
}

/**
 * A link in running text. It renders through `Anchor`, so an internal path is
 * handled by the app's router when a `LinkProvider` is present, and adds only
 * a look. For a whole card that links use `CardLink`; for a button that
 * navigates use `Button asChild`.
 */
export const TextLink = forwardRef<HTMLAnchorElement, TextLinkProps>(function TextLink(
  { variant, external, externalLabel, target, rel, className, children, ...props },
  ref,
) {
  const labels = useDefaultLabels();
  const label = externalLabel === undefined ? labels.externalLink : externalLabel;
  const linkTarget = target ?? (external ? '_blank' : undefined);
  const linkRel = rel ?? (external ? 'noopener noreferrer' : undefined);
  return (
    <Anchor
      ref={ref}
      target={linkTarget}
      rel={linkRel}
      // `inline` even when external, so a long link wraps like the text around
      // it; the external mark is an inline glyph after the words.
      className={cn(textLinkStyles({ variant }), 'inline', className)}
      {...props}
    >
      {children}
      {external && <Glyph icon={externalGlyph} className="ms-[2px]" />}
      {external && linkTarget === '_blank' && <VisuallyHidden>{` (${label})`}</VisuallyHidden>}
    </Anchor>
  );
});

TextLink.displayName = 'TextLink';

export { textLinkStyles };
