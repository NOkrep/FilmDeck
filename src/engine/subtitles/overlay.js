import { announceEvent } from '../core/events.js';
import { setUiMarkup, setUiText } from '../ui/messages.js';
import {
  customSubtitleCues, setSubtitleRenderStatus, setSubtitleTiming, subtitleDrift, subtitleOffsetMs,
  subtitleOverlayEnabled, subtitleSyncPoint
} from './state.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { addDiagnosticLog } from '../report/log.js';
import { getActiveContainer, showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { subtitleAppearance } from './parse-look.js';
import {
  clampSubtitleOffset, findSubtitleLines, formatCueDelay, formatCueTime, parseSubtitleOffsetInput, subtitleClockAt,
  subtitleDriftAmount, subtitleDriftFrom, subtitleLineText, subtitleOffsetAt, subtitleOffsetText,
  updateSubtitleExplanation, videoTimeForSubtitle
} from './timing.js';

function ensureSubtitleOverlayElement() {
  let overlay = document.getElementById('pvc-subtitle-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'pvc-subtitle-overlay';
    getActiveContainer().appendChild(overlay);
  }
  return overlay;
}

export function renderCustomSubtitleCue(video) {
  drawSubtitleCue(video);
  updateSubtitleExplanation(video);
}
function drawSubtitleCue(video) {
  const overlay = document.getElementById('pvc-subtitle-overlay');
  if (!video || !subtitleOverlayEnabled || customSubtitleCues.length === 0) {
    setSubtitleRenderStatus(!subtitleOverlayEnabled ? 'disabled' : customSubtitleCues.length === 0 ? 'not-loaded' : 'no-video');
    if (overlay) overlay.style.setProperty('display', 'none', 'important');
    return;
  }

  const targetOverlay = ensureSubtitleOverlayElement();
  targetOverlay.style.setProperty('font-size', `${subtitleAppearance.fontSize}px`, 'important');
  targetOverlay.style.setProperty('background', `rgba(9, 13, 22, ${subtitleAppearance.background / 100})`, 'important');
  targetOverlay.style.setProperty('color', subtitleAppearance.color === 'yellow' ? '#fff176' : '#ffffff', 'important');
  const effectiveTime = subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime);
  const activeCue = customSubtitleCues.find(c => effectiveTime >= c.start && effectiveTime <= c.end);

  if (activeCue) {
    targetOverlay.textContent = activeCue.text;
    const nativeMode = document.fullscreenElement === video || video.ownerDocument?.pictureInPictureElement === video;
    if (video.__nokSubtitleTrack) video.__nokSubtitleTrack.mode = nativeMode ? 'showing' : 'hidden';
    if (nativeMode && video.__nokSubtitleTrack) {
      targetOverlay.style.setProperty('display', 'none', 'important');
      setSubtitleRenderStatus('native-requested');
      return;
    }
    // Altyazıyı sayfanın altına değil, seçili videonun görünür alanına yerleştir.
    const rect = video.getBoundingClientRect();
    let left = rect.left, top = rect.top, width = rect.width, height = rect.height;
    let view = video.ownerDocument?.defaultView;
    try {
      while (view && view !== window && view.frameElement) {
        const frame = view.frameElement;
        const bounds = frame.getBoundingClientRect();
        const scaleX = frame.offsetWidth ? bounds.width / frame.offsetWidth : 1;
        const scaleY = frame.offsetHeight ? bounds.height / frame.offsetHeight : 1;
        left = bounds.left + (left + (frame.clientLeft || 0)) * scaleX;
        top = bounds.top + (top + (frame.clientTop || 0)) * scaleY;
        width *= scaleX; height *= scaleY;
        view = view.parent;
      }
    } catch (_) {}
    const visibleLeft = Math.max(0, left), visibleRight = Math.min(window.innerWidth, left + width);
    const visibleTop = Math.max(0, top), visibleBottom = Math.min(window.innerHeight, top + height);
    if (visibleRight <= visibleLeft || visibleBottom <= visibleTop) {
      targetOverlay.style.setProperty('display', 'none', 'important');
      setSubtitleRenderStatus('video-offscreen');
      return;
    }
    targetOverlay.style.setProperty('left', `${(visibleLeft + visibleRight) / 2}px`, 'important');
    targetOverlay.style.setProperty('top', `${visibleBottom - (visibleBottom - visibleTop) * subtitleAppearance.bottom / 100}px`, 'important');
    targetOverlay.style.setProperty('bottom', 'auto', 'important');
    targetOverlay.style.setProperty('transform', 'translate(-50%, -100%)', 'important');
    targetOverlay.style.setProperty('max-width', `${(visibleRight - visibleLeft) * 0.92}px`, 'important');
    targetOverlay.style.setProperty('display', 'block', 'important');
    setSubtitleRenderStatus('overlay-requested');
  } else {
    targetOverlay.style.setProperty('display', 'none', 'important');
    setSubtitleRenderStatus('no-active-cue');
  }
}

export function injectNativeTextTrackCues(video) {
  if (!video || typeof video.addTextTrack !== 'function' || typeof window.VTTCue !== 'function') return;
  try {
    let track = video.__nokSubtitleTrack;
    if (!track) {
      track = video.addTextTrack('subtitles', 'NOk Harici Altyazı', 'tr');
      video.__nokSubtitleTrack = track;
    }
    track.mode = subtitleOverlayEnabled ? 'hidden' : 'disabled';
    while (track.cues && track.cues.length > 0) {
      track.removeCue(track.cues[0]);
    }
    customSubtitleCues.forEach(c => {
      const s = Math.max(0, videoTimeForSubtitle(subtitleOffsetMs, subtitleDrift, c.start));
      const e = Math.max(s + 0.2, videoTimeForSubtitle(subtitleOffsetMs, subtitleDrift, c.end));
      const cue = new window.VTTCue(s, e, c.text);
      cue.snapToLines = false;
      cue.line = 100 - subtitleAppearance.bottom;
      track.addCue(cue);
    });
  } catch (e) {}
}

export function shiftSubtitleSync(deltaMs) {
  if (remotePresentation) { remoteControl('subtitle-offset', deltaMs); return; }
  if (customSubtitleCues.length === 0) {
    showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin');
    return;
  }
  setSubtitleTiming({ offset: clampSubtitleOffset(subtitleOffsetMs + deltaMs) });
  applySubtitleTiming();
  addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: subtitleOffsetMs });
  showToast(`Altyazı Senkronu: ${subtitleOffsetText(subtitleOffsetMs, false)}`);
}
// A typed or line-based shift replaces the timing: any drift line belonged to the old shift.
export function setSubtitleOffset(ms) {
  if (remotePresentation) { remoteControl('subtitle-offset-set', ms); return; }
  if (customSubtitleCues.length === 0) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
  setSubtitleTiming({ offset: clampSubtitleOffset(Math.round(ms)), drift: null, syncPoint: null });
  applySubtitleTiming();
  addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: subtitleOffsetMs });
  showToast(`Altyazı Senkronu: ${subtitleOffsetText(subtitleOffsetMs, false)}`);
}
// "Now this line": the chosen line starts at the video's current time.
export function alignSubtitleCueNow(start) {
  if (remotePresentation) { remoteControl('subtitle-align', start); return; }
  const { video } = findVideoAndPlayer();
  if (!video || customSubtitleCues.length === 0) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
  addDiagnosticLog('INFO', 'SUBTITLE_LINE_ALIGNED');
  setSubtitleOffset(video.currentTime * 1000 - start * 1000);
}
function applyTypedSubtitleOffset(input) {
  if (!input) return;
  const ms = parseSubtitleOffsetInput(input.value);
  input.setAttribute('aria-invalid', String(ms === null));
  if (ms === null) { showToast('Kayma anlaşılamadı. Örnek: -41:35, +2.5 veya -2500ms'); return; }
  input.value = '';
  setSubtitleOffset(ms);
}
// Lines are shown only in the panel, as text; they never reach a report or a tooltip.
export function renderSubtitleLines(list, query) {
  if (!list) return;
  const { video } = remotePresentation ? { video: null } : findVideoAndPlayer();
  const clock = remotePresentation ? remotePresentation.subtitleClock
    : video ? subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime) : -1;
  const lines = findSubtitleLines(customSubtitleCues, query, clock);
  setUiMarkup(list, '');
  if (lines.length === 0) {
    const empty = document.createElement('span'); empty.className = 'pvc-sub-lines-empty';
    setUiText(empty, customSubtitleCues.length ? 'Eşleşen satır yok.'
      : remotePresentation?.subtitleLoaded ? 'Satırlar oynatıcı çerçevesinde; listelemek için dosyayı bu panelden yeniden yükleyin.' : 'Önce bir .srt veya .vtt altyazı dosyası yükleyin');
    list.appendChild(empty); return;
  }
  for (const cue of lines) {
    const option = document.createElement('button');
    option.type = 'button'; option.className = 'pvc-sub-line'; option.setAttribute('role', 'option');
    option.setAttribute('data-pvc-cue-start', String(cue.start)); option.setAttribute('data-pvc-i18n-skip', '');
    const time = document.createElement('span'); time.className = 'pvc-sub-line-time'; time.textContent = formatCueTime(cue.start);
    const text = document.createElement('span'); text.className = 'pvc-sub-line-text'; text.textContent = subtitleLineText(cue);
    option.appendChild(time); option.appendChild(text); list.appendChild(option);
  }
}
export function bindSubtitleLinePicker(search, list) {
  if (!search || !list) return;
  search.addEventListener('input', event => { event.stopPropagation(); renderSubtitleLines(list, search.value); });
  list.addEventListener('click', event => {
    const option = event.target.closest?.('[data-pvc-cue-start]');
    if (!option) return;
    event.stopPropagation(); alignSubtitleCueNow(Number(option.getAttribute('data-pvc-cue-start')));
    search.value = ''; renderSubtitleLines(list, '');
  });
}
export function bindSubtitleOffsetInput(input, apply) {
  if (!input) return;
  input.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); applyTypedSubtitleOffset(input); } });
  apply?.addEventListener('click', event => { event.stopPropagation(); applyTypedSubtitleOffset(input); });
}
export function redrawSubtitleLine() {
  if (!customSubtitleCues.length) return;
  const { video } = findVideoAndPlayer();
  if (video) renderCustomSubtitleCue(video);
}
// Redraws the line and rebuilds the browser's own track after any timing change.
export function applySubtitleTiming() {
  setUiText(document.getElementById('pvc-sub-offset-badge'), subtitleOffsetText(subtitleOffsetMs, false));
  updateSubtitleDriftControls();
  const { video } = findVideoAndPlayer();
  if (video) { injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); }
}
// First press: "the subtitle is right now". Second press, after fixing it with − / +: the drift line.
export function markSubtitleSyncPoint() {
  if (remotePresentation) { remoteControl('subtitle-drift', 'mark'); return; }
  const { video } = findVideoAndPlayer();
  if (customSubtitleCues.length === 0 || !video) { showToast('Önce bir .srt veya .vtt altyazı dosyası yükleyin'); return; }
  const point = { time: video.currentTime, offset: subtitleOffsetAt(subtitleOffsetMs, subtitleDrift, video.currentTime) };
  if (!subtitleSyncPoint) {
    setSubtitleTiming({ syncPoint: point }); addDiagnosticLog('INFO', 'SUBTITLE_SYNC_POINT_MARKED');
    showToast('1. nokta kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.');
    applySubtitleTiming(); return;
  }
  const result = subtitleDriftFrom(subtitleSyncPoint, point);
  if (result.error === 'too-close') { showToast('2. nokta 1. noktadan en az 1 dakika uzakta olmalı.'); return; }
  setSubtitleTiming({ syncPoint: null });
  if (result.error) {
    showToast(result.error === 'no-change' ? 'İki noktada kayma aynı; zamanla kayma yok.' : 'Kayma çok hızlı; dosya bu videoya ait olmayabilir.');
  } else {
    setSubtitleTiming({ offset: result.base, drift: { rate: result.rate, anchor: result.anchor } });
    addDiagnosticLog('INFO', 'SUBTITLE_DRIFT_SET', { driftMsPerMinute: result.rate * 60 });
    showToast(`Kayma düzeltmesi açık: her 10 dakikada ${subtitleDriftAmount(result.rate)} sn`);
  }
  applySubtitleTiming();
}
// 'cancel' drops a waiting first point; 'clear' removes the correction and keeps the line where it is now.
export function clearSubtitleDrift(action) {
  if (remotePresentation) { remoteControl('subtitle-drift', action); return; }
  if (action === 'clear' && subtitleDrift) {
    const { video } = findVideoAndPlayer();
    const offset = Math.round(subtitleOffsetAt(subtitleOffsetMs, subtitleDrift, video ? video.currentTime : subtitleDrift.anchor));
    setSubtitleTiming({ offset, drift: null }); addDiagnosticLog('INFO', 'SUBTITLE_DRIFT_CLEARED');
  }
  setSubtitleTiming({ syncPoint: null });
  applySubtitleTiming();
}
export function updateSubtitleDriftControls() {
  const status = document.getElementById('pvc-sub-drift-status');
  if (!status) return;
  const rate = subtitleDrift ? subtitleDrift.rate : 0, waiting = !!subtitleSyncPoint;
  setUiText(status, rate ? `Düzeltme açık: her 10 dakikada ${subtitleDriftAmount(rate)} sn`
    : waiting ? `1. nokta ${formatCueDelay(subtitleSyncPoint.time)} anında kaydedildi. Altyazı kayınca − / + ile düzeltip 2. noktayı kaydedin.`
      : 'Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.');
  const mark = document.getElementById('pvc-sub-drift-mark');
  setUiText(mark, waiting ? '2. noktayı kaydet' : '1. noktayı kaydet');
  const cancel = document.getElementById('pvc-sub-drift-cancel');
  setUiText(cancel, rate && !waiting ? 'Düzeltmeyi kaldır' : 'Vazgeç');
  cancel.hidden = !rate && !waiting;
  cancel.setAttribute('data-pvc-drift-action', waiting ? 'cancel' : 'clear');
  announceEvent('subtitleDriftChanged');
}
