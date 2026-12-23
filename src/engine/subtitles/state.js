// SUBTITLE STATE: in RAM only. Every part may read these values; only the functions below change them.
export let customSubtitleCues = []; // [{ start: number, end: number, text: string }]
export let subtitleOffsetMs = 0; // With a drift correction this is the offset at drift.anchor.
export let subtitleDrift = null; // { rate: ms per video second, anchor: video seconds } once two sync points are set.
export let subtitleSyncPoint = null; // The first sync point { time, offset } while the second one is awaited.
export let subtitleOverlayEnabled = true;
export let subtitleLoadStatus = 'not-loaded';
export let subtitleRenderStatus = 'not-loaded';
// Loading a file is an explicit request to show it, even after a previous hide. The old file's shift ends with it.
export function loadSubtitleCues(cues) {
  customSubtitleCues = cues; subtitleLoadStatus = 'loaded'; subtitleOverlayEnabled = true;
  resetSubtitleTiming();
}
// 'empty' or 'read-error'. The lines of an earlier file stay in use.
export function failSubtitleLoad(status) { subtitleLoadStatus = status; }
// Values that are left out stay as they are.
export function setSubtitleTiming({ offset = subtitleOffsetMs, drift = subtitleDrift, syncPoint = subtitleSyncPoint }) {
  subtitleOffsetMs = offset; subtitleDrift = drift; subtitleSyncPoint = syncPoint;
}
export function resetSubtitleTiming() { setSubtitleTiming({ offset: 0, drift: null, syncPoint: null }); }
export function setSubtitleVisible(on) { subtitleOverlayEnabled = on; }
export function setSubtitleRenderStatus(status) { subtitleRenderStatus = status; }
// How the line looks. setSubtitleAppearance in subtitles/parse-look checks and applies one value.
export const subtitleAppearance = { fontSize: 20, bottom: 8, background: 82, color: 'white' };
