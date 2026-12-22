## FilmDeck

- This public repository holds only the extension, its tests and CI. Development notes, handoff and work logs live in the private companion repository `NOkrep/FilmDeck-internal`, checked out next to this one as `../FilmDeck-internal`. Read its `CLAUDE.md` before starting work.
- Never add internal notes, local machine paths, personal contact details or credentials to this repository.
- License: GPL-3.0-or-later. Keep `LICENSE`, the notice in `README.md` and `THIRD_PARTY_NOTICES.md` intact; `npm run check` verifies them.
- `injected.js` is generated. Edit the parts in `src/engine/` (see its `README.md`), run `npm run build`, and commit both. `npm run check` fails when they differ.
- Change the version only with `node scripts/set-version.cjs <version>`.
