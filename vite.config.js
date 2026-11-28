import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        port: 5173,   // the address will be http://localhost:5173
        open: true,   // opens your browser automatically
    },
    build: {
        outDir: 'dist',    // where the production build goes
        sourcemap: false,  // keeps the built folder small
    },
});