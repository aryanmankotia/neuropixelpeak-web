import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import glsl from 'vite-plugin-glsl';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import { visualizer } from 'rollup-plugin-visualizer';

const isAnalyze = process.env.ANALYZE === 'true';

export default defineConfig({
  plugins: [
    react(),
    glsl({
      compress: false,
      warnDuplicatedImports: true,
    }),
    ViteImageOptimizer({
      includePublic: false,
      cache: true,
      png: { quality: 86 },
      jpeg: { quality: 82 },
    }),
    isAnalyze &&
      visualizer({
        filename: 'dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
  ].filter(Boolean),
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', 'postprocessing'],
          ogl: ['ogl'],
          motion: ['framer-motion', 'gsap', 'lenis'],
        },
      },
    },
  },
});
