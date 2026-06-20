# Local Sharing Friendly Start Design

## Goal

Make the score reminder tool easier to share as a local Windows utility. A classmate should be able to download a clean copy, install Node.js if needed, double-click the launcher, and follow plain-language setup steps without understanding the codebase.

## Non-Goals

- Do not turn the tool into a hosted multi-user web app.
- Do not change the score checking, login, parsing, email, or scheduler behavior unless a packaging issue requires it.
- Do not store school credentials or email secrets in the repository.
- Do not add a database, cloud backend, or Netlify deployment flow.

## Current Context

The project is already a local Node.js tool. It starts a local UI with `start-ui.bat`, stores private settings in `.env`, stores runtime data in `.local/`, uses a local Chrome profile for school login, and installs Windows scheduled tasks through the UI. `.gitignore` already excludes `.env`, `.local/`, `node_modules/`, logs, editor state, and agent state.

The main usability gap is first-run friction for non-technical users. The README explains the tool after it is already runnable, but it does not clearly cover Node.js installation, dependency installation, safe sharing, or common first-run failures.

## Approach

Use a small packaging-focused update:

1. Improve `start-ui.bat` so it checks whether Node.js and npm are available.
2. If dependencies are missing, have the launcher install them automatically with `npm install`.
3. Keep the terminal window open with readable messages when setup or startup fails.
4. Rewrite README sections for classmates using the tool locally.
5. Add a share/release checklist that explains which files to include and which files must stay private.

This keeps the program architecture intact while making the first run more forgiving.

## User Flow

1. User downloads or receives a clean project folder.
2. User double-clicks `start-ui.bat`.
3. If Node.js is missing, the script explains that Node.js is required and points the user to install the LTS version.
4. If dependencies are missing, the script runs `npm install`.
5. The script starts the local UI.
6. User fills settings, tests email, opens the school login page, manually completes login, runs the first check, then installs the scheduled task.

## Files To Change

- `start-ui.bat`: add friendly preflight checks and dependency installation.
- `README.md`: expand into a user-facing setup and troubleshooting guide.
- Add a sharing checklist document if the README would become too dense; otherwise keep the checklist in README.

## Error Handling

The launcher should show clear messages for:

- Node.js not installed.
- npm not available.
- dependency installation failure.
- app startup failure.

Each failure should pause the window so users can read the message.

## Testing

Verification should include:

- Run the existing automated tests with `npm test`.
- Run the launcher far enough to confirm the batch syntax is valid and startup still reaches the Node app.
- Inspect Git status to confirm private files such as `.env`, `.local/`, and `node_modules/` are not newly tracked.

## Scope Check

This is a documentation and packaging improvement only. The core checking logic stays unchanged so the risk stays low.
