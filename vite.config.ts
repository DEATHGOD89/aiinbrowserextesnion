import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import fs from 'fs';

function copyManifest() {
  return {
    name: 'copy-manifest',
    writeBundle() {
      // Ensure dist directory exists
      if (!fs.existsSync(resolve(__dirname, 'dist'))) {
        fs.mkdirSync(resolve(__dirname, 'dist'));
      }
      // Copy manifest.json
      fs.copyFileSync(
        resolve(__dirname, 'src/manifest.json'),
        resolve(__dirname, 'dist/manifest.json')
      );
      // Copy rules.json
      fs.copyFileSync(
        resolve(__dirname, 'src/rules.json'),
        resolve(__dirname, 'dist/rules.json')
      );
      console.log('manifest.json and rules.json copied to dist/');
    }
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyManifest()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        options: resolve(__dirname, 'options.html'),
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.tsx'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background' || chunkInfo.name === 'content') {
            return '[name].js';
          }
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'content.css') {
            return 'content.css';
          }
          if (assetInfo.name === 'popup.css') {
            return 'popup.css';
          }
          if (assetInfo.name === 'options.css') {
            return 'options.css';
          }
          return 'assets/[name]-[hash].[ext]';
        }
      }
    }
  }
});
