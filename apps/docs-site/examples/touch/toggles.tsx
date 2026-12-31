'use client';

import { Checkbox, Radio, RadioGroup, Switch } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex flex-col items-start gap-[40px]">
      <div className="flex flex-col items-start gap-2">
        <Switch label="Deploy alerts" />
        <Switch label="Weekly summary" />
      </div>
      <div className="flex flex-col items-start gap-2">
        <Checkbox label="Run the tests first" />
        <Checkbox label="Notify the owner" />
      </div>
      <RadioGroup defaultValue="admins" aria-label="Who can deploy">
        <Radio value="team" label="Everyone on the team" />
        <Radio value="admins" label="Only admins" />
      </RadioGroup>
    </div>
  );
}
