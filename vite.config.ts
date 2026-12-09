import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 300,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // React и роутер
          if (
            id.includes('node_modules/react-dom') ||
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-router-dom')
          ) {
            return 'vendor-react'
          }
          
          // TanStack Query
          if (id.includes('@tanstack/react-query')) {
            return 'vendor-query'
          }
          
          // Supabase
          if (id.includes('@supabase/supabase-js')) {
            return 'vendor-supabase'
          }
          
          // UI-библиотеки
          if (id.includes('lucide-react')) {
            return 'vendor-ui'
          }
        },
      },
    },
  },
})