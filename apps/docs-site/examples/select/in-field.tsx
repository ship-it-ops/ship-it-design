import { Field, Select } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="w-56">
      <Field label="Environment" hint="Where the next deploy goes.">
        {(p) => (
          <Select
            options={['Production', 'Staging', 'Development']}
            placeholder="Choose environment"
            {...p}
          />
        )}
      </Field>
    </div>
  );
}
