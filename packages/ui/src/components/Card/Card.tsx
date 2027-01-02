'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import {
  forwardRef,
  useId,
  useRef,
  type AnchorHTMLAttributes,
  type AriaAttributes,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';
import { Heading, type HeadingLevel } from '../../utils/Heading';
import { clickStartedOnInteractive } from '../../utils/interactive-target';
import { focusQuietly } from '../../utils/quiet-focus';
import { Anchor } from '../LinkProvider';

const cardStyles = cva(
  'block bg-panel border border-border rounded-[var(--card-radius)] transition-[border-color,transform,box-shadow] duration-(--duration-step)',
  {
    variants: {
      variant: {
        default: '',
        ghost: 'bg-transparent',
        elevated: 'shadow',
      },
      interactive: {
        true: 'cursor-pointer hover:border-border-strong hover:-translate-y-px hover:shadow',
        false: '',
      },
      density: {
        comfortable: '',
        touch: '',
      },
    },
    defaultVariants: { variant: 'default', interactive: false },
  },
);

export interface CardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>, VariantProps<typeof cardStyles> {
  /** Render a header row with this title (and optional `actions`). */
  title?: ReactNode;
  /**
   * Heading level for the title, which then renders as that heading and looks
   * the same. A grid of cards under a page's `h1` usually wants `'h2'` or
   * `'h3'`. No default: without it the title stays a plain `div`, because
   * making every existing card's title a heading would change the document
   * outline of every application that uses `Card`, so the level is the
   * caller's to choose. A clickable card's button is still named by the title.
   */
  titleAs?: HeadingLevel;
  /** Description shown under the title (or above children when no title). */
  description?: ReactNode;
  /**
   * Action slot rendered after the title (on its right in a left-to-right
   * page), or below it when the card is too narrow for both. On a clickable
   * card with no `title` and no `aria-label` or `aria-labelledby`, the card is
   * named by all of its text, which includes the text of these actions: give
   * such a card a `title` or an `aria-label`.
   */
  actions?: ReactNode;
  /** Footer slot rendered with a top divider beneath children. */
  footer?: ReactNode;
  /**
   * Called for an activation that did not come from a pointer: the keyboard
   * (Enter or Space on the card's button), an activation by assistive
   * technology, or a programmatic `click()` on the card or its button. When
   * provided, such an activation calls this instead of `onClick`; a mouse
   * click still calls `onClick`.
   */
  onActivate?: () => void;
}

/**
 * `aria-*` attributes that describe the whole card, not its button, so they
 * stay on the root: `aria-hidden` hides the card and everything in it, and
 * `aria-live`, `aria-atomic`, `aria-relevant` and `aria-busy` describe a
 * region, not a control.
 */
const ROOT_ARIA_PROPS = new Set([
  'aria-hidden',
  'aria-live',
  'aria-atomic',
  'aria-relevant',
  'aria-busy',
]);

/**
 * Widget roles a caller may give a clickable card, such as `radio` for a card
 * used as a choice. Such a role says what the card's button is, and its state
 * (`aria-checked`, `aria-selected`, …) already goes to the button, so the role
 * goes there too: a role on the root and its state on the button would leave
 * each element half a widget. Any other role (`listitem`, `article`, `group`,
 * …) describes the card around the control and stays on the root.
 */
const BUTTON_ROLES = new Set([
  'button',
  'checkbox',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'switch',
  'tab',
  'treeitem',
]);

/**
 * Splits `props` into the `aria-*` attributes for a clickable card's button
 * and everything else, which stays on the root (`ROOT_ARIA_PROPS` included).
 */
function splitAriaProps(props: HTMLAttributes<HTMLDivElement>): {
  aria: AriaAttributes;
  rest: HTMLAttributes<HTMLDivElement>;
} {
  const aria: Record<string, unknown> = {};
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('aria-') && !ROOT_ARIA_PROPS.has(key)) aria[key] = value;
    else rest[key] = value;
  }
  return { aria, rest };
}

/**
 * Standard surface for a chunk of content. All cards share the same chrome
 * (panel bg, 1px border, 10px radius); variation comes from what's inside.
 *
 * Compose with the `<Card title="…" actions={…} footer={…}>` API for simple
 * cases, or pass children directly for full control.
 *
 * NOTE on `interactive` (on by default when `onClick` is set): the card
 * renders an empty native `<button>` as its first child, stretched over the
 * card. Keyboard users and assistive technology operate the card through
 * that button, which is named by the title (or by a caller's `aria-label` /
 * `aria-labelledby`) and described by the description. With no title and no
 * label of its own, the button is named by all of the card's text, which
 * includes the text of its `actions`, so give such a card a `title` or an
 * `aria-label`. The caller's other `aria-*` attributes (`aria-pressed`,
 * `aria-expanded`, …) and `tabIndex` go to the button as well, and so does a
 * widget `role` such as `radio` or `option`, so a card used as a choice
 * carries the choice's role and state on one element. The root keeps any
 * other `role`, `id`, `className`, `data-*` attributes, event handlers, and
 * the attributes that describe the whole card: `aria-hidden`, `aria-live`,
 * `aria-atomic`, `aria-relevant` and `aria-busy`. The focus ring is drawn on
 * the root, so an `overflow-hidden` card does not clip it.
 *
 * The button ignores the pointer, so a mouse click lands on what the user
 * sees and reaches the root's `onClick` as it bubbles. Such a click focuses
 * the button first, without drawing the ring. Controls in `actions`
 * are siblings of that button, not inside it, so they stay separately
 * operable; a click on one, or on a link, form control or ARIA widget in the
 * body, does not also fire `onClick`. A custom control that is none of those
 * should carry `data-interactive` for the same effect. For "the whole card is
 * one link" use `<CardLink>` instead.
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    variant,
    interactive,
    density,
    title,
    titleAs,
    description,
    actions,
    footer,
    className,
    children,
    onClick,
    onActivate,
    id,
    tabIndex,
    role,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const isInteractive = interactive ?? Boolean(onClick);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const baseId = `card-${useId()}`;
  // The button is the control, so the caller's state attributes (`aria-pressed`,
  // `aria-expanded`, …) describe it, not the plain `div` around it. Those that
  // describe the whole card (`aria-hidden` and the live-region attributes) stay
  // on the root.
  const { aria: buttonAria, rest: rootProps } = isInteractive
    ? splitAriaProps(props)
    : { aria: {}, rest: props };
  // A widget role goes to the button with its state (see `BUTTON_ROLES`).
  const roleOnButton = isInteractive && role !== undefined && BUTTON_ROLES.has(role);

  // The button's name, in order: the caller's own label; else the title;
  // else all of the card's text, through the root's id.
  const hasCallerLabel = Boolean(ariaLabel || ariaLabelledBy);
  const labelledByTitle = isInteractive && !hasCallerLabel && Boolean(title);
  const labelledByRoot = isInteractive && !hasCallerLabel && !title;
  const rootId = id ?? (labelledByRoot ? baseId : undefined);
  const titleId = labelledByTitle ? `${baseId}-title` : undefined;
  const descriptionId = isInteractive && title && description ? `${baseId}-description` : undefined;
  const buttonLabelledBy = ariaLabelledBy || titleId || (labelledByRoot ? rootId : undefined);
  const buttonDescribedBy = [descriptionId, ariaDescribedBy].filter(Boolean).join(' ') || undefined;

  const handleClick =
    onClick || onActivate
      ? (event: MouseEvent<HTMLDivElement>) => {
          const button = buttonRef.current;
          // Leave a click that started on another control (an action, a link
          // in the body, a portalled menu item) to that control.
          if (clickStartedOnInteractive(event, event.currentTarget, button)) return;
          // A `<label>` around the card forwards a click on the card's text to
          // its control, the card's button, so this click would reach the root
          // a second time. Cancelling it stops the label from forwarding it.
          // Two consequences a caller can meet: `onClick` then receives an
          // event whose `defaultPrevented` is true; and in a label that wraps
          // the card and another control after it (a radio, a checkbox), the
          // card's button is the label's first control, so a click on the
          // card's text does not reach that other control. Such a label should
          // name the other control with `htmlFor`.
          const { target } = event;
          if (
            button &&
            target !== button &&
            target instanceof Element &&
            target.closest('label')?.control === button
          ) {
            event.preventDefault();
          }
          // A pointer click has a `detail` of 1 or more; the keyboard,
          // assistive technology and `element.click()` give 0.
          if (event.detail === 0 && onActivate) {
            onActivate();
            return;
          }
          // The button ignores the pointer, so the click has not focused it, and
          // an overlay `onClick` opens returns focus to what had it.
          if (event.detail > 0 && button) {
            focusQuietly(button, { preventScroll: true, focusVisible: false });
          }
          onClick?.(event);
        }
      : undefined;

  return (
    // Keyboard users and assistive technology operate the card through its
    // native button; the root only receives that button's click as it bubbles.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      ref={ref}
      id={rootId}
      role={roleOnButton ? undefined : role}
      onClick={handleClick}
      aria-label={isInteractive ? undefined : ariaLabel}
      aria-labelledby={isInteractive ? undefined : ariaLabelledBy}
      aria-describedby={isInteractive ? undefined : ariaDescribedBy}
      tabIndex={isInteractive ? undefined : tabIndex}
      className={cn(
        cardStyles({ variant, interactive: isInteractive, density }),
        // The button's focus ring is drawn on the root: a ring outside the
        // button would be clipped by an `overflow-hidden` on the root. The
        // selector sits in `:where()`, which adds no specificity, so this
        // default weighs no more than a plain utility and a caller's own
        // `has-[:focus-visible]:` or `focus-within:` ring class wins over it.
        // Forced colours remove the ring, a box-shadow, so the same selector
        // sets `outline-hidden`, which is invisible normally and a
        // system-colour outline in forced colours; the button keeps none.
        isInteractive &&
          '[&:where(:has(>[data-card-activator]:focus-visible))]:ring-focus-ring relative [&:where(:has(>[data-card-activator]:focus-visible))]:ring-[3px] [&:where(:has(>[data-card-activator]:focus-visible))]:outline-hidden',
        'p-[var(--card-pad)]',
        className,
      )}
      data-density={density ?? undefined}
      {...rootProps}
    >
      {isInteractive && (
        <button
          ref={buttonRef}
          type="button"
          data-card-activator=""
          role={roleOnButton ? role : undefined}
          {...buttonAria}
          tabIndex={tabIndex}
          aria-label={ariaLabel}
          aria-labelledby={buttonLabelledBy}
          aria-describedby={buttonDescribedBy}
          className="pointer-events-none absolute -inset-px rounded-[inherit] outline-none forced-colors:!outline-none"
        />
      )}
      {(title || actions) && (
        <div
          className={cn(
            'flex flex-wrap items-start gap-3',
            (description || children) && 'mb-[10px]',
          )}
        >
          {title &&
            (titleAs ? (
              <Heading
                as={titleAs}
                id={titleId}
                className="font-heading text-title-sm m-0 min-w-0 grow basis-[min(8rem,50%)] font-medium wrap-break-word"
              >
                {title}
              </Heading>
            ) : (
              <div
                id={titleId}
                className="font-heading text-title-sm min-w-0 grow basis-[min(8rem,50%)] font-medium wrap-break-word"
              >
                {title}
              </div>
            ))}
          {actions && <div className="flex max-w-full flex-wrap gap-1">{actions}</div>}
        </div>
      )}
      {description && (
        <div
          id={descriptionId}
          className={cn('text-text-muted text-body-sm leading-[1.55]', children && 'mb-[14px]')}
        >
          {description}
        </div>
      )}
      {children}
      {footer && (
        <div className="border-border text-text-dim text-caption mt-[14px] border-t pt-3">
          {footer}
        </div>
      )}
    </div>
  );
});

Card.displayName = 'Card';

export interface CardLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'title'>, VariantProps<typeof cardStyles> {
  /** Destination URL. The whole card becomes a single link to this URL. */
  href: string;
  /** Render a header row with this title. */
  title?: ReactNode;
  /**
   * Heading level for the title, which then renders as that heading inside
   * the link and looks the same. A grid of cards under a page's `h1` usually
   * wants `'h2'` or `'h3'`. No default: without it the title stays a plain
   * `div`, because making every existing card's title a heading would change
   * the document outline of every application that uses `CardLink`, so the
   * level is the caller's to choose.
   */
  titleAs?: HeadingLevel;
  /** Description shown under the title (or above children when no title). */
  description?: ReactNode;
  /** Footer slot rendered with a top divider beneath children. */
  footer?: ReactNode;
}

/**
 * Whole-card link. Use this when "click anywhere on the card" should
 * navigate — it renders a single `<a>` so assistive tech sees one link
 * (no nested-interactive problem) and the browser handles middle-click,
 * cmd-click, hover preview, etc. without bespoke wiring.
 *
 * Does not accept an `actions` slot: action buttons inside a link are a
 * nested-interactive violation. Put per-card actions next to the card
 * instead, or use the plain `<Card>` for non-link cards.
 */
export const CardLink = forwardRef<HTMLAnchorElement, CardLinkProps>(function CardLink(
  { variant, density, title, titleAs, description, footer, className, children, href, ...props },
  ref,
) {
  return (
    <Anchor
      ref={ref}
      href={href}
      className={cn(
        cardStyles({ variant, interactive: true, density }),
        'focus-visible:ring-focus-ring no-underline outline-none focus-visible:ring-[3px]',
        'p-[var(--card-pad)]',
        className,
      )}
      data-density={density ?? undefined}
      {...props}
    >
      {title && (
        <div className={cn('flex items-start', (description || children) && 'mb-[10px]')}>
          {titleAs ? (
            <Heading
              as={titleAs}
              className="font-heading text-title-sm m-0 min-w-0 flex-1 font-medium wrap-break-word"
            >
              {title}
            </Heading>
          ) : (
            <div className="font-heading text-title-sm min-w-0 flex-1 font-medium wrap-break-word">
              {title}
            </div>
          )}
        </div>
      )}
      {description && (
        <div className={cn('text-text-muted text-body-sm leading-[1.55]', children && 'mb-[14px]')}>
          {description}
        </div>
      )}
      {children}
      {footer && (
        <div className="border-border text-text-dim text-caption mt-[14px] border-t pt-3">
          {footer}
        </div>
      )}
    </Anchor>
  );
});

CardLink.displayName = 'CardLink';

export { cardStyles };
