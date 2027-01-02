import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin, type ViteDevServer } from "vite"
import { spawn } from "child_process"
import { deflateRawSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { qichaoSync } from "./scripts/qichao/watch"
import * as extraStoriesText from "./src/data/extraStories"
import * as extraStoriesEnText from "./src/data/extraStories.en"
import * as worldSettingsText from "./src/data/worldSettings"
import * as worldSettingsEnText from "./src/data/worldSettings.en"
import * as storiesText from "./src/data/stories"
import * as storiesEnText from "./src/data/stories.en"
import * as charactersText from "./src/data/characters"
import * as charactersEnText from "./src/data/characters.en"
import * as dictionaryText from "./src/data/dictionary"
import * as dictionaryEnText from "./src/data/dictionary.en"
import * as landAllocationPolicyText from "./src/data/landAllocationPolicy"
import * as landAllocationPolicyEnText from "./src/data/landAllocationPolicy.en"
import * as siteDictionary from "./src/lib/translations/dictionary"
import * as manualExtras from "./src/lib/translations/manualExtra"
import * as libraryQuestions from "./src/game/femmeLibrary/questions"
import * as chessText from "./src/data/chess"
import * as chessEnText from "./src/data/chess.en"
import { packedStaticModule } from "./scripts/pack-static-text.mjs"
import { districtRuntimeCachePlugin } from "./scripts/district-runtime-index.mjs"

function routeGuardDataPlugin(): Plugin {
  const generate = () => new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, ['--experimental-strip-types', path.resolve(__dirname, 'scripts/generate-route-guard-data.ts')], {
      stdio: 'inherit',
    });
    proc.on('exit', (code) => code === 0 ? resolve(null) : reject(new Error(`route guard data generation failed with exit code ${code}`)));
  });

  return {
    name: 'generate-route-guard-data',
    async buildStart() {
      await generate();
    },
    configureServer(server: ViteDevServer) {
      server.watcher.on('change', async (file: string) => {
        if (/[\\/]src[\\/]data[\\/](characters|extraCharacters|stories)\.ts$/.test(file)) {
          await generate();
        }
      });
    },
  };
}

// Immutable text only. The hand-edited sources remain the input to search and indexing.
const staticTexts = new Map<string, object>([
  [path.join("..","lib","translations","dictionary.ts"), siteDictionary],
  [path.join("..","lib","translations","manualExtra.ts"), manualExtras],
  ["extraStories.ts", extraStoriesText],
  ["extraStories.en.ts", extraStoriesEnText],
  ["worldSettings.ts", worldSettingsText],
  ["worldSettings.en.ts", worldSettingsEnText],
  ["stories.ts", storiesText],
  ["stories.en.ts", storiesEnText],
  ["characters.ts", charactersText],
  ["characters.en.ts", charactersEnText],
  ["dictionary.ts", dictionaryText],
  ["dictionary.en.ts", dictionaryEnText],
  ["landAllocationPolicy.ts", landAllocationPolicyText],
  ["landAllocationPolicy.en.ts", landAllocationPolicyEnText],
  ["chess.ts", chessText],
  ["chess.en.ts", chessEnText],
])

export default defineConfig({
  base: '/',
  plugins: [
    {
      name: "exact-offline-text-data",
      apply: "build",
      enforce: "pre",
      transform(_code, id) {
        const file = path.relative(path.resolve(__dirname, 'src/data'), id)
        // Fetch the bank only with the game. Keep the compressed bytes in a
        // hashed asset so question updates and UI updates cache independently.
        if (file === path.join('..', 'game', 'femmeLibrary', 'questions.ts')) {
          const source = deflateRawSync(JSON.stringify(libraryQuestions), { level: 9 })
          const digest = createHash('sha256').update(source).digest()
          const asset = this.emitFile({
            type: 'asset',
            name: 'femme-library.bin',
            source,
          })
          return {
            code: `
              import { inflateSync } from 'fflate'
              const response = await fetch(import.meta.ROLLUP_FILE_URL_${asset} + '?sha256=${digest.toString('hex')}', { integrity: 'sha256-${digest.toString('base64')}' })
              if (!response.ok) throw new Error('Library bank HTTP ' + response.status)
              const bytes = inflateSync(new Uint8Array(await response.arrayBuffer()))
              export const { book, floors, syntax } = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
            `,
            map: null,
          }
        }
        const source = staticTexts.get(file)
        if (!source) return
        const packed = packedStaticModule(source, 'fflate')
        return { code: packed.source, map: null }
      },
    },
    react(),
    routeGuardDataPlugin(),
    qichaoSync(),
    districtRuntimeCachePlugin(),
    {
      name: 'generate-api-html',
      apply: 'build',
      writeBundle(options) {
        return new Promise((resolve, reject) => {
          const proc = spawn(process.execPath, [path.resolve(__dirname, 'scripts/generate-api-html.mjs'), options.dir ?? 'dist'], {
            stdio: 'inherit',
          });
          proc.once('error', reject);
          proc.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`exit code ${code}`)));
        });
      },
    },
  ],
  server: {
    port: Number(process.env.PORT) || 3000,
    host: '0.0.0.0',
    // 发布到反向代理域名时需要显式放行，否则 Vite 会拒绝请求。
    allowedHosts: ['.pages.dev', 'sera-him.github.io'],
  },
  preview: {
    port: Number(process.env.PORT) || 4173,
    host: '0.0.0.0',
    allowedHosts: ['.pages.dev', 'sera-him.github.io'],
  },
  build: {
    // WebLLM is a prebundled browser runtime and is loaded only for the Browser WebGPU provider.
    // Keep it in its own lazy chunk and do not report its intentional size as a build regression.
    chunkSizeWarningLimit: 7000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Share the Three.js core while keeping GLTFLoader on the harbor's lazy path.
          if (/node_modules[\\/]three[\\/]build[\\/]/.test(id)) return 'three-core';
          if (/node_modules[\\/]@mlc-ai[\\/]web-llm[\\/]/.test(id)) return 'web-llm';
          // Stable vendor chunks: these change far less often than app code,
          // so splitting them keeps deploys from invalidating the whole bundle.
          // All three are eagerly imported by the app shell, so no lazy
          // boundary is disturbed.
          if (/node_modules[\\/](?:react|react-dom|react-router|scheduler)[\\/]/.test(id)) return 'react-vendor';
          if (/node_modules[\\/]framer-motion[\\/]/.test(id)) return 'motion';
          if (/node_modules[\\/]@radix-ui[\\/]/.test(id)) return 'radix';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
