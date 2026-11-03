import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const manifest = JSON.parse(await readFile(new URL("../manifest.json", import.meta.url), "utf8"));
assert.equal(manifest.manifest_version, 3, "Manifest V3 is required");
assert.ok(manifest.action?.default_popup, "Popup must be configured");
assert.ok(manifest.background?.service_worker, "Background service worker must be configured");
assert.ok(manifest.options_page, "Options page must be configured");
assert.ok(manifest.permissions.includes("scripting"), "Scripting permission is required");
assert.ok(manifest.optional_host_permissions.includes("https://*/*"), "HTTPS host access must be optional");
assert.ok(!manifest.host_permissions, "Do not request all-site access at install time");
console.log("Manifest validation passed.");