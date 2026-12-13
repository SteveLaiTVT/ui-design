import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const allowedHosts = process.env.LUMA_PREVIEW_HOST ? [process.env.LUMA_PREVIEW_HOST] : []

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ['fflate'] },
  base: './',
  server: { strictPort: true, allowedHosts },
  preview: { strictPort: true, allowedHosts },
  build: {
    outDir: 'site-dist',
    target: 'es2022',
    assetsInlineLimit: 1024,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@material/')) return 'material-color'
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
        },
      },
    },
  },
})
