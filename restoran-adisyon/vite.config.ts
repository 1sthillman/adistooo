import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      // Babel eklentisi yerine doğrudan Vite ayarları
      jsxRuntime: 'automatic',
      jsxImportSource: 'react'
    }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.png', 'favicon.ico'],
      workbox: {
        // Service worker optimizasyonları
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 yıl
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|ico)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 gün
              }
            }
          },
          {
            urlPattern: /\.(?:js|css)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'static-resources',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 gün
              }
            }
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5 // 5 dakika
              }
            }
          }
        ]
      },
      manifest: {
        name: 'ADİSTOW',
        short_name: 'ADİSTOW',
        description: 'Profesyonel Restoran Adisyon Sistemi',
        theme_color: '#1a1a2e',
        background_color: '#1a1a2e',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['business', 'productivity', 'food'],
        start_url: '/',
        icons: [
          {
            src: 'logo.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'terser',
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
        passes: 3, // Birden çok geçiş yaparak daha agresif optimize et
        ecma: 2020
      },
      mangle: {
        safari10: false
      },
      format: {
        comments: false
      }
    },
    rollupOptions: {
      output: {
        // Chunk stratejileri - daha verimli bölümlendirme
        manualChunks: {
          vendor: [
            'react', 
            'react-dom'
          ],
          router: [
            'react-router-dom'
          ],
          animations: [
            'framer-motion'
          ],
          ui: [
            'sonner',
            '@headlessui/react'
          ],
          radix: [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu'
          ],
          supabase: [
            '@supabase/supabase-js'
          ],
          utils: [
            'date-fns',
            'clsx',
            'tailwind-merge'
          ]
        },
        // Chunk başına boyut limiti - aşırı büyük chunk'lar oluşmasını engeller
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          // name null kontrol
          const name = assetInfo.name || '';
          
          if (/\.(png|jpe?g|svg|gif|tiff|bmp|ico)$/i.test(name)) {
            return `assets/img/[name]-[hash][extname]`;
          }
          
          if (/\.(css)$/i.test(name)) {
            return `assets/css/[name]-[hash][extname]`;
          }
          
          if (/\.(mp3|wav)$/i.test(name)) {
            return `assets/audio/[name]-[hash][extname]`;
          }
          
          return `assets/[name]-[hash][extname]`;
        }
      }
    },
    // Performans optimizasyonları
    reportCompressedSize: false, // Sıkıştırılmış boyut raporlamasını kapat (build hızını artırır)
    chunkSizeWarningLimit: 1000, // Chunk boyut uyarı limitini artır
    emptyOutDir: true,
    cssCodeSplit: true, // CSS kodu böl
    assetsInlineLimit: 4096, // 4KB'dan küçük dosyaları inline et
    cssMinify: true // CSS minimizasyonu
  },
  // Dev sunucu ayarları
  server: {
    host: true,
    port: 3000,
    strictPort: true,
    hmr: {
      overlay: false
    }
  },
  // Optimizasyon ayarları
  optimizeDeps: {
    include: [
      'react', 
      'react-dom', 
      'react-router-dom', 
      'zustand', 
      'framer-motion', 
      '@supabase/supabase-js'
    ],
    exclude: ['@capacitor/android']
  },
  // Resolve ayarları
  resolve: {
    alias: {
      // Path alias'ları ekle - import'ları kısaltır ve optimize eder
      '@': '/src',
      '@components': '/src/components',
      '@hooks': '/src/hooks',
      '@lib': '/src/lib',
      '@utils': '/src/utils',
      '@stores': '/src/stores'
    }
  }
})
