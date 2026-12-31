// An invisible area around a small control, so that a tap near it still reaches
// it while the control stays as small as it is drawn. The area is a
// pseudo-element of the control, centred on it and never smaller than it.
//
// The control must be positioned. Neither string positions it, because some
// controls, such as a dialog's Close button, are `absolute` already.
//
// Private to the package. Each string is written out in full, so that Tailwind
// finds its classes.

/** For a button drawn smaller than a finger, such as a Close button. Its sides are `--tap-area`. */
export const TAP_AREA =
  "after:absolute after:top-1/2 after:left-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:content-[''] after:h-[max(100%,var(--tap-area))] after:w-[max(100%,var(--tap-area))]";

/** For a checkbox, radio or switch. Its sides are `--toggle-tap-area`, not zero at comfortable density. */
export const TOGGLE_TAP_AREA =
  "after:absolute after:top-1/2 after:left-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:content-[''] after:h-[max(100%,var(--toggle-tap-area))] after:w-[max(100%,var(--toggle-tap-area))]";
