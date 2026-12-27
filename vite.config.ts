import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import { CHANGELOG } from './src/data/changelog';

/** /version.json — ღია აპი ამით იგებს, რომ საიტი განახლდა */
const versionFile = (): Plugin => ({
  name: 'avma-version',
  generateBundle() {
    const { version, ka, en } = CHANGELOG[0];
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version, notes: { ka, en } }) });
  },
});

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), versionFile()],
    build: {
      rollupOptions: {
        output: {
          // ბიბლიოთეკები ცალკე ფაილებად: აპის განახლებისას ბრაუზერი მათ ქეშიდან იღებს
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return;
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            if (id.includes('motion') || id.includes('framer')) return 'motion';
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('hls.js')) return 'hls';
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
