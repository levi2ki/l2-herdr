# L2-team Agents Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** An l2-team row looks like an Agents panel row: icon on the left, status or Play on the right, no time.

**Architecture:** The row markup in `mods/l2-team/main.js` follows `mods/agents/main.js`. Status comes from the live terminal already found.

**Tech Stack:** Herdr mod, Node test.

**Spec:** `docs/superpowers/specs/2026-12-26-l2-team-agents-look-design.md`

## Global Constraints

- Repository: `/Users/amakarov008/Documents/proj/l2-herdr`.
- Do not show time.
- Keep role groups and `+`.
- Commits only on request.
- After the edit, copy `main.js` into the installed mod and run `herdr-app check`.

## Review Focus

- Unstarted member: icon on the left, Play on the right; a Play click does not open someone else's terminal.
- `working` and launch start: native spinner, not ◐ characters.
- `idle` is a ring, `done` is a dot, `blocked` is Needs you.
- A long description stays one line with an ellipsis.
- A member without a description stays one line.

### Task 1: Agents-like member row

**Files:**
- Modify: `mods/l2-team/main.js`
- Modify: `test/mod-runtime.test.js`

- [ ] Write a failing test that the roster uses spinner.svg, the icon before the name, Play after the name, and no frames spinner.
- [ ] Run `node --test test/mod-runtime.test.js` and see it fail.
- [ ] Restyle the row.
- [ ] Run `node --test test/*.test.js`.
- [ ] Copy main.js, `herdr-app check`, shot the panel.
