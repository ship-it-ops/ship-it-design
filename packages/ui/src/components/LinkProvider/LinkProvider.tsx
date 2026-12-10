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
 * Whether `href` points inside the current app, so a client-side router may
 * handle it.
 *
 * The value is first normalised the way a browser's URL parser reads it (tabs
 * and newlines removed, leading and trailing control characters and spaces
 * trimmed, backslashes read as forward slashes), so a value from data such as
 * `/\evil.example` is recognised as the external URL a browser would open.
 * Empty values, hash-only values, protocol-relative values (`//host`) and
 * values with a scheme (`https:`, `mailto:`, `tel:`, `javascript:` …) are not
 * internal.
 */
export function isInternalHref(href: string | undefined): boolean {
  if (href == null) return false;
  const normalised = href
    .replace(/[\t\n\r]/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/^[\u0000- ]+|[\u0000- ]+$/g, '')
    .replace(/\\/g, '/');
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
