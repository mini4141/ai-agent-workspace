import { svelte } from "@sveltejs/vite-plugin-svelte";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), svelte({ compilerOptions: { customElement: true } })],
  server: {
    proxy: {
      "/graphql": "http://localhost:4010",
      "/agent": "http://localhost:4011",
      "/signal": { target: "ws://localhost:4010", ws: true },
    },
  },
});
