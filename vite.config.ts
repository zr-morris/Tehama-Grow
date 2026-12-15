import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // ES-module workers, so the Field Guide worker can share code-split chunks with the app.
  worker: { format: 'es' },
  // host: true lets you open the dev server from a phone on the same Wi-Fi.
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
});
