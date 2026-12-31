import { announceEvent } from '../core/events.js';
import { setUiText } from '../ui/messages.js';
import { currentActiveAdapterName, HOSTNAME } from '../core/state.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { addDiagnosticLog } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { detectDrmStatus } from './drm.js';
import { findVideoAndPlayer } from './discovery.js';
import { YouTubeAdapter } from '../players/hls-youtube.js';
import { KickAdapter } from '../players/kick.js';
import { TrtAdapter } from '../players/now-trt.js';

// Web Audio API State (Ses Yükseltme %0 - %300 & Mono/Stereo)
export let currentAudioVolumePercent = 100;
export let currentAudioMode = 'stereo'; // 'stereo' | 'mono'
// Only stores the values, for a panel that shows a player in another frame; setAudioVolume and setAudioMode apply them.
export function setAudioValues(percent, mode) { currentAudioVolumePercent = percent; currentAudioMode = mode; }
export let audioContextInstance = null;
export let audioGainNodeInstance = null;
let audioSplitterNodeInstance = null;
let audioMergerNodeInstance = null;
export let audioSourceElementMap = new WeakMap();

// AUDIO SOURCE LIFETIME: the AudioContext can retain connected media even behind a WeakMap.
const audioSourceVideoRefs = new Set();
const audioVideoRefLookup = new WeakMap();
const audioRootObservers = new WeakMap();
const audioGraphs = new WeakMap(), audioResumeTasks = new WeakMap();
const audioContextFinalizer = new FinalizationRegistry(ctx => {
  // Suspend/disconnect happens immediately on removal. Close only after the media
  // is unreachable, so a temporarily detached element can still be reinserted.
  if (ctx.state !== 'closed') ctx.close().catch(() => {});
});
let activeAudioSource = null, activeAudioVideoRef = null, activeAudioRoutingMode = null;
function disconnectSharedAudioOutput() {
  for (const node of [audioGainNodeInstance, audioSplitterNodeInstance, audioMergerNodeInstance]) {
    try { node?.disconnect(); } catch (_) {}
  }
}
function isAudioVideoConnected(video) {
  if (!video || video.isConnected === false) return false;
  const doc = video.ownerDocument, view = doc?.defaultView;
  if (doc && !view) return false;
  try {
    if (view && view !== window && (view.closed || (view.parent !== view && !view.frameElement?.isConnected))) return false;
  } catch (_) { return false; }
  return true;
}
export function releaseDetachedAudioSources() {
  for (const ref of audioSourceVideoRefs) {
    const video = ref.deref();
    if (!video) { audioSourceVideoRefs.delete(ref); continue; }
    if (isAudioVideoConnected(video)) continue;
    const source = audioSourceElementMap.get(video);
    try { source?.disconnect(); } catch (_) {}
    if (source && source === activeAudioSource) {
      activeAudioSource = null; activeAudioVideoRef = null; activeAudioRoutingMode = null; disconnectSharedAudioOutput();
    }
    const ctx = source?.context;
    if (ctx && ctx.state !== 'closed') {
      // Suspended contexts release native processing roots while preserving reinsertion.
      // A separate context per media owner avoids pausing another player's sound.
      ctx.suspend().then(() => {
        if (isAudioVideoConnected(ref.deref())) resumeOwnedAudioContext(ctx);
      }).catch(() => {});
    }
    if (ctx && ctx === audioContextInstance && !activeAudioSource) {
      audioContextInstance = null; audioGainNodeInstance = null;
      audioSplitterNodeInstance = null; audioMergerNodeInstance = null;
    }
    audioSourceVideoRefs.delete(ref);
    // Keep the weak binding: a reinserted element cannot be bound a second time.
  }
}
function observeAudioRootMutations(records) {
  if (records.some(record => record.removedNodes.length > 0)) releaseDetachedAudioSources();
}
function trackAudioSourceVideo(video) {
  let ref = audioVideoRefLookup.get(video);
  if (!ref) { ref = new WeakRef(video); audioVideoRefLookup.set(video, ref); }
  audioSourceVideoRefs.add(ref);
  const root = video.getRootNode?.();
  if (root && (root.host || (root.nodeType === 9 && root !== document)) && typeof MutationObserver === 'function' && !audioRootObservers.has(root)) {
    const observer = new MutationObserver(observeAudioRootMutations);
    observer.observe(root, { childList: true, subtree: true }); audioRootObservers.set(root, observer);
  }
}
function restorePreviousAudioSource(nextVideo) {
  if (!activeAudioSource || activeAudioVideoRef?.deref() === nextVideo) return;
  const previous = activeAudioVideoRef?.deref(), source = activeAudioSource;
  activeAudioSource = null; activeAudioVideoRef = null; activeAudioRoutingMode = null;
  try {
    source.disconnect();
    // Another still-present player keeps its native stereo/volume, without the shared boost.
    if (isAudioVideoConnected(previous)) source.connect(source.context.destination);
  } catch (_) {}
  disconnectSharedAudioOutput();
}
function resumeOwnedAudioContext(ctx) {
  if (ctx.state !== 'suspended' || audioResumeTasks.has(ctx)) return;
  const task = ctx.resume().catch(() => {}).finally(() => audioResumeTasks.delete(ctx));
  audioResumeTasks.set(ctx, task);
}

export function initAudioGraphForVideo(video) {
  if (!video) return null;
  releaseDetachedAudioSources();
  restorePreviousAudioSource(video);
  if (detectDrmStatus(video).isDrm) {
    addDiagnosticLog('INFO', 'WEB_AUDIO_DRM_SKIPPED');
    return null;
  }
  // Native stereo volume needs no irreversible MediaElementAudioSource connection.
  // Firefox can ignore rate changes for an audio-less video routed through Web Audio
  // (Mozilla bug 1942609). Use capability evidence, never a browser/version cutoff.
  if (video.readyState < 1 || (video.readyState >= 1 && video.mozHasAudio === false)) return null;
  if (currentAudioVolumePercent <= 100 && currentAudioMode === 'stereo' && !audioSourceElementMap.has(video)) return null;
  try {
    let source = audioSourceElementMap.get(video);
    let ctx = source?.context;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      try {
        source = ctx.createMediaElementSource(video);
        audioSourceElementMap.set(video, source);
        audioContextFinalizer.register(video, ctx);
      } catch (e) {
        ctx.close?.().catch(() => {});
        return null;
      }
    }
    resumeOwnedAudioContext(ctx);
    trackAudioSourceVideo(video);
    let graph = audioGraphs.get(ctx);
    if (!graph) {
      graph = { gain: ctx.createGain(), splitter: null, merger: null, requestedGain: null }; audioGraphs.set(ctx, graph);
    }
    audioContextInstance = ctx; audioGainNodeInstance = graph.gain;
    const requestedGain = currentAudioVolumePercent > 100 ? currentAudioVolumePercent / 100 : 1;
    // AudioParam.value can lag behind scheduled events by a rendering quantum.
    if (graph.requestedGain !== requestedGain) {
      audioGainNodeInstance.gain.setValueAtTime(requestedGain, audioContextInstance.currentTime); graph.requestedGain = requestedGain;
    }
    if (currentAudioMode === 'mono' && !graph.splitter) {
      graph.splitter = ctx.createChannelSplitter(2); graph.merger = ctx.createChannelMerger(2);
    }
    audioSplitterNodeInstance = graph.splitter; audioMergerNodeInstance = graph.merger;

    applyAudioGraphRouting(source);
    return { ctx: audioContextInstance };
  } catch (err) {
    return null;
  }
}

function applyAudioGraphRouting(sourceNode) {
  if (!audioContextInstance || !audioGainNodeInstance) return;
  const { video } = findVideoAndPlayer();
  if (video && detectDrmStatus(video).isDrm) return;
  const source = sourceNode || (video ? audioSourceElementMap.get(video) : null);
  if (!source) return;
  if (source === activeAudioSource && activeAudioVideoRef?.deref() === video && activeAudioRoutingMode === currentAudioMode) return;

  try {
    restorePreviousAudioSource(video);
    source.disconnect();
    audioGainNodeInstance.disconnect();
    if (audioSplitterNodeInstance) audioSplitterNodeInstance.disconnect();
    if (audioMergerNodeInstance) audioMergerNodeInstance.disconnect();

    if (currentAudioMode === 'mono' && audioSplitterNodeInstance && audioMergerNodeInstance) {
      source.connect(audioSplitterNodeInstance);
      audioSplitterNodeInstance.connect(audioMergerNodeInstance, 0, 0);
      audioSplitterNodeInstance.connect(audioMergerNodeInstance, 0, 1);
      audioSplitterNodeInstance.connect(audioMergerNodeInstance, 1, 0);
      audioSplitterNodeInstance.connect(audioMergerNodeInstance, 1, 1);
      audioMergerNodeInstance.connect(audioGainNodeInstance);
    } else {
      source.connect(audioGainNodeInstance);
    }

    audioGainNodeInstance.connect(audioContextInstance.destination);
    activeAudioSource = source; activeAudioVideoRef = new WeakRef(video); activeAudioRoutingMode = currentAudioMode;
  } catch (e) {}
}

export function updateVolumeSliderVisualGain(slider, percent) {
  if (!slider) return;
  slider.classList.remove('pvc-gain-normal', 'pvc-gain-warm', 'pvc-gain-hot');
  const ratio = Math.min(100, Math.max(0, (percent / 300) * 100));

  let activeColor = 'var(--pvc-accent-ink, #92bfd5)';
  if (percent > 200) {
    slider.classList.add('pvc-gain-hot');
    activeColor = 'var(--pvc-danger, #f43f5e)';
  } else if (percent > 100) {
    slider.classList.add('pvc-gain-warm');
    activeColor = 'var(--pvc-warning, #f59e0b)';
  } else {
    slider.classList.add('pvc-gain-normal');
    activeColor = 'var(--pvc-accent-ink, #92bfd5)';
  }

  slider.style.setProperty(
    'background',
    `linear-gradient(90deg, ${activeColor} 0%, ${activeColor} ${ratio}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) ${ratio}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) 100%)`,
    'important'
  );
}

let isInternalVolumeUpdating = false;

function renderVolumeHud(percent) {
  const slider = document.getElementById('pvc-volume-slider');
  const hdrBadge = document.getElementById('pvc-hdr-volume-badge');
  if (slider) {
    slider.value = percent.toString();
    updateVolumeSliderVisualGain(slider, percent);
  }
  if (hdrBadge) {
    setUiText(hdrBadge, `%${percent}`);
    hdrBadge.style.color = percent > 200 ? 'var(--pvc-danger, #f43f5e)' : (percent > 100 ? 'var(--pvc-warning, #fbbf24)' : 'var(--pvc-accent-ink, #92bfd5)');
  }
  announceEvent('playbackChanged');
}
// The level the site's own control shows: the player's when it keeps one, otherwise the video's.
export function readMediaVolume(video) {
  return YouTubeAdapter.readVolume(video) ?? Math.round(video.volume * 100);
}
// The panel shows the media's real level, so a first touch cannot jump the volume. A change the
// panel did not make (the site's own control, its autoplay mute) replaces the panel's value.
export function adoptMediaVolume(video) {
  if (!video || isInternalVolumeUpdating || remotePresentation) return;
  const actual = video.muted ? 0 : readMediaVolume(video);
  if (actual === Math.min(100, currentAudioVolumePercent)) return;
  currentAudioVolumePercent = actual;
  if (audioSourceElementMap.has(video)) initAudioGraphForVideo(video);
  renderVolumeHud(actual);
  announceEvent('frameStateChanged');
}

export function setAudioVolume(percent) {
  if (remotePresentation) { remoteControl('volume', Math.max(0, Math.min(300, percent))); return; }
  if (isInternalVolumeUpdating) return;
  isInternalVolumeUpdating = true;
  try {
    const { video } = findVideoAndPlayer();
    const isDrm = video ? detectDrmStatus(video).isDrm : false;
    const validPercent = Math.max(0, Math.min(300, Math.round(percent)));
    currentAudioVolumePercent = validPercent;
    addDiagnosticLog('INFO', 'VOLUME_REQUESTED', { percent: validPercent });

    if (video && !YouTubeAdapter.setVolume(validPercent, video)) {
      if (validPercent === 0) {
        video.muted = true;
        video.volume = 0;
      } else {
        video.muted = false;
        video.volume = Math.min(1.0, validPercent / 100);
      }
    }

    if (HOSTNAME.includes('kick.com')) {
      KickAdapter.syncKickPlayerVolume(validPercent, video);
    } else if (HOSTNAME.includes('trt') || currentActiveAdapterName === 'TrtAdapter') {
      TrtAdapter.syncTrtUiVolume(validPercent);
    }

    if (video && !isDrm) {
      initAudioGraphForVideo(video);
    }
    if (video) announceEvent('volumeRequested', { video, percent: validPercent });

    renderVolumeHud(validPercent);

    let boostMsg = '';
    if (isDrm && validPercent > 100) {
      boostMsg = ' (DRM: Yerel %100 Limiti)';
    } else if (validPercent > 100) {
      boostMsg = ` (+${validPercent - 100}% Booster)`;
    }
    showToast(`Ses: %${validPercent}${boostMsg}`);
  } finally {
    isInternalVolumeUpdating = false;
  }
}

// Play/pause for both layouts; returns whether the video is now paused (null when there is nothing to toggle
// here, e.g. the request went to an embedded player frame).
export function togglePlayback() {
  if (remotePresentation) { remoteControl('play'); return null; }
  const { video } = findVideoAndPlayer();
  if (!video) return null;
  if (video.paused) { video.play().catch(() => {}); return false; }
  video.pause(); return true;
}

export function syncAudioModeUi(mode) {
  setUiText(document.getElementById('pvc-hdr-audio-badge'), mode.toUpperCase());
  for (const value of ['stereo', 'mono']) {
    const button = document.getElementById(`pvc-audio-${value}-btn`);
    button?.classList.toggle('pvc-audio-active', mode === value);
    button?.setAttribute('aria-pressed', String(mode === value));
  }
}
export function setAudioMode(mode) {
  if (remotePresentation) { remoteControl('audio', mode); return; }
  if (mode !== 'stereo' && mode !== 'mono') return;
  currentAudioMode = mode;
  addDiagnosticLog('INFO', 'AUDIO_MODE_CHANGED', { mono: mode === 'mono' ? 1 : 0 });
  const { video } = findVideoAndPlayer();
  if (video) {
    initAudioGraphForVideo(video);
  }

  syncAudioModeUi(mode);

  announceEvent('playbackChanged');
  showToast(`Ses Modu: ${mode === 'mono' ? 'Mono (Birleşik Kanal)' : 'Stereo (Çift Kanal)'}`);
}

export function seekBy(seconds) {
  if (remotePresentation) { remoteControl('seek', seconds); return true; }
  const { video, player } = findVideoAndPlayer();
  if (!video) return false;
  addDiagnosticLog('INFO', 'SEEK_REQUESTED', { delta: seconds });

  try {
    const current = (player && typeof player.currentTime === 'function') ? player.currentTime() : (video.currentTime || 0);
    const target = Math.max(0, current + seconds);

    if (player && typeof player.currentTime === 'function') {
      player.currentTime(target);
    } else {
      video.currentTime = target;
    }

    showToast(seconds > 0 ? `+${seconds}s İleri` : `${seconds}s Geri`);
    return true;
  } catch (err) {
    return false;
  }
}
