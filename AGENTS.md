# Local project and browser workflow

- Before inspecting or editing app code, read `.tools/active-project.json` when it exists. Its `projectRoot` is the user's active edited project. This checkout may be an older copy; do not overwrite the active design from it.
- When the user says "run the app", run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/open-local-browser.ps1` from this folder. It resolves the active project, verifies the Expo server belongs to that folder, starts it if needed, and opens an external desktop browser.
- Use the current Expo source for normal previews. Do not default to the older `dist` build or port 8109. Keep the user's existing manually started servers running.
- Preserve the user's external-browser preference and local-only scope. Do not push or deploy unless explicitly requested.
