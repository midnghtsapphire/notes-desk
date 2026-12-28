// Notes Desk page logic. The page's buttons and forms, and the assistant's actions in
// site-actions.js, call the same operations on App.page, so both follow one set of rules.
//
// Notes and tasks are kept in this browser's storage only. Nothing is sent to a server.

const STORAGE_KEY = "notes-desk-notebook-v1";

/**
 * The notebook: sample data, the saved state, and one method per operation.
 */
export class App {
  /**
   * The sample notebook, made up for this demo. It is also what other agentic websites
   * can read through the action bridge; a visitor's own notes are never shared.
   */
  static SAMPLE_NOTES = [
    {
      id: "n1",
      title: "Community garden kickoff",
      body: "Kickoff meeting on Saturday, January 9, 2027, at 10:00 AM at the Maple Street community plot. Bring gloves and a water bottle. Rosa will bring the sign-up sheet for plot shares.",
      tags: ["meeting", "garden"],
    },
    {
      id: "n2",
      title: "Seed list",
      body: "Tomatoes (Sungold and Roma), basil, kale, carrots and snap peas. Basil and tomatoes need full sun. Carrots and kale can take partial shade. Order seeds before December 31 to get the early price.",
      tags: ["plants", "garden"],
    },
    {
      id: "n3",
      title: "Watering rota",
      body: "Maya waters on Monday and Thursday mornings. Jon waters on Tuesday and Friday evenings. Weekends are covered by whoever is at the kickoff. The hose is kept in the shed by the gate.",
      tags: ["rota", "garden"],
    },
    {
      id: "n4",
      title: "Garden budget",
      body: "Soil and compost: $40. Seeds: $25. Hose and watering can: $18. Total planned: $83. Paid so far: $25 for seeds. Still to pay: $58.",
      tags: ["budget"],
    },
    {
      id: "n5",
      title: "Seed swap ideas",
      body: "Hold a seed swap at the library on Sunday, February 7, 2027, from 1:00 PM to 3:00 PM. Ask the library about the meeting room by January 15. Bring labeled envelopes.",
      tags: ["meeting", "ideas"],
    },
    {
      id: "n6",
      title: "Study plan: web agents",
      body: "This week: read about agent networks described in JSON, try the browser runtime, and write down three questions about how agents on different sites can trust each other.",
      tags: ["study"],
    },
  ];

  static SAMPLE_TASKS = [
    { id: "t1", title: "Order seeds before December 31", done: false, noteId: "n2" },
    { id: "t2", title: "Print the watering rota", done: false, noteId: "n3" },
    { id: "t3", title: "Buy soil and compost", done: false, noteId: "n4" },
    { id: "t4", title: "Confirm the kickoff time with Rosa", done: true, noteId: "n1" },
  ];

  static LIMITS = {
    title: 80,
    body: 2000,
    tag: 30,
    tags: 6,
    task: 120,
    query: 100,
    notes: 200,
    tasks: 300,
  };

  /** The one page object shared by the page, site.js and site-actions.js. */
  static page = null;

  constructor() {
    this.state = App.load();
    this.query = "";
  }

  // ---------- storage ----------

  static freshState() {
    return {
      version: 1,
      notes: App.SAMPLE_NOTES.map((n) => ({ ...n, tags: [...n.tags] })),
      tasks: App.SAMPLE_TASKS.map((t) => ({ ...t })),
      nextNote: App.SAMPLE_NOTES.length + 1,
      nextTask: App.SAMPLE_TASKS.length + 1,
    };
  }

  static storage() {
    try {
      return typeof localStorage === "undefined" ? null : localStorage;
    } catch (error) {
      return null;
    }
  }

  static load() {
    const store = App.storage();
    if (store) {
      try {
        const saved = JSON.parse(store.getItem(STORAGE_KEY) || "null");
        if (saved && Array.isArray(saved.notes) && Array.isArray(saved.tasks)) {
          return saved;
        }
      } catch (error) {
        // A damaged copy is replaced by the sample notebook below.
      }
    }
    return App.freshState();
  }

  save() {
    const store = App.storage();
    if (!store) {
      return;
    }
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (error) {
      // Storage can be full or blocked; the page still works for this visit.
    }
  }

  // ---------- helpers ----------

  static refusal(reason, field) {
    return { ok: false, reason, field };
  }

  static plain(text) {
    return String(text ?? "").replace(/\s+/g, " ").trim();
  }

  static cleanBody(text) {
    return String(text ?? "").replace(/\r\n?/g, "\n").trim();
  }

  static parseTags(tags) {
    const list = Array.isArray(tags) ? tags : String(tags ?? "").split(",");
    const out = [];
    for (const raw of list) {
      const tag = App.plain(raw).toLowerCase();
      if (tag && !out.includes(tag)) {
        out.push(tag);
      }
    }
    return out;
  }

  noteById(id) {
    return this.state.notes.find((n) => n.id === id) || null;
  }

  taskById(id) {
    return this.state.tasks.find((t) => t.id === id) || null;
  }

  matches(note, query) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hay = (note.title + " " + note.body + " " + note.tags.join(" ")).toLowerCase();
    return words.every((w) => hay.includes(w));
  }

  taskView(task) {
    const note = task.noteId ? this.noteById(task.noteId) : null;
    return { id: task.id, title: task.title, done: task.done, noteId: task.noteId || null, noteTitle: note ? note.title : null };
  }

  // ---------- reads ----------

  getState() {
    const tasks = this.state.tasks.map((t) => this.taskView(t));
    return {
      ok: true,
      version: this.state.version,
      notes: this.state.notes.map((n) => ({ ...n, tags: [...n.tags] })),
      tasks,
      openTasks: tasks.filter((t) => !t.done).length,
      completedTasks: tasks.filter((t) => t.done).length,
      search: this.query,
      limits: { ...App.LIMITS },
      storage: "Notes and tasks are saved only in this browser on this device.",
    };
  }

  searchNotes(query) {
    const q = App.plain(query);
    if (!q) {
      return App.refusal("Type a word to search for.", "query");
    }
    if (q.length > App.LIMITS.query) {
      return App.refusal(`A search can be at most ${App.LIMITS.query} characters.`, "query");
    }
    const found = this.state.notes.filter((n) => this.matches(n, q));
    return { ok: true, query: q, count: found.length, notes: found.map((n) => ({ ...n, tags: [...n.tags] })) };
  }

  // ---------- writes ----------

  addNote(input) {
    const title = App.plain(input?.title);
    const body = App.cleanBody(input?.body);
    const tags = App.parseTags(input?.tags);
    if (!title) {
      return App.refusal("A note needs a title.", "title");
    }
    if (title.length > App.LIMITS.title) {
      return App.refusal(`A title can be at most ${App.LIMITS.title} characters.`, "title");
    }
    if (!body) {
      return App.refusal("A note needs some text.", "body");
    }
    if (body.length > App.LIMITS.body) {
      return App.refusal(`A note can be at most ${App.LIMITS.body} characters.`, "body");
    }
    if (tags.length > App.LIMITS.tags) {
      return App.refusal(`A note can have at most ${App.LIMITS.tags} tags.`, "tags");
    }
    if (tags.some((t) => t.length > App.LIMITS.tag)) {
      return App.refusal(`A tag can be at most ${App.LIMITS.tag} characters.`, "tags");
    }
    if (this.state.notes.length >= App.LIMITS.notes) {
      return App.refusal(`The notebook holds at most ${App.LIMITS.notes} notes.`, "title");
    }
    const note = { id: "n" + this.state.nextNote++, title, body, tags };
    this.state.notes.push(note);
    this.state.version++;
    this.save();
    this.render();
    return { ok: true, note: { ...note }, version: this.state.version };
  }

  addTask(input) {
    const title = App.plain(input?.title);
    const noteId = App.plain(input?.noteId) || null;
    if (!title) {
      return App.refusal("A task needs a title.", "title");
    }
    if (title.length > App.LIMITS.task) {
      return App.refusal(`A task can be at most ${App.LIMITS.task} characters.`, "title");
    }
    if (noteId && !this.noteById(noteId)) {
      return App.refusal(`There is no note with id ${noteId}.`, "noteId");
    }
    if (this.state.tasks.length >= App.LIMITS.tasks) {
      return App.refusal(`The task list holds at most ${App.LIMITS.tasks} tasks.`, "title");
    }
    const task = { id: "t" + this.state.nextTask++, title, done: false, noteId };
    this.state.tasks.push(task);
    this.state.version++;
    this.save();
    this.render();
    return { ok: true, task: this.taskView(task), version: this.state.version };
  }

  setTaskDone(input) {
    const id = App.plain(input?.id);
    const task = this.taskById(id);
    if (!task) {
      return App.refusal(`There is no task with id ${id || "(none)"}.`, "id");
    }
    if (typeof input?.done !== "boolean") {
      return App.refusal("Say whether the task is done: true or false.", "done");
    }
    const changed = task.done !== input.done;
    if (changed) {
      task.done = input.done;
      this.state.version++;
      this.save();
      this.render();
    }
    return { ok: true, changed, task: this.taskView(task), version: this.state.version };
  }

  // ---------- irreversible ----------

  /**
   * Read-only check run before clearing completed tasks, and by the confirmation dialog.
   */
  checkClearCompleted(input) {
    const done = this.state.tasks.filter((t) => t.done);
    if (!done.length) {
      return App.refusal("There are no completed tasks to clear.", "tasks");
    }
    const expected = input?.expectedVersion;
    if (!Number.isInteger(expected)) {
      return App.refusal("The current notebook version is needed.", "expectedVersion");
    }
    if (expected !== this.state.version) {
      return App.refusal("The notebook changed since it was last read. Read it again and ask once more.", "expectedVersion");
    }
    return { ok: true, tasks: done.map((t) => this.taskView(t)), version: this.state.version };
  }

  clearCompleted(input) {
    const check = this.checkClearCompleted(input);
    if (!check.ok) {
      return check;
    }
    this.state.tasks = this.state.tasks.filter((t) => !t.done);
    this.state.version++;
    this.save();
    this.render();
    return { ok: true, removed: check.tasks, remainingTasks: this.state.tasks.length, version: this.state.version };
  }

  restoreSample() {
    this.state = App.freshState();
    this.query = "";
    this.save();
    this.render();
    return { ok: true };
  }

  setSearch(query) {
    this.query = App.plain(query).slice(0, App.LIMITS.query);
    this.render();
  }

  // ---------- rendering ----------

  static element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) {
      el.textContent = String(text);
    }
    if (className) {
      el.className = className;
    }
    return el;
  }

  render() {
    if (typeof document === "undefined" || !document.querySelector("#notes-list")) {
      return;
    }
    this.renderNotes();
    this.renderTasks();
  }

  renderNotes() {
    const list = document.querySelector("#notes-list");
    const shown = this.query ? this.state.notes.filter((n) => this.matches(n, this.query)) : this.state.notes;
    list.replaceChildren();
    for (const note of shown) {
      const item = App.element("li", null, "note");
      item.id = "note-" + note.id;
      const head = App.element("div", null, "note-heading");
      head.append(App.element("h3", note.title), App.element("span", note.id, "note-id"));
      item.append(head, App.element("p", note.body, "note-body"));
      if (note.tags.length) {
        const tags = App.element("p", null, "tags");
        for (const tag of note.tags) {
          tags.append(App.element("span", tag, "tag"));
        }
        item.append(tags);
      }
      list.append(item);
    }
    if (!shown.length) {
      list.append(App.element("li", "No notes match this search.", "empty"));
    }
    const count = document.querySelector("#notes-count");
    if (count) {
      count.textContent = this.query
        ? `${shown.length} of ${this.state.notes.length} notes match "${this.query}"`
        : `${this.state.notes.length} notes`;
    }
    const status = document.querySelector("#search-status");
    if (status) {
      status.textContent = this.query ? `Showing notes that match "${this.query}".` : "";
    }
    const select = document.querySelector("#task-note");
    if (select) {
      const current = select.value;
      select.replaceChildren();
      const none = App.element("option", "No note");
      none.value = "";
      select.append(none);
      for (const note of this.state.notes) {
        const option = App.element("option", `${note.id}: ${note.title}`);
        option.value = note.id;
        select.append(option);
      }
      select.value = current;
    }
  }

  renderTasks() {
    const list = document.querySelector("#tasks-list");
    list.replaceChildren();
    for (const task of this.state.tasks) {
      const view = this.taskView(task);
      const item = App.element("li", null, view.done ? "task done" : "task");
      const label = App.element("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = view.done;
      box.setAttribute("aria-label", `${view.done ? "Reopen" : "Mark done"}: ${view.title}`);
      box.addEventListener("change", () => {
        this.setTaskDone({ id: view.id, done: box.checked });
        const again = document.querySelector(`#task-${view.id} input`);
        again?.focus();
      });
      label.append(box, App.element("span", view.title, "task-title"));
      item.id = "task-" + view.id;
      item.append(label, App.element("span", view.id, "note-id"));
      if (view.noteTitle) {
        item.append(App.element("span", "from " + view.noteTitle, "task-note"));
      }
      list.append(item);
    }
    if (!this.state.tasks.length) {
      list.append(App.element("li", "No tasks yet.", "empty"));
    }
    const count = document.querySelector("#tasks-count");
    if (count) {
      const open = this.state.tasks.filter((t) => !t.done).length;
      count.textContent = `${open} open · ${this.state.tasks.length - open} done`;
    }
  }

  bind() {
    const searchForm = document.querySelector("#search-form");
    searchForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.setSearch(document.querySelector("#search-input").value);
    });
    document.querySelector("#search-clear")?.addEventListener("click", () => {
      const input = document.querySelector("#search-input");
      if (input) {
        input.value = "";
      }
      this.setSearch("");
    });
    document.querySelector("#note-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.addNote({
        title: document.querySelector("#note-title").value,
        body: document.querySelector("#note-body").value,
        tags: document.querySelector("#note-tags").value,
      });
      const status = document.querySelector("#note-form-status");
      if (result.ok) {
        event.target.reset();
        status.textContent = `Saved note ${result.note.id}: ${result.note.title}`;
      } else {
        status.textContent = result.reason;
      }
    });
    document.querySelector("#task-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.addTask({
        title: document.querySelector("#task-title").value,
        noteId: document.querySelector("#task-note").value,
      });
      const status = document.querySelector("#task-form-status");
      if (result.ok) {
        event.target.reset();
        status.textContent = `Added task ${result.task.id}: ${result.task.title}`;
      } else {
        status.textContent = result.reason;
      }
    });
    document.querySelector("#clear-completed")?.addEventListener("click", () => {
      const status = document.querySelector("#tasks-status");
      const check = this.checkClearCompleted({ expectedVersion: this.state.version });
      if (!check.ok) {
        status.textContent = check.reason;
        return;
      }
      const names = check.tasks.map((t) => t.title).join("; ");
      if (window.confirm(`Clear ${check.tasks.length} completed task(s)? ${names}`)) {
        const result = this.clearCompleted({ expectedVersion: check.version });
        status.textContent = result.ok ? `Cleared ${result.removed.length} completed task(s).` : result.reason;
      } else {
        status.textContent = "Nothing was cleared.";
      }
    });
    document.querySelector("#restore-sample")?.addEventListener("click", () => {
      const status = document.querySelector("#tasks-status");
      if (window.confirm("Replace your notes and tasks in this browser with the sample notebook?")) {
        this.restoreSample();
        const input = document.querySelector("#search-input");
        if (input) {
          input.value = "";
        }
        status.textContent = "The sample notebook is back.";
      }
    });
  }

  static start() {
    App.page = new App();
    if (typeof document !== "undefined" && document.querySelector("#notes-list")) {
      App.page.bind();
      App.page.render();
    }
    return App.page;
  }
}

App.start();
