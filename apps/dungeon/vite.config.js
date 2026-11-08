import { defineConfig } from 'vite';
import path from 'node:path';
import fs from 'node:fs';

function serveSharedAssetsPlugin() {
  return {
    name: 'serve-shared-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let reqUrl = decodeURIComponent(req.url.split('?')[0]);
        if (reqUrl.includes('town-builder/') || reqUrl.startsWith('/assets/') || reqUrl.includes('ato2_talho')) {
          let relativePath = '';
          if (reqUrl.includes('town-builder/')) {
            relativePath = reqUrl.substring(reqUrl.indexOf('town-builder/') + 'town-builder/'.length);
          } else if (reqUrl.startsWith('/assets/')) {
            relativePath = reqUrl.substring(1);
          } else if (reqUrl.startsWith('/')) {
            relativePath = 'assets/' + reqUrl.substring(1);
          }
          const fullPath = path.resolve(__dirname, '../town-builder', relativePath);
          if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
            const ext = path.extname(fullPath).toLowerCase();
            const mimeTypes = {
              '.glb': 'model/gltf-binary',
              '.gltf': 'model/gltf+json',
              '.fbx': 'application/octet-stream',
              '.png': 'image/png',
              '.jpg': 'image/jpeg',
              '.json': 'application/json'
            };
            res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
            res.setHeader('Access-Control-Allow-Origin', '*');
            return fs.createReadStream(fullPath).pipe(res);
          }
        }
        next();
      });
    }
  };
}

export default defineConfig({
  root: '.',
  base: './',
  server: {
    port: 5175,
    host: '0.0.0.0',
    cors: true
  },
  plugins: [
    serveSharedAssetsPlugin()
  ]
});
