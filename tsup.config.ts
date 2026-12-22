import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    react: "src/react/index.tsx"
  },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: false,
  splitting: true,
  target: "es2020",
  treeshake: true,
  minify: "terser",
  external: ["react"],
  clean: true
});
