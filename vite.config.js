import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PROJECTS, SHOWREEL } from './src/data/projects.js'

// Keep existing public links stable. Never overwrite originals or ship the archive.
const videos = new Map([
  '/videos/hero/hero.mp4',
  SHOWREEL.mobile,
  '/videos/previews/bring-it-to-life-full.mp4',
  '/videos/previews/bring-it-to-life-opening.jpg',
  '/videos/previews/bring-it-to-life-strip.jpg',
  '/videos/previews/process-strip.jpg',
].map(path => [path, path]))
for (const { full, cut, preview, poster } of [SHOWREEL, ...PROJECTS]) {
  videos.set(full, cut ?? full)
  videos.set(preview, preview)
  videos.set(poster, poster)
}

const selectedMedia = {
  name: 'selected-media',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = req.url.split('?')[0]
      const asset = videos.get(path)
      if (asset) req.url = asset + req.url.slice(path.length)
      next()
    })
  },
  writeBundle({ dir }) {
    const assets = resolve('public')
    const archive = join(assets, 'videos')
    cpSync(assets, dir, { recursive: true, filter: path => path !== archive })
    for (const [url, file] of videos) {
      const source = join(assets, file)
      if (file.endsWith('.mp4') && statSync(source).size < 1024) {
        this.error(`Missing video data at ${file}. Check Git LFS before deploying.`)
      }
      cpSync(source, join(dir, url))
    }
  },
}

export default defineConfig({
  plugins: [react(), selectedMedia],
  build: { copyPublicDir: false },
  server: {
    watch: {
      ignored: [
        '**/*.mp4',
        '**/*.mov',
        '**/*.webm',
        '**/*.m4v',
        '**/*.avi',
        '**/*.mkdir'
      ]
    }
  }
})
