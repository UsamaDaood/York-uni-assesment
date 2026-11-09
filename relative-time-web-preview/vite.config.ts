import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Lets tests import styles.css?raw to check the colour tokens (otherwise Vitest returns an empty string).
    css: { include: [/\.css(\?raw)?$/] },
  },
});