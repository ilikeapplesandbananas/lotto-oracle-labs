import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function githubPagesSpaPlugin(): Plugin {
  return {
    name: "github-pages-spa-fallback",
    closeBundle() {
      const distDir = resolve(__dirname, "dist");
      const indexHtml = resolve(distDir, "index.html");
      if (existsSync(indexHtml)) {
        copyFileSync(indexHtml, resolve(distDir, "404.html"));
        writeFileSync(resolve(distDir, ".nojekyll"), "");
      }
    },
  };
}

export default defineConfig(({ command }) => {
  const base =
    process.env["VITE_BASE_PATH"] ?? (command === "build" ? "/lotto-oracle-labs/" : "/");

  return {
    base,
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [
      tanstackRouter({
        target: "react",
        autoCodeSplitting: true,
      }),
      viteReact(),
      tailwindcss(),
      githubPagesSpaPlugin(),
    ],
  };
});
