import { Field, Radio, RadioGroup } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <Field group label="Plan" hint="You can change plans at any time.">
      <RadioGroup defaultValue="team">
        <Radio value="starter" label="Starter" />
        <Radio value="team" label="Team" />
        <Radio value="enterprise" label="Enterprise" />
      </RadioGroup>
    </Field>
  );
}
