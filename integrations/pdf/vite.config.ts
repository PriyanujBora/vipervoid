import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'


export default defineConfig({
  base: '/integrations/pdf/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, './src') },
      // pdf-lib's key derivation, needed to keep a PDF's original encryption (see keep-encryption.ts).
      // The same standard-font metrics pdf-lib bundles internally (the public "standard-fonts" export
      // is a second copy, +150 KB in the export worker).
      {
        find: /^@cantoo\/pdf-lib\/standard-fonts$/,
        replacement: path.resolve(import.meta.dirname, './node_modules/@cantoo/pdf-lib/es/packages/standard-fonts/index.js'),
      },
      {
        find: /^@cantoo\/pdf-lib\/crypto$/,
        replacement: path.resolve(import.meta.dirname, './node_modules/@cantoo/pdf-lib/es/core/crypto.js'),
      },
    ],
  },
  worker: { format: 'es' },
  // Pre-bundle everything up front so the dev server never reloads mid-session
  // when a lazily-imported dependency is first seen.
  optimizeDeps: {
    include: [
      'pdfjs-dist',
      'konva',
      'react-konva',
      'zustand',
      'zustand/react/shallow',
      'zundo',
      'idb-keyval',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
      '@dnd-kit/utilities',
      'vaul',
      'radix-ui',
      'sonner',
      'lucide-react',
      '@cantoo/pdf-lib',
      '@cantoo/pdf-lib/crypto',
      '@cantoo/pdf-lib/standard-fonts',
      '@pdf-lib/fontkit',
      'regenerator-runtime/runtime',
    ],
  },
  build: {
    outDir: path.resolve(import.meta.dirname, '../../public/integrations/pdf'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
