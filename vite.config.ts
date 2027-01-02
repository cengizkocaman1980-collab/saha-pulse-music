import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

function createBuildVersion(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
}

const BUILD_VERSION = createBuildVersion();

function autoVersionPlugin(version: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'saha-pulse-auto-version',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((_req, res, next) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        next();
      });
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.end(JSON.stringify({ version }));
      });
      server.middlewares.use('/sw.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.end(`
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.claim())
  );
});
`);
      });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let out = html.replace(
          /(<link\b[^>]*\bhref=")([^"?#]+\.(?:css|webmanifest|svg|png|ico))(")/gi,
          (_m, pre: string, url: string, post: string) =>
            url.startsWith('http') || url.startsWith('//')
              ? `${pre}${url}${post}`
              : `${pre}${url}?v=${version}${post}`
        );
        // Append ?v=<version> to built JS bundle scripts as well
        if (ctx.bundle) {
          out = out.replace(
            /(<script\b[^>]*\bsrc=")([^"?#]+\.js)(")/gi,
            (_m, pre: string, url: string, post: string) =>
              url.startsWith('http') || url.startsWith('//')
                ? `${pre}${url}${post}`
                : `${pre}${url}?v=${version}${post}`
          );
        }
        return out;
      },
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version }, null, 2),
      });
    },
    writeBundle() {
      // Stamp the unique build version into dist/sw.js so browsers detect SW byte changes
      const swPath = path.join(outDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const content = fs.readFileSync(swPath, 'utf-8');
        const stamped = content.replace('__BUILD_VERSION__', version);
        fs.writeFileSync(swPath, stamped, 'utf-8');
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), autoVersionPlugin(BUILD_VERSION)],
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'],
  },
});
