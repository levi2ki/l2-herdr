import { exec, readTextFile, writeTextFile } from "herdr";

export const TEAM_DIR = ".l2-team";

const join = (dir, rel) => `${String(dir).replace(/[\\/]$/, "")}/${rel}`;
const teamRoot = (dir) => join(dir, TEAM_DIR);
const teamFile = (dir) => join(teamRoot(dir), "team.json");

async function migrateLegacy(dir) {
  if (await readTextFile(teamFile(dir)) != null) return;
  if (await readTextFile(join(dir, "team.json")) == null) return;
  await exec("mkdir", ["-p", join(teamRoot(dir), "briefs")]);
  await exec("mv", [join(dir, "team.json"), teamFile(dir)]);
  const moved = await exec("sh", ["-c", 'if [ -d "$1/briefs" ]; then mv "$1/briefs/"* "$1/.l2-team/briefs/" 2>/dev/null || true; rmdir "$1/briefs" 2>/dev/null || true; fi', "sh", dir]);
  if (moved.code !== 0) throw new Error((moved.stderr || "Could not move briefs into .l2-team").trim());
}

export async function loadTeam(dir) {
  await migrateLegacy(dir);
  const text = await readTextFile(teamFile(dir));
  if (text == null) return { members: [], raw: null };
  let team;
  try {
    team = JSON.parse(text);
  } catch {
    throw new Error(`Cannot read .l2-team/team.json in ${dir}`);
  }
  return { members: Array.isArray(team?.members) ? team.members : [], raw: text, extra: team };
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

export async function ensureSchema(dir, team) {
  const schemaPath = join(teamRoot(dir), "team.schema.json");
  const schemaText = `${JSON.stringify(TEAM_SCHEMA, null, 2)}\n`;
  const currentSchema = await readTextFile(schemaPath);
  if (currentSchema !== schemaText) await writeTextFile(schemaPath, schemaText, currentSchema);
}

export async function saveTeam(dir, team, expected) {
  const body = { ...(team.extra ?? {}), $schema: "./team.schema.json", members: team.members };
  delete body.raw;
  delete body.extra;
  await exec("mkdir", ["-p", teamRoot(dir)]);
  await writeTextFile(teamFile(dir), `${JSON.stringify(body, null, 2)}\n`, expected ?? null);
  await ensureSchema(dir, team);
}

export function briefFile(dir, member) {
  return join(teamRoot(dir), member.brief);
}

export async function readBrief(dir, member) {
  const text = await readTextFile(briefFile(dir, member));
  if (text == null) throw new Error(`Missing brief: ${member.brief}`);
  return text;
}

export async function writeBrief(dir, member, text) {
  const file = briefFile(dir, member);
  const current = await readTextFile(file);
  if (current != null) throw new Error(`Brief already exists: ${member.brief}`);
  await saveBrief(dir, member, text);
}

export async function saveBrief(dir, member, text) {
  await exec("mkdir", ["-p", join(teamRoot(dir), "briefs")]);
  const file = briefFile(dir, member);
  const current = await readTextFile(file);
  await writeTextFile(file, text, current);
}

export async function removeBrief(dir, member) {
  const file = briefFile(dir, member);
  if (await readTextFile(file) == null) return;
  const gone = await exec("rm", [file]);
  if (gone.code !== 0) throw new Error((gone.stderr || `Could not delete ${member.brief}`).trim());
}

const ROLE_ALIASES = {
  pm: "pm",
  orchestrator: "orchestrator",
  "tech lead": "techlead",
  techlead: "techlead",
  qa: "qa",
  reviewer: "reviewer",
  developer: "developer",
  developers: "developer",
  "dev ops": "devops",
  devops: "devops",
};

export function normalizeRole(role) {
  return ROLE_ALIASES[String(role ?? "").trim().toLowerCase()] ?? "";
}

export function addMember(team, member) {
  const name = String(member?.name ?? "").trim();
  const role = normalizeRole(member?.role);
  if (!name) throw new Error("Member name is required.");
  if (!role) throw new Error("Role must be pm, orchestrator, techlead, qa, reviewer, developer, or devops.");
  const taken = (team.members ?? []).some((item) => String(item.name ?? "").trim().toLowerCase() === name.toLowerCase());
  if (taken) throw new Error(`A member named ${name} already exists.`);
  return { ...team, members: [...(team.members ?? []), { ...member, name, role }] };
}

export function updateMember(team, id, patch) {
  const current = (team.members ?? []).find((item) => item.id === id);
  if (!current) throw new Error("Member is no longer on the team.");
  const name = String(patch?.name ?? current.name ?? "").trim();
  const role = normalizeRole(patch?.role ?? current.role);
  if (!name) throw new Error("Member name is required.");
  if (!role) throw new Error("Role must be pm, orchestrator, techlead, qa, reviewer, developer, or devops.");
  const taken = (team.members ?? []).some((item) => item.id !== id && String(item.name ?? "").trim().toLowerCase() === name.toLowerCase());
  if (taken) throw new Error(`A member named ${name} already exists.`);
  const next = { ...current, ...patch, id, name, role, brief: current.brief };
  if (!String(next.description ?? "").trim()) delete next.description;
  return { ...team, members: team.members.map((item) => item.id === id ? next : item) };
}

export function removeMember(team, id) {
  return { ...team, members: (team.members ?? []).filter((item) => item.id !== id) };
}
