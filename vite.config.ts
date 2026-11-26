/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://<user>.github.io/workout_analyzer/ on GitHub Pages.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/workout_analyzer/' : '/',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.ts'],
  },
}))
