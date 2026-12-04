# Theme Welcome Implementation Plan

> Execute this single coupled task inline in the existing isolated worktree.

**Goal:** Default to light and offer optional system synchronization without blocking the page.
**Architecture:** Extend the existing theme hook with prompt state. Keep storage helpers in theme.ts and render a small independent ThemeWelcome component in App.
**Tech Stack:** React, CSS, Vitest / Testing Library.
**Spec:** docs/superpowers/specs/2026-11-11-theme-welcome-design.md

## Constraints

Local only. Preserve existing preferences and ongoing commerce motion changes. No backend or dependencies.

### Task 1

- [x] Add seven regressions covering light defaults, existing preferences, accepting system, session/permanent refusal, live system changes, manual override, StrictMode, and blocked storage.
- [x] Confirm red before introducing the new component.
- [x] Add guarded storage and prompt lifecycle to the existing theme hook; manual settings close the prompt.
- [x] Render an independent, nonmodal ThemeWelcome card and set the initial HTML theme to light.
- [x] Verify focused tests (20), full tests (543 across 58 files), production build, and diff check. Read-only review found mobile music-button overlap; fixed clearance and scrollbar-width clipping. Browser verified a directly clickable accept action at mobile width, light initial page, and saved system choice after refresh. No publication.
