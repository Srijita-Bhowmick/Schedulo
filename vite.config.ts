import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// [M-22] & [M-26]: Split vendor chunks cleanly (React together, Three.js WebGL, Framer Motion, QR Code) & set base: './' for GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react-vendor'
          if (/[\\/](three|@react-three)[\\/]/.test(id)) return 'three-vendor'
          if (/[\\/]framer-motion[\\/]/.test(id)) return 'motion-vendor'
          if (/[\\/]qrcode\.react[\\/]/.test(id)) return 'qr-vendor'
          if (/[\\/]lucide-react[\\/]/.test(id)) return 'lucide-vendor'
          return undefined
        },
      },
    },
  },
})
