'use client';

import { Tab, Tabs, TabsContent, TabsList } from '@ship-it-ui/ui';

const sections = [
  { value: 'overview', label: 'Overview' },
  { value: 'activity', label: 'Recent activity' },
  { value: 'members', label: 'Members' },
  { value: 'environments', label: 'Environments' },
  { value: 'access', label: 'Access rules' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'audit', label: 'Audit log' },
  { value: 'advanced', label: 'Advanced' },
];

export default function Example() {
  return (
    <Tabs overflow="scroll" defaultValue="audit">
      <TabsList aria-label="Project">
        {sections.map((section) => (
          <Tab key={section.value} value={section.value}>
            {section.label}
          </Tab>
        ))}
      </TabsList>
      {sections.map((section) => (
        <TabsContent
          key={section.value}
          value={section.value}
          className="text-text-muted text-body"
        >
          {section.label} content.
        </TabsContent>
      ))}
    </Tabs>
  );
}
