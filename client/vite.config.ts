import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Express 서버(server/)가 / 에서 React 화면을 제공
  base: "/",
  build: {
    // 빌드 결과를 서버의 public 폴더에 바로 넣음
    // 관리자 화면 CSS(public/css)가 지워지지 않게 폴더를 비우지 않고, 이전 assets만 build 스크립트에서 지움
    outDir: "../server/public",
    emptyOutDir: false,
  },
  server: {
    // 개발 중(npm run dev)에는 /api 요청을 Express 서버로 넘김 → 쿠키가 같은 주소로 오감
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
