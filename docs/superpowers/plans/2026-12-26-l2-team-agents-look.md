# L2-team Agents Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Строка l2-team выглядит как строка панели Agents: иконка слева, статус или Play справа, без времени.

**Architecture:** Разметка строки в `mods/l2-team/main.js` повторяет `mods/agents/main.js`. Статус берётся из уже найденного live-терминала.

**Tech Stack:** Herdr mod, Node test.

**Spec:** `docs/superpowers/specs/2026-12-26-l2-team-agents-look-design.md`

## Global Constraints

- Репозиторий: `/Users/amakarov008/Documents/proj/l2-herdr`.
- Время не показывать.
- Группы ролей и «+» оставить.
- Коммиты только по просьбе.
- После правки скопировать `main.js` в установленный мод и сделать `herdr-app check`.

## Review Focus

- Незапущенный участник: иконка слева, Play справа, клик Play не открывает чужой терминал.
- `working` и старт запуска: нативный спиннер, не символы ◐.
- `idle` — кольцо, `done` — точка, `blocked` — Needs you.
- Длинное описание остаётся одной строкой с многоточием.
- Участник без описания остаётся одной линией.

### Task 1: Agents-like member row

**Files:**
- Modify: `mods/l2-team/main.js`
- Modify: `test/mod-runtime.test.js`

- [ ] Write failing test that roster uses spinner.svg, icon before the name, Play after the name, and no frames spinner.
- [ ] Run `node --test test/mod-runtime.test.js` and see it fail.
- [ ] Restyle the row.
- [ ] Run `node --test test/*.test.js`.
- [ ] Copy main.js, `herdr-app check`, shot the panel.
