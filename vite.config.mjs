import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const baseConfig = {
    plugins: [
      react(),
      tailwindcss()
    ],
    base: "./",
    build: {
      outDir: "dist",
      assetsDir: "assets",
    },
    server: {
      port: 5173,
      strictPort: true,
    },
  }

  // Enable watch mode for build in development
  if (command === 'serve' && mode === 'development') {
    baseConfig.build.watch = {
      include: ['src/**/*', 'index.html'],
      exclude: ['node_modules/**', 'dist/**']
    }
  }

  return baseConfig
})