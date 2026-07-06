import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // During local dev, `vercel dev` handles /api directly.
      // This proxy is only a fallback if you run plain `vite` without `vercel dev`.
    },
  },
});
