import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Zero-dependency Vite plugin that stamps dist/sw.js with exact hashed assets for offline PWA play
function apexPwaPlugin() {
  return {
    name: 'apex-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve('dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const precache = [
        '/',
        '/index.html',
        '/manifest.webmanifest',
        '/icons/favicon.svg',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/icons/icon-maskable-512.png',
        '/icons/apple-touch-icon.png',
      ];

      const assetsDir = path.join(distDir, 'assets');
      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir).sort()) {
          // Skip online-only PeerJS chunk from offline precache; cache everything needed for Solo offline!
          if (file.startsWith('peerjs-vendor-')) continue;
          if (file.endsWith('.js') || file.endsWith('.css')) {
            precache.push(`/assets/${file}`);
          }
        }
      }

      const versionHash = crypto
        .createHash('sha256')
        .update(precache.join('|'))
        .digest('hex')
        .slice(0, 10);

      let swCode = fs.readFileSync(swPath, 'utf8');
      swCode = swCode.replace('__APEX_CACHE_VERSION__', `apex-pwa-${versionHash}`);
      swCode = swCode.replace(
        "/*__APEX_PRECACHE_URLS__*/ ['/']",
        JSON.stringify(precache, null, 2)
      );
      fs.writeFileSync(swPath, swCode, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), apexPwaPlugin()],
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
