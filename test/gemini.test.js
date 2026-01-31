import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const geminiPath = resolve(__dirname, "../src/config/gemini.js");
const geminiUrl = pathToFileURL(geminiPath).href;

test("gemini config throws when GEMINI_API_KEY missing", () => {
  const result = spawnSync(
    process.execPath,
    ["-e", `import('${geminiUrl}?noenv=${Date.now()}')`],
    {
      env: { ...process.env, GEMINI_API_KEY: "" },
      encoding: "utf8"
    }
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Missing GEMINI_API_KEY/);
});
