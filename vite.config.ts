import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import JavaScriptObfuscator from "javascript-obfuscator";

/** Makes the shipped app code hard to read. It raises the cost of copying; it is not encryption. */
const obfuscate = (): Plugin => ({
  name: "pts-obfuscate",
  apply: "build",
  enforce: "post",
  renderChunk(code, chunk) {
    if (chunk.name === "vendor") return null; // public libraries, nothing to hide
    return {
      code: JavaScriptObfuscator.obfuscate(code, {
        compact: true,
        identifierNamesGenerator: "hexadecimal",
        stringArray: true,
        stringArrayEncoding: ["base64"],
        stringArrayThreshold: 0.75,
        ignoreImports: true,
      }).getObfuscatedCode(),
      map: null,
    };
  },
});

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), obfuscate()],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: (id: string) => (id.includes("node_modules") ? "vendor" : undefined),
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
