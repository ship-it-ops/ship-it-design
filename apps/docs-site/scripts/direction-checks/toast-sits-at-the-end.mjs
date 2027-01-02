/**
 * In a right-to-left page a toast sits in the end corner, which is the left one: its rectangle is
 * in the left half of the window.
 */
/* global innerWidth -- used by the function that runs in the page */
export const name = 'toast-sits-at-the-end';

export async function run(page, { open, turn, settle, fail }) {
  await open('/components/toast');
  await turn(page);
  await page.getByRole('button', { name: 'Success', exact: true }).click();
  const toast = page.getByRole('listitem').filter({ hasText: 'Schema saved' });
  await toast.waitFor();

  const inLeftHalf = ({ left, right, window }) => left >= 0 && right <= window / 2;
  const measured = await settle(
    () =>
      toast.evaluate((element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left, right, window: innerWidth };
      }),
    inLeftHalf,
  );
  if (!inLeftHalf(measured)) {
    fail(
      `the toast is at x ${Math.round(measured.left)} to ${Math.round(measured.right)} in a window ${measured.window}px wide`,
    );
  }
}
