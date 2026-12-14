import {
  AppShell,
  Badge,
  Banner,
  Breadcrumbs,
  Button,
  Card,
  Crumb,
  LinkProvider,
  NavItem,
  NavSection,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { forwardRef, type ReactNode } from 'react';

/** Stands in for a router's link: takes `href` and renders an anchor. */
const AppLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function AppLink(
  { href, children, ...rest },
  ref,
) {
  return (
    <a ref={ref} href={href} data-app-link="" {...rest}>
      {children}
    </a>
  );
});

/** A light page in a shell with a dark rail, typechecked against the package entry. */
export function BrandedPage({ children }: { children?: ReactNode }) {
  return (
    <LinkProvider component={AppLink}>
      <div data-theme="light" className="bg-bg text-text min-h-screen">
        <AppShell
          railTheme="dark"
          brand="Brand"
          nav={
            <NavSection label="Workspace">
              <NavItem href="/" label="Overview" active />
              <NavItem href="/settings" label="Settings" />
            </NavSection>
          }
        >
          <div className="flex flex-1 flex-col gap-4 p-6">
            <Breadcrumbs>
              <Crumb href="/">Home</Crumb>
              <Crumb current>Overview</Crumb>
            </Breadcrumbs>
            <div data-density="touch">
              <Button>Create</Button>
            </div>
            <Badge variant="info">New</Badge>
            <Banner tone="info">A new version is available.</Banner>
            <Card title="Summary">{children}</Card>
          </div>
        </AppShell>
      </div>
    </LinkProvider>
  );
}
