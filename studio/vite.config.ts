import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [{
    name: "original-metrobus",
    configureServer(server) {
      server.middlewares.use("/assets/Sakarya-Metrobus-LED.glb", (_req, res) => {
        res.setHeader("Content-Type", "model/gltf-binary")
        fs.createReadStream(path.resolve(__dirname, "../metrobus/Sakarya-Metrobus-LED.glb")).pipe(res)
      })
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "assets/Sakarya-Metrobus-LED.glb",
        source: fs.readFileSync(path.resolve(__dirname, "../metrobus/Sakarya-Metrobus-LED.glb")) })
    },
  }, react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
