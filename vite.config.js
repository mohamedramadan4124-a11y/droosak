import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { demoCatalog } from "./demo/catalog.js";

const proxy = { "/api": "http://localhost:5000" };

export default defineConfig(({ mode, command, isPreview }) => {
  const demo = mode === "demo" && command === "serve" && !isPreview;

  return {
    plugins: [react(), tailwindcss(), ...(demo ? [demoCatalog()] : [])],
    define: demo ? { "import.meta.env.VITE_API_URL": '""' } : {},
    server: { host: "localhost", port: 5173, strictPort: true, proxy: demo ? undefined : proxy },
    preview: { proxy },
  };
});