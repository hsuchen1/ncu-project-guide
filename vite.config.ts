/**
 * Vite 建置與模組分包設定
 * 正式建置與預覽時自動套用 GitHub Pages 子路徑 `/ncu-project-guide/`，
 * 並透過 `manualChunks` 拆分 React、圖示庫與中大公開資料集以利瀏覽器長期快取。
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: command === 'build' || isPreview ? '/ncu-project-guide/' : '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'react-vendor';
          if (id.includes('node_modules/lucide-react')) return 'icons';
          if (id.includes('src/data/ncu/')) return 'ncu-data';
        },
      },
    },
  },
}));
