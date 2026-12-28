# Notes Desk

An open agentic website: a notebook and task list whose assistant runs in your browser, answers only from the notes on the page, and keeps your task list with you.

Live site: https://midnghtsapphire.github.io/notes-desk/

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) hosted by Cognizant, following the [minimum viable specification for a worldwide agentic web](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md).

## What it does

- **Notes.** A sample notebook (a made-up community garden) loads on the first visit. Search it, or add your own notes with tags.
- **Tasks.** Add tasks, link a task to the note it came from, tick tasks done or open again, and clear completed tasks.
- **Assistant.** Ask questions such as "When is the garden kickoff?", "Which notes mention the budget?", "Add a task to ask the library about the meeting room", or "Clear my completed tasks". The assistant reads the notes through the page's own functions, so answers come from what is written there. Clearing completed tasks always asks you to confirm first.
- **Your model, your key.** The assistant runs in the browser on the AI provider and key you enter in **AI model settings**. The site has no server and pays for no model calls.
- **Other agent sites.** Other agentic websites can call this site's network. Through the action bridge they can read only the public sample notebook and the page's description, never the notes or tasks a visitor saved.

## Privacy

Notes and tasks are saved only in your browser's storage on your device. When you ask the assistant something, your message and the notes it reads go to the AI provider you chose.

## How it meets the specification

| Requirement | Where |
| --- | --- |
| Public JSON describing the agent network | [notes_desk.network.json](notes_desk.network.json), found through [agent-manifest.json](agent-manifest.json) |
| Runtime that runs the network in the browser | [runtime/](runtime/), the browser runtime from the challenge's agentify-website skill, unchanged |
| Interface for users or agents | The chat in the "Ask your notes" section, and the action bridge at [bridge/action-bridge.html](bridge/action-bridge.html) for other agent sites |
| Interface to configure LLMs and keys | **AI model settings** in the chat |
| Discovery files | [agent-mcp.json](agent-mcp.json), [.well-known/nsdeploy.json](.well-known/nsdeploy.json), [.well-known/nsdeploy-agent.json](.well-known/nsdeploy-agent.json), [links.json](links.json) |

The network has one front agent, `notes_desk_assistant`, with six website actions:

| Action | Effect | What it does |
| --- | --- | --- |
| `get_notebook_state` | read | Reads notes, tasks, counts and the notebook version |
| `search_notes` | read | Finds notes containing every word of a query |
| `add_note` | write | Adds a note with optional tags |
| `add_task` | write | Adds a task, optionally linked to a note |
| `set_task_done` | write | Marks a task done or reopens it |
| `clear_completed_tasks` | irreversible, confirmed | Removes completed tasks if the notebook version is current |

`notes_desk.hocon` is the source of the network. The build writes `notes_desk.network.json` and the discovery files.

## Run it locally

Needs Node.js 22 or newer.

```shell
python3 -m http.server 8080
```

Then open http://127.0.0.1:8080/ and add your AI provider key in **AI model settings**. To let other sites call this one locally, serve it with the skill's `serve_site.mjs`, which sends the CORS header on the public files.

Tests (no model calls):

```shell
node --test "tests/*.test.mjs"
```

## Hosting

GitHub Pages serves this site over HTTPS and sends `Access-Control-Allow-Origin: *`, so other agent sites can read the public files.

## Limits

- Notes stay in one browser; there is no sync between devices.
- The assistant cannot edit or delete notes, send email, or sync calendars.
- Restoring the sample notebook is a button on the page, not an assistant action.

## License

MIT for the Notes Desk code; see [LICENSE](LICENSE). The runtime and fonts keep their own licenses.
