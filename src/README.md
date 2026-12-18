# Incremental module migration

`src/main.js` is the ESM entrypoint candidate. The classic entrypoint remains active until the bundler and test harness land, preserving direct `file://` startup. Move pure logic into `domain/` first, then store/router/actions and views. Do not copy functions without a characterization test.

Planned boundaries: `core/` store/router/storage; `domain/deck/` parsing and normalization; `domain/grading/` grading; `domain/srs/` scheduling; `domain/notes/` note parsing/merging; `ui/views/` rendering.
