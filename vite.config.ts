/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://<user>.github.io/workout_analyzer/ on GitHub Pages.
// `npm run dev` stays at the root for convenience; build and preview match Pages.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/workout_analyzer/' : '/',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
  },
}))
