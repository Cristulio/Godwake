import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }

/** Cloudflare builds from a shallow copy, and a zip has no history at all. */
function commit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'local'
  }
}

export default defineConfig(({ mode }) => ({
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(`${version} (${commit()})`) },
  plugins: [
    react(),
    tailwindcss(),
    // The Windows file plays offline, counts no visits, and talks to its own window.
    mode === 'lite' && {
      name: 'windows-file',
      transformIndexHtml: (html: string) => html.replace(/<!-- Cloudflare Web Analytics[\s\S]*?<\/script>/, '').replace('<head>', '<head><script src="/__neutralino_globals.js"></script>'),
    },
  ],
  build: {
    // Sprite + illustration SVGs (src/assets/sprites|illustrations/**) must
    // externalize, not inline as base64 — otherwise they end up back in the JS
    // bundle and defeat the whole refactor. Everything else keeps the Vite
    // default (≤4 KB inline).
    assetsInlineLimit: (filePath) =>
      filePath.includes('/assets/sprites/') || filePath.includes('/assets/illustrations/')
        ? false
        : undefined,
    rollupOptions: {
      output: {
        // Pin the rarely-changing vendor runtime (React/Zustand/Zod) into its
        // own chunk. It loads on first paint like the app code, but stays
        // cached across the frequent Cloudflare redeploys — repeat visitors
        // only re-download the app chunk, not the framework.
        manualChunks: (id) =>
          /node_modules\/(react|react-dom|scheduler|zustand|zod)\//.test(id) ? 'vendor' : undefined,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
}))
