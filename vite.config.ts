import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative URLs work for both user sites and project sites on GitHub Pages.
  base: './',
})
