import { Card } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      <Card title="Billing" titleAs="h3" description="Invoices, payment methods and tax details." />
      <Card title="Billing" description="Invoices, payment methods and tax details." />
    </div>
  );
}
