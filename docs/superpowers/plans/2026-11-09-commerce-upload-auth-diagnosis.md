# Commerce Upload Auth Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore upload authentication for logged-in users and avoid sending them to sign-in when the upload service fails.

**Architecture:** Correct the request-header casing in the production user client of both commerce functions. Keep server-side token validation and user-scoped RPCs; map non-authentication failures separately.

**Tech Stack:** Supabase JS 2.112.3, TypeScript, Vitest, Deno.

**Spec:** `docs/superpowers/specs/2026-11-09-commerce-upload-auth-diagnosis.md`

## Global Constraints

- No weakening identity checks, row-level security or storage grants; no token logging.
- Local changes and test requests intercepted in memory only. No push, deploy, migration, configuration change or paid generation.

### Task 1: Restore the single user Authorization header

Files: `tests/commerce-edge-auth.test.ts`, `supabase/functions/_shared/commerce-upload-runtime.ts`, `supabase/functions/_shared/commerce-runtime.ts`.

- [x] Exercise both production factories using the actual SDK and a local fetch stub. For identity and user RPC, require `new Headers(init?.headers).get('authorization') === 'Bearer user-token'`; reject otherwise. Expect upload reservation 200 and uncharged analyze replay 202. Before the fix the captured auth header has two bearers, and both requests stop at 401 without reaching their RPC.
- [x] Set the header as `global: { headers: { Authorization: authorization } }` in each factory so the SDK overrides its canonical key instead of appending a case variant.
- [x] For upload, test RPC code `42501` returning 403 SERVICE_ERROR and a retryable upstream Auth failure returning 503 SERVICE_ERROR. Keep invalid tokens 401; don't expose upstream text. Implement these branches in the upload runtime and keep real account and ownership validation unchanged.
- [x] Run focused tests, all Vitest tests, `npm.cmd run build`, `npm.cmd run check:edge` and the three Deno function suites. Independent read-only review found no blocking issues in the auth fix; coverage and rollout limitations are recorded below.

Production evidence: the downloaded live upload source uses lowercase `authorization` and passes the JWT to `auth.getUser(token)`. The installed SDK at the deployed version emits two Authorization values for that combination, versus one with the canonical header. The authenticated role's reserve RPC grant exists. The already-isolated checkout is reused; executing-plans is not installed, so the approved local work proceeds inline.

The downloaded live analyze function has the same lowercase key and SDK version. Local verification: 5/5 SDK-based regression checks, 530/530 Vitest tests, 72/72 Deno tests, Edge type check and site build. No authenticated production upload or paid generation attempted. The fix is server-only: a separate authorized release should deploy `commerce-upload` and `analyze-commerce`, retaining the upload WASM packaging and current auth configuration. No database migration or Pages rebuild is required.

## Partial production release (2026-11-10)

The user authorized the two backend functions only. Re-ran 530 Vitest and 72 Deno tests and the Edge type check; verified all three local decoder hashes and tracked license/config. Read-only production source snapshots of upload v3 and analyze v4 are in the local temporary `commerce-release-backup-4aed34d99cf041cc8ffccb97b5605ef5` directory (source download does not include the bundled WASM).

- Deployed only `analyze-commerce` from `cacfbb8`, using API bundling because that function has no static files. Confirmed active v5, unchanged JWT gateway setting, production-origin preflight 204 and unauthenticated POST 401 `AUTH_REQUIRED`. No production generation ran.
- `commerce-upload` remains active at v3. Docker was not available; the [Supabase Wasm deployment guide](https://supabase.com/docs/guides/functions/wasm#bundle-and-deploy) says API deployment cannot bundle static files. Do not publish an upload bundle without the three verified decoders. Resume from a Docker-enabled environment and confirm local bundling actually occurs before uploading.
- No change to database, secrets, storage configuration, cleanup function, GitHub Pages or user files. Upload is not yet fixed in production and authenticated end-to-end testing remains outstanding.

## Upload release completed (2026-11-10)

After the user installed Docker Desktop and confirmed readiness, started its Linux engine and re-ran the 530 frontend tests. Deployed only `commerce-upload` from `cacfbb8` via local Docker bundling with the three locked decoder files. The generated bundle was 1.4 MB. The function is active at v4, while analyze v5 and cleanup v3 are unchanged.

Downloaded and extracted the actual deployed bundle: it contains the corrected `Authorization` key and all three WASM files with matching SHA-256 hashes. Production-origin preflight was 204 and an unauthenticated POST was 401 `AUTH_REQUIRED`. No database, site, secret or storage settings changed; no authenticated upload or paid generation was run. The user can now try the production workbench.
