import {
  Alert,
  Button,
  Field,
  LinkProvider,
  PageContainer,
  PageHeader,
  Select,
  TextLink,
  ThemeModeControl,
} from '@ship-it-ui/ui';
import { useState } from 'react';
import { Route, Routes } from 'react-router';

import { AppLink } from './link';

const regions = ['Europe', 'North America', 'Asia Pacific'];

function HomePage() {
  const [region, setRegion] = useState('Europe');
  const [saved, setSaved] = useState('');

  return (
    <PageContainer width="narrow">
      <PageHeader title="Home" description="Choose where your project runs." />
      <Field label="Region">
        <Select options={regions} value={region} onValueChange={setRegion} />
      </Field>
      <div>
        <Button onClick={() => setSaved(region)}>Save</Button>
      </div>
      {saved && <Alert title={`Saved: ${saved}`} />}
      <TextLink href="/settings">Settings</TextLink>
    </PageContainer>
  );
}

function SettingsPage() {
  return (
    <PageContainer width="narrow">
      <PageHeader title="Settings" description="Choose how the app looks." />
      <ThemeModeControl />
      <TextLink href="/">Home</TextLink>
    </PageContainer>
  );
}

export function App() {
  return (
    <LinkProvider component={AppLink}>
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </LinkProvider>
  );
}
