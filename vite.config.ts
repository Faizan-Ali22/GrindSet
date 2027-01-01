/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** every file in public/, as paths relative to the site root */
function publicFiles(dir = 'public'): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? publicFiles(p) : [relative('public', p).split('\\').join('/')]
  })
}

/** writes dist/sw.js from sw/sw.js with the list of built files to keep for offline use, and the 3D coach's files, which are saved later */
function serviceWorker(): Plugin {
  return {
    name: 'grindset-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      // .woff copies of the fonts are a fallback for very old browsers; every browser that runs GrindSet uses .woff2
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('.woff') && f !== 'index.html')
      const all = publicFiles()
      const files = ['index.html', ...all.filter((f) => !f.startsWith('coach/')), ...built].sort()
      // what every demo needs comes first: the body, its skin, then the movements, then the equipment
      const order = (f: string) => (/^coach\/(body|skin)/.test(f) ? 0 : f.startsWith('coach/gear-') ? 2 : 1)
      const coach = all.filter((f) => f.startsWith('coach/')).sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1))
      const version = createHash('sha256').update([...files, ...coach].join('\n')).digest('hex').slice(0, 12)
      const source = readFileSync('sw/sw.js', 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace('__PRECACHE__', JSON.stringify(files)).replace('__COACH__', JSON.stringify(coach))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

// Served from https://<user>.github.io/GrindSet/ on GitHub Pages
export default defineConfig({
  base: process.env.BASE_PATH ?? '/GrindSet/',
  plugins: [react(), tailwindcss(), serviceWorker()],
  build: {
    target: 'es2020',
    cssMinify: true,
    // three.js (about 540 kB) loads on its own, only when a 3D demo opens
    chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three/') ? 'three' : undefined) } },
  },
  // css: the design-kit test reads the stylesheets as text (?raw), which Vitest otherwise hands over empty
  test: { setupFiles: ['src/test/setup.ts'], css: true },
})
