import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages project site uses VITE_BASE=/EarMemory/
// Local dev, preview, and Capacitor keep '/'.
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  plugins: [react()],
})
