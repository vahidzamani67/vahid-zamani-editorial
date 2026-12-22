import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "akhdmy-whyd-zmny-dwrh-a-pwl-w-rzsh.html");
const destination = join(root, "public", "fa", "academy", "money-and-value", "index.html");

if (!existsSync(source)) {
  throw new Error(`Academy artifact not found: ${source}`);
}

mkdirSync(dirname(destination), { recursive: true });
const artifact = readFileSync(source, "utf8").replaceAll("https://vzamani1988.ir", "https://www.vzamani1988.ir");
writeFileSync(destination, artifact, "utf8");
console.log(`Prepared interactive academy course (${(statSync(destination).size / 1024 / 1024).toFixed(2)} MiB).`);
