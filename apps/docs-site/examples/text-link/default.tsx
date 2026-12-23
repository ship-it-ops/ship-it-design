import { TextLink } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <p className="text-text text-body max-w-[420px] leading-[1.6]">
      Deploys pause while an incident is open. Read the{' '}
      <TextLink href="/docs/incidents">incident runbook</TextLink> before you resume them.
    </p>
  );
}
