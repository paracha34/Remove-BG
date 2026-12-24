import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // ONNX Runtime resolves its WASM binaries from the pinned jsDelivr URL
      // configured in bgRemoval.worker.ts. Vite still emits package WASM files
      // during bundling; remove those duplicate local copies so every Worker
      // asset stays below Cloudflare's 25 MiB per-file limit.
      {
        name: 'remove-onnx-wasm-assets',
        apply: 'build',
        generateBundle(_options, bundle): void {
          for (const fileName of Object.keys(bundle)) {
            if (fileName.startsWith('assets/ort-wasm') && fileName.endsWith('.wasm')) {
              delete bundle[fileName];
            }
          }
        },
        closeBundle(): void {
          const assetsDir = path.resolve(rootDir, 'dist/assets');
          if (!fs.existsSync(assetsDir)) return;
          for (const file of fs.readdirSync(assetsDir)) {
            if (file.startsWith('ort-wasm') && file.endsWith('.wasm')) {
              fs.rmSync(path.join(assetsDir, file), {force: true});
            }
          }
        },
      },
    ],
    worker: {
      format: 'es' as const,
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
      exclude: ['onnxruntime-web'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'credentialless',
      },
    },
  };
});
