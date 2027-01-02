/**
 * Builds the shipped game: one offline HTML file that runs on double-click, and
 * beside it the printable case card. Usage: bun tools/build.ts [outDir]
 */
import { rename } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { writeCard } from "./casecard";

export const GAME_FILE = "az-utolso-peldany.html";

/**
 * The models are most of the file, and pack to a third of their size. The game unpacks
 * them as it starts (engine/models.ts); the dev server serves them as they are. What is
 * packed once is kept in the temporary directory, by its contents.
 */
const packed: import("bun").BunPlugin = {
  name: "packed-models",
  setup(b) {
    b.onLoad({ filter: /\.glb$/ }, async ({ path }) => {
      const bytes = await Bun.file(path).bytes();
      const kept = Bun.file(join(tmpdir(), `noir-${basename(path)}-${Bun.hash(bytes).toString(36)}.gz`));
      if (!(await kept.exists())) {
        // under another name first: several builds may run at once
        const half = `${kept.name}.${process.pid}`;
        await Bun.write(half, Bun.gzipSync(bytes, { level: 9 }));
        await rename(half, kept.name!).catch(() => {});
      }
      const text = Buffer.from(await kept.bytes()).toString("base64");
      return { contents: `export default Uint8Array.from(atob("${text}"), (c) => c.charCodeAt(0));`, loader: "js" };
    });
  },
};

export async function build(outdir: string, plugins: import("bun").BunPlugin[] = []) {
  const result = await Bun.build({
    entrypoints: [join(import.meta.dir, "..", "index.html")],
    outdir,
    compile: true,
    target: "browser",
    minify: true,
    reactCompiler: true,
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [packed, ...plugins],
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
