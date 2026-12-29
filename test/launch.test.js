import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertBrief, kickoff, launchArgv } from "../src/launch.js";

const pm = { id: "pm", name: "PM", role: "pm", program: "claude", model: "haiku", args: ["--effort", "low"], brief: "briefs/pm.md" };
const dev = { id: "developer", name: "Developer", role: "developer", program: "claude", model: "", args: ["--agent", "l2-workflow:implementer"], brief: "briefs/developer.md" };
const leadMember = { id: "techlead", name: "Tech lead", role: "techlead", program: "grok", model: "grok-4.7-high", args: ["--effort", "high"], brief: "briefs/techlead.md" };
const codex = { id: "bubble-gulp", name: "Bubble Gulp", role: "developer", program: "codex", model: "gpt-6-luna", args: ["--effort=low"], brief: "briefs/bubble-gulp.md" };

test("kickoff names the brief path and asks to re-read it", () => {
  const text = kickoff("/proj/briefs/pm.md");
  assert.match(text, /\/proj\/briefs\/pm\.md/);
  assert.match(text, /re-read/i);
});

test("launchArgv on macOS starts through login zsh so shell functions load", () => {
  const argv = launchArgv({ member: pm, briefPath: "/proj/briefs/pm.md", platform: "darwin" });
  assert.deepEqual(argv.slice(0, 2), ["zsh", "-lic"]);
  assert.match(argv[2], /'claude'/);
  assert.match(argv[2], /'--model'/);
  assert.match(argv[2], /'haiku'/);
  assert.match(argv[2], /'--effort'/);
  assert.match(argv[2], /'low'/);
  assert.match(argv[2], /re-read/);
  const lead = launchArgv({ member: leadMember, briefPath: "/proj/briefs/techlead.md", platform: "darwin" });
  assert.equal(lead[0], "zsh");
  assert.match(lead[2], /'grok'/);
  assert.match(lead[2], /'grok-4.7-high'/);
});

test("launchArgv on Windows stays a direct program argv", () => {
  assert.deepEqual(launchArgv({ member: dev, briefPath: "/proj/briefs/developer.md", platform: "win32" })[0], "claude");
  assert.equal(launchArgv({ member: dev, briefPath: "/proj/briefs/developer.md", platform: "win32" }).includes("zsh"), false);
});

test("launchArgv starts Codex without Claude effort flags", () => {
  const argv = launchArgv({ member: codex, briefPath: "/proj/.l2-team/briefs/bubble-gulp.md", platform: "darwin" });
  assert.deepEqual(argv.slice(0, 2), ["zsh", "-lic"]);
  assert.match(argv[2], /'codex'/);
  assert.match(argv[2], /'--no-daemon'/);
  assert.match(argv[2], /'model_reasoning_effort=low'/);
  assert.equal(argv[2].includes("--effort"), false);
});

test("assertBrief throws when the brief file is missing", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "l2-herdr-"));
  assert.throws(() => assertBrief(dir, pm), /briefs\/pm\.md/);
});

test("assertBrief resolves the brief inside .l2-team", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "l2-herdr-"));
  fs.mkdirSync(path.join(dir, ".l2-team", "briefs"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".l2-team", "briefs", "pm.md"), "pm");
  assert.equal(assertBrief(dir, pm), path.join(dir, ".l2-team", "briefs", "pm.md"));
});
