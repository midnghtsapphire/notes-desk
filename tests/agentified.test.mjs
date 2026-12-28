// Checks Notes Desk's notebook operations, actions, manifest and confirmation dialog.
// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { StubDocument } from "./stub_document.mjs";

const PAGE_HTML = await readFile(new URL("../index.html", import.meta.url), "utf8");
globalThis.document = StubDocument.fromHtml(PAGE_HTML, "http://[::1]:8080/");
const { App } = await import("../script.js");
const { registerActions } = await import("../site-actions.js");
const { registerActions: registerBridge } = await import("../bridge/bridge-actions.js");
const { AssistantMount } = await import("../site.js");

function registry() {
  const map = new Map();
  return { map, register: (d) => map.set(d.name, d) };
}

test("sample notebook loads with notes and tasks", () => {
  App.page.restoreSample();
  const s = App.page.getState();
  assert.equal(s.notes.length, 6);
  assert.equal(s.tasks.length, 4);
  assert.equal(s.openTasks, 3);
  assert.equal(s.completedTasks, 1);
});

test("search finds notes by every word and refuses an empty query", () => {
  const r = App.page.searchNotes("budget");
  assert.equal(r.ok, true);
  assert.deepEqual(r.notes.map((n) => n.id), ["n4"]);
  assert.equal(App.page.searchNotes("   ").ok, false);
  assert.equal(App.page.searchNotes("watering hose").notes[0].id, "n3");
});

test("adding a note validates and changes the version", () => {
  const before = App.page.getState().version;
  assert.equal(App.page.addNote({ title: "", body: "x" }).ok, false);
  assert.equal(App.page.getState().version, before);
  const r = App.page.addNote({ title: "Compost", body: "Turn the pile on Sunday.", tags: "Garden, garden" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.note.tags, ["garden"]);
  assert.equal(r.version, before + 1);
});

test("tasks link to notes, refuse unknown notes, and can be marked done", () => {
  assert.equal(App.page.addTask({ title: "Ask library", noteId: "n99" }).ok, false);
  const r = App.page.addTask({ title: "Ask library", noteId: "n5" });
  assert.equal(r.ok, true);
  assert.equal(r.task.noteTitle, "Seed swap ideas");
  const d = App.page.setTaskDone({ id: r.task.id, done: true });
  assert.equal(d.task.done, true);
  assert.equal(App.page.setTaskDone({ id: "t404", done: true }).ok, false);
});

test("clearing completed tasks needs the current version and removes only done tasks", () => {
  const v = App.page.getState().version;
  assert.equal(App.page.clearCompleted({ expectedVersion: v - 1 }).ok, false);
  const r = App.page.clearCompleted({ expectedVersion: v });
  assert.equal(r.ok, true);
  assert.ok(r.removed.every((t) => t.done));
  assert.equal(App.page.getState().completedTasks, 0);
  assert.equal(App.page.checkClearCompleted({ expectedVersion: App.page.getState().version }).ok, false);
});

test("actions register with the right effects", () => {
  const reg = registry();
  registerActions(reg);
  assert.deepEqual([...reg.map.keys()], ["get_notebook_state", "search_notes", "add_note", "add_task", "set_task_done", "clear_completed_tasks"]);
  assert.equal(reg.map.get("clear_completed_tasks").effect, "irreversible");
  assert.equal(reg.map.get("get_notebook_state").effect, "read");
});

test("the bridge shares only the public sample notebook", async () => {
  const reg = registry();
  registerBridge(reg);
  const shared = reg.map.get("get_notebook_state");
  assert.equal(shared.effect, "read");
  assert.deepEqual(shared.callerOrigins, ["*"]);
  const data = await shared.execute({});
  assert.equal(data.sampleNotes.length, 6);
  assert.equal(JSON.stringify(data).includes("Turn the pile"), false);
});

test("the dialog names the completed tasks and refuses when there are none", () => {
  App.page.restoreSample();
  const ok = AssistantMount.reviewDetails("clear_completed_tasks", { expectedVersion: App.page.getState().version });
  assert.match(ok["Completed tasks"], /Confirm the kickoff/);
  App.page.clearCompleted({ expectedVersion: App.page.getState().version });
  const refused = AssistantMount.reviewDetails("clear_completed_tasks", { expectedVersion: App.page.getState().version });
  assert.match(refused.refusal, /no completed tasks/);
  assert.equal(AssistantMount.DIALOGS.clear_completed_tasks.confirm, "Clear completed tasks");
});

test("manifest, network and page agree, with no template text left", async () => {
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = JSON.parse(await readFile(new URL("../notes_desk.network.json", import.meta.url), "utf8"));
  assert.equal(manifest.networks[0].name, "notes_desk");
  assert.equal(network.tools[0].name, "notes_desk_assistant");
  for (const name of manifest.actions.agentTools) {
    assert.ok(network.tools[0].tools.includes("website_" + name), name);
  }
  for (const file of ["../index.html", "../notes_desk.hocon", "../agent-manifest.json", "../site.js", "../bridge/bridge-actions.js"]) {
    const text = await readFile(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(text, /TODO|<Site name>|<network_name>|Little Oven|Pizza/, file);
  }
  assert.match(PAGE_HTML, /agent-manifest\.json/);
});
