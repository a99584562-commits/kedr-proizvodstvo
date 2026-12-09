import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' — сборка открывается как статическая страница (демо) и внутри Битрикс24 (iframe приложения)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', chunkSizeWarningLimit: 1600 },
});
