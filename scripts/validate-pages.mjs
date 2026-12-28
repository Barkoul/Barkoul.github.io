import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("apps/web/index.html", "utf8");
const app = fs.readFileSync("apps/web/src/App.tsx", "utf8");
const owner = fs.readFileSync("apps/web/src/owner-console/OwnerConsole.tsx", "utf8");
const api = fs.readFileSync("apps/web/src/owner-console/api.ts", "utf8");

assert.match(html, /<html lang="ar" dir="rtl">/, "The deployed app must be Arabic RTL");
assert.match(html, /<div id="root"><\/div>/, "React root is required");
assert.match(html, /assets\/app\.js/, "The compiled app entry is required");
assert.match(html, /assets\/app\.css/, "The compiled stylesheet is required");
assert.match(html, /Content-Security-Policy/, "A content security policy is required");
assert.match(app, /approved-entry-hero/, "The welcome screen must be present");
assert.match(app, /approved-entry-vehicles/, "The truck and bus visual must be present");
assert.match(app, /approved-login-card/, "The login and password recovery panel must be present");
assert.match(app, /approved-services-hero/, "The services screen must be present");
assert.match(app, /#owner-console/, "The protected owner-console route must be present");
assert.match(app, /OwnerConsole/, "The protected owner console must be integrated");
assert.match(owner, /OWNER_ID/, "Owner identity must be checked by the protected console");
assert.match(owner, /profileRole === "admin"/, "Admin role must be checked by the protected console");
assert.match(api, /admin_review_role_request/, "Role review must remain integrated");
assert.match(api, /admin_review_driver_document/, "Driver document review must remain integrated");
assert.match(api, /admin_record_commission_payment/, "Commission collection must remain integrated");
assert.doesNotMatch(html + app + owner + api, /service_role|sb_secret_/i, "Public app source must not contain server-side secrets");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, "The app shell must not contain duplicate IDs");

const retired = ["index.html", "index-v2.html", "admin.html", "interface-preview.html", "preview-new-interface.html"];
assert.deepEqual(retired.filter((file) => fs.existsSync(file)), [], "Legacy root interfaces must be absent");
console.log("Pages validation passed: Arabic RTL app shell, protected owner console and no legacy root pages.");
