import fs from "node:fs";
import path from "node:path";

export const TEAM_DIR = ".l2-team";

const teamRoot = (dir) => path.join(dir, TEAM_DIR);
const teamFile = (dir) => path.join(teamRoot(dir), "team.json");

function migrateLegacy(dir) {
  const next = teamFile(dir);
  if (fs.existsSync(next)) return;
  const oldTeam = path.join(dir, "team.json");
  if (!fs.existsSync(oldTeam)) return;
  fs.mkdirSync(path.join(teamRoot(dir), "briefs"), { recursive: true });
  fs.renameSync(oldTeam, next);
  const oldBriefs = path.join(dir, "briefs");
  if (!fs.existsSync(oldBriefs)) return;
  for (const name of fs.readdirSync(oldBriefs)) {
    const from = path.join(oldBriefs, name);
    if (!fs.statSync(from).isFile()) continue;
    fs.renameSync(from, path.join(teamRoot(dir), "briefs", name));
  }
  if (fs.readdirSync(oldBriefs).length === 0) fs.rmdirSync(oldBriefs);
}

export function loadTeam(dir) {
  migrateLegacy(dir);
  try {
    const team = JSON.parse(fs.readFileSync(teamFile(dir), "utf8"));
    return { members: Array.isArray(team?.members) ? team.members : [] };
  } catch (error) {
    if (error && error.code === "ENOENT") return { members: [] };
    throw error;
  }
}

export const TEAM_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  type: "object",
  required: ["members"],
  properties: {
    $schema: { type: "string" },
    members: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "name", "role", "program", "model", "args", "brief"],
        additionalProperties: false,
        properties: {
          id: { type: "string", minLength: 1 },
          name: { type: "string", minLength: 1 },
          role: { enum: ["pm", "orchestrator", "techlead", "qa", "reviewer", "developer", "devops"] },
          program: { type: "string" },
          model: { type: "string" },
          args: { type: "array", items: { type: "string" } },
          brief: { type: "string", minLength: 1 },
          description: { type: "string" },
        },
      },
    },
  },
};

export function saveTeam(dir, team) {
  fs.mkdirSync(teamRoot(dir), { recursive: true });
  const file = teamFile(dir);
  const tmp = path.join(teamRoot(dir), `.team.json.${process.pid}.tmp`);
  const body = { ...team, $schema: "./team.schema.json", members: team.members ?? [] };
  fs.writeFileSync(tmp, `${JSON.stringify(body, null, 2)}\n`);
  fs.renameSync(tmp, file);
  fs.writeFileSync(path.join(teamRoot(dir), "team.schema.json"), `${JSON.stringify(TEAM_SCHEMA, null, 2)}\n`);
}

export function briefFile(dir, member) {
  return path.join(teamRoot(dir), member.brief);
}

export function readBrief(dir, member) {
  const file = briefFile(dir, member);
  try {
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") throw new Error(`Missing brief: ${member.brief}`);
    throw error;
  }
}

export function writeBrief(dir, member, text) {
  saveBrief(dir, member, text);
}

export function saveBrief(dir, member, text) {
  const file = briefFile(dir, member);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

export function addMember(team, member) {
  const name = String(member?.name ?? "").trim();
  const role = String(member?.role ?? "").trim();
  if (!name) throw new Error("Member name is required.");
  if (!role) throw new Error("Member role is required.");
  const taken = (team.members ?? []).some((item) => String(item.name ?? "").trim().toLowerCase() === name.toLowerCase());
  if (taken) throw new Error(`A member named ${name} already exists.`);
  return { members: [...(team.members ?? []), { ...member, name, role }] };
}

export function updateMember(team, id, patch) {
  const current = (team.members ?? []).find((item) => item.id === id);
  if (!current) throw new Error("Member is no longer on the team.");
  const name = String(patch?.name ?? current.name ?? "").trim();
  const role = String(patch?.role ?? current.role ?? "").trim();
  if (!name) throw new Error("Member name is required.");
  if (!role) throw new Error("Member role is required.");
  const taken = (team.members ?? []).some((item) => item.id !== id && String(item.name ?? "").trim().toLowerCase() === name.toLowerCase());
  if (taken) throw new Error(`A member named ${name} already exists.`);
  const next = { ...current, ...patch, id, name, role, brief: current.brief };
  if (!String(next.description ?? "").trim()) delete next.description;
  return { ...team, members: team.members.map((item) => item.id === id ? next : item) };
}

export function removeMember(team, id) {
  return { ...team, members: (team.members ?? []).filter((item) => item.id !== id) };
}
