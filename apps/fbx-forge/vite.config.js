import fs from 'node:fs';
import path from 'node:path';

function copyVendorPlugin() {
  return {
    name: 'copy-vendor',
    closeBundle() {
      const src = path.resolve('vendor');
      const dest = path.resolve('dist/vendor');
      if (fs.existsSync(src)) {
        fs.cpSync(src, dest, { recursive: true });
      }
    }
  };
}

export default {
  base: './',
  plugins: [copyVendorPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    cors: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true
  }
};
