import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import openapiTS, { astToString } from "openapi-typescript";
import { format } from "prettier";

const json = execFileSync(
  ".venv/bin/python",
  [
    "-c",
    "import json; from app.main import app; print(json.dumps(app.openapi(),indent=2,ensure_ascii=False))",
  ],
  { cwd: "../backend", encoding: "utf8" },
);
const types = await openapiTS(JSON.parse(json), { defaultNonNullable: false });
const declaration = await format(
  "// Dibuat otomatis dengan npm run api:generate.\n" + astToString(types),
  { parser: "typescript" },
);
for (const [file, source] of [
  ["../backend/openapi.json", json],
  ["lib/schema.d.ts", declaration],
]) {
  if (process.argv.includes("--check")) {
    if (readFileSync(file, "utf8") !== source)
      throw new Error(
        `${file} belum sinkron. Jalankan npm run api:generate di frontend.`,
      );
  } else writeFileSync(file, source);
}
