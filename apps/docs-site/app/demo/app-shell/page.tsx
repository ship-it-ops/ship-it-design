import type { Metadata } from 'next';

import { AppShellDemo } from '@/components/demo/AppShellDemo';

export const metadata: Metadata = {
  title: 'AppShell demo',
};

/**
 * The AppShell demo as a whole page. It sits outside the `(docs)` group, so
 * the docs shell does not wrap it, and the AppShell docs page frames it.
 */
export default function AppShellDemoPage() {
  return <AppShellDemo />;
}
