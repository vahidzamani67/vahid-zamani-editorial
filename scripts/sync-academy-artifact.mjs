import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = join(root, "akhdmy-whyd-zmny-dwrh-a-pwl-w-rzsh.html");
const destination = join(root, "public", "fa", "academy", "money-and-value", "index.html");

if (!existsSync(source)) {
  throw new Error(`Academy artifact not found: ${source}`);
}

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
console.log(`Prepared interactive academy course (${(statSync(destination).size / 1024 / 1024).toFixed(2)} MiB).`);
