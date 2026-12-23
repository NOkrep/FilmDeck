import { setUiMarkup } from '../ui/messages.js';
import { findVideoJsPlayer } from '../players/libraries.js';
import { diagnosticNumber } from '../report/log.js';
import { GenericAdapter } from '../players/shaka-dash-generic.js';

export let activeForcedQualityId = '';
export let activeForcedQualityLabel = '';
export let pendingQualityLabel = '';
export let cachedDiscoveredQualities = [];
export function setForcedQuality(id, label) { activeForcedQualityId = id; activeForcedQualityLabel = label; }
export function setPendingQualityLabel(label) { pendingQualityLabel = label; }
export function setDiscoveredQualities(list) { cachedDiscoveredQualities = list; }
// A quality choice belongs to a particular media/player/source, never just a label.
export const qualityControlState = { context: null, request: null, generation: 0, playlistMapping: 'unknown' };
export const qualityMediaEpochs = new WeakMap();
const qualityObservedVideos = new WeakSet();
export const qualityChoiceBindings = new WeakMap();
let pendingTimeoutTimer = null; // Ends the wait for a requested quality.
export function stopQualityWait() { clearTimeout(pendingTimeoutTimer); }
export function startQualityWait(expire) { stopQualityWait(); pendingTimeoutTimer = setTimeout(expire, 12000); }
export function getQualitySourceKey(video, player) {
  return typeof player?.url === 'string' ? player.url : video?.currentSrc || video?.src || '';
}
export function invalidateQualityVideo(video) {
  if (video) qualityMediaEpochs.set(video, (qualityMediaEpochs.get(video) || 0) + 1);
}
export function observeQualityVideo(video) {
  if (!video || qualityObservedVideos.has(video)) return;
  qualityObservedVideos.add(video);
  for (const event of ['emptied', 'loadstart']) video.addEventListener(event, () => invalidateQualityVideo(video));
}
export function qualityContextMatches(video, player, context = qualityControlState.context) {
  return !!video && !!context && context.video === video && context.player === player
    && context.source === getQualitySourceKey(video, player) && context.epoch === (qualityMediaEpochs.get(video) || 0);
}
export function resetQualityContext(video, player, adapter) {
  if (qualityContextMatches(video, player) && qualityControlState.context.adapter === adapter) return;
  stopQualityWait();
  const pending = qualityControlState.request;
  const expectedSwitch = video && pending?.video === video && ['native-menu', 'vjs-resolution-switcher'].includes(pending.qualityApi)
    && performance.now() - pending.started < 12000 && ['pending', 'rendition-confirmed'].includes(pending.status);
  qualityControlState.context = video ? { video, player, adapter, source: getQualitySourceKey(video, player), epoch: qualityMediaEpochs.get(video) || 0 } : null;
  qualityControlState.request = expectedSwitch ? pending : null;
  qualityControlState.playlistMapping = 'unknown';
  qualityControlState.generation++;
  setForcedQuality('', '');
  setPendingQualityLabel('');
  setDiscoveredQualities([]);
}
export function releaseDetachedQualityContext() {
  if (qualityControlState.context?.video?.isConnected !== false) return;
  resetQualityContext(null, null, GenericAdapter);
  const qualities = document.getElementById('pvc-dynamic-quality-container');
  if (qualities) { qualities.__nokQualities = null; qualities.__nokQualitySignature = ''; setUiMarkup(qualities, ''); }
}
export function readVideoJsPlaylistMapping(video, player) {
  try {
    const vjs = findVideoJsPlayer(video, player);
    const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
    const reps = vhs?.representations?.();
    if (!Array.isArray(reps) || reps.length < 2 || reps.length > 128) return 'unknown';
    const sources = new Map(), heights = new Set();
    for (const rep of reps) {
      const uri = rep.playlist?.resolvedUri, height = diagnosticNumber(rep.height, 1, 4320);
      if (!height || typeof uri !== 'string' || !uri) return 'unknown';
      heights.add(height);
      if (!sources.has(uri)) sources.set(uri, new Set());
      sources.get(uri).add(height);
    }
    // Compare only in RAM; URLs, headers and playlist contents never leave this function.
    return heights.size < 2 ? 'unknown' : [...sources.values()].some(group => group.size > 1) ? 'shared-playlist' : 'distinct-playlists';
  } catch (_) { return 'unknown'; }
}
export function readQualityDiagnostics(video, player) {
  const current = qualityContextMatches(video, player);
  const request = current ? qualityControlState.request : null;
  return { current, adapter: current ? qualityControlState.context.adapter : null,
    verification: request && ['pending', 'rendition-confirmed'].includes(request.status) && performance.now() - request.started >= 12000
      ? 'timed-out' : request?.status || 'not-verified',
    requestedHeight: request?.height || null,
    decodedMatch: request?.decodedMatch ?? null, renditionMatch: request?.renditionMatch ?? null,
    playlistMapping: current ? qualityControlState.playlistMapping : 'unknown',
    cachedCount: current ? cachedDiscoveredQualities.length : 0,
    menuCount: current ? cachedDiscoveredQualities.filter(item => item.qualityApi === 'native-menu').length : 0 };
}
