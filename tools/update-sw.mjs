// Run before every deploy:  node tools/update-sw.mjs
// 1. lists every file the app needs offline
// 2. makes a short fingerprint (hash) of their content = the new cache VERSION
// 3. writes both into sw.js
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, extname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SKIP_DIRS = new Set(["node_modules", ".git", "docs", "tools"]);
const EXTENSIONS = new Set([".html", ".css", ".js", ".json", ".png", ".svg", ".webp", ".ico"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return SKIP_DIRS.has(name) ? [] : walk(path);
    return EXTENSIONS.has(extname(name)) && name !== "sw.js" ? [path] : [];
  });
}

const files = walk(root)
  .map((path) => relative(root, path).split(sep).join("/"))
  .sort();

const hash = createHash("sha256");
files.forEach((file) => hash.update(file).update(readFileSync(join(root, file))));
const version = hash.digest("hex").slice(0, 10);

const assets = ["./", ...files];
const block =
  `// <GENERATED-START>\nconst VERSION = "${version}";\n` +
  `const ASSETS = ${JSON.stringify(assets, null, 2)};\n// <GENERATED-END>`;

const swPath = join(root, "sw.js");
const source = readFileSync(swPath, "utf8");
const pattern = /\/\/ <GENERATED-START>[\s\S]*?\/\/ <GENERATED-END>/;
if (!pattern.test(source)) throw new Error("Markers not found in sw.js");
writeFileSync(swPath, source.replace(pattern, () => block));

console.log(`sw.js updated: version ${version}, ${assets.length} files cached`);
