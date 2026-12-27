import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 80, host: '0.0.0.0' },
  preview: { port: 80, host: '0.0.0.0' },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
