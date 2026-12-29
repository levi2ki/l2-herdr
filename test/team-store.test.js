import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadTeam, saveTeam, addMember, updateMember, removeMember, readBrief, writeBrief, saveBrief } from "../src/team-store.js";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "l2-herdr-"));

test("missing team.json loads as empty", () => {
  assert.deepEqual(loadTeam(tmp()), { members: [] });
});

test("addMember rejects empty name and duplicate name", () => {
  const team = { members: [{ id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: [], brief: "briefs/pm.md" }] };
  assert.throws(() => addMember(team, { id: "x", name: "  ", role: "qa", program: "claude", model: "", args: [], brief: "briefs/x.md" }));
  assert.throws(() => addMember(team, { id: "y", name: "pm", role: "qa", program: "claude", model: "", args: [], brief: "briefs/y.md" }));
});

test("save and load round-trip, missing brief throws", () => {
  const dir = tmp();
  const member = { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: ["--effort", "low"], brief: "briefs/pm.md" };
  saveTeam(dir, { members: [member] });
  assert.equal(fs.existsSync(path.join(dir, "team.json")), false);
  assert.equal(fs.existsSync(path.join(dir, ".l2-team", "team.json")), true);
  assert.equal(loadTeam(dir).members[0].id, "pm");
  assert.throws(() => readBrief(dir, member), /briefs\/pm\.md/);
  writeBrief(dir, member, "hello");
  assert.equal(readBrief(dir, member), "hello");
  assert.equal(fs.readFileSync(path.join(dir, ".l2-team", "briefs", "pm.md"), "utf8"), "hello");
});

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

test("updateMember renames without changing id and rejects a taken name", () => {
  const team = { members: [
    { id: "hulk", name: "Hulk", role: "developer", program: "claude", model: "haiku", args: [], brief: "briefs/hulk.md" },
    { id: "bob", name: "Bob", role: "techlead", program: "grok", model: "", args: [], brief: "briefs/bob.md" },
  ] };
  const next = updateMember(team, "hulk", { name: "Hulk Two", role: "developer", description: "smash" });
  assert.equal(next.members[0].id, "hulk");
  assert.equal(next.members[0].name, "Hulk Two");
  assert.equal(next.members[0].brief, "briefs/hulk.md");
  assert.equal(next.members[0].description, "smash");
  assert.throws(() => updateMember(team, "hulk", { name: "Bob" }));
});

test("removeMember drops the member and save writes schema", () => {
  const dir = tmp();
  const member = { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: [], brief: "briefs/pm.md" };
  saveTeam(dir, { members: [member] });
  writeBrief(dir, member, "brief");
  const team = loadTeam(dir);
  const next = removeMember(team, "pm");
  assert.equal(next.members.length, 0);
  saveTeam(dir, next);
  saveBrief(dir, member, "updated");
  assert.equal(readBrief(dir, member), "updated");
  const saved = JSON.parse(fs.readFileSync(path.join(dir, ".l2-team", "team.json"), "utf8"));
  assert.equal(saved.$schema, "./team.schema.json");
  const schema = JSON.parse(fs.readFileSync(path.join(dir, ".l2-team", "team.schema.json"), "utf8"));
  assert.equal(schema.properties.members.items.properties.role.enum.includes("developer"), true);
  assert.equal(schema.properties.members.items.required.includes("description"), false);
  assert.equal(schema.properties.members.items.additionalProperties, false);
  assert.equal(schema.additionalProperties, undefined);
});

test("old team.json and briefs move into .l2-team", () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "team.json"), JSON.stringify({ members: [{ id: "hulk", name: "Hulk", role: "developer", program: "claude", model: "", args: [], brief: "briefs/hulk.md" }] }));
  fs.mkdirSync(path.join(dir, "briefs"));
  fs.writeFileSync(path.join(dir, "briefs", "hulk.md"), "smash");
  const team = loadTeam(dir);
  assert.equal(team.members[0].name, "Hulk");
  assert.equal(fs.existsSync(path.join(dir, "team.json")), false);
  assert.equal(fs.existsSync(path.join(dir, "briefs")), false);
  assert.equal(readBrief(dir, team.members[0]), "smash");
});
