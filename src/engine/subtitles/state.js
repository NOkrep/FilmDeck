  // SUBTITLE STATE: in RAM only. Every part may read these values; only the functions below change them.
  let customSubtitleCues = []; // [{ start: number, end: number, text: string }]
  let subtitleOffsetMs = 0; // With a drift correction this is the offset at drift.anchor.
  let subtitleDrift = null; // { rate: ms per video second, anchor: video seconds } once two sync points are set.
  let subtitleSyncPoint = null; // The first sync point { time, offset } while the second one is awaited.
  let subtitleOverlayEnabled = true;
  let subtitleLoadStatus = 'not-loaded';
  let subtitleRenderStatus = 'not-loaded';
  // Loading a file is an explicit request to show it, even after a previous hide. The old file's shift ends with it.
  function loadSubtitleCues(cues) {
    customSubtitleCues = cues; subtitleLoadStatus = 'loaded'; subtitleOverlayEnabled = true;
    resetSubtitleTiming();
  }
  // 'empty' or 'read-error'. The lines of an earlier file stay in use.
  function failSubtitleLoad(status) { subtitleLoadStatus = status; }
  // Values that are left out stay as they are.
  function setSubtitleTiming({ offset = subtitleOffsetMs, drift = subtitleDrift, syncPoint = subtitleSyncPoint }) {
    subtitleOffsetMs = offset; subtitleDrift = drift; subtitleSyncPoint = syncPoint;
  }
  function resetSubtitleTiming() { setSubtitleTiming({ offset: 0, drift: null, syncPoint: null }); }
  function setSubtitleVisible(on) { subtitleOverlayEnabled = on; }
  function setSubtitleRenderStatus(status) { subtitleRenderStatus = status; }
  // END SUBTITLE STATE

