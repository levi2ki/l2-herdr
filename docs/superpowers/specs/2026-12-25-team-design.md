# Team: roster, create, Play

Date: 2026-12-25
Status: approved

## Why

The team matters more than the board. The `herdr-kelpie` repository stays a reference: we read techniques, we do not rewrite the code, and we do not install it in Herdr. Our work lives in `/Users/amakarov008/Documents/proj/l2-herdr`. The team mod is named `l2-team`.

## Goal of this step

1. Team storage: `.l2-team/team.json` and `.l2-team/briefs/<id>.md`.
2. Basic member create. Polish later.
3. Team screen modeled on the current Herdr `team` mod. One `+` opens create. Play sits on the member row and starts that person.

## Default roster

Orchestrator, PM, Tech lead, QA, Developer, Reviewer, Dev ops. There is no Team lead in this step.

Launch:

- PM, Orchestrator, Dev ops: `claude --model haiku --effort low`
- Tech lead: `grok --model grok-4.7-high --effort high`
- Developer: `claude --agent l2-workflow:implementer`
- QA: `claude --agent l2-workflow:tdd-red`
- Reviewer: `claude --model opus --effort high`

Do not change the models.

Brief roles:

- PM writes the OpenSpec proposal. Does not write code.
- Tech lead writes design and tasks from the proposal, existing specs, and only the legacy this work touches. Does not write code or tests.
- QA writes failing tests. QA or the Reviewer investigates an unclear bug.
- Developer receives a specific tasks item, or an already diagnosed "what is broken and what to fix", and changes only that.
- Reviewer reviews.
- Dev ops handles the environment and does not write product code.
- Orchestrator assigns work and does not write code. Starts the others once already running.

Each brief has the line: if the session is long, re-read this file.

## Screen

```text
Team                            +
PM
  Pat                      ▶
Orchestrator
  Ora                      ▶
Tech lead
  …
QA
  …
Reviewer
  …
Developers
  …
Dev ops
  …
```

- `+` opens the form: name, role, program, model, `args`, brief. Save writes the member to the roster. The agent does not start.
- Play on a member starts their program in the current space folder. The first message is short: read your brief at the file path.
- If the orchestrator is already running, they start the others. If not, Play on the orchestrator row starts the orchestrator.

## Where the team lives

The mod reads and writes `.l2-team/team.json` and `.l2-team/briefs/` in the current space folder, that is, in the project repository. `l2-herdr` holds the `l2-team` mod itself and the starter roster in `starter/`, which can be copied into a project.

Do not change the current `~/.config/herdr-app/mods/team`, `team-tabs`, `layouts/team.json`, or `~/.config/herdr-core/templates`. The new mod first lives only in `l2-herdr`. We copy it into Herdr separately, when the person agrees.

## Out of scope now

The Kelpie board, worktrees, GitLab, watchers, and edits to the old panel.

## Platforms

Launch must not depend only on zsh. On macOS the member command is `claude` or `grok`. On Windows the same program names, without `zsh -lic`. If Windows start is not ready in the first version, macOS Play must work, and Windows must say clearly that start is not done there yet.

## How we do it

A new repository, not a Kelpie fork. Roster in JSON, briefs in markdown. The team screen is a separate Herdr mod, not the Kelpie board.

## Approaches

- Storage: `team.json` plus markdown briefs. One JSON with all the text is harder to edit. A header in each markdown hides the roster.
- Launch: member create and Play are separate, as in Kelpie. The old role `+` started a template immediately.
- Play on the member, not the role: a role can have several people.
