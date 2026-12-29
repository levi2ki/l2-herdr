# Team member description

Date: 2026-12-26
Status: approved

## Why

The orchestrator assigns work from the roster. Role and model alone do not say who should take a hard bug. A short note is needed: what this member can do, and what kind of work they handle.

## Goal

Each team member has an optional `description` field. The orchestrator reads it in `.l2-team/team.json`. On the create form the field is named Description. In the team list the description sits on a second line under the name and is cut with an ellipsis.

## Approaches

1. A `description` field in `team.json`. The orchestrator already reads this file. The short text sits next to role and model.
2. Text at the start of the brief. The member reads the brief; the orchestrator would have to open every file.
3. Separate bio files. Extra files for one or two sentences.

We take the first approach.

## Data

Team member:

```json
{
  "id": "developer",
  "name": "Developer",
  "role": "developer",
  "program": "claude",
  "model": "",
  "args": ["--agent", "l2-workflow:implementer"],
  "brief": "briefs/developer.md",
  "description": "Strong model, can take a hard bug."
}
```

- The field is optional. A missing field or an empty string behaves as now.
- Old `team.json` files without `description` load as before.
- Create saves trimmed text. An empty description can be omitted from JSON.
- Save still does not start the agent.

## Screen

The list stays narrow. There are no long cards.

```text
Developers                         2
▶  Hulk                         🦀
   strong developer, hard bugs…
▶  Bubble Gulp                  ◆
   light edits, short tasks…
```

- No description: the row stays as now, one line with the name.
- With a description: a second line under the name, small muted text, one line, `.truncate()` with an ellipsis.
- The name is still cut with an ellipsis.
- Play, status, and the program icon stay in place.

New member form:

- Fields: Name, Role, Program, Model, Arguments, Description, Brief.
- Description is a single-line optional field.
- Placeholder: "What they do, and which work to give them".

## Orchestrator

In `starter/briefs/orchestrator.md`: before assigning work, read `.l2-team/team.json` and use `description` together with role, program, and model. Use the description to decide who gets the task. An empty description means rely on role and model.

## Starter roster

The seven starter members have short descriptions for their role and model. Do not change the models.

Do not rewrite the current `herdr-kelpie` roster by hand: the field can be added in `team.json`.

## Out of scope

- Editing a member in the panel.
- Showing the full description on click.
- A separate JSON schema, until it is asked for again.

## Check

- `node --test test/*.test.js`
- Create writes `description`; an empty field does not break save.
- A long description does not inflate the card: the text stays on one line with an ellipsis.
- After mod edits, copy the files to `~/.config/herdr-app/mods/l2-team` and run `herdr-app check`.
