import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Reuse the existing public env var names (N8NSYNC_*, TURNSTILE_*) from .env
// by forwarding them to import.meta.env.VITE_* for client code.
const configDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, configDir, '');

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(env.N8NSYNC_API_BASE_URL || ''),
      'import.meta.env.VITE_FRONTEND_BASE_URL': JSON.stringify(env.N8NSYNC_FRONTEND_BASE_URL || ''),
      'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify(env.TURNSTILE_SITE_KEY || ''),
    },
    server: {
      port: 3000,
      strictPort: true,
    },
    preview: {
      port: 3000,
      strictPort: true,
    },
    test: {
      pool: 'threads',
      globals: true,
      setupFiles: ['./tests/setup.js'],
      globalSetup: ['./tests/globalSetup.js'],
      testTimeout: 30000,
      hookTimeout: 60000,
    },
  };
});
