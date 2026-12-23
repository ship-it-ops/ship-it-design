import { TextLink } from '@ship-it-ui/ui';

import { AppShell } from '@/components/shell/AppShell';

/**
 * The 404 page, drawn in the docs shell. The root layout no longer holds the
 * shell, so without this file Next's default page would show with no sidebar.
 *
 * The docs site sets up no link provider, so `TextLink` renders a plain link
 * and the base path is written into its address by hand.
 */
export default function NotFound() {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 py-16 md:px-8">
        <h1 className="text-text text-h2 font-semibold tracking-tight">Page not found</h1>
        <p className="text-text-muted text-title-sm mt-3">This page does not exist.</p>
        <p className="text-title-sm mt-4">
          <TextLink href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`}>
            Go to the home page
          </TextLink>
        </p>
      </div>
    </AppShell>
  );
}
