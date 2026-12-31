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
    // ArViewer is almost entirely third-party 3D code: obfuscating it only slows it down
      if (chunk.name.endsWith("vendor") || chunk.name === "ArViewer") return null; // public libraries, nothing to hide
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
        // 3D/AR libraries are left to the lazy ArViewer chunk so visitors do not download them up front
        manualChunks: (id: string) => {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules\/(three|@google\/model-viewer|@monogrid|lit|lit-html|lit-element|@lit|@lit-labs|qrcode|dijkstrajs)\//.test(id)) return undefined;
          return "vendor";
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
