import { announceEvent } from '../core/events.js';
import { setUiMarkup, setUiText, uiIcon, uiLanguage } from '../ui/messages.js';
import { clampPopupToViewport } from '../ui/viewport.js';
import { setHotkeysValue } from '../ui/preferences.js';
import { resetIdleTimer } from '../ui/idle.js';
import { qualityChipTip, setUiTip, setUiTipStop } from '../ui/tooltip.js';
import { currentActiveAdapterName, forceAdapter, userForcedAdapterName } from '../core/state.js';
import {
  customSubtitleCues, loadSubtitleCues, resetSubtitleTiming, setSubtitleVisible, subtitleAppearance, subtitleDrift,
  subtitleOffsetMs, subtitleOverlayEnabled, subtitleRenderStatus, subtitleSyncPoint
} from '../subtitles/state.js';
import {
  frameProtocol, openRemoteSource, pendingRemoteSourceSession, postHudSignal, presentRemoteState,
  rejectRemoteRequests, remoteControl, remoteFullscreen, remoteIdentityToken, remotePresentation,
  remotePresentationSession, remoteSourceOwner, remoteSourceSession, renewRemoteSourceOwner, resetFrameLink,
  retiredRemoteSessions, setPendingRemoteSource, setRemoteSourceActive, settleRemoteRequest
} from './link.js';
import { applyHudPreferences, currentHudPreferences } from '../ui/accessibility.js';
import { addDiagnosticLog } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { detectDrmStatus } from '../media/drm.js';
import {
  controlledVideo, findVideoAndPlayer, getMediaCandidates, invalidateMediaDiscovery, setControlledVideo
} from '../media/discovery.js';
import { readMediaTracks, selectMediaTrack } from '../features/media-tracks.js';
import { getQualitySourceKey, qualityControlState, qualityMediaEpochs, readQualityDiagnostics } from '../quality/context.js';
import { discoverStreamQualities, getActiveAdapter } from '../quality/adapter.js';
import { loopEngine, loopFrameState } from '../features/loop.js';
import { sourceMeter } from '../features/source-latency.js';
import { adoptMediaVolumeOutsideAds } from '../features/ads.js';
import { clearFrameLossOffer, frameLossState, settleFrameLoss } from '../features/frame-loss.js';
import { clearPipActivationPrompt, pipFailureMessage, toggleLocalPictureInPicture } from '../features/pip.js';
import {
  cancelVideoFilterDraw, clearRemoteFilters, settleVideoFilters, setVideoFilters, updateFilterUiBadges,
  videoFilterState
} from '../features/filters.js';
import { updateSubtitleAppearanceControls } from '../subtitles/parse-look.js';
import { subtitleClockAt, subtitleFrameState, subtitleOffsetText } from '../subtitles/timing.js';
import {
  alignSubtitleCueNow, applySubtitleTiming, clearSubtitleDrift, injectNativeTextTrackCues, markSubtitleSyncPoint,
  renderCustomSubtitleCue, setSubtitleOffset, shiftSubtitleSync, updateSubtitleDriftControls
} from '../subtitles/overlay.js';
import { setSpeed, targetEnforcedPlaybackRate } from '../media/speed.js';
import {
  currentAudioMode, currentAudioVolumePercent, readMediaVolume, seekBy, setAudioMode, setAudioVolume, syncAudioModeUi,
  updateVolumeSliderVisualGain
} from '../media/audio.js';
import { requestQuality, setQualityWaiting, updateQualityVerification } from '../quality/control.js';
import {
  monitorVideoResolution, qualityWatchTimer, startQualityWatch, updateRealtimeResolutionBadge
} from '../quality/watch.js';
import { buildDiagnosticPayload } from '../report/payload.js';
import {
  applyHudPlacement, expectHudPlacementResync, hudPlacement, resetPopupToDefaultPosition, setHudPlacement
} from '../ui/placement.js';

// FRAME PRESENTATION: bounded UI state; media stays in its owning document.
// Who presents whom and the commands between them are in frames/link.js.
export let hudCollapsed = false;
let remoteSourceTarget = null;
let remoteSourceRevision = 0, remoteSourceSignature = '', remoteSourceQualities = [], remoteSourceCandidates = [];
export function clearRemoteSession(retire = true, keepOpen = false) {
  settleVideoFilters();
  clearPipActivationPrompt();
  const hadRemote = remotePresentation || remoteSourceSession;
  resetFrameLink(retire); clearRemoteFilters();
  remoteSourceTarget = null; remoteSourceQualities = []; remoteSourceCandidates = [];
  clearFrameLossOffer();
  if (hadRemote) {
    clearTimeout(qualityWatchTimer);
    const popup = document.getElementById('pvc-controller-popup'); if (popup && !keepOpen) popup.style.display = 'none';
    for (const id of ['pvc-error-modal', 'pvc-adapter-modal', 'pvc-drm-modal']) document.getElementById(id)?.remove();
  }
}
function syncRemoteMediaOwner(video, player) {
  // Primitive identities avoid retaining a removed video, SDK instance or MediaStream.
  const next = { video: remoteIdentityToken(video), player: remoteIdentityToken(player), source: getQualitySourceKey(video, player),
    sourceObject: remoteIdentityToken(video?.srcObject), epoch: video ? qualityMediaEpochs.get(video) || 0 : 0 };
  if (remoteSourceTarget && Object.keys(next).some(key => next[key] !== remoteSourceTarget[key])) {
    cancelVideoFilterDraw(); renewRemoteSourceOwner(); clearPipActivationPrompt();
  }
  remoteSourceTarget = next;
}
function buildRemoteSourceState() {
  if (!frameProtocol || !remoteSourceSession) return null;
  const selection = findVideoAndPlayer(), { video, player } = selection;
  const qualities = discoverStreamQualities(selection).slice(0, 128);
  syncRemoteMediaOwner(video, player);
  updateQualityVerification(video, player);
  const candidates = getMediaCandidates().slice(0, 32).map(item => item.video);
  const signature = JSON.stringify([qualityControlState.generation, userForcedAdapterName,
    qualities.map(item => [item.id, item.height, item.bitrate, item.sourceLabel, item.representationId]), candidates.map(remoteIdentityToken)]);
  if (signature !== remoteSourceSignature) {
    remoteSourceSignature = signature; remoteSourceRevision = (remoteSourceRevision + 1) % 2147483647;
  }
  remoteSourceQualities = qualities; remoteSourceCandidates = candidates;
  const request = readQualityDiagnostics(video, player);
  const bounded = (value, min, max, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  return frameProtocol.cleanState({
    owner: remoteSourceOwner, revision: remoteSourceRevision, hasVideo: !!video && video.readyState > 0, fullscreen: remoteFullscreen(), hudCollapsed, hudPlacement, hudPreferences: currentHudPreferences(),
    paused: video?.paused !== false, muted: video?.muted === true,
    pipActive: !!video && ((video.ownerDocument || document).pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture'),
    width: Math.round(bounded(video?.videoWidth, 0, 16384)), height: Math.round(bounded(video?.videoHeight, 0, 8640)),
    rate: bounded(video?.playbackRate, 0, 16), requestedRate: targetEnforcedPlaybackRate,
    volume: bounded(video ? readMediaVolume(video) : 0, 0, 100), requestedVolume: currentAudioVolumePercent, audioMode: currentAudioMode,
    adapter: video ? currentActiveAdapterName : 'none', forcedAdapter: userForcedAdapterName || 'none', drm: !!video && detectDrmStatus(video).isDrm,
    qualities: qualities.map(item => ({ height: bounded(item.height, 0, 4320), bitrate: bounded(item.bitrate, 0, 1000000000) })),
    verification: request.verification, requestedHeight: request.requestedHeight || 0,
    requestedIndex: qualities.findIndex(item => item.id === qualityControlState.request?.id),
    decodedMatch: request.decodedMatch, renditionMatch: request.renditionMatch, playlistMapping: request.playlistMapping,
    subtitleLoaded: customSubtitleCues.length > 0, subtitleEnabled: subtitleOverlayEnabled,
    subtitleStatus: subtitleRenderStatus, subtitleOffset: subtitleOffsetMs, ...subtitleFrameState(video),
    subtitleDriftRate: subtitleDrift ? subtitleDrift.rate : 0, subtitleSyncPoint: subtitleSyncPoint ? bounded(subtitleSyncPoint.time, 0, 864000) : -1,
    // The file's clock now, for the top panel's "now this line" list; frame bridge only, never a report.
    subtitleClock: video && customSubtitleCues.length ? bounded(subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime), -1, 864000, -1) : -1,
    mediaTracks: readMediaTracks(video, player), loop: loopFrameState(video), sources: sourceMeter.view(video, player),
    appearance: { ...subtitleAppearance }, filters: { ...videoFilterState },
    candidates: candidates.map(item => ({ height: Math.round(bounded(item.videoHeight, 0, 8640)) })), target: candidates.indexOf(controlledVideo),
    frameLoss: frameLossState()
  });
}
export function publishRemoteSourceState() {
  const state = buildRemoteSourceState();
  if (state) window.postMessage({ type: 'PVC_SOURCE_STATE', payload: { session: remoteSourceSession, state } }, '*');
  return state;
}
export function startRemoteSource(session) {
  if (!frameProtocol || !frameProtocol.cleanSession(session)) {
    window.postMessage({ type: 'PVC_OPEN_IF_MEDIA' }, '*'); return;
  }
  if (retiredRemoteSessions.has(session)) return;
  if (remoteSourceSession === session) { publishRemoteSourceState(); return; }
  clearRemoteSession(pendingRemoteSourceSession !== session);
  const { video } = findVideoAndPlayer();
  if (!video || video.readyState === 0) {
    setPendingRemoteSource(session);
    window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*'); return;
  }
  openRemoteSource(session);
  remoteSourceRevision = 0; remoteSourceSignature = ''; setHudPlacement(null);
  const popup = document.getElementById('pvc-controller-popup'); if (popup) popup.style.display = 'none';
  monitorVideoResolution(video);
  adoptMediaVolumeOutsideAds(video);
  postHudSignal('PVC_HUD_OPENED');
  publishRemoteSourceState(); startQualityWatch();
  announceEvent('remoteSourceOpened');
}
export function releaseDetachedRemoteSource() {
  if (qualityControlState.context?.video?.isConnected === false) remoteSourceQualities = [];
  remoteSourceCandidates = remoteSourceCandidates.filter(video => video.isConnected !== false);
}
export function retryPendingRemoteSource() {
  if (pendingRemoteSourceSession) startRemoteSource(pendingRemoteSourceSession);
}
document.addEventListener('loadedmetadata', retryPendingRemoteSource, true);
document.addEventListener('playing', retryPendingRemoteSource, true);
export function acceptRemoteReply(payload) {
  const reply = frameProtocol?.cleanReply(payload?.reply), pending = reply && settleRemoteRequest(payload.session, reply);
  if (pending && !reply.ok) showToast(reply.code === 'stale' ? 'Kalite listesi değişti; yeniden seçin.'
    : pending.name === 'pip' ? pipFailureMessage(reply.code) : 'Gömülü oynatıcı bu isteği uygulayamadı.');
}
export async function executeRemoteCommand(payload) {
  if (!frameProtocol || !remoteSourceSession || payload?.session !== remoteSourceSession) return;
  const command = frameProtocol.cleanCommand(payload.command), id = payload.id;
  if (!command || !Number.isInteger(id) || id < 0 || id > 2147483647) return;
  const session = remoteSourceSession, state = buildRemoteSourceState(), owner = remoteSourceOwner;
  let reply = { id, owner, ok: true, code: 'ok' };
  // Only index-based choices depend on inventory order. Every media command still pins its owner.
  if (!state || command.owner !== owner || (['quality', 'target'].includes(command.name) && command.revision !== state.revision)) reply = { ...reply, ok: false, code: 'stale' };
  else {
    try {
      const { video, player } = findVideoAndPlayer(), value = command.value;
      if ((!video || video.readyState === 0) && !['refresh', 'report', 'presentation-active', 'frame-loss-answered', 'hotkeys', 'hud-collapsed', 'hud-placement', 'hud-preferences'].includes(command.name)) throw new Error('no-media');
      switch (command.name) {
        case 'speed': if (!setSpeed(value)) throw new Error('speed'); break;
        case 'volume': setAudioVolume(value); break;
        case 'audio': setAudioMode(value); break;
        case 'hud-collapsed': setHudCollapsed(value); break;
        case 'hud-placement': setHudPlacement(value); break;
        case 'hud-preferences': applyHudPreferences(value); break;
        case 'seek': if (!seekBy(value)) throw new Error('seek'); break;
        case 'quality': if (!remoteSourceQualities[value] || !requestQuality(remoteSourceQualities[value], video, player)) throw new Error('quality'); break;
        case 'target': setControlledVideo(value < 0 ? null : remoteSourceCandidates[value]); if (value >= 0 && !controlledVideo) throw new Error('target'); break;
        case 'adapter': forceAdapter(value === 'none' ? '' : value); getActiveAdapter(video, player); break;
        case 'filters': setVideoFilters(value); break;
        case 'appearance': Object.assign(subtitleAppearance, value); updateSubtitleAppearanceControls();
          if (video.__nokSubtitleTrack?.cues) for (const cue of video.__nokSubtitleTrack.cues) { cue.snapToLines = false; cue.line = 100 - value.bottom; }
          renderCustomSubtitleCue(video); break;
        case 'subtitle-load': loadSubtitleCues(value); addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
          injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
        case 'subtitle-visible': setSubtitleVisible(value); injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
        case 'subtitle-offset': if (value === 0) { resetSubtitleTiming(); applySubtitleTiming(); addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 }); } else shiftSubtitleSync(value); break;
        case 'subtitle-drift': if (value === 'mark') markSubtitleSyncPoint(); else clearSubtitleDrift(value); break;
        case 'subtitle-offset-set': setSubtitleOffset(value); break;
        case 'subtitle-align': alignSubtitleCueNow(value); break;
        case 'media-track': if (!selectMediaTrack(video, player, value)) throw new Error('media-track'); break;
        case 'loop': loopEngine.apply(value.op, value.value, video, player); break;
        case 'sources': if (!sourceMeter.apply(value.op, value.id, video, player) && value.op === 'select') throw new Error('sources'); break;
        case 'hotkeys': setHotkeysValue(value); break;
        case 'presentation-active': setRemoteSourceActive(value); break;
        case 'frame-loss-answered': settleFrameLoss(value); break;
        case 'play': if (video.paused) await video.play(); else video.pause(); break;
        case 'pip': reply = { ...reply, ...await toggleLocalPictureInPicture() }; break;
        case 'report': reply.report = buildDiagnosticPayload(video ? 'USER_MANUAL_DIAGNOSTIC' : 'NO_VIDEO_FOUND'); break;
        case 'drm-info': break;
        case 'refresh': invalidateMediaDiscovery(); break;
        default: reply = { ...reply, ok: false, code: 'unsupported' };
      }
    } catch (_) { reply = { id, owner, ok: false, code: 'failed' }; }
  }
  if (remoteSourceSession !== session || remoteSourceOwner !== owner) return;
  const safe = frameProtocol.cleanReply(reply);
  if (safe) window.postMessage({ type: 'PVC_SOURCE_REPLY', payload: { session, reply: safe } }, '*');
  publishRemoteSourceState();
}
export function acceptRemoteState(payload) {
  const session = frameProtocol?.cleanSession(payload?.session), state = frameProtocol?.cleanState(payload?.state);
  if (!session || !state || retiredRemoteSessions.has(session) || window !== window.top) return;
  const first = remotePresentationSession !== session;
  // A panel the user already has open keeps its place when a new source takes over.
  const wasOpen = document.getElementById('pvc-controller-popup')?.style.display === 'block';
  const leftFullscreen = !first && remotePresentation?.fullscreen === true && state.fullscreen === false;
  let resumePresentation = false;
  if (first) clearRemoteSession();
  if (remotePresentation && remotePresentation.owner !== state.owner) {
    rejectRemoteRequests();
    const popup = document.getElementById('pvc-controller-popup');
    if (popup) { resumePresentation = popup.__nokLastActivity === true; popup.__nokLastActivity = null; }
  }
  // A source engine that restarts inside the same session (e.g. the frame navigates) begins from defaults;
  // the visible top HUD's own choices go to it, or its defaults (toolbar layout, size, theme) would replace them.
  const newOwner = !first && !!remotePresentation && remotePresentation.owner !== state.owner;
  presentRemoteState(session, state);
  // The visible top HUD owns the initial preference; later snapshots carry source/fullscreen changes.
  if (first && state.hudCollapsed !== hudCollapsed) remoteControl('hud-collapsed', hudCollapsed);
  if (first && hudPlacement) remoteControl('hud-placement', hudPlacement);
  if (first || newOwner) remoteControl('hud-preferences', currentHudPreferences());
  announceEvent('remoteViewStale');
  if (resumePresentation) document.getElementById('pvc-controller-popup')?.__nokActivity?.(true);
  if (leftFullscreen && state.hudPlacement) {
    setHudPlacement(state.hudPlacement); expectHudPlacementResync();
    applyHudPlacement(document.getElementById('pvc-controller-popup'));
  }
  if (first) {
    const popup = document.getElementById('pvc-controller-popup'); if (!wasOpen) resetPopupToDefaultPosition(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
  }
}
export function renderRemoteQualities() {
  const state = remotePresentation, container = document.getElementById('pvc-dynamic-quality-container');
  if (!state || !container) return;
  const signature = JSON.stringify([state.owner, state.revision, uiLanguage, state.qualities, state.playlistMapping]);
  if (container.__nokRemoteSignature !== signature) {
    setUiMarkup(container, ''); container.__nokRemoteSignature = signature;
    state.qualities.forEach((quality, index) => {
      const button = document.createElement('button'); button.className = 'pvc-quality-chip-btn'; button.type = 'button';
      const label = quality.height > 0 ? `${quality.height}p` : quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${index + 1}`;
      setUiText(button, label); button.__nokRemoteIndex = index;
      button.__nokTipBase = quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : null;
      const owner = state.owner, revision = state.revision;
      button.onclick = e => { e.stopPropagation(); if (remotePresentation?.owner === owner && remotePresentation.revision === revision) remoteControl('quality', index); };
      container.appendChild(button);
    });
    const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
    setUiText(note, state.qualities.length ? 'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.' : 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.'); container.appendChild(note);
    if (state.playlistMapping === 'shared-playlist') {
      const warning = document.createElement('span'); warning.className = 'pvc-quality-inventory-note';
      setUiText(warning, 'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.'); container.appendChild(warning);
    }
  }
  for (const button of container.querySelectorAll('button')) {
    const selected = state.requestedIndex >= 0 && button.__nokRemoteIndex === state.requestedIndex;
    const confirmed = selected && ['confirmed', 'decoded-match'].includes(state.verification);
    button.classList.toggle('pvc-active', confirmed); button.classList.toggle('pvc-requested', selected && !confirmed); button.setAttribute('aria-pressed', String(confirmed));
    setUiTip(button, qualityChipTip(button.__nokTipBase, selected ? state.verification : null));
  }
  setUiText(document.getElementById('pvc-quality-count-badge'), `${state.qualities.length} seviye`);
  const labels = { pending: 'Bekleniyor', confirmed: 'Doğrulandı', 'decoded-match': 'Görüntü eşleşti', 'rendition-confirmed': 'Oynatıcı seçti; görüntü bekleniyor', 'timed-out': 'Doğrulanamadı', rejected: 'Reddedildi' };
  setQualityWaiting(state.verification);
  setUiText(document.getElementById('pvc-quality-status'), state.verification === 'not-verified' ? 'Kalite isteği yok.'
    : `İstenen ${state.requestedHeight ? state.requestedHeight + 'p' : '—'} · oynatılan ${state.height ? state.height + 'p' : '—'} · ${labels[state.verification]}`);
  setUiTipStop(document.getElementById('pvc-quality-status'), qualityChipTip(null, state.verification));
}
export function renderRemoteTargets() {
  const select = document.getElementById('pvc-video-target'), state = remotePresentation;
  if (!select || !state || document.activeElement === select) return;
  const signature = JSON.stringify([state.owner, state.revision, state.candidates, uiLanguage]);
  if (select.__nokRemoteSignature !== signature) {
    setUiMarkup(select, ''); select.__nokRemoteSignature = signature;
    const automatic = document.createElement('option'); automatic.value = 'auto'; setUiText(automatic, 'Otomatik seçim'); select.appendChild(automatic);
    state.candidates.forEach((candidate, index) => {
      const option = document.createElement('option'); option.value = String(index); setUiText(option, `Video ${index + 1} · ${candidate.height ? candidate.height + 'p' : '—'}`); select.appendChild(option);
    });
  }
  select.value = state.target < 0 ? 'auto' : String(state.target);
}
export function setHudCollapsed(value) {
  hudCollapsed = value;
  const popup = document.getElementById('pvc-controller-popup');
  if (!popup) return;
  const changed = popup.classList.contains('pvc-collapsed') !== value;
  popup.classList.toggle('pvc-collapsed', value);
  const button = document.getElementById('pvc-collapse-btn');
  if (button) {
    if (changed || !button.firstChild) setUiMarkup(button, uiIcon(value ? 'plus' : 'minus'));
    button.setAttribute('aria-expanded', String(!value));
  }
  if (changed) clampPopupToViewport(popup);
}
export function syncLocalMediaHud() {
  if (remotePresentation) return;
  const speed = document.getElementById('pvc-speed-slider'); if (speed) speed.value = String(targetEnforcedPlaybackRate);
  const volume = document.getElementById('pvc-volume-slider');
  if (volume) { volume.value = String(currentAudioVolumePercent); updateVolumeSliderVisualGain(volume, currentAudioVolumePercent); }
  setUiText(document.getElementById('pvc-hdr-speed-badge'), `${targetEnforcedPlaybackRate}x`);
  setUiText(document.getElementById('pvc-hdr-volume-badge'), `%${currentAudioVolumePercent}`);
  syncAudioModeUi(currentAudioMode); setHudCollapsed(hudCollapsed);
  const toggle = document.getElementById('pvc-sub-toggle-btn');
  setUiText(toggle, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff'); toggle?.classList.toggle('pvc-active', subtitleOverlayEnabled); toggle?.setAttribute('aria-checked', String(subtitleOverlayEnabled));
  if (customSubtitleCues.length) setUiText(document.getElementById('pvc-sub-status-text'), `Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
  setUiText(document.getElementById('pvc-sub-offset-badge'), subtitleOffsetText(subtitleOffsetMs, false));
  updateSubtitleDriftControls();
  updateFilterUiBadges(); updateSubtitleAppearanceControls(); updateRealtimeResolutionBadge();
}
