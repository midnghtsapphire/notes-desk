// The actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no page.
//
// It shares one read: the sample notebook and this page's facts, which the public page
// shows to every visitor. It never reads the visitor's saved notes or tasks, which stay
// in that visitor's own browser storage.
import { App } from "../script.js";
// Parsing a page needs the runtime's Trusted Types policy where the site turns them on.
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares the public sample notebook with any agent site that calls this network.
 */
class BridgeActions {
  /**
   * The sample notebook is printed on the public page for every visitor, so every site
   * may read it. Nothing a visitor wrote is returned here.
   */
  static EVERY_SITE = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_notebook_state",
      description: "Read the public sample notebook of Notes Desk (note ids, titles, text and tags, and the sample tasks) and what the site is. It does not include notes or tasks a visitor saved in their own browser. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    let about = "";
    try {
      const page = await BridgeActions.readPage(BridgeActions.PAGE);
      about = page.querySelector("#welcome")?.textContent.trim() || "";
    } catch (error) {
      about = "";
    }
    return {
      ok: true,
      site: "Notes Desk",
      about,
      sampleNotes: App.SAMPLE_NOTES.map((n) => ({ ...n, tags: [...n.tags] })),
      sampleTasks: App.SAMPLE_TASKS.map((t) => ({ ...t })),
      privacy: "A visitor's own notes and tasks stay in their browser and are not shared with other sites.",
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
