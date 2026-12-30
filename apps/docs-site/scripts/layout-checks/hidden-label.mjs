/**
 * A hidden label at the far end of a scroll box stays in it: the box is positioned, so the label
 * scrolls with its content and does not widen the pane around the example.
 */
/* global document -- used by the function that runs in the page */
export const name = 'hidden-label';

const CHILD_WIDTH = 1500;

export async function run(page, { open, fail }) {
  await open('/patterns/carousel', { width: 390, height: 844 });
  const thumbnail = page.getByRole('button', { name: 'Show slide 1', exact: true });
  const { strip, pane } = await thumbnail.evaluate((button, childWidth) => {
    const stripElement = button.parentElement;
    stripElement.parentElement.style.position = 'relative';

    // The label sits at the end of a wide child: in the strip itself, a flex row, an absolutely
    // positioned element lands at the strip's start, where it widens nothing.
    const child = document.createElement('div');
    child.style.cssText = `display: flex; flex: none; justify-content: flex-end; width: ${childWidth}px; height: 1px`;
    const label = document.createElement('span');
    label.style.cssText = 'position: absolute; width: 1px; height: 1px';
    child.append(label);
    stripElement.append(child);

    const widths = ({ scrollWidth, clientWidth }) => ({ scrollWidth, clientWidth });
    return { strip: widths(stripElement), pane: widths(button.closest('.docs-preview')) };
  }, CHILD_WIDTH);

  if (strip.scrollWidth < CHILD_WIDTH) {
    fail(`the strip does not hold the ${CHILD_WIDTH}px child: it scrolls ${strip.scrollWidth}px`);
  }
  if (pane.scrollWidth > pane.clientWidth) {
    fail(
      `the preview pane scrolls sideways: ${pane.scrollWidth}px of content in ${pane.clientWidth}px`,
    );
  }
}
