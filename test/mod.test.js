import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("team mod files exist and main.js uses store and launch", () => {
  const main = fs.readFileSync("mods/l2-team/main.js", "utf8");
  assert.match(main, /team-store/);
  assert.match(main, /launch/);
  assert.match(main, /\+/);
  const mod = JSON.parse(fs.readFileSync("mods/l2-team/mod.json", "utf8"));
  assert.equal(mod.title, "l2-team");
  assert.equal(mod.palette[0].args.name, "l2-team");
});
