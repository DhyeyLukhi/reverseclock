import { defineConfig } from 'vite';

export default defineConfig({
  base: '/reverseclock/',
  define: {
    __BUILD_ID__: JSON.stringify(Date.now().toString(36)),
  },
  build: {
    sourcemap: true,
  },
});
