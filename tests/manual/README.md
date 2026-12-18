# Manual browser smoke

Run `python3 -m http.server 8000` from the repo root, then open `http://localhost:8000/`. Verify the load view appears, the “new user tutorial” action works, theme switch persists after reload, and Console has no uncaught exceptions. The compatibility harness is the normal `index.html`; it intentionally remains until individual UI modules migrate.
