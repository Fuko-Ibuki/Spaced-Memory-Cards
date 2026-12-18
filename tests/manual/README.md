# Manual browser smoke

Run `python3 -m http.server 8000` from the repo root, then open `http://localhost:8000/`. Verify the load view appears, the “new user tutorial” action works, theme switch persists after reload, and Console has no uncaught exceptions. The compatibility harness is the normal `index.html`; it intentionally remains until individual UI modules migrate.

Regression data cases after module extraction: import the same note HTML twice (exact duplicates must not increment count); import same question ID with different title/body (both contents remain); run an SRS rating and confirm the due interval; clear local storage only after exporting a backup.
