import { defineConfig, loadEnv, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createCallHandler } from './server/calls'

// Adds POST /api/calls to `pnpm dev` and `pnpm preview`.
function callApi(settings: Record<string, string>): Plugin {
  const handler = createCallHandler(settings)
  return {
    name: 'call-api',
    configureServer: (server) => void server.middlewares.use('/api/calls', handler),
    configurePreviewServer: (server) => void server.middlewares.use('/api/calls', handler),
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // The empty prefix loads all variables, but only for this file. The page still gets only
    // those that start with VITE_, so don't use that prefix for keys.
    callApi(loadEnv(mode, process.cwd(), '')),
  ],
}))
