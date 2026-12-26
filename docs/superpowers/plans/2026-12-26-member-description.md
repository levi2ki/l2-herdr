# Member Description Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** У члена команды появляется необязательное `description`, оркестратор читает его при раздаче работы, список показывает описание второй строкой с многоточием.

**Architecture:** Текст живёт в `.l2-team/team.json` рядом с ролью и моделью. Мод пишет поле с формы создания и рисует одну обрезанную строку под именем. Бриф оркестратора велит смотреть `description` вместе с ролью, программой и моделью.

**Tech Stack:** Herdr mod (gpui-kit), Node.js `node:test`, JSON, markdown.

**Spec:** `docs/superpowers/specs/2026-12-26-member-description-design.md`

## Global Constraints

- Репозиторий работы: `/Users/amakarov008/Documents/proj/l2-herdr`.
- Kelpie в `/Users/amakarov008/Documents/proj/herdr-kelpie` не менять.
- Модели стартового состава не менять.
- Поле необязательное: нет поля или пустая строка — строка списка как сейчас.
- Описание в списке: одна линия, `.truncate()`, без длинных карточек.
- Коммиты только когда человек отдельно попросит.
- После правок мода скопировать изменённые файлы в `~/.config/herdr-app/mods/l2-team` и выполнить `herdr-app check`.

## Review Focus

- Старый `team.json` без `description` загружается, список без второй строки.
- Пробелы в описании: Save пишет обрезанный текст; одни пробелы поле не пишут.
- Длинное описание не переносится на третью строку и не раздувает карточку.
- Пустое описание не мешает Save, если имя, роль и бриф на месте.
- Участник без описания по-прежнему запускается Play.

## File Structure

- `starter/team.json` — короткие описания семи стартовых членов.
- `starter/briefs/orchestrator.md` — оркестратор читает `description`.
- `mods/l2-team/main.js` — поле «Описание», запись, вторая строка списка.
- `src/team-store.js` и `mods/l2-team/team-store.js` — без новой схемы: `addMember` уже сохраняет поля члена как есть.
- `test/starter.test.js`, `test/mod-runtime.test.js`, `test/team-store.test.js` — проверки состава, формы, списка и загрузки.

---

### Task 1: Starter descriptions and orchestrator brief

**Files:**
- Modify: `starter/team.json`
- Modify: `starter/briefs/orchestrator.md`
- Modify: `test/starter.test.js`
- Modify: `test/mod-runtime.test.js`

**Interfaces:**
- Consumes: текущий стартовый состав и бриф оркестратора
- Produces: у каждого стартового члена непустой `description`; бриф оркестратора содержит `description`

- [ ] **Step 1: Write the failing tests**

В `test/starter.test.js` после проверки ролей:

```js
assert.equal(byRole.orchestrator.description, "Раздаёт работу, код не пишет.");
assert.equal(byRole.pm.description, "Пишет proposal, код не пишет.");
assert.equal(byRole.techlead.description, "Сильная модель: design и tasks, без кода.");
assert.equal(byRole.qa.description, "Пишет красные тесты.");
assert.equal(byRole.developer.description, "Правит код по конкретной задаче.");
assert.equal(byRole.reviewer.description, "Сильная модель для ревью.");
assert.equal(byRole.devops.description, "Окружение, не продуктовый код.");
```

Модели в том же тесте не менять.

В `test/mod-runtime.test.js`:

```js
test("orchestrator brief tells to read member description", () => {
  const brief = fs.readFileSync("starter/briefs/orchestrator.md", "utf8");
  assert.match(brief, /description/);
  assert.match(brief, /\.l2-team\/team\.json/);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/starter.test.js test/mod-runtime.test.js`
Expected: FAIL, нет `description`

- [ ] **Step 3: Add starter descriptions and brief text**

В каждый объект `starter/team.json` добавить `description` с точными строками из Step 1. Модели и `args` не трогать.

В `starter/briefs/orchestrator.md` после абзаца про состав:

```md
Перед раздачей работы прочитай `.l2-team/team.json`. Смотри `description` вместе с ролью, программой и моделью. По описанию решай, кому отдать задачу. Пустое описание значит опираться на роль и модель.
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/starter.test.js test/mod-runtime.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

Пропустить, пока нет просьбы о коммите.

---

### Task 2: Load keeps description

**Files:**
- Modify: `test/team-store.test.js`
- Modify: `src/team-store.js` only if load drops unknown member fields

**Interfaces:**
- Consumes: `loadTeam(dir)` → `{ members }`
- Produces: член с `description` возвращается с тем же текстом; член без поля остаётся без него

- [ ] **Step 1: Write the failing test**

```js
test("load keeps member description and old members without it", () => {
  const dir = tmp();
  saveTeam(dir, { members: [
    { id: "dev", name: "Dev", role: "developer", program: "claude", model: "", args: [], brief: "briefs/dev.md", description: "Сильная модель, можно отдать сложный баг." },
    { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: [], brief: "briefs/pm.md" },
  ] });
  const members = loadTeam(dir).members;
  assert.equal(members[0].description, "Сильная модель, можно отдать сложный баг.");
  assert.equal("description" in members[1], false);
});
```

- [ ] **Step 2: Run test to verify it fails or already passes**

Run: `node --test test/team-store.test.js`
Expected: PASS, если load уже отдаёт поля члена как есть. Если FAIL, не выкидывать `description` в `loadTeam`.

- [ ] **Step 3: Keep member fields on load**

`loadTeam` возвращает `team.members` без среза полей.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test test/team-store.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

Пропустить, пока нет просьбы о коммите.

---

### Task 3: Create form and truncated roster line

**Files:**
- Modify: `mods/l2-team/main.js`
- Modify: `test/mod-runtime.test.js`

**Interfaces:**
- Consumes: `this.form.description.value()`, `member.description`
- Produces: Save пишет `description` только если после `trim()` текст не пустой; список рисует вторую строку с `.truncate()`

- [ ] **Step 1: Write the failing test**

```js
test("create form saves optional description and roster truncates it", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /labeled\("Описание"/);
  assert.match(main, /placeholder: "Что умеет, кому какую работу"/);
  assert.match(main, /this\.form\.description/);
  assert.match(main, /member\.description/);
  const roster = main.slice(main.indexOf("member-${member.id}"));
  assert.match(roster, /truncate\(\)/);
  assert.match(roster, /member\.description/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/mod-runtime.test.js`
Expected: FAIL, нет поля «Описание»

- [ ] **Step 3: Implement the form field, save, and second line**

В `openCreate` добавить `description: InputState.new({ placeholder: "Что умеет, кому какую работу", value: "" })`.

В форме после «Аргументы» и до «Бриф»: `this.labeled("Описание", this.field(this.form.description))`.

В `saveMember` взять `const description = this.form.description.value().trim()`. Если текст не пустой, положить `description` в объект члена. Пустое поле в JSON не писать.

Строка члена: колонка с именем и, если `String(member.description ?? "").trim()`, второй строкой `text_size(11)`, `text_color(t.muted)`, `.truncate()`. Без описания высота строки как сейчас. С описанием строка чуть выше, без карточки и без переноса.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/*.test.js`
Expected: PASS

- [ ] **Step 5: Install and check the panel**

Скопировать `mods/l2-team/main.js` в `~/.config/herdr-app/mods/l2-team/main.js`.
Run: `herdr-app check /Users/amakarov008/.config/herdr-app/mods/l2-team`
Expected: check проходит.
Показать панель, при необходимости `layout.switch` main затем team, снять `herdr-app shot`.

- [ ] **Step 6: Commit**

Пропустить, пока нет просьбы о коммите.
