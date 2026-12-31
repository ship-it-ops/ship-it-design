import type { ColorSemanticToken } from './color.js';
import type { DensityToken } from './density.js';
import type { RadiusToken } from './radius.js';
import type { ShadowToken } from './shadow.js';
import type {
  FontSizeToken,
  FontWeightToken,
  LineHeightToken,
  TrackingToken,
} from './typography.js';

export type ShipItConfig = {
  /** Master OKLCH hue for the accent ramp. Mirrors `--accent-h`. */
  accentH?: number;
  /** Re-skin existing semantic color roles. Closed key set. */
  color?: {
    dark?: Partial<Record<ColorSemanticToken, string>>;
    light?: Partial<Record<ColorSemanticToken, string>>;
  };
  /** Re-skin typography tokens. Closed key set. */
  typography?: {
    /**
     * Font stacks. `heading` sets `--font-family-heading`, the family headings
     * read; it falls back to the sans stack when not set.
     */
    fontFamily?: { sans?: string; mono?: string; heading?: string };
    fontSize?: Partial<Record<FontSizeToken, string>>;
    fontWeight?: Partial<Record<FontWeightToken, number>>;
    /**
     * The named line heights, and a line height for each type step. A step's
     * own line height is used by its `text-*` class; unset, it changes nothing.
     */
    lineHeight?: Partial<Record<LineHeightToken | FontSizeToken, number>>;
    tracking?: Partial<Record<TrackingToken, string>>;
  };
  /**
   * Re-skin border-radius tokens. Theme-invariant; each value becomes
   * `--radius-<key>`. Accepts `0`, a length in `px`, `rem`, `em` or `%`,
   * `calc(...)` or `var(--name)`.
   */
  radius?: Partial<Record<RadiusToken, string>>;
  /**
   * Re-skin shadow tokens per theme. `sm` becomes `--shadow-sm`, `base`
   * becomes `--shadow` and `lg` becomes `--shadow-lg`. A value of `none` is
   * written as `0 0 #0000`, because `none` inside the composed `box-shadow`
   * list invalidates the whole declaration.
   */
  shadow?: {
    dark?: Partial<Record<ShadowToken, string>>;
    light?: Partial<Record<ShadowToken, string>>;
  };
  /**
   * Re-size density tokens per density. Each value becomes the token's source
   * variable for that density, `--density-comfortable-<key>` or
   * `--density-touch-<key>`, written on `:root`. Accepts the forms `radius`
   * accepts: `0`, a length in `px`, `rem`, `em` or `%`, `calc(...)` or
   * `var(--name)`. `data-density` on an element chooses between the two.
   */
  density?: {
    comfortable?: Partial<Record<DensityToken, string>>;
    touch?: Partial<Record<DensityToken, string>>;
  };
  /** Where to write the sparse override CSS. Default: `.ship-it/tokens.css` at the project root. */
  output?: string;
};

/**
 * Identity function that brands the value as a `ShipItConfig`. Consumers call
 * this from `ship-it.config.ts` so they get autocomplete on the schema and
 * compile-time errors for unknown keys.
 */
export const defineConfig = (config: ShipItConfig): ShipItConfig => config;
