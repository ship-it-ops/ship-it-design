/**
 * Density tokens — sizes that differ between comfortable and touch density.
 *
 * Each token has two values. The emitted CSS declares one variable per token
 * (`controlHMd` → `--control-h-md`) and picks the value by the nearest
 * `data-density` attribute: `comfortable` (the default), `touch`, or `auto`,
 * which is touch when the main pointer is coarse. Either value can be
 * overridden through its source variable, `--density-comfortable-<name>` or
 * `--density-touch-<name>`.
 */

/**
 * Each value is what the component rendered before the tokens existed,
 * measured by compiling its classes. They are kept as found: do not round them
 * onto a scale.
 *
 * Three values are the exception, corrected on 2026-12-11. The components had
 * been written with the numeric steps `h-8`, `h-5` and `translate-x-5`, which
 * in this repository's spacing scale are 40px and 22px rather than 32px and
 * 20px:
 * - `chipH` touch is 32px, the height the Chip documents (it rendered 40px).
 * - `switchTrackHMd` comfortable is 20px, so the 16px thumb has a 1px margin
 *   on every side (it rendered 22px).
 * - `switchTravelMd` touch is 20px, so the 26px thumb stays inside the 50px
 *   track (at 22px it overlapped the right edge by 1px).
 */
export const density = {
  controlHSm: { comfortable: '26px', touch: '36px' },
  controlHMd: { comfortable: '32px', touch: 'var(--touch-min)' },
  controlHLg: { comfortable: '38px', touch: '52px' },
  controlPxSm: { comfortable: '10px', touch: '14px' },
  controlPxMd: { comfortable: '12px', touch: '18px' },
  controlPxLg: { comfortable: '16px', touch: '22px' },
  controlTextSm: { comfortable: 'var(--font-size-caption)', touch: '13px' },
  controlTextMd: { comfortable: 'var(--font-size-body-sm)', touch: 'var(--font-size-m-body)' },
  controlTextLg: { comfortable: 'var(--font-size-body)', touch: '16px' },
  controlGapSm: { comfortable: '5px', touch: '7px' },
  controlGapMd: { comfortable: '6px', touch: '8px' },
  controlGapLg: { comfortable: '7px', touch: '8px' },
  controlRadiusSm: { comfortable: 'var(--radius-sm)', touch: 'var(--radius-base)' },
  controlRadiusMd: { comfortable: 'var(--radius-md)', touch: 'var(--radius-base)' },
  controlRadiusLg: { comfortable: 'var(--radius-md)', touch: 'var(--radius-base)' },

  iconControlTextSm: { comfortable: '12px', touch: '14px' },
  iconControlTextMd: { comfortable: '13px', touch: '16px' },
  iconControlTextLg: { comfortable: '15px', touch: '18px' },
  iconControlRadiusSm: { comfortable: 'var(--radius-sm)', touch: 'var(--radius-full)' },
  iconControlRadiusMd: { comfortable: 'var(--radius-md)', touch: 'var(--radius-full)' },
  iconControlRadiusLg: { comfortable: 'var(--radius-md)', touch: 'var(--radius-full)' },

  fieldHSm: { comfortable: '28px', touch: 'var(--touch-min)' },
  fieldHMd: { comfortable: '34px', touch: '52px' },
  fieldHLg: { comfortable: '40px', touch: 'var(--row-h)' },
  fieldPxSm: { comfortable: '8px', touch: '12px' },
  fieldPxMd: { comfortable: '10px', touch: '14px' },
  fieldPxLg: { comfortable: '12px', touch: '16px' },
  fieldTextSm: { comfortable: 'var(--font-size-body-sm)', touch: 'var(--font-size-m-body)' },
  fieldTextMd: { comfortable: 'var(--font-size-body)', touch: 'var(--font-size-m-body)' },
  fieldTextLg: { comfortable: 'var(--font-size-title-sm)', touch: 'var(--font-size-m-body-lg)' },
  fieldRadius: { comfortable: 'var(--radius-md)', touch: 'var(--radius-m-tab)' },

  searchH: { comfortable: '36px', touch: 'var(--touch-min)' },
  searchPx: { comfortable: '12px', touch: '14px' },
  searchRadius: { comfortable: 'var(--radius-base)', touch: 'var(--radius-m-tab)' },
  searchText: { comfortable: 'var(--font-size-body)', touch: 'var(--font-size-m-body)' },
  searchGlyph: { comfortable: '1em', touch: '18px' },

  chipH: { comfortable: '26px', touch: '32px' },
  chipPy: { comfortable: '4px', touch: '5px' },
  chipPr: { comfortable: '4px', touch: '6px' },
  chipPl: { comfortable: '10px', touch: '12px' },
  chipText: { comfortable: 'var(--font-size-body-sm)', touch: 'var(--font-size-m-mono)' },
  chipIconText: { comfortable: '10px', touch: '12px' },
  chipRemoveSize: { comfortable: '18px', touch: '22px' },
  chipRemoveText: { comfortable: '10px', touch: '12px' },

  cardRadius: { comfortable: 'var(--radius-base)', touch: 'var(--radius-m-card)' },
  cardPad: { comfortable: '18px', touch: '16px' },

  switchTrackHSm: { comfortable: '16px', touch: '26px' },
  switchTrackWSm: { comfortable: '28px', touch: '44px' },
  switchThumbSm: { comfortable: '12px', touch: '22px' },
  switchTravelSm: { comfortable: '12px', touch: '18px' },
  switchTrackHMd: { comfortable: '20px', touch: '30px' },
  switchTrackWMd: { comfortable: '36px', touch: '50px' },
  switchThumbMd: { comfortable: '16px', touch: '26px' },
  switchTravelMd: { comfortable: '16px', touch: '20px' },

  checkGap: { comfortable: '8px', touch: '12px' },
  checkMinH: { comfortable: 'auto', touch: 'var(--touch-min)' },
  checkSize: { comfortable: '16px', touch: '22px' },
  checkRadius: { comfortable: 'var(--radius-xs)', touch: 'var(--radius-sm)' },
  checkBorder: { comfortable: '1px', touch: '1.5px' },
  checkMarkText: { comfortable: '11px', touch: '14px' },
  radioDot: { comfortable: '7px', touch: '10px' },

  controlLabelText: { comfortable: 'var(--font-size-body)', touch: 'var(--font-size-m-body)' },

  tapMin: { comfortable: 'auto', touch: 'var(--touch-min)' },
  tapArea: { comfortable: '0px', touch: 'var(--touch-min)' },
  toggleTapArea: { comfortable: '24px', touch: 'var(--touch-min)' },
  pickerMinH: { comfortable: 'auto', touch: '52px' },
  tableCheckSize: { comfortable: 'auto', touch: '22px' },
} as const;

export type DensityToken = keyof typeof density;
export type DensityMode = 'comfortable' | 'touch';
