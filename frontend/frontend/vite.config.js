import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const apiUrl = loadEnv(mode, process.cwd(), '').VITE_API_URL?.trim()
  if (mode === 'production') {
    if (!apiUrl) {
      throw new Error('VITE_API_URL must be set to the deployed backend URL for production builds.')
    }
    if (new URL(apiUrl).protocol !== 'https:') {
      throw new Error('VITE_API_URL must use HTTPS in production.')
    }
  }
  return {
    plugins: [react(),tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    server: {
      host: true,
      port: 5173
    }
  }
})
