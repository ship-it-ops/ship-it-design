import { SkipLink } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="w-full">
      <SkipLink href="#skip-link-demo" />
      <div
        id="skip-link-demo"
        tabIndex={-1}
        className="border-border text-body text-text-muted rounded-md border p-4"
      >
        Press Tab until the skip link shows at the top of the window, then press Enter: focus moves
        to this box.
      </div>
    </div>
  );
}
