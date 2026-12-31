import { TextLink } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <dl className="text-body grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-3">
      <dt className="text-text-dim">default</dt>
      <dd className="text-text m-0">
        Open the <TextLink href="/projects">projects list</TextLink> to see every service.
      </dd>
      <dt className="text-text-dim">muted</dt>
      <dd className="text-text m-0">
        <TextLink href="/settings" variant="muted">
          Workspace settings
        </TextLink>
      </dd>
      <dt className="text-text-dim">plain</dt>
      <dd className="text-text m-0 font-medium">
        <TextLink href="/projects/payments" variant="plain">
          Payments service
        </TextLink>
      </dd>
      <dt className="text-text-dim">underlined</dt>
      <dd className="text-text m-0">
        By deploying you accept the{' '}
        <TextLink href="/terms" variant="underlined">
          terms of use
        </TextLink>{' '}
        of this workspace.
      </dd>
      <dt className="text-text-dim">external</dt>
      <dd className="text-text m-0">
        See the{' '}
        <TextLink href="https://example.com" external>
          vendor status page
        </TextLink>{' '}
        for updates.
      </dd>
    </dl>
  );
}
