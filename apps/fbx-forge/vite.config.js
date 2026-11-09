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

function serveTownBuilderAssetsPlugin() {
  return {
    name: 'serve-town-builder-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let reqUrl = decodeURIComponent(req.url.split('?')[0]);
        // Se a requisição contiver 'town-builder', buscar /assets/ ou /data/
        if (reqUrl.includes('town-builder/') || reqUrl.startsWith('/assets/') || reqUrl.startsWith('/data/')) {
          let relativePath = '';
          if (reqUrl.includes('town-builder/')) {
            relativePath = reqUrl.substring(reqUrl.indexOf('town-builder/') + 'town-builder/'.length);
          } else if (reqUrl.startsWith('/assets/') || reqUrl.startsWith('/data/')) {
            relativePath = reqUrl.substring(1);
          }

          const baseName = path.basename(relativePath);
          const candidatePaths = [
            path.resolve(__dirname, '../town-builder', relativePath),
            path.resolve(__dirname, relativePath),
            path.resolve(__dirname, 'assets', relativePath.replace(/^assets\//, '')),
            path.resolve(__dirname, 'data', baseName),
            path.resolve(__dirname, '../dark', relativePath),
            path.resolve(__dirname, '../dark/assets/models', baseName),
            path.resolve(__dirname, '../dungeon', relativePath)
          ];

          for (const fullPath of candidatePaths) {
            if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
              const ext = path.extname(fullPath).toLowerCase();
              const mimeTypes = {
                '.glb': 'model/gltf-binary',
                '.gltf': 'model/gltf+json',
                '.fbx': 'application/octet-stream',
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.json': 'application/json'
              };
              res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
              res.setHeader('Access-Control-Allow-Origin', '*');
              return fs.createReadStream(fullPath).pipe(res);
            }
          }
        }
        next();
      });
    }
  };
}

export default {
  base: './',
  plugins: [copyVendorPlugin(), serveTownBuilderAssetsPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    cors: true,
    fs: {
      allow: ['..']
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true
  }
};
