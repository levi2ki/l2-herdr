import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("starter team has the seven roles and matching brief files", () => {
  const team = JSON.parse(fs.readFileSync("starter/.l2-team/team.json", "utf8"));
  assert.deepEqual(team.members.map((m) => m.role), [
    "orchestrator", "pm", "techlead", "qa", "developer", "reviewer", "devops",
  ]);
  const byRole = Object.fromEntries(team.members.map((m) => [m.role, m]));
  assert.deepEqual(byRole.pm, { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: ["--effort", "low"], brief: "briefs/pm.md", description: "Writes the proposal. Does not write code." });
  assert.equal(byRole.orchestrator.description, "Assigns work. Does not write code.");
  assert.equal(byRole.pm.description, "Writes the proposal. Does not write code.");
  assert.equal(byRole.techlead.description, "Strong model: design and tasks, no code.");
  assert.equal(byRole.qa.description, "Writes failing tests.");
  assert.equal(byRole.developer.description, "Changes code for a specific task.");
  assert.equal(byRole.reviewer.description, "Strong model for review.");
  assert.equal(byRole.devops.description, "Environment, not product code.");
  assert.deepEqual(byRole.techlead.args, ["--effort", "high"]);
  assert.equal(byRole.techlead.program, "grok");
  assert.equal(byRole.techlead.model, "grok-4.7-high");
  assert.deepEqual(byRole.developer.args, ["--effort", "medium"]);
  assert.equal(byRole.developer.model, "haiku");
  assert.deepEqual(byRole.qa.args, ["--effort", "high"]);
  assert.equal(byRole.qa.model, "sonnet");
  assert.equal(byRole.reviewer.model, "opus");
  assert.deepEqual(byRole.reviewer.args, ["--effort", "high"]);
  for (const m of team.members) {
    const text = fs.readFileSync(`starter/.l2-team/${m.brief}`, "utf8");
    assert.match(text, /re-read this file/i);
  }
  assert.equal(team.members.some((m) => m.role === "teamlead"), false);
});
