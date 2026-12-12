import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const HUB = 'http://127.0.0.1:8770'

// A SALA DAS MÁQUINAS vive num processo à parte (`04 - Estacao/arcade`, :7801).
// O corpo do jogo é a própria página `corpo.html` do relé e fala com ele em
// absoluto — o `iframe` do #/arcade aponta para 127.0.0.1:7801, para que o
// socket /corpo nasça na origem certa. O proxy serve o resto: a consola lê
// /arcade/api/roms e /arcade/health como se fossem seus, sem CORS e sem expor
// o relé à rede local (ele só escuta em loopback; quem fala com a LAN é o Vite).
const SALA = 'http://127.0.0.1:7801'
const PROXY_SALA = {
  '/arcade/api': { target: SALA, changeOrigin: true, rewrite: (p: string) => p.replace(/^\/arcade/, '') },
  '/arcade/health': { target: SALA, changeOrigin: true, rewrite: (p: string) => p.replace(/^\/arcade/, '') },
  '/arcade/ecra.png': { target: SALA, changeOrigin: true, rewrite: (p: string) => p.replace(/^\/arcade/, '') },
}

// A consola (5173) e o hub (8770) sao origens diferentes. O proxy mata o CORS:
// a consola fala com /api e /eventos como se fossem dela. Importante: o HUB fica
// em 127.0.0.1 (privado) — quem o alcanca e' o Vite, do PC. Por isso, para a
// rede local, so' o Vite precisa de ser exposto. O telemovel fala com o Vite, e
// o Vite fala com o hub.
const PROXY = {
  // xfwd: o hub ve' o IP REAL de quem fala com o Vite (o iPad), nao o
  // loopback do proxy. Sem isso, o Atendimento acharia que todo pedido da LAN
  // e' local e abriria as fichas sem token.
  '/api': { target: HUB, changeOrigin: true, xfwd: true },
  '/atendimento': { target: HUB, changeOrigin: true, xfwd: true },
  '/ponte-admin': { target: 'http://127.0.0.1:8776', changeOrigin: true, xfwd: true },
  '/admin': { target: HUB, changeOrigin: true, xfwd: true },
  '/eventos': { target: HUB, changeOrigin: true, xfwd: true },
  '/estado': { target: HUB, changeOrigin: true },
  '/health': { target: HUB, changeOrigin: true },
  '/sfx': { target: HUB, changeOrigin: true },
  '/img': { target: HUB, changeOrigin: true },
  ...PROXY_SALA,
}

// O estúdio estático (`public/studio/index.html`) morreu a 2026-10-25 — a
// curadoria foi portada para a aba «Curadoria» do `#/studio` (React). Um
// marcador antigo em `/studio` passa a apontar para a rota viva, em vez de 404.
const studioRedirectPlugin: Plugin = {
  name: 'studio-redirect',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/studio' || req.url === '/studio/') {
        res.statusCode = 302
        res.setHeader('Location', '/#/studio')
        res.end()
        return
      }
      next()
    })
  },
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/studio' || req.url === '/studio/') {
        res.statusCode = 302
        res.setHeader('Location', '/#/studio')
        res.end()
        return
      }
      next()
    })
  },
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function createStaticAppMiddleware(mountPrefix: string, rootDir: string) {
  const resolvedRoot = path.resolve(rootDir)
  return (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: Buffer | string) => void }, next: () => void) => {
    const rawUrl = (req.url || '').split('?')[0]
    if (rawUrl === mountPrefix) {
      res.statusCode = 302
      res.setHeader('Location', `${mountPrefix}/`)
      res.end()
      return
    }
    if (!rawUrl.startsWith(`${mountPrefix}/`)) {
      next()
      return
    }

    const rel = rawUrl.slice(mountPrefix.length + 1) || 'index.html'
    const filePath = path.resolve(resolvedRoot, rel)
    if (!filePath.startsWith(resolvedRoot)) {
      res.statusCode = 403
      res.end('Forbidden')
      return
    }

    let target = filePath
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      target = path.join(target, 'index.html')
    }

    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      next()
      return
    }

    const ext = path.extname(target).toLowerCase()
    res.statusCode = 200
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
    res.end(fs.readFileSync(target))
  }
}

const cinzaZeroPlugin: Plugin = {
  name: 'cinza-zero-static',
  configureServer(server) {
    const appDir = fileURLToPath(new URL('../../apps/cinza-zero', import.meta.url))
    server.middlewares.use(createStaticAppMiddleware('/apps/cinza-zero', appDir))
  },
  configurePreviewServer(server) {
    const appDir = fileURLToPath(new URL('../../apps/cinza-zero', import.meta.url))
    server.middlewares.use(createStaticAppMiddleware('/apps/cinza-zero', appDir))
  },
}

// https://vite.dev/config/
// Raven Companion Consola - VRM 1.0 Ready
export default defineConfig({
  plugins: [react(), studioRedirectPlugin, cinzaZeroPlugin],
  server: {
    // host:true = escuta em TODAS as interfaces (LAN). O telemovel abre
    // http://<IP-do-PC>:5173/ e conversa por chat. O hub continua privado.
    host: true,
    // O busto tem 9,6 MB — o watcher nativo engasga-se nele (EBUSY).
    // Ignora só os assets GRANDES (o .vrm de 15 MB engasga o watcher).
    // As pastas pequenas (anims/) ficam vigiadas — senão um .vrma novo só
    // aparecia depois de reiniciar o Vite.
    watch: { ignored: ['**/public/assets/*.vrm', '**/public/assets/legado/**'] },
    proxy: PROXY,
  },
  // A build estatica (npm run build + npm run preview) tambem serve na LAN,
  // com o mesmo proxy — senao o /api cairia a 404 em producao.
  preview: {
    host: true,
    proxy: PROXY,
  },
})
