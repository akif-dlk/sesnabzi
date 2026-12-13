import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Grafik kütüphanesi (recharts) tek başına ~550 kB; yalnızca grafik içeren sayfalarda tembel yüklenir.
    // React ayrı parçada tutulur; böylece giriş sayfası grafik parçasını indirmez.
    chunkSizeWarningLimit: 600,
    // React, grafik ve animasyon kütüphaneleri ayrı parçalara bölünür (daha hızlı ilk yükleme)
    rolldownOptions: {
      output: {
        // codeSplitting grupları (rolldown): manualChunks React'i recharts'ın parçasında bırakıyordu;
        // Eski adı advancedChunks Vite 8'de kullanımdan kaldırıldı uyarısı veriyordu
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/, priority: 30 },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor)[\\/]/, priority: 20 },
            { name: 'motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils|motion)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
