import { defineConfig } from 'vitest/config'

// Chaque test crée une base neuve : on laisse plus de temps aux PC lents.
export default defineConfig({ test: { testTimeout: 60_000, hookTimeout: 60_000 } })
