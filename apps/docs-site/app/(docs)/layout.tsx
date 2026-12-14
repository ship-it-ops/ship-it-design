import type { ReactNode } from 'react';

import { DocsArticle } from '@/components/docs/DocsArticle';
import { AppShell } from '@/components/shell/AppShell';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <DocsArticle>{children}</DocsArticle>
    </AppShell>
  );
}
