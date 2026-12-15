const fs = require("fs");
const path = require("path");

const candidates = [
  path.join(process.cwd(), "node_modules", "iconv-lite", "package.json"),
  path.join(process.cwd(), "apps", "api", "node_modules", "iconv-lite", "package.json"),
  path.join(process.cwd(), "apps", "web", "node_modules", "iconv-lite", "package.json")
];

const packagePath = candidates.find((candidate) => fs.existsSync(candidate));

if (!packagePath) {
  console.log("InsureCore: iconv-lite not installed in checked locations; skipping patch.");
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

console.log("InsureCore: iconv-lite browser mapping checked.");
