'use client';

import {
  createContext,
  forwardRef,
  useContext,
  type AnchorHTMLAttributes,
  type ComponentType,
  type ReactNode,
  type RefAttributes,
} from 'react';

/** Props an app's link component receives from {@link Anchor}. */
export type LinkComponentProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/**
 * An app's router-aware link component, adapted to anchor props.
 *
 * Contract: the component must forward its ref to the `<a>` it renders and
 * spread every prop it does not consume (`className`, `aria-current`,
 * `onClick` and the rest) onto that `<a>`.
 */
export type LinkComponent = ComponentType<LinkComponentProps & RefAttributes<HTMLAnchorElement>>;

const LinkComponentContext = createContext<LinkComponent | null>(null);

/**
 * Lets every {@link Anchor} in the tree navigate through the app's client-side
 * router instead of reloading the page.
 *
 * The adapter must forward its ref to the anchor it renders and spread the
 * props it does not consume (`className`, `aria-current`, `onClick` and the
 * rest). A three-line adapter that maps `href` to a router's `to`:
 *
 * ```tsx
 * const RouterLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(({ href, ...rest }, ref) => (
 *   <Link ref={ref} to={href} {...rest} />
 * ));
 * ```
 *
 * Then wrap the app: `<LinkProvider component={RouterLink}>…</LinkProvider>`.
 *
 * Define the adapter once, at module scope, never inline in a render. Every
 * {@link Anchor} renders it as a component type, so a new function on each
 * render is a new type to React: every link is unmounted and remounted
 * whenever the provider's parent re-renders, and a focused link loses focus.
 *
 * In a framework with server components, the adapter and the provider wrapper
 * belong in their own `'use client'` file, because a component cannot be
 * passed as a prop from a server component.
 */
export function LinkProvider({
  component,
  children,
}: {
  component: LinkComponent;
  children: ReactNode;
}) {
  return (
    <LinkComponentContext.Provider value={component}>{children}</LinkComponentContext.Provider>
  );
}

/** Returns the link component from the nearest {@link LinkProvider}, or `null`. */
export function useLinkComponent(): LinkComponent | null {
  return useContext(LinkComponentContext);
}

const SCHEME = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

/**
 * `href` as a browser's URL parser reads it: tabs and newlines removed,
 * leading and trailing control characters and spaces trimmed, and backslashes
 * read as forward slashes.
 *
 * Classify a value that comes from data by this form, not by how it looks:
 * a browser opens `/\evil.example` as `//evil.example` and runs
 * `java\nscript:alert(1)` as `javascript:alert(1)`. The result is for
 * deciding what a value is, not for putting in an `href`. {@link isInternalHref}
 * decides on this form, and any other check of an address should too, so
 * that one fix reaches all of them.
 */
export function normaliseHref(href: string): string {
  return trimControlsAndSpaces(href.replace(/[\t\n\r]/g, '')).replace(/\\/g, '/');
}

/**
 * `value` without its leading and trailing control characters and spaces (U+0000 to U+0020).
 *
 * A loop, not a pattern such as `/^[\0- ]+|[\0- ]+$/g`: that pattern tries its trailing run again
 * from every character of a long run inside the value, so the time it takes grows with the square
 * of the value's length, and the value comes from data.
 */
function trimControlsAndSpaces(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) start++;
  while (end > start && value.charCodeAt(end - 1) <= 0x20) end--;
  return value.slice(start, end);
}

/**
 * Whether `href` points inside the current app, so a client-side router may
 * handle it.
 *
 * The value is first normalised the way a browser's URL parser reads it (see
 * {@link normaliseHref}), so a value from data such as `/\evil.example` is
 * recognised as the external URL a browser would open. Empty values,
 * hash-only values, protocol-relative values (`//host`) and values with a
 * scheme (`https:`, `mailto:`, `tel:`, `javascript:` …) are not internal.
 */
export function isInternalHref(href: string | undefined): boolean {
  if (href == null) return false;
  const normalised = normaliseHref(href);
  if (normalised === '') return false;
  if (normalised.startsWith('#') || normalised.startsWith('//')) return false;
  return !SCHEME.test(normalised);
}

/**
 * A drop-in `<a>` that renders the {@link LinkProvider}'s component for
 * internal links opened in the same tab. External links, hash links,
 * `target` other than `_self`, `download`, or no provider render a plain
 * `<a>`. It adds no class and no behaviour of its own.
 */
export const Anchor = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  function Anchor(props, ref) {
    const Link = useLinkComponent();
    const { href, target, download, children, ...rest } = props;
    if (
      Link &&
      href !== undefined &&
      isInternalHref(href) &&
      (target === undefined || target === '_self') &&
      download === undefined
    ) {
      // `Link` comes from context and is the same component on every render
      // as long as the app defines its adapter once at module scope, as the
      // `LinkProvider` docs require, so React keeps its state; the rule cannot
      // see that. An adapter defined inline in a render would be a new type
      // each time and remount every link.
      // eslint-disable-next-line react-hooks/static-components
      return <Link ref={ref} {...props} href={href} />;
    }
    return (
      <a ref={ref} href={href} target={target} download={download} {...rest}>
        {children}
      </a>
    );
  },
);
