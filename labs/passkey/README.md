# Barkoul.ma — Passkey Lab

This lab is intentionally independent of the application UI and the AdminRoom.

## Scope
- Validate browser prerequisites for WebAuthn.
- Validate the origin/RP-ID relationship before making any authentication request.
- Keep the experiment isolated from the production Supabase project.
- Do not grant administrator permissions as part of authentication.

## Current stage
The browser/origin helper and its automated unit tests are the first isolated slice. This is **not yet a complete login implementation** and does not activate Passkeys in Supabase.

## Required next stages
1. Configure only the dedicated test Supabase project with a test-only RP ID/origin.
2. Add a small lab UI for register, list, authenticate, and sign-out.
3. Verify a passkey login creates a valid Supabase session.
4. Separately verify that the signed-in test account has the expected admin role; fail closed otherwise.
5. Run Android Chrome tests on the lab hostname and document results.
6. Only after all tests pass, port the proven flow into the main app through a separate reviewed PR.

## Safety
- No production database/auth configuration changes.
- No production credentials in source control.
- No passkey or session data in logs.
- No automatic merge or deployment to production.
