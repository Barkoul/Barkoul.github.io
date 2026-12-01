# Barkoul.ma — Quality and security test baseline

This is an engineering test baseline, not a certification or penetration-test report.

## Standards mapped into the test plan

- **OWASP ASVS 5.0, Level 1 target:** authentication/session handling, access control, input validation, error handling, secure configuration, and dependency hygiene. Database authorization must be tested against the live Supabase policies before release.
- **OWASP Top 10 (2025) awareness:** access control, security misconfiguration, software supply-chain failures, injection, authentication failures, and logging/monitoring are tracked as release risks.
- **WCAG 2.2 AA:** automated axe-core checks on the initial screen, semantic landmarks, accessible labels, keyboard-operable controls, and responsive viewport smoke tests. Automated checks do not replace manual assistive-technology testing.
- **ISO/IEC 25010 quality characteristics:** functional suitability, reliability, usability/accessibility, performance, compatibility, security, maintainability, and safety are tracked through unit, browser, build, and release tests.

## Automated gates

1. TypeScript strict typecheck.
2. Domain unit tests using Node's built-in test runner through tsx.
3. Production browser bundle generated with esbuild.
4. Lightweight Node development server used for local browser tests.
5. Chromium browser acceptance tests using Playwright.
6. axe-core WCAG 2.2 AA automated scan of the initial screen.
7. RTL metadata, primary navigation, anonymous publishing restrictions, labelled controls, and 360px horizontal-overflow smoke tests.
8. Full `npm audit` across production and development dependencies; any advisory fails CI.
9. A dependency-boundary check ensures picomatch, Vite, Vitest and Workbox are absent from the resolved dependency tree.
10. CI installs directly from the committed lockfile using `npm ci`; it does not regenerate the lockfile during verification.
11. PWA manifest and a small same-origin service worker are maintained directly. The service worker uses network-first refresh for same-origin static assets with a cache fallback when offline, and a cached app-shell fallback for navigation. Supabase API traffic and navigation URLs are never cached.
12. A PostgreSQL 17 service in GitHub Actions applies the full development migration chain (20261120140000 through 20261121100000) to an isolated synthetic Supabase-compatible schema. It exercises cargo publication/cancellation, negotiation submission/acceptance, trip progression and participant-only contact reveal, delivery-triggered 10/20 MAD commission creation, payer-only commission reads, administrator payment recording/auditing, role-request approval, profile-role escalation denial, driver-document ownership/review, Storage RLS, and anonymous cargo column grants. RPC implementations come from the migrations themselves; only the Auth/Storage helper surface and base schema are simulated. It does not connect to Supabase production or replace full Supabase Auth/Storage/PostgREST integration tests.
13. A separate multi-session PostgreSQL test uses real concurrent connections and observes `pg_stat_activity` lock waits. It races two offer acceptances, acceptance against cancellation in both lock-winning orders, and duplicate commission-payment attempts. Each scenario asserts the persisted final state and audit cardinality, not merely that a query returned an error. This runs only against the ephemeral CI database.
14. Driver-document upload is bound to the initiating Auth identity: the client verifies the server-authenticated driver before upload and again before inserting metadata. If metadata insertion fails, it attempts to remove the uploaded object only while the original driver remains authenticated. Unit tests cover identity mismatch, account switching during upload, successful metadata creation, and compensating cleanup. Storage and table RLS remain authoritative; these tests do not replace an authenticated Storage API integration test.

## Dependency-remediation decision

The published upstream advisory **GHSA-fc5q-39xc-vjpf / CVE-2026-112366** affected picomatch through version 4.0.7 and had no patched release at the time of remediation. Rather than pin an unpatched version or import an unreviewed third-party fork, the project removed the build/test dependency chain that introduced picomatch: Vite, Vitest, vite-plugin-pwa, Workbox and picomatch itself. The replacement uses esbuild, Node's built-in test runner, tsx and a minimal Node development server.

CI must confirm these package names are absent and that a full dependency audit reports zero vulnerabilities. This removes the vulnerable package from Barkoul.ma's resolved dependency tree; it does not claim that the upstream picomatch project has been fixed.

## Known exclusions — not yet passed

- No live Supabase integration test or authenticated browser end-to-end test with separate owner/driver/admin Auth accounts has been run. The PostgreSQL fixture validates database logic against a minimal compatible schema, not the complete Supabase Auth/Storage/PostgREST stack.
- No full browser journey currently exercises sign-up, role approval, cargo publication, negotiation, trip lifecycle, commission collection, document upload, and administrator review against a real Supabase project.
- No manual WCAG keyboard/screen-reader audit, mobile-device matrix, iOS/macOS build, Android APK device test, or Windows desktop build test has been completed.
- Service-worker installation, release-update behavior, and offline fallback have not yet been covered by automated browser tests or verified on physical devices.
- No external penetration test, DAST against a deployed environment, load test, backup-restore drill, or independent ISO/OWASP certification has been performed.

A green CI run means only that the configured automated checks passed for that commit. It is not a claim of production readiness or standards certification.

15. New-account passwords require at least 12 characters and mixed character classes. Signup performs an additional Have I Been Pwned (HIBP) Pwned Passwords k-anonymity lookup: only the first five hexadecimal characters of the SHA-1 password hash are sent, with padding, no credentials, no referrer, and no-store caching. The raw password and full hash are not sent. Signup fails closed if screening is unavailable. This is a browser-side safeguard only; it does not replace Supabase Auth's server-side leaked-password protection, and it requires the HIBP endpoint in the Content Security Policy. Unit tests mock the lookup and verify the request privacy controls without sending a real password to the service.
