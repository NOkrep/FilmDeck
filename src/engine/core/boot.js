import { EXTENSION_VERSION } from './intro.js';
import { setUiText } from '../ui/messages.js';
import { clampPopupToViewport, isFullscreenMode } from '../ui/viewport.js';
import { resetIdleTimer } from '../ui/idle.js';
import { frameProtocol, postHudSignal, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { clearRemoteSession } from '../frames/remote.js';
import { showToast, syncFullscreenElements } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { adLifecycle, adoptMediaVolumeOutsideAds } from '../features/ads.js';
import { clearFrameLossOffer } from '../features/frame-loss.js';
import { targetEnforcedPlaybackRate } from '../media/speed.js';
import { initAudioGraphForVideo } from '../media/audio.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import { forgetLocalVideoSearch, monitorVideoResolution, startQualityWatch, updateRealtimeResolutionBadge } from '../quality/watch.js';
import { resetPopupToDefaultPosition } from '../ui/placement.js';
import { applyToolbarLayout } from '../toolbar/layout.js';
import { buildPvcPopup } from '../panel/build.js';

// The one way to show the panel, for both a first click (PVC_OPEN_POPUP) and a toggle. It reads the media's own
// volume and speed; two copies of this once drifted apart and the first open showed 1x over a 1.5x video.
export function showPvcPopup(popup) {
  popup.style.display = 'block';
  resetPopupToDefaultPosition(popup); clearFrameLossOffer();
  clampPopupToViewport(popup);
  applyToolbarLayout(); // The window can have changed size while the panel was closed.
  resetIdleTimer(popup);
  startQualityWatch();
  renderDynamicQualityButtons();
  updateRealtimeResolutionBadge();

  const { video } = findVideoAndPlayer();
  window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
  if (video && video.readyState > 0) {
    monitorVideoResolution(video);
    adoptMediaVolumeOutsideAds(video);
    const slider = popup.querySelector('#pvc-speed-slider');
    const hdrSpeed = popup.querySelector('#pvc-hdr-speed-badge');
    // During an ad the media runs at a temporary 16x; the panel shows the user's own speed.
    const shownRate = adLifecycle.isActive(video) ? targetEnforcedPlaybackRate : (video.playbackRate || 1.0);
    if (slider) slider.value = shownRate.toString();
    if (hdrSpeed) setUiText(hdrSpeed, `${shownRate}x`);
    initAudioGraphForVideo(video);
  }
  showToast(`FilmDeck Aktif (v${EXTENSION_VERSION})`);
}

export function togglePvcPopup() {
  if (remotePresentation || remoteSourceSession) { postHudSignal('PVC_HUD_CLOSED'); clearRemoteSession(); return; }
  if (frameProtocol && window.parent !== window && !isFullscreenMode()) { window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return; }
  let popup = document.getElementById('pvc-controller-popup');
  const wasClosed = !popup || popup.style.display === 'none';
  if (!popup) {
    popup = buildPvcPopup();
  }
  syncFullscreenElements();
  if (wasClosed) { showPvcPopup(popup); return; }
  popup.style.display = 'none';
  postHudSignal('PVC_HUD_CLOSED'); forgetLocalVideoSearch();
}
