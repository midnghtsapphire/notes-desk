# Ledger

Append-only record of changes to this repository.

## 2026-12-28 — Notes Desk created

- What: New static site "Notes Desk". Page code in index.html, script.js and styles.css keeps notes and tasks in browser storage. site-actions.js exposes six actions to the agent runtime: get_notebook_state, search_notes, add_note, add_task, set_task_done, clear_completed_tasks (confirmed by the visitor). bridge/bridge-actions.js shares one read of the public sample notebook with any calling agent site and never reads saved visitor notes.
- Network: notes_desk.hocon built with the agentify-website skill's build_network.mjs into notes_desk.network.json, agent-mcp.json, .well-known files and bridge files. Build check passed with no errors.
- Runtime: runtime/ copied unchanged from cognizant-ai-labs/agentic-web skills/agentify-website/runtime (commit 4caf5d0).
- Checks: node --test "tests/*.test.mjs" passed 9 of 9. A live browser run with OpenRouter (openai/gpt-4o-mini) answered a question from the notes, added a linked task, asked for confirmation before clearing completed tasks, and declined to send email.
- Library/: copies of the MVP specification and the conformance guide.

## 2026-12-28 — Publish discovery files on GitHub Pages

- Added an empty .nojekyll file. GitHub Pages otherwise skips folders whose names start with a dot, which would hide .well-known/nsdeploy.json and .well-known/nsdeploy-agent.json.
- The repository was made public and GitHub Pages was turned on from main, root folder: https://midnghtsapphire.github.io/notes-desk/
