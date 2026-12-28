// Registers Notes Desk's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own buttons share one set of rules. This module imports
// script.js by the same URL index.html loads it from, so both use the same page state.
import { App } from "./script.js";

/**
 * Describes the notebook's operations as actions the agents can call.
 *
 * The runtime checks arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first. Operations refuse bad input by
 * returning {ok: false, reason, field} and change nothing then.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.searchNotesAction());
    actions.register(SiteActions.addNoteAction());
    actions.register(SiteActions.addTaskAction());
    actions.register(SiteActions.setTaskDoneAction());
    actions.register(SiteActions.clearCompletedAction());
  }

  static readStateAction() {
    return {
      name: "get_notebook_state",
      description: "Read every note on this page (id, title, text, tags), every task (id, title, done, the note it came from), the counts of open and completed tasks, the current search, and the notebook version. Call it before answering about the notes or tasks, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static searchNotesAction() {
    return {
      name: "search_notes",
      description: "Find the notes on this page whose title, text or tags contain every word of the query. Changes nothing. Returns the matching notes with their ids.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          query: { type: "string", maxLength: 100, description: "One or more words to look for." },
        },
      },
      execute: (args) => App.page.searchNotes(args.query),
    };
  }

  static addNoteAction() {
    return {
      name: "add_note",
      description: "Call it only when the visitor asks to add or save a note. Adds a note with a title, text and optional tags to the notebook on this page. Returns the new note with its id, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["title", "body"],
        properties: {
          title: { type: "string", maxLength: 80, description: "The note's title." },
          body: { type: "string", maxLength: 2000, description: "The note's text." },
          tags: {
            type: "array",
            maxItems: 6,
            items: { type: "string", maxLength: 30 },
            description: "Optional tags, such as budget or plants.",
          },
        },
      },
      execute: (args) => App.page.addNote(args),
    };
  }

  static addTaskAction() {
    return {
      name: "add_task",
      description: "Call it only when the visitor asks to add a task or a to-do. Adds an open task to the task list on this page, optionally linked to a note by its id from website_get_notebook_state. Returns the new task with its id, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["title"],
        properties: {
          title: { type: "string", maxLength: 120, description: "What the task says." },
          noteId: { type: "string", maxLength: 12, description: "Optional id of the note this task comes from, such as n2." },
        },
      },
      execute: (args) => App.page.addTask(args),
    };
  }

  static setTaskDoneAction() {
    return {
      name: "set_task_done",
      description: "Call it only when the visitor asks to mark a task done, or to reopen it. Use a task id from website_get_notebook_state. done true marks it done; false reopens it. The visitor can undo this with the checkbox. Returns the task, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "done"],
        properties: {
          id: { type: "string", maxLength: 12, description: "Task id from website_get_notebook_state, such as t2." },
          done: { type: "boolean", description: "true to mark done, false to reopen." },
        },
      },
      execute: (args) => App.page.setTaskDone(args),
    };
  }

  static clearCompletedAction() {
    return {
      name: "clear_completed_tasks",
      description: "Remove every completed task from the task list. Call it only when the visitor asks. In the turn you call it, first call website_get_notebook_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion, and refuses when no task is completed. Returns the removed tasks.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest notebook version in this turn: from website_get_notebook_state, or from a change made after that read.",
          },
        },
      },
      execute: (args) => App.page.clearCompleted(args),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
