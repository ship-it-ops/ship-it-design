import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it } from 'vitest';

import { App } from './App';

afterEach(cleanup);

it('saves the chosen region, then opens the settings', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );

  await user.click(screen.getByRole('combobox', { name: 'Region' }));
  await user.click(await screen.findByRole('option', { name: 'Asia Pacific' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByText('Saved: Asia Pacific')).toBeTruthy();

  await user.click(screen.getByRole('link', { name: 'Settings' }));
  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeTruthy();
});
