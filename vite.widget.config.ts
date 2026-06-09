import { defineConfig } from 'vite';

export default defineConfig({
    publicDir: false,
    build: {
        outDir: 'public/widget',
        emptyOutDir: true,
        target: 'es2018',
        minify: true,
        sourcemap: true,
        lib: {
            entry: 'resources/widget/src/index.ts',
            name: 'Tesabar',
            formats: ['iife'],
            fileName: () => 'tesabar.js',
        },
    },
});
