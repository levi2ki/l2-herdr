# l2-herdr

Herdr team mod. The project roster lives in `.l2-team/` of the folder where the space is open.

## Layout

- `mods/l2-team/` — mod source
- `~/.config/herdr-app/mods/l2-team/` — copy Herdr runs
- `src/` — Node copies of store and launch for tests
- `starter/.l2-team/` — starter roster
- `docs/superpowers/specs/` — approved decisions

## Rules

- After a mod edit, copy the changed files into the installed copy and run `herdr-app check`.
- Do not import `node:fs` or `node:path` in `mods/l2-team`. Read and write files through the Herdr API.
- Do not change `herdr-kelpie`, `~/.config/herdr-app/mods/team`, or `~/.config/herdr-core/templates`.
- Take colors from `theme()`. The mod sets its own spacing.
- Pause runs `hc kill`. A second `tab.close` is not needed.
- On macOS, start members through `zsh -lic` so `.zshrc` functions load.
- Commit only when asked.

## Check

```sh
node --test test/*.test.js
herdr-app check mods/l2-team
```
