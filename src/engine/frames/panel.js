import { announceEvent } from '../core/events.js';
import { setUiText, setUiWaiting } from '../ui/messages.js';
import { clampPopupToViewport } from '../ui/viewport.js';
import { resetIdleTimer } from '../ui/idle.js';
import { adapterTip, setUiTipStop } from '../ui/tooltip.js';
import { forceAdapter } from '../core/state.js';
import { setSubtitleTiming, setSubtitleVisible, subtitleAppearance } from '../subtitles/state.js';
import { remoteControl, remoteFullscreen, remotePresentation, remoteRequests, remoteSourceSession } from './link.js';
import { applyHudPreferences } from '../ui/accessibility.js';
import { publishRemoteSourceState, renderRemoteQualities, renderRemoteTargets, setHudCollapsed, syncLocalMediaHud } from './remote.js';
import { getActiveContainer, syncSiteLayer } from '../ui/fullscreen-toast.js';
import { renderFrameLossNotice } from '../features/frame-loss.js';
import { updatePipButtonsState } from '../features/pip.js';
import { syncRemoteFilters, updateFilterUiBadges } from '../features/filters.js';
import { updateSubtitleAppearanceControls } from '../subtitles/parse-look.js';
import { subtitleOffsetText, updateSubtitleExplanation } from '../subtitles/timing.js';
import { updateSubtitleDriftControls } from '../subtitles/overlay.js';
import { setTargetPlaybackRate } from '../media/speed.js';
import { currentAudioMode, setAudioValues, syncAudioModeUi, updateVolumeSliderVisualGain } from '../media/audio.js';
import { lastObservedResolution, setObservedResolution } from '../quality/watch.js';
import { expectHudPlacementResync, placeFullscreenPanel, setNoVideoAlertVisible } from '../ui/placement.js';
import { showPanel } from '../toolbar/layout.js';
import { updateMediaTrackControls } from '../toolbar/tracks.js';
import { buildPvcPopup } from '../panel/build.js';

// FRAME PANEL: the panel for a player in another frame. The top page draws that player's state; in fullscreen the
// frame shows its own panel instead. The state itself is built and received in frames/remote.js.
export function renderRemoteHud() {
  const state = remotePresentation; if (!state) return;
  syncSiteLayer();
  const popup = document.getElementById('pvc-controller-popup') || buildPvcPopup();
  popup.__nokActivity = active => {
    if (popup.__nokLastActivity === active) return;
    popup.__nokLastActivity = active; remoteControl('presentation-active', active);
  };
  const target = getActiveContainer();
  const blockedTarget = ['IFRAME', 'FRAME', 'VIDEO'].includes(target.tagName);
  if (!blockedTarget && popup.parentElement !== target) target.appendChild(popup);
  if (state.fullscreen || blockedTarget) popup.style.display = 'none'; else showPanel(popup);
  const text = (id, value) => setUiText(document.getElementById(id), value);
  const value = (id, next) => { const input = document.getElementById(id); if (input && document.activeElement !== input) input.value = String(next); };
  if (remoteRequests.size === 0) {
    setAudioValues(state.requestedVolume, state.audioMode); setTargetPlaybackRate(state.requestedRate);
    syncRemoteFilters(state); Object.assign(subtitleAppearance, state.appearance);
    applyHudPreferences(state.hudPreferences);
    syncAudioModeUi(currentAudioMode); setHudCollapsed(state.hudCollapsed);
    setSubtitleVisible(state.subtitleEnabled);
    // The top panel only shows the correction; the media frame computes and applies it.
    setSubtitleTiming({ offset: state.subtitleOffset, drift: state.subtitleDriftRate ? { rate: state.subtitleDriftRate, anchor: 0 } : null,
      syncPoint: state.subtitleSyncPoint >= 0 ? { time: state.subtitleSyncPoint, offset: 0 } : null });
    value('pvc-speed-slider', state.requestedRate); value('pvc-volume-slider', state.requestedVolume);
    updateVolumeSliderVisualGain(document.getElementById('pvc-volume-slider'), state.requestedVolume);
    updateFilterUiBadges(); updateSubtitleAppearanceControls();
  }
  forceAdapter(state.forcedAdapter === 'none' ? '' : state.forcedAdapter);
  setObservedResolution(state.hasVideo ? `${state.width}x${state.height} (${state.height}p)` : '—');
  text('pvc-realtime-res-badge', `Gerçek: ${lastObservedResolution}`); setUiWaiting('pvc-res-wait', false); text('pvc-mini-res-val', `${state.height || '—'}p`);
  text('pvc-hdr-speed-badge', `${state.requestedRate}x`); text('pvc-mini-speed-val', `${state.rate}x`);
  text('pvc-hdr-volume-badge', `%${state.requestedVolume}`); text('pvc-mini-vol-val', `%${state.volume} (${state.audioMode === 'mono' ? 'M' : 'S'})`);
  text('pvc-hdr-audio-badge', state.audioMode.toUpperCase()); text('pvc-active-adapter-badge', state.adapter);
  setUiTipStop(document.getElementById('pvc-active-adapter-badge'), adapterTip(state.adapter));
  updatePipButtonsState(state.pipActive);
  text('pvc-mini-adapter-val', state.adapter.replace('Adapter', ''));
  const miniDrm = document.getElementById('pvc-mini-drm-icon'); if (miniDrm) miniDrm.style.display = state.drm ? 'inline-flex' : 'none';
  text('pvc-sub-offset-badge', subtitleOffsetText(state.subtitleOffset, false));
  updateSubtitleDriftControls(); updateMediaTrackControls();
  setUiText(document.getElementById('pvc-sub-toggle-btn'), state.subtitleEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', state.subtitleEnabled ? 'eye' : 'eyeOff');
  // Easy-read on/off buttons are switch rows: the class drives the look, aria-checked tells screen readers.
  const subToggle = document.getElementById('pvc-sub-toggle-btn');
  subToggle?.classList.toggle('pvc-active', !!state.subtitleEnabled); subToggle?.setAttribute('aria-checked', String(!!state.subtitleEnabled));
  text('pvc-sub-status-text', state.subtitleLoaded ? 'Altyazı yüklü (oynatıcı çerçevesinde).' : 'Yüklü altyazı yok (Sıfır Depolama RAM Modu)');
  updateSubtitleExplanation(null);
  const drmBadge = document.getElementById('pvc-drm-status-badge'); if (drmBadge) drmBadge.style.display = state.drm ? 'block' : 'none';
  setNoVideoAlertVisible(!state.hasVideo);
  renderFrameLossNotice();
  renderRemoteQualities(); renderRemoteTargets();
  announceEvent('remoteStateShown', state);
}
export function syncRemoteFullscreen() {
  if (!remoteSourceSession) return;
  let popup = document.getElementById('pvc-controller-popup');
  if (remoteFullscreen()) {
    popup ||= buildPvcPopup();
    const target = getActiveContainer(); if (popup.parentElement !== target) target.appendChild(popup);
    popup.classList.add('pvc-in-fullscreen'); showPanel(popup);
    syncLocalMediaHud();
    expectHudPlacementResync();
    placeFullscreenPanel(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
  } else if (popup) { popup.style.display = 'none'; popup.classList.remove('pvc-in-fullscreen'); }
  publishRemoteSourceState();
}
