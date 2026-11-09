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
