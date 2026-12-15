import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Sub-app do CRM servida pelo hub em /atendimento/.
// Em desenvolvimento, o Vite fica em 5173 e repassa /api para o hub
// (127.0.0.1:8770), entao a UI fala com o backend na mesma origem.
export default defineConfig({
  base: '/atendimento/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8770', changeOrigin: true, xfwd: true },
      '/ponte-admin': { target: 'http://127.0.0.1:8778', changeOrigin: true, xfwd: true },
    },
  },
  build: {
    outDir: '../../visor/atendimento_web',
    // Nao limpar: abas abertas referenciam chunks com hash antigos.
    emptyOutDir: false,
  },
})
