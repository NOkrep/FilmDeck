# Engine source

`injected.js` in the repository root is generated from the files in this folder. Do not edit it by hand.

1. Change the part you need here.
2. Run `npm run build`. It joins the parts in the order of `files.json`; nothing is minified and comments stay.
3. Run `npm run check`. It fails when `injected.js` and the parts differ.

Commit the part and `injected.js` together: the extension is loaded straight from the repository folder.

## Good to know

- All parts share one function scope. `core/intro.js` opens it and `core/boot.js` closes it, so these two are not complete files by themselves. That is also why every part is indented by two spaces and has no `import` or `export`.
- A name declared in one part is visible in all of them. Before adding one, search this folder for it.
- Order matters for `const` and `let` values that are read while the engine starts. Add a new part to `files.json` next to the parts it belongs with.
- Some comments, such as `// LOOP ENGINE` and `// END LOOP ENGINE`, mark the text that the unit tests cut out. Keep them in place.

| Folder | What is inside |
|---|---|
| `core` | Version, start-up guard, shared state, opening and closing the panel |
| `ui` | Texts, themes, tooltip, preferences, dialogs, panel, placement |
| `toolbar` | Compact toolbar and its popovers |
| `frames` | Showing a player from another frame in the top panel |
| `players` | One adapter per player library or site, and their order in `registry.js` |
| `media` | Finding videos, speed, audio, DRM state, source switching |
| `quality` | Quality choices, their verification and the watch loop |
| `features` | Ads, loop, source response time, tracks, frame loss, PiP, filters |
| `subtitles` | Encoding, parsing, timing and drawing |
| `report` | In-memory event log and the report text |
| `net` | Early network hooks |
