import { Button, toast } from '@ship-it-ui/ui';

/**
 * A plain function, not a component or a hook: the kind of code an API client
 * runs when a request settles. It raises the toast with `toast()`, and the
 * `ToastProvider` near the root shows it.
 */
function reportSaved() {
  toast({
    variant: 'ok',
    title: 'Schema saved',
    description: 'Raised from a function outside React.',
  });
}

export default function Example() {
  return (
    <Button variant="secondary" onClick={reportSaved}>
      Save schema
    </Button>
  );
}
