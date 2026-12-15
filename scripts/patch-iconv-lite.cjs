const fs = require("fs");
const path = require("path");

const packagePath = path.join(
  process.cwd(),
  "node_modules",
  "iconv-lite",
  "package.json"
);

if (!fs.existsSync(packagePath)) {
  throw new Error("iconv-lite package not found");
}

const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));

if (pkg.version !== "0.7.0") {
  throw new Error(`Expected iconv-lite 0.7.0, found ${pkg.version}`);
}

if (pkg.browser) {
  delete pkg.browser;
  fs.writeFileSync(packagePath, JSON.stringify(pkg, null, 2) + "\n");
}

console.log("InsureCore: iconv-lite browser mapping removed.");
