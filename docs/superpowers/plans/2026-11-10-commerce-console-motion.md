# Commerce Console Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the existing workbench immediate, lightweight visual feedback without moving its controls.

**Architecture:** Share the existing selected tab/direction/frame and clipboard state with CSS. Animate a decorative tab marker and content leaves, not the focusable controls. Grid-stack the regular and copied labels so neither changes button dimensions.

**Tech Stack:** React, CSS media queries, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-10-commerce-console-motion-design.md`

## Global Constraints

- No new dependencies, loops, backend changes, or publication.
- Preserve native keyboard, clipboard error fallback, reduced-motion and print behavior.

### Task 1: Add and verify local feedback

**Files:** `src/commerce/CommerceResult.tsx`, `src/commerce/CommerceResultPanels.tsx`, `src/commerce/styles/result-console.css`, `src/commerce/styles/studio-layout.css`, `tests/commerce-result.test.tsx`.

- [x] Add an in-place copy regression covering success, retained focus and accessible name, and clicking the same button again.
- [x] Confirm that the focused regression fails before adding the copied state.
- [x] Slide the selected-tab marker and briefly fade the active panel or changed text without replacing focusable controls. Enable motion only on screens without a reduced-motion preference.
- [x] Stack the copy labels to reserve button dimensions. Preserve the existing status/error lifecycle and add a static gradient to the workbench header.
- [x] Run the full suite (536 tests), production build, and diff check. In the isolated browser demo, verify keyboard tabs, unchanged copy button dimensions, and selecting frame 12 at mobile width without horizontal overflow. Read-only review found no blocking issues.

The confirmed work is one tightly coupled task in the existing worktree. Execute inline; executing-plans is not installed. No publication or branch integration.
