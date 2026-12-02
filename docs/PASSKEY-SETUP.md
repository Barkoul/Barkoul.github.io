# Barkoul.ma Passkey activation

The web client opts in to the experimental Supabase Passkey API. The Supabase Auth project setting must also be enabled before registration or sign-in can succeed.

## Current GitHub Pages deployment

Configure these values in **Supabase Dashboard → Authentication → Passkeys**:

- Enable Passkey authentication: **On**
- Relying Party Display Name: **Barkoul.ma**
- Relying Party ID: **hadanizakaria08-svg.github.io**
- Relying Party Origins: **https://hadanizakaria08-svg.github.io**

The application is hosted below the origin path `/Barkoul.ma/`; WebAuthn origins do not include URL paths.

## Important before enabling

The Relying Party ID is cryptographically bound to each registered credential. Changing it later invalidates passkeys already registered under the old ID. If Barkoul.ma will move to a custom domain, settle that domain first and use its final hostname as the Relying Party ID and origin.

Do not add wildcard origins. Add only exact HTTPS origins that actually serve the application. Local development can separately use `http://localhost:5173` if needed.

## Verification

1. Enable the settings above in Supabase Dashboard.
2. Open the deployed site in a WebAuthn-capable browser over HTTPS.
3. Sign in with the account that should own the passkey.
4. In account security, register a passkey and complete the device prompt.
5. Sign out, choose passkey sign-in, and verify that the correct account is restored.
6. For the admin account, verify that the app fetches the profile role and routes to the protected admin room only when the database role is `admin`.

Passkeys use the device authenticator (biometric, PIN, or security key); the site does not receive a fingerprint image.

## Scope and safety

This document records the dashboard values only. It does not change the hosted Supabase Auth configuration, deploy the site, or alter production data.
