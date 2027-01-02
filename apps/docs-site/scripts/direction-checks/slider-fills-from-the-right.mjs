/**
 * In a right-to-left page a Slider fills from the right: below half its range, its thumb is in
 * the right half of its track.
 */
export const name = 'slider-fills-from-the-right';

export async function run(page, { open, turn, fail }) {
  await open('/components/slider');
  await turn(page);
  const sliders = await page.getByRole('slider').evaluateAll((thumbs) =>
    thumbs.map((thumb) => {
      const number = (attribute) => Number(thumb.getAttribute(attribute));
      // Radix writes `dir` on the slider's root, and the track is the first element in it.
      const track = thumb.closest('[dir]').firstElementChild.getBoundingClientRect();
      const box = thumb.getBoundingClientRect();
      return {
        value: number('aria-valuenow'),
        min: number('aria-valuemin'),
        max: number('aria-valuemax'),
        thumb: box.left + box.width / 2,
        track: { left: track.left, right: track.right },
      };
    }),
  );
  const slider = sliders.find(({ value, min, max }) => value < (min + max) / 2);
  if (!slider) fail('no slider on the page is below half its range');

  const { value, min, max, thumb, track } = slider;
  if (thumb <= (track.left + track.right) / 2) {
    fail(
      `at ${value} of ${min} to ${max}, the thumb is at x ${Math.round(thumb)}, in the left half of its track at x ${Math.round(track.left)} to ${Math.round(track.right)}`,
    );
  }
}
