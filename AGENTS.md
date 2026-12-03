<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# anu-account

Account portal for the ANU identity system. It is an **OIDC client** — users
authenticate at a separate **auth server** (`OIDC_ISSUER`, e.g.
`http://auth.traefik.me`), which is a `node-oidc-provider` + Express app living
in **another repo**. This app only manages account data and renders settings.

## Architecture

- **Auth is delegated.** There is no local login. `src/app/api/auth/login`
  starts the OIDC code+PKCE flow; `src/app/api/auth/callback` exchanges the code
  and stores a **JWT session cookie** (`SESSION_COOKIE`) via `jose`.
- **Sessions:** `src/lib/session.ts` (`getSession`, `refreshSession`,
  `setSessionCookie`, `createSessionToken`). `src/lib/auth.ts:requireSession()`
  redirects to `/api/auth/login` when unauthenticated. `session.sub` is the
  user id and maps to `users.id`.
- **Shared database:** both this app and the auth server read/write the same
  Postgres DB (env `DB_*`, database `anu`). Schema is owned externally; there is
  **no migration tool** in this repo. SQL lives in `db/`.

Tables (shared, `public` schema): `users`, `profiles`, `passkeys`,
`user_clients`, `mfa`.

> The DB role in `DB_USER` (e.g. `account`) may have **row** privileges but
> **not `CREATE` on schema `public`**. Applying new tables/columns (`db/*.sql`)
> requires a privileged role — do not assume `npm run` or the app can migrate.

## Conventions

- **Server actions:** `"use server"` modules (e.g. `src/app/profile/actions.ts`,
  `src/app/security/password/actions.ts`), consumed with React `useActionState`
  in client components. Return a plain `{ ok, message?, errors? }` state object;
  call `revalidatePath()` after mutations. Always re-check the session inside
  every action — server functions are POST-reachable.
- **UI:** Tailwind v4 + `src/components/ui/*` (base-ui + `cn`). UI copy is
  English. Do **not** add code comments unless asked.
- **DB access:** use `query()` / `pool` from `src/lib/db.ts`.

## Security features

- **Password change** (`/security/password`): updates `users.password_hash`
  directly, which the auth server uses to verify logins. Hashes are bcrypt
  `$2a$10$` (60 chars). Use `bcryptjs`; it emits `$2b$`, so normalize the prefix
  to `$2a$` (`genSaltSync(10).replace("$2b$", "$2a$")` then `hashSync`) to match
  existing hashes. Verify the current password before updating.
- **2FA / TOTP** (`/security/2fa`, `src/lib/mfa.ts`): factors are stored in the
  `mfa` table (`type = 'totp' | 'recovery'`). TOTP secrets are encrypted at rest
  with **AES-256-GCM** using `MFA_ENCRYPTION_KEY` (32 bytes, base64), stored as
  `v1:<iv>:<tag>:<ciphertext>` (base64 parts). TOTP params: SHA1, 6 digits,
  30s period (otpauth defaults), verify with `window: 1`. Recovery codes are
  bcrypt-hashed.
  - **Enforcement lives in the auth server, not here.** This app only
    enrolls/manages factors and sets `users.mfa_enabled`. Until the auth server
    challenges for TOTP after primary auth, enrollment has no login effect.
  - `MFA_ENCRYPTION_KEY` must be **identical** on this app and the auth server,
    since both decrypt the same secrets.

## Commands

- `npm run dev` — dev server
- `npm run build` — production build + type check
- `npm run lint` — ESLint
- `npx tsc --noEmit` — type check

Before finishing a change, run `npm run lint`, `npx tsc --noEmit`, and
`npm run build`.

## Environment (`/.env`, see `.env.example`)

`APP_URL`, `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_REDIRECT_URI`,
`SESSION_SECRET`, `SESSION_IDLE_MAX_AGE_SECONDS`, `DB_*`, `S3_*`,
`MFA_ENCRYPTION_KEY`.

Note: `.env` is not readable by tooling (permission deny); only edit
`.env.example` and instruct the user to update `.env`.
