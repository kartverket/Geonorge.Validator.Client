import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react()],
    // Behold VITE_PUBLIC_-prefikset fra create-react-app, slik at eksisterende .env-filer og byggepipelines fungerer uendret
    envPrefix: ['VITE_', 'VITE_PUBLIC_'],
    resolve: {
        // Tilsvarer "paths": { "@/*": ["./src/*"] } i jsconfig.json
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    css: {
        preprocessorOptions: {
            scss: {
                // Bootstrap 5.2 bruker Sass-funksjonalitet som er markert som utdatert i nyere Sass-versjoner
                quietDeps: true,
                silenceDeprecations: [
                    'import',
                    'global-builtin',
                    'color-functions',
                    'if-function',
                ],
            },
        },
    },
    server: {
        port: 3000,
        open: true,
    },
    preview: {
        port: 3000,
    },
    build: {
        outDir: 'build',
    },
});
