import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const srcPath = dir => fileURLToPath(new URL(`./src/${dir}`, import.meta.url));

export default defineConfig({
   plugins: [react()],
   // Behold VITE_PUBLIC_-prefikset fra create-react-app, slik at eksisterende .env-filer og byggepipelines fungerer uendret
   envPrefix: ['VITE_', 'VITE_PUBLIC_'],
   resolve: {
      // Absolutte importer tilsvarende "baseUrl": "src" i jsconfig.json
      alias: {
         assets: srcPath('assets'),
         components: srcPath('components'),
         config: srcPath('config'),
         context: srcPath('context'),
         hooks: srcPath('hooks'),
         store: srcPath('store'),
         utils: srcPath('utils')
      }
   },
   css: {
      preprocessorOptions: {
         scss: {
            // Bootstrap 5.2 bruker Sass-funksjonalitet som er markert som utdatert i nyere Sass-versjoner
            quietDeps: true,
            silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function']
         }
      }
   },
   server: {
      port: 3000,
      open: true
   },
   preview: {
      port: 3000
   },
   build: {
      outDir: 'build'
   }
});
