# Member Description Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A team member gets an optional `description`, the orchestrator reads it when assigning work, and the list shows the description on a second line with an ellipsis.

**Architecture:** The text lives in `.l2-team/team.json` next to role and model. The mod writes the field from the create form and draws one truncated line under the name. The orchestrator brief tells them to use `description` together with role, program, and model.

**Tech Stack:** Herdr mod (gpui-kit), Node.js `node:test`, JSON, markdown.

**Spec:** `docs/superpowers/specs/2026-12-26-member-description-design.md`

## Global Constraints

- Work repository: `/Users/amakarov008/Documents/proj/l2-herdr`.
- Do not change Kelpie in `/Users/amakarov008/Documents/proj/herdr-kelpie`.
- Do not change starter roster models.
- The field is optional: a missing field or an empty string leaves the list row as now.
- Description in the list: one line, `.truncate()`, no long cards.
- Commits only when the person separately asks.
- After mod edits, copy the changed files to `~/.config/herdr-app/mods/l2-team` and run `herdr-app check`.

## Review Focus

- An old `team.json` without `description` loads, and the list has no second line.
- Spaces in the description: Save writes trimmed text; spaces alone do not write the field.
- A long description does not wrap onto a third line and does not inflate the card.
- An empty description does not block Save if name, role, and brief are present.
- A member without a description still starts with Play.

## File Structure

- `starter/team.json` — short descriptions of the seven starter members.
- `starter/briefs/orchestrator.md` — the orchestrator reads `description`.
- `mods/l2-team/main.js` — Description field, save, second list line.
- `src/team-store.js` and `mods/l2-team/team-store.js` — no new schema: `addMember` already keeps member fields as they are.
- `test/starter.test.js`, `test/mod-runtime.test.js`, `test/team-store.test.js` — checks of roster, form, list, and load.

---

### Task 1: Starter descriptions and orchestrator brief

**Files:**
- Modify: `starter/team.json`
- Modify: `starter/briefs/orchestrator.md`
- Modify: `test/starter.test.js`
- Modify: `test/mod-runtime.test.js`

**Interfaces:**
- Consumes: the current starter roster and orchestrator brief
- Produces: each starter member has a non-empty `description`; the orchestrator brief contains `description`

- [ ] **Step 1: Write the failing tests**

In `test/starter.test.js` after the role check:

```js
assert.equal(byRole.orchestrator.description, "Assigns work. Does not write code.");
assert.equal(byRole.pm.description, "Writes the proposal. Does not write code.");
assert.equal(byRole.techlead.description, "Strong model: design and tasks, no code.");
assert.equal(byRole.qa.description, "Writes failing tests.");
assert.equal(byRole.developer.description, "Changes code for a specific task.");
assert.equal(byRole.reviewer.description, "Strong model for review.");
assert.equal(byRole.devops.description, "Environment, not product code.");
```

Do not change models in the same test.

In `test/mod-runtime.test.js`:

```js
test("orchestrator brief tells to read member description", () => {
  const brief = fs.readFileSync("starter/briefs/orchestrator.md", "utf8");
  assert.match(brief, /description/);
  assert.match(brief, /\.l2-team\/team\.json/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/starter.test.js test/mod-runtime.test.js`
Expected: FAIL, no `description`

- [ ] **Step 3: Add starter descriptions and brief text**

Add `description` to each object in `starter/team.json` with the exact strings from Step 1. Do not touch models and `args`.

In `starter/briefs/orchestrator.md` after the roster paragraph:

```md
Before assigning work, read `.l2-team/team.json`. Use `description` together with role, program, and model. Use the description to decide who gets the task. An empty description means rely on role and model.
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/starter.test.js test/mod-runtime.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

Skip until there is a request to commit.

---

### Task 2: Load keeps description

**Files:**
- Modify: `test/team-store.test.js`
- Modify: `src/team-store.js` only if load drops unknown member fields

**Interfaces:**
- Consumes: `loadTeam(dir)` → `{ members }`
- Produces: a member with `description` comes back with the same text; a member without the field stays without it

- [ ] **Step 1: Write the failing test**

```js
test("load keeps member description and old members without it", () => {
  const dir = tmp();
  saveTeam(dir, { members: [
    { id: "dev", name: "Dev", role: "developer", program: "claude", model: "", args: [], brief: "briefs/dev.md", description: "Strong model, can take a hard bug." },
    { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: [], brief: "briefs/pm.md" },
  ] });
  const members = loadTeam(dir).members;
  assert.equal(members[0].description, "Strong model, can take a hard bug.");
  assert.equal("description" in members[1], false);
});
```

- [ ] **Step 2: Run test to verify it fails or already passes**

Run: `node --test test/team-store.test.js`
Expected: PASS, if load already returns member fields as they are. If FAIL, do not drop `description` in `loadTeam`.

- [ ] **Step 3: Keep member fields on load**

`loadTeam` returns `team.members` without cutting fields.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test test/team-store.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

Skip until there is a request to commit.

---

### Task 3: Create form and truncated roster line

**Files:**
- Modify: `mods/l2-team/main.js`
- Modify: `test/mod-runtime.test.js`

**Interfaces:**
- Consumes: `this.form.description.value()`, `member.description`
- Produces: Save writes `description` only if the text is non-empty after `trim()`; the list draws a second line with `.truncate()`

- [ ] **Step 1: Write the failing test**

```js
test("create form saves optional description and roster truncates it", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /labeled\("Description"/);
  assert.match(main, /placeholder: "What they do, and which work to give them"/);
  assert.match(main, /this\.form\.description/);
  assert.match(main, /member\.description/);
  const roster = main.slice(main.indexOf("member-${member.id}"));
  assert.match(roster, /truncate\(\)/);
  assert.match(roster, /member\.description/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/mod-runtime.test.js`
Expected: FAIL, no Description field

- [ ] **Step 3: Implement the form field, save, and second line**

In `openCreate` add `description: InputState.new({ placeholder: "What they do, and which work to give them", value: "" })`.

In the form after Arguments and before Brief: `this.labeled("Description", this.field(this.form.description))`.

In `saveMember` take `const description = this.form.description.value().trim()`. If the text is not empty, put `description` on the member object. Do not write an empty field to JSON.

Member row: a column with the name and, if `String(member.description ?? "").trim()`, a second line with `text_size(11)`, `text_color(t.muted)`, `.truncate()`. Without a description the row height stays as now. With a description the row is a bit taller, without a card and without wrapping.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/*.test.js`
Expected: PASS

- [ ] **Step 5: Install and check the panel**

Copy `mods/l2-team/main.js` to `~/.config/herdr-app/mods/l2-team/main.js`.
Run: `herdr-app check /Users/amakarov008/.config/herdr-app/mods/l2-team`
Expected: check passes.
Show the panel, if needed `layout.switch` main then team, take `herdr-app shot`.

- [ ] **Step 6: Commit**

Skip until there is a request to commit.
