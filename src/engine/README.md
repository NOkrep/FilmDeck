# Engine source

`injected.js` in the repository root is generated from the modules in this folder. Do not edit it by hand.

1. Once after cloning: `npm ci --ignore-scripts`. It installs the bundler (Rollup) and the test browser driver; neither is part of the extension.
2. Change the part you need here.
3. Run `npm run build`. Rollup joins the modules into one function; nothing is minified, no code is dropped and comments stay.
4. Run `npm run check`. It fails when `injected.js` and the parts differ.

Commit the part and `injected.js` together: the extension is loaded straight from the repository folder.

## Good to know

- Every part is an ES module. The `import` lines at the top show everything it takes from others; `export` in front of a declaration makes it available to others. The rest stays private to the file.
- An imported value can be read but not changed: `hudLayout = 'classic'` in another part stops the build. Call a function of the part that owns the value, for example `chooseHudLayout('classic')`. `subtitles/state.js` shows the pattern.
- `main.js` is the entry and imports every part once. Add a new part there. Rollup loads what a part imports before the part itself, so `main.js` decides the order only between parts that do not need each other.
- Code outside functions runs while the engine starts. Everything a part imports has started before it.
- Two parts never import each other, directly or through a third one: the build stops and names the parts in the circle. The way out is the same as for a higher floor (below): move the shared value or function to the part that owns it or to a small new one, pass it in as a parameter, or announce an event.
- `shell/` holds the two texts the build puts around the modules: the header comment and the guard that stops a second injection. They are not modules.
- Names stay unique across the parts, so the bundler never has to rename one and `injected.js` reads like the source.

## Floors

The parts are arranged like the floors of a building. A part may import from its own floor and from the floors below it, never from a floor above. Example: the audio code must not import the toolbar, so a toolbar change cannot break the audio. The floors are listed in `layers.json`, the lowest first, and `npm run check` enforces the rule.

- When the check reports an import from a higher floor, move the code to the floor it belongs to, pass the value in as a parameter, or announce an event (below).
- A new part needs a floor; `folder/*` covers a whole folder and an exact name wins over it.
- The check also reports a name that is used but not imported, an import that is not used, and a name that nothing declares. Names that come from the browser, such as `document`, are listed under `browserNames`.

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

## Unit tests

A unit test loads the parts it checks, unchanged, and gives them a small world: a stand-in browser and a stand-in for every part that is not loaded.

```js
const engine = loadEngine('features/loop');            // tests/engine.cjs, at the top of the file
const h = engine.start({ window: { addEventListener() {} } }); // in a test: a fresh copy
h.run('formatLoopTime(83)');                           // '01:23'; what the part does not export is visible too
```

- A missing stand-in throws when it is used. One that no loaded part imports throws at once, so a test cannot keep a stale one after a change here.
- Load a neighbour instead of imitating it when its behaviour matters to the test.

## Folders

| Folder | What is inside |
|---|---|
| `core` | Version, shared state, events, keyboard shortcuts, page messages, opening and closing the panel |
| `ui` | Texts, themes, tooltip, dialogs, placement. `preferences.js` holds only the chosen values, `accessibility.js` applies them, `viewport.js` measures the window |
| `panel` | The panel. `build.js` puts it together, `navigation.js` sorts it into tabs; every other part holds one area: a markup function and a setup function that wires its controls |
| `toolbar` | Compact toolbar and its popovers; the loop, source and track controls of both layouts |
| `frames` | A player in another frame: `link.js` holds who presents whom and sends the commands, `remote.js` builds and receives that player's state, `panel.js` draws it |
| `players` | One adapter per player library or site, their order in `registry.js`, and the site's own quality menu in `native-menu.js` |
| `media` | Finding videos, speed, audio, DRM state, source switching |
| `quality` | `context.js` holds the current choice, `adapter.js` picks the player adapter and lists its qualities, `control.js` requests and verifies one, `watch.js` keeps the panel up to date |
| `features` | Ads, loop, source response time, tracks, frame loss, PiP, filters; `page-watch.js` runs their 750 ms check |
| `subtitles` | Shared subtitle state, encoding, parsing, timing and drawing |
| `report` | In-memory event log and the report text |
| `net` | Early network hooks |
