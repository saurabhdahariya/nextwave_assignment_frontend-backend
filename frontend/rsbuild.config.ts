import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  html: {
    title: 'Team Task Tracker',
  },
  server: {
    port: 3001,
  },
  dev: {
    client: {
      port: 3001,
    },
  },
});
