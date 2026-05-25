import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Frontend runs independently — backend URL is set via VITE_API_BASE_URL in .env
// No proxy needed; both services can be hosted on different servers/ports
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
