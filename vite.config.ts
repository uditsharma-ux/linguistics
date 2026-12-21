import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Dev-only: serves POST /api/styling/:action by running the same handler the
 * Vercel function uses. ANTHROPIC_API_KEY is read from .env into the Node
 * process only (loadEnv with '' prefix) — it is never exposed to client code.
 */
function stylingApiDevServer(mode: string): Plugin {
  return {
    name: 'styling-api-dev-server',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      if (env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY) {
        process.env.ANTHROPIC_API_KEY = env.ANTHROPIC_API_KEY
      }
      server.middlewares.use('/api/styling', (req, res) => {
        const send = (status: number, body: unknown) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') return send(405, { error: { code: 'invalid_input', message: 'Method not allowed.', retryable: false } })
        const action = (req.url ?? '').split('?')[0].replace(/^\/+/, '')
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', async () => {
          try {
            let body: unknown
            try {
              body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
            } catch {
              return send(400, { error: { code: 'invalid_input', message: 'Invalid JSON body.', retryable: false } })
            }
            const mod = await server.ssrLoadModule('/src/server/stylingApi.ts')
            const result = await mod.handleStylingRequest(action, body)
            send(result.status, result.body)
          } catch {
            send(500, { error: { code: 'unknown', message: 'Unexpected error in styling service.', retryable: false } })
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), stylingApiDevServer(mode)],
}))
