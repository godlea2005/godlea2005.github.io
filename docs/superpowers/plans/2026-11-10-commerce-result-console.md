# Compact Commerce Result Console Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make prompts and individual storyboard frames accessible without scrolling through the analysis report.

**Architecture:** Keep generation and history logic in the existing run reducer and pass display-only project metadata to a single result console. The console owns keyboard tabs, selection, copying and complete print output. A separate development HTML entry renders the same components with isolated example data.

**Tech Stack:** React, TypeScript, Vite, CSS, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-10-commerce-result-console-design.md`

## Global Constraints

- No backend/schema/credit/authentication changes. Local preview and checks only. No push or release.
- Preserve output redaction, full export, history and explicit manual rerun. Preserve existing unrelated files.

### Task 1: Replace the result report and integrate project metadata

Files: `src/commerce/CommerceResult.tsx`, `src/commerce/CommerceResultPanels.tsx`, `src/commerce/CommerceStudioPage.tsx`, `src/commerce/CommerceStudioHeader.tsx`, `src/commerce/commerceRunMachine.ts`, `src/commerce/useCommerceRun.ts`, `tests/commerce-result.test.tsx`.

- [x] Replace the obsolete always-expanded expectation with tests for active panels, navigation via arrow keys, direction/frame selection retention, selected copy, complete print content and project replacement. Extend live/history tests to expect real titles and no automatic generation.
- [x] Run `npm.cmd test -- tests/commerce-result.test.tsx` and observe that the existing long report cannot satisfy the tab assertions.
- [x] Add `CommerceResultContext = { key: string; name: string; platform: CommercePlatform }` to result presentation state. Populate it in the guarded completion/history paths, clear it on close/reset, and key the result component by it in Studio. Use neutral title if no context is available. Keep the history dialog and safe run actions.
- [x] Implement `CommerceResult({ result, project, notice, onBack, ... })` with four labelled ARIA tabs and roving focus, one selected hero and frame, copy feedback, analysis/review content and an independent print-only full document. Use existing safe result serialization and copy guard. Preserve selected direction/frame while moving between tabs.
- [x] Run focused result/form/run tests. Capture any uncovered keyboard, state or copy failure before finishing.

### Task 2: Responsive UI and isolated demo

Files: `src/commerce/commerce.css`, `src/commerce/styles/studio-layout.css`, `src/commerce/styles/result-console.css`, `demo/commerce-result/index.html`, `demo/commerce-result/main.tsx`, `demo/commerce-result/sample.ts`.

- [x] Replace the oversized masthead and report spacing with a compact toolbar and bordered workspace. Ensure desktop first screen shows direction and copy; use a 44 px mobile select for frames, a constrained desktop frame list, text wrapping and dark/light focus states. In print show the full document and hide screen controls.
- [x] Provide a Vite-only demo entry with generated sample data: three hero options, 12 bilingual frames and long text. It imports only the UI and types, never the app bootstrap/auth/repository. Add demo history and theme switches for QA; use `import.meta.env.DEV` and exclude demo from normal build entries.
- [x] Check real desktop and mobile layouts and interactions without calling production. Run full `npm.cmd test` and `npm.cmd run build`; confirm demo not in dist. Independent read-only review; resolve blockers before sending local link.

The UI, result lifecycle and demo are coupled and use the existing isolated checkout. Executing-plans is unavailable; proceed inline on the user's direct start request, with separate review before handoff.

## Local verification

- Browser demo: desktop 1440×900, primary copy control bottom about 520px. At a 390px viewport the available document width including the scrollbar gutter matched scroll width (375px), with native frame selector at about 44px. Selected frame 12 in dark theme, verified its Russian copy and one visible frame; verified opening the history sample, switching hero direction and successful copy feedback.
- Read-only review found and prompted fixes for history recovery after accepted result read failure, owner-scoped history, long titles on touch, clipboard fallback and contrast. Integration tests cover unrelated history preserving the unresolved state, the same result reopening from history, and no second generation request.
- Development preview `http://127.0.0.1:5176/demo/commerce-result/` is separate from the production entry. Build contains no demo. Full-print contents are covered by tests; no OS printer job was created. No Supabase calls, writes, generation or publication during demo QA. Preserved the existing upload release notes and user `output/`.
- Final suite: 57 files, 535 tests passed; TypeScript/Vite build and diff whitespace check passed. Existing Canvas and large bundle notices are non-failing.
