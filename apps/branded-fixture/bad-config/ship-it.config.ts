import { defineConfig } from '@ship-it-ui/tokens/config';

// The action colour and the text on it are the same, so the contrast check must fail.
export default defineConfig({
  color: {
    light: {
      primary: '#1B1530',
      onPrimary: '#1B1530',
    },
  },
});
