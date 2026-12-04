# Scroll Glass Header Implementation Plan

**Goal:** Add scroll convergence and shared glass materials without breaking menus.
**Architecture:** An isolated useHeaderDocking(ref, frozen) hook returns a docked flag and CSS distances based on real widths. Existing header children stay mounted; CSS handles motion and materials.
**Tech Stack:** React, TypeScript, CSS, Vitest.
**Spec:** docs/superpowers/specs/2026-11-23-scroll-glass-header-design.md

One tightly coupled task, executed inline in the existing isolated worktree. No dependency, backend or publication changes.

- [x] Add failing tests for 120/72 thresholds, initial scrolled entry, frozen overlays, measured width geometry, resize and cleanup.
- [x] Implement useHeaderDocking(headerRef, frozen), integrate its class/style on FloatingHeader without replacing controls.
- [x] Add 560ms CSS convergence, glass light/dark styles, no-blur fallback and reduced-motion override. Keep the mobile fixed drawer anchored to viewport.
- [x] Focused 42 tests, full 547 tests / 59 files, build and diff check passed. Read-only review found popup viewport risks; counter-offset the desktop nav panel and narrow settings panel. Browser verified 901px desktop dropdown and 360px settings within bounds, centered ~12px-spaced capsules, both themes and top restoration. Final CSS fixes rebuilt successfully.
- [x] Update root PROJECT_STATE.md with evidence and uncommitted state; no push or release.
