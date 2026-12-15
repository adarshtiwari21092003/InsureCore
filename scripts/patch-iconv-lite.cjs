const fs = require("fs");
const path = require("path");

const candidates = [
  "node_modules/iconv-lite/package.json",
  "apps/api/node_modules/iconv-lite/package.json",
  "apps/web/node_modules/iconv-lite/package.json"
];

const packagePath = candidates
  .map(p => path.join(process.cwd(), p))
  .find(fs.existsSync);

if (!packagePath) {
  console.log("InsureCore: iconv-lite not installed; skipping optional patch.");
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));

if (pkg.version !== "0.7.0") {
  throw new Error(`Expected iconv-lite 0.7.0, found ${pkg.version}`);
}

if (pkg.browser) {
  delete pkg.browser;
  fs.writeFileSync(packagePath, JSON.stringify(pkg, null, 2) + "\n");
}

console.log("InsureCore: iconv-lite patch completed.");
