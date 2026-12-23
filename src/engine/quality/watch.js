import { announceEvent } from '../core/events.js';
import { setUiMarkup, setUiText, setUiWaiting } from '../ui/messages.js';
import { customSubtitleCues } from '../subtitles/state.js';
import { postHudSignal, remoteFullscreen, remotePresentation, remoteSourceActive, remoteSourceSession } from '../frames/link.js';
import { updateDrmHudBadge } from '../media/drm.js';
import { controlledVideo, findVideoAndPlayer, getMediaCandidates } from '../media/discovery.js';
import { pendingQualityLabel, qualityControlState } from './context.js';
import { updateCollapsedSummaryBar } from './summary-bar.js';
import { getActiveAdapter, updateAdapterHudBadge } from './adapter.js';
import { adLifecycle, adoptMediaVolumeOutsideAds } from '../features/ads.js';
import { updatePipButtonsState } from '../features/pip.js';
import { applyVideoFiltersToElement } from '../features/filters.js';
import { renderCustomSubtitleCue } from '../subtitles/overlay.js';
import { currentAudioMode, currentAudioVolumePercent, initAudioGraphForVideo } from '../media/audio.js';
import { renderDynamicQualityButtons, updateQualityVerification } from './control.js';
import { setNoVideoAlertVisible } from '../ui/placement.js';

export let qualityWatchTimer = null;
export let lastObservedResolution = 'Ölçülüyor...';
export function setObservedResolution(text) { lastObservedResolution = text; }
let localVideoSeen = false, localSearchAfterLoss = false;
export function forgetLocalVideoSearch() { localVideoSeen = false; localSearchAfterLoss = false; }
export function startQualityWatch() {
  clearTimeout(qualityWatchTimer);
  if (remotePresentation) { qualityWatchTimer = null; return; }
  const tick = () => {
    if (remoteSourceSession) {
      if (document.hidden || (!remoteSourceActive && !remoteFullscreen())) {
        const context = qualityControlState.context;
        if (context?.video?.isConnected !== false && context?.video && qualityControlState.request) updateQualityVerification(context.video, context.player);
        qualityWatchTimer = setTimeout(tick, 750); return;
      }
      const { video } = findVideoAndPlayer(); if (video) monitorVideoResolution(video);
      announceEvent('frameStateChanged'); qualityWatchTimer = setTimeout(tick, 750); return;
    }
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup || popup.style.display === 'none') { qualityWatchTimer = null; return; }
    if (!document.hidden) {
      if (popup.classList.contains('pvc-idle-hidden')) {
        const context = qualityControlState.context;
        if (context?.video && context.video.isConnected !== false && qualityControlState.request) updateQualityVerification(context.video, context.player);
      } else {
        const selection = findVideoAndPlayer();
        if (selection.video) monitorVideoResolution(selection.video);
        renderDynamicQualityButtons();
        updateRealtimeResolutionBadge();
        updateVideoTargetControls();
      }
    }
    qualityWatchTimer = setTimeout(tick, 750);
  };
  qualityWatchTimer = setTimeout(tick, 750);
}

export function updateVideoTargetControls() {
  if (remotePresentation) { announceEvent('remoteTargetsStale'); return; }
  const select = document.getElementById('pvc-video-target');
  if (!select || document.activeElement === select) return;
  const candidates = getMediaCandidates();
  const sameVideos = select.__nokVideos?.length === candidates.length
    && select.__nokVideos.every((video, i) => video === candidates[i].video);
  const labelSignature = candidates.map(item => item.video.videoHeight || 0).join(',');
  if (!sameVideos || select.__nokVideoLabels !== labelSignature) {
    setUiMarkup(select, '');
    const automatic = document.createElement('option'); automatic.value = 'auto'; setUiText(automatic, 'Otomatik seçim'); select.appendChild(automatic);
    candidates.forEach(({ video }, i) => {
      const option = document.createElement('option'); option.value = String(i);
      const resolution = video.videoHeight > 0 ? `${video.videoHeight}p` : '—';
      setUiText(option, `Video ${i + 1} · ${resolution}`); select.appendChild(option);
    });
    select.__nokVideos = candidates.map(item => item.video);
    select.__nokVideoLabels = labelSignature;
  }
  const index = candidates.findIndex(item => item.video === controlledVideo);
  select.value = index >= 0 ? String(index) : 'auto';
}

// An open top panel that loses its video on a page transition must look in frames again;
// otherwise a player that arrives in an iframe stays unfound until the panel is reopened.
function resumeFrameSearchAfterVideoLoss(video) {
  if (window.parent !== window || remoteSourceSession) return;
  if (document.getElementById('pvc-controller-popup')?.style.display !== 'block') return;
  if (video) {
    localVideoSeen = true;
    if (localSearchAfterLoss) { localSearchAfterLoss = false; postHudSignal('PVC_HUD_OPENED'); }
  } else if (localVideoSeen) {
    localVideoSeen = false; localSearchAfterLoss = true;
    window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
  }
}

export function updateRealtimeResolutionBadge() {
  if (remotePresentation) { announceEvent('remoteViewStale'); return; }
  const { video, player } = findVideoAndPlayer();
  const badge = document.getElementById('pvc-realtime-res-badge');
  if (!badge) return;
  setUiWaiting('pvc-res-wait', !!video && !video.videoWidth && video.networkState === 2);

  if (video && video.videoWidth > 0 && video.videoHeight > 0) {
    const w = video.videoWidth;
    const h = video.videoHeight;
    let label = `${h}p`;

    if (h >= 1000 || w >= 1900) label = '1080p FHD';
    else if (h >= 700 || w >= 1200) label = '720p HD';
    else if (h >= 540 || (w >= 720 && h >= 500)) label = '576p PAL';
    else if (h >= 450 || (w >= 600 && h >= 400)) label = '480p SD';
    else if (h >= 320) label = '360p SD';

    setObservedResolution(`${w}x${h} (${label})`);

    setUiText(badge, `Gerçek: ${lastObservedResolution}`);
    badge.style.color = 'var(--pvc-accent-ink, #92bfd5)';
  } else {
    setUiText(badge, 'Çözünürlük: Bekleniyor...');
    badge.style.color = 'var(--pvc-muted, #a2b6c0)';
  }

  setNoVideoAlertVisible(!video);
  resumeFrameSearchAfterVideoLoss(video);
  if (video) {
    updateDrmHudBadge(video);
    const adapter = getActiveAdapter(video, player);
    updateAdapterHudBadge(adapter);
    applyVideoFiltersToElement(video);
  }
  updateQualityVerification(video, player);
  updateCollapsedSummaryBar();
}

export function monitorVideoResolution(video) {
  // volumechange alone misses a level set before this listener exists, and Firefox's mute changes at 16x.
  if (video?.readyState > 0) adoptMediaVolumeOutsideAds(video);
  if (!video || video.__nokMonitored) return;
  video.__nokMonitored = true;

  const handleResize = () => {
    if (findVideoAndPlayer().video !== video) return;
    if (currentAudioVolumePercent > 100 || currentAudioMode === 'mono') initAudioGraphForVideo(video);
    updateRealtimeResolutionBadge();
    renderDynamicQualityButtons();
  };

  video.addEventListener('volumechange', () => { if (findVideoAndPlayer().video === video) adoptMediaVolumeOutsideAds(video); });
  video.addEventListener('resize', handleResize);
  video.addEventListener('loadedmetadata', handleResize);
  video.addEventListener('playing', handleResize);
  video.addEventListener('timeupdate', () => {
    const popup = document.getElementById('pvc-controller-popup');
    const pending = ['pending', 'rendition-confirmed'].includes(qualityControlState.request?.status);
    if (!customSubtitleCues.length && !pending && !remoteSourceSession
        && (!popup || popup.style.display === 'none')) return;
    const selected = findVideoAndPlayer();
    if (selected.video !== video) return;
    updateQualityVerification(video, selected.player);
    if (pendingQualityLabel || lastObservedResolution.includes('Bekleniyor')) {
      updateRealtimeResolutionBadge();
    }
    renderCustomSubtitleCue(video);
    // A player adds its audio and subtitle tracks after the manifest loads; the lists follow, at most once a second.
    if (popup && popup.style.display !== 'none' && !remotePresentation && performance.now() - (video.__nokTrackCheck || 0) > 1000) {
      video.__nokTrackCheck = performance.now(); announceEvent('mediaTracksStale');
    }
  });
  video.addEventListener('enterpictureinpicture', () => {
    updatePipButtonsState(true);
    announceEvent('frameStateChanged');
    renderCustomSubtitleCue(video);
  });
  video.addEventListener('leavepictureinpicture', () => {
    updatePipButtonsState(false);
    announceEvent('frameStateChanged');
    renderCustomSubtitleCue(video);
  });

  applyVideoFiltersToElement(video);
  handleResize();

  video.addEventListener('ended', () => { if (adLifecycle.isActive(video)) adLifecycle.stop(); });
}
