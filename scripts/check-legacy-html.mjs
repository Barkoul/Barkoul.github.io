import fs from "node:fs";
import assert from "node:assert/strict";

const shell = fs.readFileSync("apps/web/index.html", "utf8");
const app = fs.readFileSync("apps/web/src/App.tsx", "utf8");
const owner = fs.readFileSync("apps/web/src/owner-console/OwnerConsole.tsx", "utf8");
const api = fs.readFileSync("apps/web/src/owner-console/api.ts", "utf8");

assert.match(shell, /<div id="root"><\/div>/, "React mount point must exist");
assert.match(shell, /type="module" src="\.\/assets\/app\.js"/, "Built application entry must be loaded");
assert.match(shell, /\.\/assets\/app\.css/, "Built application styles must be loaded");
assert.match(app, /approved-entry-hero/, "Approved welcome screen must be present");
assert.match(app, /approved-login-card/, "Login and password recovery must be present");
assert.match(app, /approved-services-hero/, "Services screen must be present");
assert.match(app, /VEHICLE_GROUPS/, "Vehicle groups must be present");
assert.match(app, /vehicle-category-tab/, "Vehicle category selection must be present");
assert.match(app, /vehicle-subtype-card/, "Vehicle subtype selection must be present");
assert.match(app, /#owner-console/, "Protected owner-console route must be present");
assert.match(app, /owner-console\/OwnerConsole/, "Owner console must be integrated");
assert.match(owner, /OWNER_ID/, "Owner console must enforce the fixed owner identity");
assert.match(owner, /profileRole === "admin"/, "Owner console must verify the admin role");
assert.match(api, /admin_review_role_request/, "Role review workflow must remain present");
assert.match(api, /admin_review_driver_document/, "Driver document review workflow must remain present");
assert.match(api, /admin_record_commission_payment/, "Commission payment workflow must remain present");

const retired = ["index.html", "index-v2.html", "admin.html", "interface-preview.html", "preview-new-interface.html"];
const stillPresent = retired.filter((file) => fs.existsSync(file));
assert.deepEqual(stillPresent, [], "Legacy standalone interfaces must be retired from the repository root");

for (const [name, source] of [["apps/web/index.html", shell], ["apps/web/src/App.tsx", app], ["apps/web/src/owner-console/OwnerConsole.tsx", owner], ["apps/web/src/owner-console/api.ts", api]]) {
  assert.doesNotMatch(source, /service_role|sb_secret_/i, name + " must not contain a server-side key");
}
console.log("Current Barkoul UI, protected owner-console route, admin workflows and legacy retirement verified.");
