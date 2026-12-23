import { setUiText } from '../ui/messages.js';
import { remoteControl, remotePresentation, remotePresentationSession, remoteSourceOwner, remoteSourceSession } from '../frames/link.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { controlledVideo, findVideoAndPlayer, mediaDiscoveryCache } from '../media/discovery.js';
import { qualityMediaEpochs } from '../quality/context.js';

// Görüntü Filtreleri ve Gece Kalkanı Durumu (In-Memory)
export let videoFilterState = {
  brightness: 100, // 50 - 150
  contrast: 100,   // 50 - 150
  saturate: 100,   // 0 - 200
  nightShield: false,
  invert: false
};

// =========================================================================
// 🎨 GÖRÜNTÜ FİLTRELERİ VE GECE KALKANI MOTORU (MADDE 3)
// =========================================================================
const appliedVideoFilters = new WeakMap();
let lastFilteredVideo = null;
let filterUpdateFrame = null;
let filterVideoDraw = null;
export function cancelVideoFilterDraw() {
  const pending = filterVideoDraw; filterVideoDraw = null;
  if (!pending) return;
  const video = pending.ref.deref();
  if (pending.id !== null) video?.cancelVideoFrameCallback?.(pending.id);
  clearTimeout(pending.timer);
}
function flushVideoFilterDraw() {
  const pending = filterVideoDraw;
  if (!pending) return;
  cancelVideoFilterDraw();
  const video = pending.ref.deref();
  if (!videoFilterDrawMatches(pending, video) || getVideoFilterTarget() !== video) return;
  applyVideoFiltersToElement();
}
function videoFilterDrawMatches(pending, video) {
  return !!pending && !!video && video.isConnected !== false && pending.ref.deref() === video
    && pending.source === (video.currentSrc || video.src || '') && (pending.stream ? pending.stream.deref() === video.srcObject : !video.srcObject)
    && pending.epoch === (qualityMediaEpochs.get(video) || 0) && pending.session === remoteSourceSession && pending.owner === remoteSourceOwner;
}
function queueVideoFilterDraw() {
  const video = getVideoFilterTarget();
  if (!video) { cancelVideoFilterDraw(); return; }
  const playing = video.paused === false && video.readyState >= 2;
  if (playing && videoFilterDrawMatches(filterVideoDraw, video)) return;
  cancelVideoFilterDraw();
  if (!playing || typeof video.requestVideoFrameCallback !== 'function' || typeof video.cancelVideoFrameCallback !== 'function') {
    applyVideoFiltersToElement(); return;
  }
  const pending = { ref: new WeakRef(video), source: video.currentSrc || video.src || '', stream: video.srcObject ? new WeakRef(video.srcObject) : null,
    epoch: qualityMediaEpochs.get(video) || 0, session: remoteSourceSession, owner: remoteSourceOwner, id: null, timer: null };
  filterVideoDraw = pending;
  const draw = () => { if (filterVideoDraw === pending) flushVideoFilterDraw(); };
  // Video pixels need one update per presented frame; stalled media still gets the final value.
  try {
    pending.id = video.requestVideoFrameCallback(() => { if (filterVideoDraw === pending) { pending.id = null; draw(); } });
    pending.timer = setTimeout(draw, 50);
  }
  catch (_) { draw(); }
}
// Dragging changes pixels, not ownership. Reuse a weak target briefly; media
// discovery invalidation, explicit selection or detachment bypass this cache.
let videoFilterTargetCache = { at: -Infinity, ref: null, discoveryAt: null, controlledRef: null };
function rememberVideoFilterTarget(video) {
  videoFilterTargetCache = { at: performance.now(), ref: video ? new WeakRef(video) : null,
    discoveryAt: mediaDiscoveryCache.at, controlledRef: controlledVideo ? new WeakRef(controlledVideo) : null };
}
function getVideoFilterTarget() {
  const cached = videoFilterTargetCache, video = cached.ref?.deref() || null;
  if (performance.now() - cached.at < 200 && (!cached.ref || video?.isConnected)
      && cached.discoveryAt === mediaDiscoveryCache.at
      && (cached.controlledRef?.deref() || null) === controlledVideo) return video;
  const selected = findVideoAndPlayer().video;
  rememberVideoFilterTarget(selected);
  return selected;
}
function restoreVideoFilter(video) {
  const saved = video && appliedVideoFilters.get(video);
  if (!saved) return;
  if (video.style.getPropertyValue('filter') === saved.applied) {
    if (saved.value) video.style.setProperty('filter', saved.value, saved.priority);
    else video.style.removeProperty('filter');
  }
  appliedVideoFilters.delete(video);
}
export function scheduleVideoFilterUpdate() {
  if (remotePresentation) rememberRemoteFilterIntent(videoFilterState);
  if (filterUpdateFrame !== null) return;
  filterUpdateFrame = requestAnimationFrame(() => {
    filterUpdateFrame = null;
    if (remotePresentation) queueRemoteFilters(videoFilterState);
    else queueVideoFilterDraw();
    updateFilterUiBadges();
  });
}
export function setVideoFilters(value) { videoFilterState = { ...value }; scheduleVideoFilterUpdate(); }
// Before a frame session ends: a source frame that accepted a value but has not drawn it yet must still apply it.
export function settleVideoFilters() {
  if (remoteSourceSession && filterUpdateFrame !== null) {
    cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null;
    cancelVideoFilterDraw(); applyVideoFiltersToElement();
  } else flushVideoFilterDraw();
}
// REMOTE FILTERS: while the top panel presents a frame, one filter command travels at a time and the newest value waits.
let remoteFilterQueued = null, remoteFilterFlight = null, remoteFilterIntent = null;
function queueRemoteFilters(value) {
  if (!remotePresentation || !remotePresentationSession) return;
  rememberRemoteFilterIntent(value);
  remoteFilterQueued = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
  flushRemoteFilters();
}
function rememberRemoteFilterIntent(value) {
  remoteFilterIntent = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
}
function sameFilterValues(a, b) {
  return a && b && ['brightness', 'contrast', 'saturate', 'nightShield', 'invert'].every(key => a[key] === b[key]);
}
export function syncRemoteFilters(state) {
  if (remoteFilterIntent && (remoteFilterIntent.owner !== state.owner || remoteFilterIntent.session !== remotePresentationSession)) remoteFilterIntent = null;
  if (remoteFilterIntent && (!sameFilterValues(state.filters, remoteFilterIntent.value)
      || remoteFilterFlight || remoteFilterQueued || filterUpdateFrame !== null)) return;
  remoteFilterIntent = null;
  videoFilterState = { ...state.filters };
}
function flushRemoteFilters() {
  if (remoteFilterFlight || !remoteFilterQueued) return;
  const queued = remoteFilterQueued; remoteFilterQueued = null;
  if (queued.owner !== remotePresentation?.owner || queued.session !== remotePresentationSession) return;
  remoteFilterFlight = queued;
  remoteControl('filters', queued.value).then(reply => {
    // Clearing/replacing a session must not let an old reply dispatch a new command.
    if (remoteFilterFlight !== queued) return;
    remoteFilterFlight = null;
    if (!reply.ok && !remoteFilterQueued && sameFilterValues(remoteFilterIntent?.value, queued.value)) remoteFilterIntent = null;
    flushRemoteFilters();
  });
}
export function clearRemoteFilters() {
  remoteFilterQueued = null; remoteFilterFlight = null; remoteFilterIntent = null;
  if (filterUpdateFrame !== null) { cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null; }
}
// END REMOTE FILTERS
export function releaseDetachedVideoFilter() {
  if (lastFilteredVideo?.isConnected === false) { restoreVideoFilter(lastFilteredVideo); lastFilteredVideo = null; }
}
export function applyVideoFiltersToElement(video) {
  const targetVideo = video || getVideoFilterTarget();
  if (video) rememberVideoFilterTarget(video);
  if (!targetVideo) return;
  if (lastFilteredVideo && lastFilteredVideo !== targetVideo) restoreVideoFilter(lastFilteredVideo);
  lastFilteredVideo = targetVideo;

  const parts = [];
  if (videoFilterState.brightness !== 100) parts.push(`brightness(${videoFilterState.brightness}%)`);
  if (videoFilterState.contrast !== 100) parts.push(`contrast(${videoFilterState.contrast}%)`);
  if (videoFilterState.saturate !== 100) parts.push(`saturate(${videoFilterState.saturate}%)`);
  // Filter ordering/clamping is significant; do not merge brightness across sepia.
  if (videoFilterState.nightShield) parts.push('sepia(38%) brightness(88%) contrast(95%)');
  if (videoFilterState.invert) parts.push('invert(100%) hue-rotate(180deg)');

  if (parts.length === 0) { restoreVideoFilter(targetVideo); return; }
  let saved = appliedVideoFilters.get(targetVideo);
  if (!saved) {
    saved = { value: targetVideo.style.getPropertyValue('filter'), priority: targetVideo.style.getPropertyPriority('filter'), applied: null };
    appliedVideoFilters.set(targetVideo, saved);
  }
  const filterCss = parts.join(' ');
  if (saved.applied === filterCss && targetVideo.style.getPropertyValue('filter') === filterCss) return;
  targetVideo.style.setProperty('filter', filterCss, 'important');
  saved.applied = filterCss;
}

export function updateFilterUiBadges() {
  const hdrBadge = document.getElementById('pvc-hdr-filter-badge');
  const bSlider = document.getElementById('pvc-filter-brightness');
  const cSlider = document.getElementById('pvc-filter-contrast');
  const sSlider = document.getElementById('pvc-filter-saturate');
  const bVal = document.getElementById('pvc-val-brightness');
  const cVal = document.getElementById('pvc-val-contrast');
  const sVal = document.getElementById('pvc-val-saturate');
  const nightBtn = document.getElementById('pvc-btn-night-shield');
  const invertBtn = document.getElementById('pvc-btn-invert-color');

  if (bSlider) bSlider.value = videoFilterState.brightness.toString();
  if (cSlider) cSlider.value = videoFilterState.contrast.toString();
  if (sSlider) sSlider.value = videoFilterState.saturate.toString();
  if (bVal) setUiText(bVal, `%${videoFilterState.brightness}`);
  if (cVal) setUiText(cVal, `%${videoFilterState.contrast}`);
  if (sVal) setUiText(sVal, `%${videoFilterState.saturate}`);
  // Switch rows: the class drives the look, aria-checked tells screen readers.
  nightBtn?.classList.toggle('pvc-active', videoFilterState.nightShield); nightBtn?.setAttribute('aria-checked', String(videoFilterState.nightShield));
  invertBtn?.classList.toggle('pvc-active', videoFilterState.invert); invertBtn?.setAttribute('aria-checked', String(videoFilterState.invert));

  if (hdrBadge) {
    const isCustom = videoFilterState.brightness !== 100 || videoFilterState.contrast !== 100 || videoFilterState.saturate !== 100 || videoFilterState.nightShield || videoFilterState.invert;
    setUiText(hdrBadge, videoFilterState.nightShield ? 'Gece' : (isCustom ? 'Özel' : 'Standart'));
  }
}

export function resetVideoFilters() {
  videoFilterState = { brightness: 100, contrast: 100, saturate: 100, nightShield: false, invert: false };
  scheduleVideoFilterUpdate();
  showToast('Görüntü Filtreleri Sıfırlandı');
}
