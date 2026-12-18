/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * KaTeX подключает каждый шрифт в трёх форматах (woff2, woff, ttf).
 * Для самодостаточного файла достаточно woff2 — его понимают все современные браузеры,
 * поэтому остальные форматы убираем из @font-face, чтобы не раздувать index.html.
 */
function katexWoff2Only(): Plugin {
  return {
    name: "katex-woff2-only",
    enforce: "pre",
    transform(code, id) {
      if (!/katex(\.min)?\.css$/.test(id)) return null;
      return code.replace(
        /,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\("(?:woff|truetype)"\)/g,
        "",
      );
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [katexWoff2Only(), viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5000,
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
