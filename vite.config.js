import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Grafik kütüphanesi (recharts) tek başına ~550 kB; yalnızca grafik içeren sayfalarda tembel yüklenir
    chunkSizeWarningLimit: 600,
    // Grafik kütüphanesi ve animasyon kütüphanesi ayrı parçalara bölünür (daha hızlı ilk yükleme)
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'charts'
          if (id.includes('node_modules/framer-motion') || id.includes('node_modules/motion')) return 'motion'
        },
      },
    },
  },
})
