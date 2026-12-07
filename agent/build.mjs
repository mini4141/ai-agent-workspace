import { build } from "esbuild";

const common = {
  bundle: true,
  platform: "node",
  target: "node20",
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
};

await build({ ...common, format: "esm", entryPoints: ["src/server.ts"], outfile: "dist/server.mjs" });
// Lambda: ESM handler, bundled with the AWS SDK so the zip is self-contained.
await build({ ...common, format: "esm", entryPoints: ["src/lambda.ts"], outfile: "dist/lambda/index.mjs" });
