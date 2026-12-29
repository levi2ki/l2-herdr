# l2-herdr

Agent team for Herdr. The `l2-team` mod shows the project roster, starts members, and stops their sessions.

The roster lives in the project folder:

```text
.l2-team/
  team.json
  team.schema.json
  briefs/<id>.md
```

`team.json` stores name, role, program, model, arguments, brief path, and an optional description. A brief is a separate markdown file: the agent reads it at start and can re-read it in a long session.

The seven-role starter roster is in `starter/.l2-team/`. Kelpie is not used here: it is a separate repository.

## What the mod does

The `l2-team` panel opens from the button in the right column of the Team layout.

- Shows members by role. Empty roles are hidden.
- A row shows the program icon, the name, and the description on a second line with an ellipsis.
- `+` creates a member: name, role, program, model, arguments, description, brief. Save only writes the roster. The agent does not start.
- The pencil edits a member who is not running. The id does not change on rename.
- Delete asks for confirmation and removes the member and the brief. Stop a live member first.
- `▶` starts the member in the current space. If they are already running, it opens their terminal.
- A live row shows status and `❚❚`. Pause ends the session with `hc kill`. Herdr closes the tab itself.
- Clicking a live row focuses the agent. A running member cannot be edited.
- The panel reads `.l2-team` from the live folder of the current space and reloads when those files change.

Roles: PM, Orchestrator, Tech lead, QA, Reviewer, Developer, Dev ops.

If the orchestrator is already running, they start the others. If not, `▶` on the orchestrator row starts the orchestrator.

On macOS, Play starts the program through `zsh -lic` so `.zshrc` functions load.

## Install

Copy the mod into Herdr:

```sh
mkdir -p ~/.config/herdr-app/mods/l2-team
cp mods/l2-team/main.js mods/l2-team/mod.json mods/l2-team/team-store.js mods/l2-team/launch.js mods/l2-team/team.svg mods/l2-team/jsconfig.json ~/.config/herdr-app/mods/l2-team/
herdr-app check ~/.config/herdr-app/mods/l2-team
```

The Team layout must contain the `l2-team` block. The mod source is `mods/l2-team` in this repository. Herdr runs the copy in `~/.config/herdr-app/mods/l2-team`.

To put the starter roster in a project:

```sh
mkdir -p .l2-team/briefs
cp starter/.l2-team/team.json .l2-team/team.json
cp starter/.l2-team/briefs/*.md .l2-team/briefs/
```

After a manual roster edit, refresh the panel: `herdr-app do l2-team.refresh`, or create or touch `.l2-team/.refresh`.

## Limits

- A space with a project folder must be open.
- A space on another machine is not supported yet.
- Play on macOS starts `claude`, `grok`, and `codex` through `zsh -lic`. Windows still starts the program directly.
- Panel colors come from the Herdr theme. Spacing is set by the mod.

## Check

```sh
node --test test/*.test.js
herdr-app check mods/l2-team
```
