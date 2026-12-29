import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('node_modules/react/') ||
            normalized.includes('node_modules/react-dom/') ||
            normalized.includes('node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          if (normalized.includes('node_modules/peerjs')) {
            return 'peerjs-vendor';
          }
          if (
            normalized.includes('src/data/easterEggs') ||
            normalized.includes('src/data/extraEasterEggs')
          ) {
            return 'secret-bank';
          }
          if (normalized.includes('src/data/expandedAnswers')) {
            return 'expanded-answers';
          }
          if (
            normalized.includes('src/data/') &&
            !normalized.includes('src/data/config') &&
            !normalized.includes('src/data/promptLoader')
          ) {
            return 'prompt-bank';
          }
        },
      },
    },
  },
});
