import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState, Textarea, TextareaState } from "gpui-base";
import { agents, checking, exec, focused, hc, nextCommand, panes, run, spaces, terminals, theme, watchFolder, window } from "herdr";
import { addMember, ensureSchema, loadTeam, readBrief, removeBrief, removeMember, saveBrief, saveTeam, updateMember, writeBrief } from "./team-store.js";
import { assertBrief, launchArgv } from "./launch.js";

const GROUPS = [
  { id: "pm", title: "PM" },
  { id: "orchestrator", title: "Orchestrator" },
  { id: "techlead", title: "Tech lead" },
  { id: "qa", title: "QA" },
  { id: "reviewer", title: "Reviewer" },
  { id: "developer", title: "Developers", pick: "Developer" },
  { id: "devops", title: "Dev ops" },
];

const platformOf = () => {
  const p = window()?.platform;
  if (p === "windows") return "win32";
  if (p === "macos") return "darwin";
  return p ?? "darwin";
};

const slug = (name) => String(name).trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "member";

const localId = (id) => {
  const slash = String(id).indexOf("/");
  return slash === -1 ? String(id) : String(id).slice(slash + 1);
};

const newTabId = () => {
  let hex = "";
  for (let i = 0; i < 32; i++) hex += "0123456789abcdef"[Math.floor(Math.random() * 16)];
  return `tb${hex}`;
};

function statusMark(t, status) {
  if (status === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900);
  if (status === "blocked") {
    return div().flex_none().px(6).h(18).rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked)
      .flex().items_center().child("Needs you");
  }
  if (status === "idle") return div().size(7).mx(3).flex_none().rounded(4).border(1.5).border_color(t.idle ?? t.dim);
  if (status === "done") return div().size(7).mx(3).flex_none().rounded(4).bg(t.done);
  return div().size(7).mx(3).flex_none().rounded(4).border(1.5).border_color(t.dim);
}

const tabShown = (tabId) => spaces().some((space) => (space.tabs ?? []).some((tab) => localId(tab.id) === tabId));

function spaceCwd(space) {
  if (!space) return "";
  const here = focused();
  if (here?.space === space.id && here.cwd) return here.cwd;
  const tabs = new Set((space.tabs ?? []).map((tab) => tab.id));
  const pane = panes().find((item) => item.terminal && item.cwd && tabs.has(item.tab));
  return pane?.cwd || space.folder || "";
}

function programIcon(program, t) {
  const key = String(program ?? "").trim();
  if (!key) return null;
  if (key === "grok") return svg("icons/grok.svg").size(16).flex_none().text_color(t.foreground);
  if (key === "claude") return image("icons/claude.svg").size(16).flex_none();
  if (key === "codex") return image("icons/codex.svg").size(16).flex_none();
  return image(`icons/${key}.svg`).size(16).flex_none();
}

function liveMap(space) {
  const live = new Map();
  if (!space) return live;
  const spaceId = localId(space.id);
  const byAddress = new Map(agents().map((item) => [item.address, item]));
  for (const terminal of terminals()) {
    const labels = terminal.labels ?? {};
    const running = terminal.state == null || terminal.state === "live" || terminal.state === "running";
    const memberId = labels["herdr.member"];
    if (!running || !memberId || labels["herdr.space"] !== spaceId || live.has(memberId)) continue;
    const agent = byAddress.get(terminal.address) ?? null;
    live.set(memberId, {
      terminal: terminal.address,
      tab: agent?.tab ?? null,
      status: agent?.status ?? terminal.status ?? "idle",
      focused: Boolean(agent?.focused),
    });
  }
  return live;
}

function liveOf(memberId, space) {
  return liveMap(space).get(memberId) ?? null;
}

async function waitUntil(ready) {
  for (let i = 0; i < 25 && !ready(); i++) await exec("sleep", ["0.2"]);
  return ready();
}

export default class Team extends View {
  init(_props, cx) {
    this.error = "";
    this.creating = false;
    this.editing = null;
    this.confirmDelete = false;
    this.form = null;
    this.role = "developer";
    this.roleOpen = false;
    this.team = { members: [] };
    this.starting = new Set();
    this.loadedDir = "";
    this.watched = "";
    this.watch = null;
    if (!checking()) {
      this.reload(cx);
      this.watchTeam(cx);
      this.listenCommands(cx);
    }
  }

  space() {
    return spaces().find((item) => item.active) ?? null;
  }

  folder() {
    return spaceCwd(this.space());
  }

  reload(cx) {
    const dir = this.folder();
    if (!dir) return;
    this.loadedDir = dir;
    cx.spawn(async (cx) => {
      try {
        const team = await loadTeam(dir);
        if (team.raw != null) await ensureSchema(dir, team);
        this.team = team;
        this.error = "";
      } catch (error) {
        this.error = error?.message || String(error);
        this.team = { members: [] };
      }
      cx.notify();
    });
  }

  listenCommands(cx) {
    cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        if (command === "refresh" || command === "l2-team.refresh") this.reload(cx);
      }
    });
  }

  watchTeam(cx) {
    const dir = this.folder();
    if (!dir) return;
    // Any change under .l2-team reloads the panel, including a touch of .refresh.
    const root = `${dir}/.l2-team`;
    if (this.watched === root) return;
    this.watch?.cancel();
    this.watched = root;
    cx.spawn(async (cx) => {
      try {
        for (;;) {
          if (this.watched !== root) return;
          this.watch = watchFolder(root);
          this.reload(cx);
          await this.watch;
          if (this.watched !== root) return;
          this.reload(cx);
        }
      } catch {
        if (this.watched === root) this.watched = "";
      }
    });
  }

  openCreate(cx) {
    this.creating = true;
    this.editing = null;
    this.confirmDelete = false;
    this.error = "";
    this.role = "developer";
    this.roleOpen = false;
    this.form = {
      name: InputState.new({ placeholder: "Name", value: "" }),
      program: InputState.new({ placeholder: "claude or grok", value: "claude" }),
      model: InputState.new({ placeholder: "Model", value: "" }),
      args: InputState.new({ placeholder: "--effort low", value: "" }),
      description: InputState.new({ placeholder: "What they do, and which work to give them", value: "" }),
      brief: TextareaState.new({ placeholder: "Brief", value: "", rows: 8 }),
    };
    cx.notify();
  }

  openEdit(member, cx) {
    const dir = this.folder();
    if (!dir) return;
    if (liveOf(member.id, this.space())) {
      this.error = "Stop the member before editing.";
      cx.notify();
      return;
    }
    cx.spawn(async (cx) => {
      try {
        const team = await loadTeam(dir);
        const fresh = team.members.find((item) => item.id === member.id);
        if (!fresh) throw new Error(`${member.name} is no longer on the team.`);
        let brief = "";
        try { brief = await readBrief(dir, fresh); } catch { brief = ""; }
        this.creating = true;
        this.editing = fresh.id;
        this.confirmDelete = false;
        this.error = "";
        this.role = fresh.role;
        this.roleOpen = false;
        this.form = {
          name: InputState.new({ placeholder: "Name", value: fresh.name ?? "" }),
          program: InputState.new({ placeholder: "claude or grok", value: fresh.program ?? "claude" }),
          model: InputState.new({ placeholder: "Model", value: fresh.model ?? "" }),
          args: InputState.new({ placeholder: "--effort low", value: (fresh.args ?? []).join(" ") }),
          description: InputState.new({ placeholder: "What they do, and which work to give them", value: fresh.description ?? "" }),
          brief: TextareaState.new({ placeholder: "Brief", value: brief, rows: 8 }),
        };
      } catch (error) {
        this.error = error?.message || String(error);
      }
      cx.notify();
    });
  }

  saveMember(cx) {
    const space = this.space();
    const dir = this.folder();
    if (!dir) {
      this.error = "Open a space with a project folder.";
      cx.notify();
      return;
    }
    if (space?.machine) {
      this.error = "Spaces on another machine are not supported yet.";
      cx.notify();
      return;
    }
    cx.spawn(async (cx) => {
      try {
        const name = this.form.name.value().trim();
        const role = this.role;
        const brief = this.form.brief.value();
        if (!this.editing && !brief.trim()) throw new Error("Brief is required.");
        const team = await loadTeam(dir);
        const args = this.form.args.value().trim() ? this.form.args.value().trim().split(/\s+/) : [];
        const description = this.form.description.value().trim();
        const fields = {
          name,
          role,
          program: this.form.program.value().trim() || "claude",
          model: this.form.model.value().trim(),
          args,
          description,
        };
        let next;
        if (this.editing) {
          const current = team.members.find((item) => item.id === this.editing);
          if (!current) throw new Error("Member is no longer on the team.");
          next = updateMember(team, this.editing, fields);
          await saveBrief(dir, current, brief);
        } else {
          const idBase = slug(name);
          let id = idBase;
          for (let n = 2; team.members.some((m) => m.id === id); n++) id = `${idBase}-${n}`;
          const member = { id, ...fields, brief: `briefs/${id}.md` };
          if (!description) delete member.description;
          next = addMember(team, member);
          await exec("mkdir", ["-p", `${dir}/.l2-team/briefs`]);
          await writeBrief(dir, member, brief);
        }
        await saveTeam(dir, next, team.raw);
        this.team = next;
        this.closeForm();
        this.reload(cx);
        this.watchTeam(cx);
      } catch (error) {
        this.error = error?.message || String(error);
      }
      cx.notify();
    });
  }

  deleteMember(cx) {
    const dir = this.folder();
    const space = this.space();
    if (!dir || !this.editing) return;
    if (!this.confirmDelete) {
      this.confirmDelete = true;
      cx.notify();
      return;
    }
    cx.spawn(async (cx) => {
      try {
        const team = await loadTeam(dir);
        const current = team.members.find((item) => item.id === this.editing);
        if (!current) throw new Error("Member is no longer on the team.");
        if (liveOf(current.id, space)) throw new Error("Stop the member first.");
        const next = removeMember(team, current.id);
        await saveTeam(dir, next, team.raw);
        await removeBrief(dir, current);
        this.team = next;
        this.closeForm();
        this.reload(cx);
      } catch (error) {
        this.error = error?.message || String(error);
      }
      cx.notify();
    });
  }

  stop(member, cx) {
    const space = this.space();
    const live = liveOf(member.id, space);
    if (!live) return;
    cx.spawn(async (cx) => {
      try {
        const result = await hc(["kill", live.terminal]);
        if (result.code !== 0) throw new Error((result.stderr || result.stdout || "Could not stop the member").trim());
      } catch (error) {
        this.error = error?.message || String(error);
      }
      cx.notify();
    });
  }

  play(member, cx) {
    const space = this.space();
    const dir = this.folder();
    if (!dir || !space) {
      this.error = "Open a space with a project folder.";
      cx.notify();
      return;
    }
    if (space.machine) {
      this.error = "Spaces on another machine are not supported yet.";
      cx.notify();
      return;
    }
    const live = liveOf(member.id, space);
    if (live) {
      run("agent.focus", { terminal: live.terminal });
      return;
    }
    if (this.starting.has(member.id)) return;
    this.starting.add(member.id);
    this.error = "";
    cx.notify();
    cx.spawn(async (cx) => {
      try {
        const team = await loadTeam(dir);
        this.team = team;
        const fresh = team.members.find((item) => item.id === member.id);
        if (!fresh) throw new Error(`${member.name} is no longer on the team.`);
        const briefPath = await assertBrief(dir, fresh);
        const argv = launchArgv({ member: fresh, briefPath, platform: platformOf() });
        const spaceId = localId(space.id);
        const tabId = newTabId();
        const result = await hc([
          "run", "--bg", "--no-parent", "--json", "--keep",
          "--cwd", dir,
          "--label", `herdr.space=${spaceId}`,
          "--label", `herdr.tab=${tabId}`,
          "--label", `herdr.role=${fresh.role}`,
          "--label", `herdr.member=${fresh.id}`,
          "--",
          ...argv,
        ]);
        if (result.code !== 0) {
          this.error = (result.stderr || result.stdout || "").trim() || `Could not start ${fresh.name}`;
          return;
        }
        if (await waitUntil(() => tabShown(tabId))) run("tab.rename", { id: tabId, name: fresh.name });
        await waitUntil(() => liveOf(fresh.id, space));
      } catch (error) {
        this.error = error?.message || String(error);
      } finally {
        this.starting.delete(member.id);
        cx.notify();
      }
    });
  }

  closeForm() {
    this.creating = false;
    this.editing = null;
    this.confirmDelete = false;
    this.form = null;
    this.error = "";
  }

  field(state) {
    const t = theme();
    return div().h(28).px(8).rounded(6).border_1().border_color(t.border).child(Input.new(state));
  }

  briefField(state) {
    const t = theme();
    return div().id("brief-field").h(160).px(8).py(6).rounded(6).border_1().border_color(t.border)
      .child(Textarea.new(state).size_full());
  }

  labeled(title, control) {
    const t = theme();
    return v_flex().gap(4)
      .child(div().text_size(11.5).text_color(t.muted).child(title))
      .child(control);
  }

  rolePicker() {
    const t = theme();
    const current = GROUPS.find((group) => group.id === this.role) ?? GROUPS[0];
    const label = current.pick ?? current.title;
    return v_flex().gap(4)
      .child(h_flex().id("role-trigger").h(28).px(8).items_center().rounded(6).border_1()
        .border_color(this.roleOpen ? t.accent : t.border).bg(t.background).cursor_pointer()
        .on_click((_e, cx) => { this.roleOpen = !this.roleOpen; cx.notify(); })
        .child(div().flex_1().text_size(12.5).text_color(t.foreground).child(label))
        .child(div().text_size(11).text_color(t.dim).child(this.roleOpen ? "▴" : "▾")))
      .when(this.roleOpen, (el) => el.child(v_flex().p(4).gap(2).rounded(6).border_1().border_color(t.border).bg(t.popover)
        .children(GROUPS.map((group) => {
          const on = group.id === this.role;
          return h_flex().id(`role-${group.id}`).h(28).px(8).items_center().rounded(6).cursor_pointer()
            .when(on, (row) => row.bg(t.selected))
            .when(!on, (row) => row.hover((style) => style.bg(t.hover)))
            .on_click((_e, cx) => { this.role = group.id; this.roleOpen = false; cx.notify(); })
            .child(div().text_size(12.5).text_color(t.foreground).child(group.pick ?? group.title));
        }))));
  }

  render(cx) {
    const t = theme();
    const space = this.space();
    const dir = this.folder();
    if (dir && this.loadedDir !== dir && !checking()) {
      this.reload(cx);
      this.watchTeam(cx);
    }
    if (!space || !dir) {
      return v_flex().id("team-root").size_full().bg(t.background).text_color(t.foreground).p(12)
        .child(div().text_size(12).text_color(t.dim).child("Open a space with a project folder."));
    }
    if (space.machine) {
      return v_flex().id("team-root").size_full().bg(t.background).text_color(t.foreground).p(12)
        .child(div().text_size(12).text_color(t.dim).child("Spaces on another machine are not supported yet."));
    }
    if (this.creating && this.form) {
      return v_flex().id("team-create").size_full().bg(t.background).text_color(t.foreground).p(12).gap(8).overflow_y_scrollbar()
        .child(div().font_medium().text_size(12.5).child(this.editing ? "Member" : "New member"))
        .child(this.labeled("Name", this.field(this.form.name)))
        .child(this.labeled("Role", this.rolePicker()))
        .child(this.labeled("Program", this.field(this.form.program)))
        .child(this.labeled("Model", this.field(this.form.model)))
        .child(this.labeled("Arguments", this.field(this.form.args)))
        .child(this.labeled("Description", this.field(this.form.description)))
        .child(this.labeled("Brief", this.briefField(this.form.brief)))
        .when(Boolean(this.error), (el) => el.child(div().text_size(11).text_color(t.blocked).child(this.error)))
        .child(h_flex().gap(8)
          .child(div().px(8).py(4).rounded(6).bg(t.hover).cursor_pointer().on_click((_e, cx) => this.saveMember(cx)).child("Save"))
          .child(div().px(8).py(4).rounded(6).cursor_pointer().on_click((_e, cx) => { this.closeForm(); cx.notify(); }).child("Cancel"))
          .when(Boolean(this.editing), (row) => row.child(div().px(8).py(4).rounded(6).cursor_pointer().text_color(t.blocked)
            .on_click((_e, cx) => this.deleteMember(cx))
            .child(this.confirmDelete ? "Delete?" : "Delete"))));
    }
    const team = this.team ?? { members: [] };
    const liveMembers = liveMap(space);
    return v_flex().id("team-root").size_full().bg(t.background).text_color(t.foreground)
      .child(h_flex().h(32).flex_none().px(14).gap(8).items_center()
        .child(div().font_medium().text_size(12.5).child("l2-team"))
        .child(div().flex_1())
        .child(div().id("team-add").px(6).text_size(14).text_color(t.dim).cursor_pointer()
          .hover((style) => style.text_color(t.foreground))
          .on_click((_e, cx) => this.openCreate(cx))
          .child("+")))
      .when(Boolean(this.error), (el) => el.child(div().px(14).pb(4).text_size(11).text_color(t.blocked).child(this.error)))
      .child(v_flex().flex_1().min_h(0).px(8).overflow_y_scrollbar()
        .children(GROUPS.filter((group) => team.members.some((m) => m.role === group.id)).map((group) => {
          const members = team.members.filter((m) => m.role === group.id);
          return v_flex().id(`team-${group.id}`)
            .child(h_flex().mt(4).h(26).px(8).items_center()
              .child(div().text_size(11.5).text_color(t.muted).child(group.title)))
            .children(members.map((member) => {
              const live = liveMembers.get(member.id);
              const starting = this.starting.has(member.id);
              const pic = programIcon(member.program, t);
              const about = String(member.description ?? "").replace(/\s+/g, " ").trim();
              const mark = live
                ? h_flex().gap(6).items_center().flex_none()
                  .child(statusMark(t, live.status))
                  .child(div().id(`stop-${member.id}`).w(16).h(16).flex_none().flex().items_center().justify_center().text_size(12).text_color(t.muted).cursor_pointer()
                    .hover((style) => style.text_color(t.foreground))
                    .on_click((_e, cx) => { cx.stop_propagation(); this.stop(member, cx); })
                    .child("❚❚"))
                : starting
                  ? statusMark(t, "working")
                  : h_flex().gap(6).items_center().flex_none()
                    .child(div().id(`edit-${member.id}`).w(16).h(16).flex_none().flex().items_center().justify_center().cursor_pointer()
                      .on_click((_e, cx) => { cx.stop_propagation(); this.openEdit(member, cx); })
                      .child(svg("mods/workspace-chrome/square-pen.svg").size(12).text_color(t.muted)))
                    .child(div().id(`play-${member.id}`).w(16).flex_none().text_size(12).text_color(t.muted).cursor_pointer()
                      .hover((style) => style.text_color(t.foreground))
                      .on_click((_e, cx) => { cx.stop_propagation(); this.play(member, cx); })
                      .child("▶"));
              return h_flex().id(`member-${member.id}`).px(8).py(about ? 4 : 0).gap(9).items_start().rounded(8)
                .when(Boolean(live?.focused), (row) => row.bg(t.selected))
                .hover((style) => style.bg(t.hover))
                .when(Boolean(live), (row) => row.cursor_pointer().on_click(() => run("agent.focus", { terminal: live.terminal })))
                .when(Boolean(pic), (row) => row.child(div().h(30).flex_none().flex().items_center().child(pic)))
                .child(v_flex().flex_1().min_w(0)
                  .child(h_flex().h(30).items_center().gap(8)
                    .child(div().flex_1().min_w(0).truncate().text_size(13).child(member.name))
                    .child(mark))
                  .when(Boolean(about), (col) => col.child(div().truncate().text_size(11).text_color(t.muted).pb(2).child(about))));
            }));
        })));
  }
}
