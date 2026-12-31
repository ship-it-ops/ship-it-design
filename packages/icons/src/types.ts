/** The drawing of one icon, as `<Glyph>` takes it. */
export interface IconData {
  /** Raw SVG body (children of the <svg> element). */
  body: string;
  /** Intrinsic viewBox (e.g. "0 0 24 24"). */
  viewBox: string;
  /** Intrinsic width in viewBox units. */
  width: number;
  /** Intrinsic height in viewBox units. */
  height: number;
}
