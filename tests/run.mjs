import esbuild from "esbuild";
import { spawnSync } from "child_process";
import { mkdtempSync, readdirSync, rmSync } from "fs";
import { tmpdir } from "os";
import path from "path";

const outdir = mkdtempSync(path.join(tmpdir(), "jd-tests-"));
let status = 1;
try {
  const names = readdirSync("tests").filter((f) => f.endsWith(".test.ts"));
  await esbuild.build({
    entryPoints: names.map((f) => path.join("tests", f)),
    bundle: true,
    platform: "node",
    format: "cjs",
    outdir,
    alias: { obsidian: "./tests/obsidian-stub.ts" },
    logLevel: "warning",
  });
  const files = names.map((f) => path.join(outdir, f.replace(/\.ts$/, ".js")));
  status = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" }).status ?? 1;
} finally {
  rmSync(outdir, { recursive: true, force: true });
}
process.exit(status);
