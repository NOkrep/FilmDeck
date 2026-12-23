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

## Floors

The parts are arranged like the floors of a building. A part may use names from its own floor and from the floors below it, never from a floor above. Example: the audio code must not call the toolbar, so a toolbar change cannot break the audio. The floors are listed in `layers.json`, the lowest first, and `npm run check` enforces the rule.

- No link breaks the rule any more: `upwardLinks` is empty since v0.8.13.7, and a unit test keeps it empty. When the check reports a new link, move the code to the floor it belongs to, pass the value in as a parameter, or announce an event (below).
- A shared value is changed only by the part that declares it; every other part calls a function of that part. Reading is free within the floor rule. `subtitles/state.js` is the example to follow. `outsideWrites` is empty since v0.8.14 and a unit test keeps it empty. This is also what real modules need: an imported value cannot be changed from outside.
- A new part needs a floor; `folder/*` covers a whole folder and an exact name wins over it.
- The check compares names. If it stops on a local variable that only has the same name as a shared one, rename the local variable. `localNames` holds the one case that is older than the rule.

## Events

When something changes on a low floor and a higher floor has to show it, the low part announces it and does not call the higher one:

```js
announceEvent('playbackChanged');                            // media/speed.js: "the speed changed", nothing more
onEngineEvent('playbackChanged', updateCollapsedSummaryBar); // core/event-listeners.js: who reacts
```

- The names are a fixed list in `core/events.js`; a name that is not there throws. Only `core/event-listeners.js` adds listeners, so one file shows who reacts to what and in which order.
- Listeners run at once, before `announceEvent` returns, just like a direct call.
- An event is news about something that has already happened. To ask another part to do something, or to get an answer, call its function; the floor rule still applies.
- An event may run only the refreshes that its change needs. `tests/engine-events.test.cjs` checks the list of names, the order and the conditions.

| Folder | What is inside |
|---|---|
| `core` | Version, start-up guard, shared state, events, keyboard shortcuts, page messages, opening and closing the panel |
| `ui` | Texts, themes, tooltip, preferences, dialogs, placement |
| `panel` | The panel. `build.js` puts it together; every other part holds one area: a markup function and a setup function that wires its controls |
| `toolbar` | Compact toolbar and its popovers; the loop, source and track controls of both layouts |
| `frames` | A player in another frame: `link.js` holds who presents whom and sends the commands, `remote.js` builds and receives that player's state, `panel.js` draws it |
| `players` | One adapter per player library or site, their order in `registry.js`, and the site's own quality menu in `native-menu.js` |
| `media` | Finding videos, speed, audio, DRM state, source switching |
| `quality` | Quality choices, their verification and the watch loop |
| `features` | Ads, loop, source response time, tracks, frame loss, PiP, filters |
| `subtitles` | Shared subtitle state, encoding, parsing, timing and drawing |
| `report` | In-memory event log and the report text |
| `net` | Early network hooks |
