const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const checks = [];

function add(name, pass, detail) {
  checks.push({ name, pass, detail });
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

const html = read("site/public/index.html");
const app = read("site/public/app.js");
const headers = read("site/netlify.toml");
const fn = read("site/netlify/functions/check-extension.js");
const manifest = JSON.parse(read("firefox-extension/manifest.json"));
const content = read("firefox-extension/content.js");

add("Netlify function exists", exists("site/netlify/functions/check-extension.js"), "Server-side metadata proxy is present.");
add("CSP configured", headers.includes("Content-Security-Policy"), "Deploy headers include a Content Security Policy.");
add("No inline JavaScript in site HTML", !/<script(?![^>]+src=)/i.test(html), "All site scripts are loaded from local files.");
add("No remote third-party scripts", !/https?:\/\/[^\"']+\.js/i.test(html), "The site does not load remote scripts.");
add("Site output escapes HTML", app.includes("escapeHtml"), "Scan results are escaped before insertion.");
add("URL length limited", fn.includes("2048"), "Function rejects excessively long URLs.");
add("HTTPS enforced by function", fn.includes("url.protocol !== \"https:\""), "Function accepts HTTPS marketplace URLs only.");
add("Manifest V3", manifest.manifest_version === 3, "Firefox extension uses MV3.");
add("Narrow host permissions", manifest.host_permissions.length === 1 && manifest.host_permissions[0] === "https://addons.mozilla.org/*", "Extension only targets Mozilla Add-ons.");
add("No eval usage", !/(^|[^a-z])eval\s*\(/.test(html + app + fn + content), "No dynamic eval found.");
add("Unsafe warning banner present", content.includes("UNSAFE EXTENSION - DO NOT DOWNLOAD"), "Content script prints the requested unsafe warning.");

const failed = checks.filter((check) => !check.pass);
checks.forEach((check) => {
  const mark = check.pass ? "PASS" : "FAIL";
  console.log(`${mark} ${check.name} - ${check.detail}`);
});

if (failed.length) {
  console.error(`\n${failed.length} audit check(s) failed.`);
  process.exit(1);
}

console.log("\nAll security audit checks passed.");
