import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    watch: {
      // Windows/WSL bind mounts do not always forward file change events.
      usePolling: true,
      interval: 500,
    },
  },
});
