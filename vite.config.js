import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/vaccine-dropout/',
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/recharts') || id.includes('/d3-') || id.includes('/victory-vendor')) return 'charts';
          return undefined;
        },
      },
    },
  },
  // vitest 3 runs on its own bundled Vite, which compiles JSX with esbuild;
  // use the automatic runtime there too, as the build does.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.js'],
  },
});
