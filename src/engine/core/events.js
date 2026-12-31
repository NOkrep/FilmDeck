// ENGINE EVENTS (v0.8.13.5): a part says "this changed" without knowing who shows it, so the audio code needs no
// toolbar. Listeners run at once, in the order they were added, exactly like the direct calls they replaced; an error
// in one of them reaches the announcer. Who listens to what is written in one place: core/event-listeners.js.
const engineListeners = new Map([
  'loopChanged',          // The loop started, stopped, moved or refused.
  'sourcesChanged',       // A source measurement started, progressed or ended.
  'mediaWatchTick',       // The 750 ms watch has checked the loop and the sources; the clock may have moved.
  'playbackChanged',      // Speed, volume or audio mode.
  'volumeRequested',      // The user chose a level and the video has it; the detail is {video, percent}.
  'frameStateChanged',    // Something the top panel shows about a player in a frame.
  'remoteStateShown',     // The top panel has drawn a frame's state; the detail is that state.
  'remoteSourceOpened',   // The top panel now presents this frame's player.
  'remoteCommandFailed',  // The player's frame refused a command or did not answer; the detail is the text for the user.
  'remoteViewStale', 'remoteQualitiesStale', 'remoteTargetsStale', // What the top panel shows of a frame may be out of date.
  'hotkeysChanged', 'subtitleDriftChanged',
  'toolbarStale',         // The toolbar may show old values.
  'sharedControlsMoved',  // The loop or source controls moved between the toolbar and Easy-read.
  'layoutChanged',        // The other frame chose the toolbar or Easy-read.
  'toolbarGroupReceived', 'panelTabReceived', // The other frame opened another section.
  'qualityChosen',        // The user picked a quality in the panel's list.
  'mediaTracksStale',     // The player may list other audio or subtitle tracks than the panel shows.
  'mediaTrackChosen',
  'toastCreated',         // The detail is the message element, not yet on the page.
  'fullscreenChanged',    // The panel, the toast and the subtitle line have moved to the new container.
  'pageMediaChanged',     // Videos or frames were added to or removed from the page.
  'hlsSourceLoading', 'hlsLevelsChanged' // The detail is the video.
].map(name => [name, []]));
function engineListenersOf(name) {
  const listeners = engineListeners.get(name);
  if (!listeners) throw new Error(`Unknown engine event: ${name}`);
  return listeners;
}
export function onEngineEvent(name, ...listeners) { engineListenersOf(name).push(...listeners); }
export function announceEvent(name, detail) { for (const listener of engineListenersOf(name)) listener(detail); }
