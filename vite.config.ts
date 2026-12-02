import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this repo at https://<user>.github.io/qi/
export default defineConfig({
  base: '/qi/',
  plugins: [react()],
  build: { target: 'es2022', sourcemap: true },
});
