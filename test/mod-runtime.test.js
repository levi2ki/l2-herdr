import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("mod modules do not import node:fs or node:path", () => {
  for (const file of ["mods/l2-team/team-store.js", "mods/l2-team/launch.js", "mods/l2-team/main.js"]) {
    const text = fs.readFileSync(file, "utf8");
    assert.equal(text.includes("node:fs"), false, file);
    assert.equal(text.includes("node:path"), false, file);
  }
});

test("create form draws Input, Play labels the Herdr tab", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /Input\.new/);
  assert.match(main, /TextareaState\.new/);
  assert.match(main, /Textarea\.new/);
  assert.match(main, /rolePicker/);
  assert.match(main, /role-trigger/);
  assert.equal(main.includes("form.role"), false);
  assert.equal(main.includes('brief: InputState.new'), false);
  assert.match(main, /herdr\.space=/);
  assert.match(main, /herdr\.tab=/);
  assert.match(main, /herdr\.member/);
  assert.match(main, /liveOf/);
  assert.match(main, /tabShown/);
  assert.match(main, /spinner\.svg/);
  assert.match(main, /play-\$\{member\.id\}/);
  assert.equal(main.includes('.child("▶")'), true);
  assert.match(main, /icons\/claude\.svg/);
  assert.match(main, /icons\/codex\.svg/);
  assert.match(main, /New member/);
  assert.match(main, /labeled\("Name"/);
  assert.match(main, /labeled\("Role"/);
  assert.equal(/\p{Script=Cyrillic}/u.test(main), false);
});

test("Play reloads team.json and the panel watches .l2-team", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /watchFolder/);
  assert.match(main, /\.l2-team/);
  const play = main.slice(main.indexOf("play(member, cx)"));
  assert.match(play, /loadTeam\(dir\)/);
  assert.ok(play.indexOf("loadTeam(dir)") < play.indexOf("launchArgv"));
});

test("hidden refresh listens for l2-team.refresh and .refresh", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /nextCommand/);
  assert.match(main, /refresh/);
  assert.match(main, /\.refresh/);
  const mod = JSON.parse(fs.readFileSync("mods/l2-team/mod.json", "utf8"));
  assert.equal(mod.palette.some((item) => item.command === "l2-team.refresh"), true);
  const brief = fs.readFileSync("starter/.l2-team/briefs/orchestrator.md", "utf8");
  assert.match(brief, /herdr-app do l2-team\.refresh/);
  assert.match(brief, /\.l2-team\/\.refresh/);
});

test("orchestrator brief tells how to stop a finished member session", () => {
  const brief = fs.readFileSync("starter/.l2-team/briefs/orchestrator.md", "utf8");
  assert.match(brief, /hc get \$HC_TERMINAL_ID --json/);
  assert.match(brief, /hc ls --json/);
  assert.match(brief, /herdr\.member/);
  assert.match(brief, /herdr\.space/);
  assert.match(brief, /hc kill/);
  assert.match(brief, /no longer needed/);
  assert.match(brief, /your own session/);
});

test("orchestrator brief starts members through login zsh", () => {
  const brief = fs.readFileSync("starter/.l2-team/briefs/orchestrator.md", "utf8");
  assert.match(brief, /zsh -lic/);
  assert.match(brief, /\.zshrc/);
});

test("orchestrator brief tells to read member description", () => {
  const brief = fs.readFileSync("starter/.l2-team/briefs/orchestrator.md", "utf8");
  assert.match(brief, /description/);
  assert.match(brief, /\.l2-team\/team\.json/);
});

test("create form saves optional description and roster truncates it", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /labeled\("Description"/);
  assert.match(main, /placeholder: "What they do, and which work to give them"/);
  assert.match(main, /this\.form\.description/);
  assert.match(main, /member\.description/);
  const roster = main.slice(main.indexOf("members.map((member)"));
  assert.match(roster, /truncate\(\)/);
  assert.match(roster, /member\.description/);
});

test("empty roles stay hidden and a member can be edited, deleted, or stopped", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /GROUPS\.filter/);
  assert.match(main, /openEdit/);
  assert.match(main, /Member/);
  assert.match(main, /Delete\?/);
  assert.match(main, /stop-\$\{member\.id\}/);
  assert.match(main, /\.child\("❚❚"\)/);
  assert.equal(main.includes('.child("×")'), false);
  assert.match(main, /hc\(\["kill"/);
  const stop = main.slice(main.indexOf("stop(member, cx)"), main.indexOf("play(member, cx)"));
  assert.match(stop, /hc\(\["kill"/);
  assert.equal(stop.includes("tab.close"), false);
  assert.match(main, /edit-\$\{member\.id\}/);
  assert.match(main, /when\(Boolean\(live\), \(row\) => row\.cursor_pointer\(\)\.on_click\(\(\) => run\("agent\.focus"/);
  assert.equal(main.includes(": this.openEdit(member, cx)"), false);
  const liveMark = main.slice(main.indexOf("const mark = live"), main.indexOf(": starting"));
  assert.equal(liveMark.includes("openEdit"), false);
  const idleMark = main.slice(main.indexOf("const mark = live"), main.indexOf("return h_flex().id(`member-"));
  assert.match(idleMark, /edit-\$\{member\.id\}/);
  assert.match(idleMark, /play-\$\{member\.id\}/);
  assert.match(idleMark, /w\(16\)/);
  const store = fs.readFileSync("mods/l2-team/team-store.js", "utf8");
  assert.match(store, /team\.schema\.json/);
  assert.match(store, /\$schema/);
});

test("panel folder follows the live terminal cwd, not only space.folder", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /focused/);
  assert.match(main, /panes/);
  const resolve = main.slice(main.indexOf("function spaceCwd"), main.indexOf("function programIcon"));
  assert.match(resolve, /focused\(\)/);
  assert.match(resolve, /panes\(\)/);
  assert.match(resolve, /space\.folder/);
  assert.match(main, /folder\(\) \{\n    return spaceCwd\(this\.space\(\)\);/);
  assert.equal(main.includes("this.space()?.folder"), false);
});

test("role headers have no member counters", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.equal(main.includes("String(members.length)"), false);
});

test("member row matches Agents: icon left, Play or status right", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /mods\/workspace-chrome\/spinner\.svg/);
  assert.match(main, /\.spin\(900\)/);
  assert.equal(main.includes("frames("), false);
  assert.match(main, /Needs you/);
  const row = main.slice(main.indexOf("return h_flex().id(`member-"));
  const iconAt = row.indexOf("child(pic)");
  const nameAt = row.indexOf("member.name");
  const markAt = row.indexOf(".child(mark)");
  assert.ok(iconAt >= 0 && nameAt > iconAt && markAt > nameAt);
  assert.match(row, /items_start\(\)/);
  const nameLine = row.slice(row.indexOf("h_flex().h(30)"), row.indexOf("Boolean(about)"));
  assert.match(nameLine, /member\.name/);
  assert.match(nameLine, /\.child\(mark\)/);
});
