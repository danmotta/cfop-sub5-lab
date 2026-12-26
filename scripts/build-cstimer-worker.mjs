import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "public", "workers");
const entryTmp = path.join(outDir, "_cstimer-worker-src.mjs");
const outFile = path.join(outDir, "cstimer-scramble-worker.js");

fs.mkdirSync(outDir, { recursive: true });

const workerSource = `import cstimer from "cstimer_module";

self.postMessage({ type: "ready" });

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object" || typeof data.id !== "string") return;
  const { id, csType, length = 0 } = data;
  try {
    const raw = cstimer.getScramble(csType, length);
    self.postMessage({ id, ok: true, scramble: typeof raw === "string" ? raw : String(raw ?? "") });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    self.postMessage({ id, ok: false, error: message });
  }
});
`;

fs.writeFileSync(entryTmp, workerSource, "utf8");

try {
  const npxBin = process.platform === "win32" ? "cmd.exe" : "npx";
  const args =
    process.platform === "win32"
      ? [
          "/c",
          "npx.cmd",
          "--yes",
          "esbuild",
          entryTmp,
          "--bundle",
          "--format=iife",
          "--platform=browser",
          "--target=es2020",
          "--minify",
          `--outfile=${outFile}`,
        ]
      : [
          "--yes",
          "esbuild",
          entryTmp,
          "--bundle",
          "--format=iife",
          "--platform=browser",
          "--target=es2020",
          "--minify",
          `--outfile=${outFile}`,
        ];
  execFileSync(npxBin, args, { cwd: rootDir, stdio: "inherit" });
  const stat = fs.statSync(outFile);
  console.log(`Built ${path.relative(rootDir, outFile)} (${Math.round(stat.size / 1024)} KB)`);
} finally {
  if (fs.existsSync(entryTmp)) {
    fs.unlinkSync(entryTmp);
  }
}
