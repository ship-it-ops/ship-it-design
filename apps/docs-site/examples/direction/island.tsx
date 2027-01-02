'use client';

import {
  BackLink,
  DirectionProvider,
  SegmentedControl,
  Slider,
  Switch,
  Tab,
  Tabs,
  TabsContent,
  TabsList,
} from '@ship-it-ui/ui';

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export default function Example() {
  return (
    <div
      dir="rtl"
      className="border-border rounded-base flex w-full max-w-[420px] min-w-0 flex-col items-start gap-5 border p-4"
    >
      <DirectionProvider dir="rtl">
        <Tabs defaultValue="overview" className="self-stretch">
          <TabsList aria-label="Sections, right-to-left">
            <Tab value="overview">Overview</Tab>
            <Tab value="activity">Activity</Tab>
            <Tab value="settings">Settings</Tab>
          </TabsList>
          <TabsContent value="overview" className="text-text-muted text-[13px]">
            Overview content
          </TabsContent>
          <TabsContent value="activity" className="text-text-muted text-[13px]">
            Activity content
          </TabsContent>
          <TabsContent value="settings" className="text-text-muted text-[13px]">
            Settings content
          </TabsContent>
        </Tabs>
        <Slider aria-label="Volume, right-to-left" defaultValue={65} showValue />
        <SegmentedControl
          aria-label="Period, right-to-left"
          options={periods}
          defaultValue="week"
        />
        <Switch label="Notifications, right-to-left" />
        <BackLink href="#projects">Back to projects, right-to-left</BackLink>

        {/* A left-to-right island: the nearest `dir` decides, so nothing in it is flipped. */}
        <div
          dir="ltr"
          className="bg-panel-2 rounded-base flex flex-col items-start gap-3 self-stretch p-3"
        >
          <DirectionProvider dir="ltr">
            <Switch label="Notifications, left-to-right island" />
            <BackLink href="#projects">Back to projects, left-to-right island</BackLink>
          </DirectionProvider>
        </div>
      </DirectionProvider>
    </div>
  );
}
