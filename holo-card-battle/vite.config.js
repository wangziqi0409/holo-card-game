import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 卡图直接复用 holo-card-shop 的素材目录（以 /cards/*.jpg 提供），避免复制 8MB 图片
export default defineConfig({
  base: './',
  plugins: [react()],
  publicDir: '../holo-card-shop/assets',
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: {
      '/ws': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
      },
    },
  },
});
