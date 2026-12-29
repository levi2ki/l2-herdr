# l2-team panel as the Herdr Agents list

Date: 2026-12-26
Status: approved

## Why

The team list should read like the Agents panel: program icon on the left, status on the right, the same row density.

## Goal

A member row repeats an agent row. Role groups stay. Session time is not shown.

## Screen

```text
l2-team                          +
Developers
  🦀  Hulk                      ▶
      strong developer, hard…
  ◆  Bubble Gulp                ○
Tech lead
  ◌  Wakawaka                   ⟳
```

- Program icon on the left, 16px, as with agents.
- Name, with the description under it on one line with an ellipsis.
- On the right: Play when not started; while starting or `working`, `mods/workspace-chrome/spinner.svg`; `idle` is a ring; `done` is a dot; `blocked` is "Needs you".
- A live row highlights when that agent is focused. Hover matches agents.
- A click on a live row opens the agent. Play stays a separate button on the right.
- The group title is the role. `+` still creates a member.

## Out of scope

- Time since activity.
- Sorting and collapsing groups like Agents.
- Create-form edits.
