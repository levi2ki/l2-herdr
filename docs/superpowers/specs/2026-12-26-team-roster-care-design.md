# Team roster care

Date: 2026-12-26
Status: approved

## Why

The roster can already be created and started. Next it needs to be edited, stopped, and checked without editing files by hand.

## Order

1. Do not show empty roles.
2. Edit and delete a member. The brief is edited in the same multiline field, without markdown preview.
3. Stop a live session from the row.
4. Schema `.l2-team/team.schema.json` and `"$schema": "./team.schema.json"` in `team.json`.

## Behavior

- A role group is visible only when it has a member.
- A click on an unstarted row opens edit. A click on a live row opens the agent. Edit of a live member opens from a separate button.
- The id does not change on rename. The brief stays `briefs/<id>.md`.
- An empty brief is allowed on edit.
- Delete asks for confirmation. A live member must be stopped first.
- Delete removes the member from `team.json` and their brief file.
- Stop: `hc kill` on the member terminal, then close the tab if it remains.
- The schema does not check whether the brief text is empty. The `description` field is optional.

## Out of scope

- Markdown editor and brief preview.
