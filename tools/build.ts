/**
 * Builds the shipped game: one offline HTML file that runs on double-click, and
 * beside it the printable case card. Usage: bun tools/build.ts [outDir]
 */
import { rename } from "node:fs/promises";
import { join } from "node:path";
import { writeCard } from "./casecard";

export const GAME_FILE = "az-utolso-peldany.html";

export async function build(outdir: string, plugins: import("bun").BunPlugin[] = []) {
  const result = await Bun.build({
    entrypoints: [join(import.meta.dir, "..", "index.html")],
    outdir,
    compile: true,
    target: "browser",
    minify: true,
    reactCompiler: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins,
  });
  if (!result.success) throw new AggregateError(result.logs, "build failed");
  const out = join(outdir, GAME_FILE);
  await rename(join(outdir, "index.html"), out);
  return out;
}

if (import.meta.main) {
  const outdir = process.argv[2] ?? join(import.meta.dir, "..", "dist");
  const out = await build(outdir);
  console.log(`${out}  ${(Bun.file(out).size / 1024 / 1024).toFixed(2)} MB`);
  console.log(await writeCard(outdir));
}
