import { briefFile, readBrief } from "./team-store.js";

export function kickoff(briefPath) {
  return `Прочитай ${briefPath} и следуй ему. Если сессия длинная, перечитай этот файл.`;
}

function codexArgs(args) {
  const next = [];
  for (let i = 0; i < args.length; i++) {
    const arg = String(args[i] ?? "");
    if (arg === "--effort" && args[i + 1] != null) {
      next.push("-c", `model_reasoning_effort=${args[i + 1]}`);
      i += 1;
      continue;
    }
    if (arg.startsWith("--effort=")) {
      next.push("-c", `model_reasoning_effort=${arg.slice("--effort=".length)}`);
      continue;
    }
    next.push(arg);
  }
  return next;
}

export function launchArgv({ member, briefPath, platform }) {
  void platform;
  const program = String(member?.program ?? "").trim();
  const model = String(member?.model ?? "").trim();
  const args = program === "codex" ? codexArgs(member.args ?? []) : (member.args ?? []);
  return [
    program,
    ...(program === "codex" ? ["--no-daemon"] : []),
    ...(model ? ["--model", model] : []),
    ...args,
    kickoff(briefPath),
  ];
}

export async function assertBrief(dir, member) {
  await readBrief(dir, member);
  return briefFile(dir, member);
}
