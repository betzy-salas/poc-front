import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { devProxy } from '../dev-proxy.mts'

export default defineConfig({
  plugins: [react(), devProxy()],
  resolve: {
    alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) },
  },
  server: { port: 5181, strictPort: true, fs: { allow: ['..'] } },
  preview: { port: 5181, strictPort: true },
})
