'use client';

import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';

/** A wide flowchart that names and describes itself with `accTitle` and `accDescr`. */
const release = [
  'flowchart LR',
  '  accTitle: Release flow',
  '  accDescr: A change goes from a pull request through review, checks, a build and staging to production, where the team watches it.',
  '  pr[Pull request] --> review[Review]',
  '  review --> checks[Checks]',
  '  checks --> merge[Merge]',
  '  merge --> build[Build]',
  '  build --> staging[Deploy to staging]',
  '  staging --> smoke[Smoke tests]',
  '  smoke --> prod[Deploy to production]',
  '  prod --> watch[Watch the dashboards]',
].join('\n');

const saving = [
  'sequenceDiagram',
  '  participant App',
  '  participant API',
  '  participant DB as Database',
  '  App->>API: Save the draft',
  '  API->>DB: Write the row',
  '  Note right of DB: Every save is a new version',
  '  DB-->>API: Saved',
  '  API-->>App: 200 OK',
].join('\n');

const entities = [
  'erDiagram',
  '  TEAM ||--o{ PROJECT : owns',
  '  PROJECT ||--o{ RELEASE : ships',
  '  TEAM {',
  '    string name',
  '  }',
  '  PROJECT {',
  '    string name',
  '    string repository',
  '  }',
  '  RELEASE {',
  '    string version',
  '    date shippedAt',
  '  }',
].join('\n');

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-6">
      <MermaidDiagram chart={release} />
      <MermaidDiagram chart={saving} label="Saving a draft" />
      <MermaidDiagram chart={entities} label="Teams, projects and releases" />
    </div>
  );
}
