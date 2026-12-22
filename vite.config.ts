/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Strips `type="module"` and `crossorigin` from the inlined entry <script>.
 * Vite always tags the entry script this way in the generated HTML,
 * whatever the Rollup output format — so this runs after vite-plugin-singlefile
 * has inlined the bundle, leaving a classic script that `file://` always
 * executes (some browsers refuse an inline *module* script over `file://`).
 * Must come after viteSingleFile in the plugins array: Rollup/Vite run
 * same-`order` `generateBundle` hooks in plugin-list order.
 */
function classicScriptTag(): Plugin {
  const isHtml = /\.html?$/;
  return {
    name: 'classic-script-tag',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const name of Object.keys(bundle)) {
          if (!isHtml.test(name)) continue;
          const chunk = bundle[name];
          if (!('source' in chunk) || typeof chunk.source !== 'string') continue;
          chunk.source = chunk.source.replace(/<script\b([^>]*)>/gi, (tag, attrs: string) => {
            if (/\bsrc\s*=/i.test(attrs)) return tag; // only the already-inlined entry script
            const cleaned = attrs
              .replace(/\s+type\s*=\s*(["'])module\1/i, '')
              .replace(/\s+crossorigin(?:\s*=\s*(?:"[^"]*"|'[^']*'))?/i, '')
              .trim();
            return cleaned ? `<script ${cleaned}>` : '<script>';
          });
        }
      },
    },
  };
}

// `npm run build:offline` → dist-offline/index.html, a single self-contained
// file (all JS, CSS and assets inlined, zero external requests). It runs
// under mode "offline" so the bundle is emitted as a classic IIFE (no
// `import`/`export` syntax) with no `type="module"`, no `crossorigin` and no
// `<link rel="modulepreload">`: some browsers refuse to execute an inline
// *module* script loaded over `file://` with no server, but a classic
// script always runs. The regular `dev` / `build` targets are unaffected —
// they keep the normal ES-module output.
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline';
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // removeViteModuleLoader targets Vite's small ES-module preload polyfill
      // script; with modulePreload:false there is none, and in an IIFE bundle
      // its regex matches the bundle's own closing `})();` and truncates it.
      viteSingleFile({ removeViteModuleLoader: !offline }),
      ...(offline ? [classicScriptTag()] : []),
    ],
    build: {
      target: 'es2022',
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      modulePreload: offline ? false : undefined,
      rollupOptions: offline ? { output: { format: 'iife', inlineDynamicImports: true } } : undefined,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
