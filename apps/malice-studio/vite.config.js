import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { maliceBridgePlugin } from './bridge/maliceBridge.js';

function copyVendorPlugin() {
  return {
    name: 'copy-vendor',
    closeBundle() {
      const src = fileURLToPath(new URL('./vendor', import.meta.url));
      const dest = fileURLToPath(new URL('./dist/vendor', import.meta.url));
      if (fs.existsSync(src)) {
        fs.cpSync(src, dest, { recursive: true });
      }
    }
  };
}

export default {
  base: './',
  plugins: [copyVendorPlugin(), maliceBridgePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5177,
    cors: true
  },
  preview: {
    host: '0.0.0.0',
    port: 5177,
    cors: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true
  }
};
