import { defineConfig } from '@ship-it-ui/tokens/config';

/**
 * An invented brand: light-first, with a near-black action colour and an
 * accent too light to be text. The neutrals and the accent are original to
 * this fixture; the status colours come from Tailwind's default palette.
 */
export default defineConfig({
  color: {
    light: {
      bg: '#F4F2F9',
      panel: '#FDFCFF',
      'panel-2': '#E9E5F3',
      border: '#D8D2E6',
      borderStrong: '#BDB4D2',
      text: '#16121F',
      textMuted: '#544C66',
      textDim: '#5F5773',
      primary: '#1B1530',
      onPrimary: '#FDFCFF',
      accent: '#34D8B4',
      onAccent: '#053D33',
      accentText: '#0B6B5A',
      focusRing: 'var(--color-accent-text)',
      ok: '#15803D',
      okFg: '#FFFFFF',
      okText: '#166534',
      warn: '#B45309',
      warnFg: '#FFFFFF',
      warnText: '#92400E',
      err: '#BE123C',
      errFg: '#FFFFFF',
      errText: '#9F1239',
      info: '#1D4ED8',
      infoFg: '#FFFFFF',
      infoText: '#1E40AF',
    },
    dark: {
      bg: '#0F0C17',
      panel: '#171322',
      'panel-2': '#201B2F',
      border: '#2E2742',
      borderStrong: '#40375A',
      text: '#ECE8F5',
      textMuted: '#B0A8C4',
      textDim: '#978EAD',
      primary: '#ECE8F5',
      onPrimary: '#0F0C17',
      accent: '#34D8B4',
      onAccent: '#053D33',
      accentText: '#7BE8CF',
      focusRing: 'var(--color-accent-text)',
      ok: '#4ADE80',
      okFg: '#052E16',
      okText: '#86EFAC',
      warn: '#FB923C',
      warnFg: '#431407',
      warnText: '#FDBA74',
      err: '#FB7185',
      errFg: '#4C0519',
      errText: '#FDA4AF',
      info: '#60A5FA',
      infoFg: '#172554',
      infoText: '#93C5FD',
    },
  },
  typography: {
    fontFamily: {
      heading: '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif',
    },
    fontSize: { titleSm: '15px' },
  },
  // This brand's controls are a little taller than the defaults.
  density: {
    comfortable: { controlHMd: '36px', fieldHMd: '40px' },
    touch: { controlHMd: '48px' },
  },
  radius: {
    xs: '2px',
    sm: '4px',
    md: '6px',
    base: '12px',
    lg: '14px',
    xl: '24px',
  },
  shadow: {
    light: {
      sm: 'none',
      base: '0 2px 8px rgba(27, 21, 48, 0.1)',
      lg: '0 20px 50px rgba(27, 21, 48, 0.2)',
    },
    dark: {
      sm: 'none',
      base: '0 2px 8px rgba(0, 0, 0, 0.4)',
      lg: '0 20px 50px rgba(0, 0, 0, 0.6)',
    },
  },
});
