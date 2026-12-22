import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Satu aplikasi Vite, dua halaman:
//   /            -> landing page (index.html)
//   /dashboard/  -> dashboard SIGHTX (dashboard/index.html, rute ditangani react-router)
// Rute dashboard seperti /dashboard/devices/sightx-01 harus selalu jatuh ke dashboard/index.html.
function dashboardFallback(): Plugin {
  const rewrite = (req: { url?: string }) => {
    const url = req.url ?? ''
    const [path, query] = url.split('?')
    if ((path === '/dashboard' || path.startsWith('/dashboard/')) && !path.split('/').pop()!.includes('.')) {
      req.url = '/dashboard/index.html' + (query ? '?' + query : '')
    }
  }
  return {
    name: 'dashboard-spa-fallback',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => { rewrite(req); next() })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => { rewrite(req); next() })
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), dashboardFallback()],
  // `vite preview` menolak Host header yang tidak dikenal. Daftarkan domain publik
  // tempat aplikasi ini disajikan lewat reverse proxy.
  preview: {
    allowedHosts: ['sightx.rhyred.net', 'sightx.rhyred.my.id'],
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        dashboard: 'dashboard/index.html',
      },
    },
  },
})
