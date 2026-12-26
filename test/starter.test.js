import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("starter team has the seven roles and matching brief files", () => {
  const team = JSON.parse(fs.readFileSync("starter/team.json", "utf8"));
  assert.deepEqual(team.members.map((m) => m.role), [
    "orchestrator", "pm", "techlead", "qa", "developer", "reviewer", "devops",
  ]);
  const byRole = Object.fromEntries(team.members.map((m) => [m.role, m]));
  assert.deepEqual(byRole.pm, { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: ["--effort", "low"], brief: "briefs/pm.md", description: "Пишет proposal, код не пишет." });
  assert.equal(byRole.orchestrator.description, "Раздаёт работу, код не пишет.");
  assert.equal(byRole.pm.description, "Пишет proposal, код не пишет.");
  assert.equal(byRole.techlead.description, "Сильная модель: design и tasks, без кода.");
  assert.equal(byRole.qa.description, "Пишет красные тесты.");
  assert.equal(byRole.developer.description, "Правит код по конкретной задаче.");
  assert.equal(byRole.reviewer.description, "Сильная модель для ревью.");
  assert.equal(byRole.devops.description, "Окружение, не продуктовый код.");
  assert.deepEqual(byRole.techlead.args, ["--effort", "high"]);
  assert.equal(byRole.techlead.program, "grok");
  assert.equal(byRole.techlead.model, "grok-4.7-high");
  assert.deepEqual(byRole.developer.args, ["--agent", "l2-workflow:implementer"]);
  assert.equal(byRole.developer.model, "");
  assert.deepEqual(byRole.qa.args, ["--agent", "l2-workflow:tdd-red"]);
  assert.equal(byRole.reviewer.model, "opus");
  assert.deepEqual(byRole.reviewer.args, ["--effort", "high"]);
  for (const m of team.members) {
    const text = fs.readFileSync(`starter/${m.brief}`, "utf8");
    assert.match(text, /перечитай этот файл/i);
  }
  assert.equal(team.members.some((m) => m.role === "teamlead"), false);
});
