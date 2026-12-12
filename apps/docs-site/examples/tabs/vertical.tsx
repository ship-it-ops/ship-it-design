import { Tab, Tabs, TabsContent, TabsList } from '@ship-it-ui/ui';

const sections = [
  { value: 'general', label: 'General' },
  { value: 'members', label: 'Members' },
  { value: 'billing', label: 'Billing' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'integrations', label: 'Integrations' },
  { value: 'security', label: 'Security' },
  { value: 'advanced', label: 'Advanced' },
];

export default function Example() {
  const args = {
    variant: 'underline',
    orientation: 'vertical',
    collapseBelow: 'md',
    defaultValue: 'general',
  } as const;
  return (
    <Tabs {...args}>
      <TabsList aria-label="Settings">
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
          {section.label} settings.
        </TabsContent>
      ))}
    </Tabs>
  );
}
