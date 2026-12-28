/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

const { version } = JSON.parse(readFileSync('./package.json', 'utf-8')) as { version: string }

export default defineConfig({
  base: '/fretboard-app/',
  server: {
    watch: {
      ignored: ['**/.claude/**', '**/.worktrees/**'],
    },
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest}"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        navigationPreload: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-css" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-woff",
              expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 },
            },
          },
        ],
      },
      manifest: false, // use existing site.webmanifest
    }),
    react({
      // @ts-expect-error - Vite 6 dropped the babel types but we are following the task plan
      babel: {
        plugins: [
          ['babel-plugin-react-compiler', {
            // Infer mode: compile every component/hook in `sources` unless it
            // opts out with 'use no memo'.
            compilationMode: 'infer',
            // Restrict to app + workspace core. Excludes node_modules and tests.
            sources: (filename: string) =>
              (filename.includes('/src/') ||
                filename.includes('/packages/core/src/') ||
                filename.includes('/packages/fretboard/src/')) &&
              !filename.includes('.test.') &&
              !filename.includes('.spec.'),
          }],
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      // `core` is only ever imported by its bare specifier, so it aliases
      // straight to the entry file. `fretboard` is imported BOTH bare
      // (`@fretflow/fretboard`) and via deep subpaths
      // (`@fretflow/fretboard/components/...`), so it must alias to the src
      // DIRECTORY: Vite does prefix replacement, so the bare form resolves via
      // directory-index (src/index.ts) while subpaths map 1:1. Pointing this at
      // `index.ts` to mirror `core` would break every subpath import.
      '@fretflow/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
      '@fretflow/fretboard': fileURLToPath(new URL('./packages/fretboard/src', import.meta.url)),
    },
  },
  css: {
    modules: {
      localsConvention: 'dashes',
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  build: {
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react-dom|react|scheduler)[\\/]/,
              priority: 10,
            },
            {
              name: 'vendor-state',
              test: /node_modules[\\/]jotai[\\/]/,
              priority: 10,
            },
            {
              name: 'vendor-motion',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils|motion)[\\/]/,
              priority: 9,
            },
            {
              name: 'vendor-tone',
              test: /node_modules[\\/](tone|standardized-audio-context|automation-events)[\\/]/,
              priority: 9,
              includeDependenciesRecursively: false,
            },
            {
              name: 'vendor-theory',
              test: /node_modules[\\/](@tonaljs)[\\/]/,
              priority: 8,
            },
            {
              name: 'vendor-ui',
              test: /node_modules[\\/](lucide-react|clsx)[\\/]/,
              priority: 8,
            },
            {
              name: 'vendor',
              test: (id: string) => id.includes('node_modules'),
              priority: 5,
            },
            {
              name: 'progression-audio',
              // Keep Tone-free metadata/clock modules (genres, patterns, timeline,
              // visualClock, humanize, patch types/presets) out of this chunk so
              // they don't pull vendor-tone into index.html's modulepreload graph.
              test: (id: string) =>
                id.includes('packages/fretboard/src/progressions/audio/') &&
                /\/(bass|bus|drumKit|layerBuses|metronome|progressionAudioEngine|progressionPart|toneBus)\.ts$|\/instruments\/index\.ts$|\/sound\/buildSignalGraph\.ts$/.test(
                  id,
                ),
              priority: 7,
              includeDependenciesRecursively: false,
            },
            {
              name: 'guitar-audio',
              test: (id: string) =>
                id.includes('packages/fretboard/src/core/audio.ts') ||
                id.includes('packages/fretboard/src/core/audioOutputHealth.ts'),
              priority: 7,
              includeDependenciesRecursively: false,
            },
            {
              name: 'fretboard-pkg',
              test: (id: string) => id.includes('packages/fretboard'),
              priority: 4,
              includeDependenciesRecursively: false,
            },
            {
              name: 'song-controls',
              // Exclude progressionFocusIds (pure DOM ID constants imported by
              // useKeyboardShortcuts) so song-controls stays lazy-loaded.
              test: (id: string) =>
                id.includes('src/components/SongControls') &&
                !id.includes('progressionFocusIds') &&
                !id.includes('node_modules'),
              priority: 3,
              includeDependenciesRecursively: false,
            },
            {
              name: 'status-bar',
              test: (id: string) => id.includes('src/components/StatusBar') && !id.includes('node_modules'),
              priority: 3,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test-utils/setup.ts'],
    testTimeout: 15000,
    css: {
      include: /.+/,
      modules: {
        classNameStrategy: 'non-scoped',
      },
    },
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'packages/core/src/**/*.{test,spec}.{ts,tsx}',
      'packages/fretboard/src/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['e2e/**'],
    // Vitest 4 CI defaults to updateSnapshot="none". "new" ensures missing snapshots
    // are written. Snapshots are gitignored as Node 22/24 produce slight SVG differences.
    update: 'new',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'json-summary', 'text-summary'],
      exclude: [
        'node_modules/',
        'src/test-utils/',
        'packages/fretboard/src/test-utils/',
        '**/*.test.*',
        '**/*.spec.*',
        '**/*.d.ts',
        'src/main.tsx',
        '**/dist/**',
        '**/build/**',
        'coverage/**',
      ],
      include: ['src/**/*.{ts,tsx}', 'packages/fretboard/src/**/*.{ts,tsx}'],
      thresholds: {
        lines: 70,
        functions: 65,
        branches: 65,
        statements: 70,
      },
    },
  },
})
