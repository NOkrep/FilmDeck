import { announceEvent } from '../core/events.js';
import { setUiText } from '../ui/messages.js';
import { clampPopupToViewport } from '../ui/viewport.js';
import { hudAccessibility } from '../ui/preferences.js';
import { remoteControl, remoteIdentityToken, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { refreshUiAccessibility, syncHudPreferences } from '../ui/accessibility.js';
import { adLifecycle } from './ads.js';
import { resetVideoFilters, videoFilterState } from './filters.js';

// FRAME LOSS WATCH: reads only the selected video's frame counters, on the ad watch's existing tick.
// It asks once and changes nothing by itself. Stays in RAM and never enters diagnostics.
// Real overload is bursty, so one clean window must not hide it; one burst alone must not trigger it either.
const FRAME_LOSS_WINDOW_TICKS = 4, FRAME_LOSS_WINDOWS = 4, FRAME_LOSS_MIN_BAD_WINDOWS = 2, FRAME_LOSS_MIN_FRAMES = 10, FRAME_LOSS_RATIO = 0.15;
function createFrameLossWatch() {
  let last = null, ticks = 0, frames = 0, dropped = 0;
  const recent = [];
  const reset = () => { last = null; ticks = 0; frames = 0; dropped = 0; recent.length = 0; };
  const sample = (video, comparable) => {
    const quality = comparable ? video.getVideoPlaybackQuality?.() : null;
    if (!quality) { reset(); return false; }
    const id = remoteIdentityToken(video), total = quality.totalVideoFrames, lost = quality.droppedVideoFrames;
    const restarted = !last || last.id !== id || total < last.total || lost < last.lost;
    if (restarted) reset();
    else if (video.readyState >= 3) { frames += total - last.total; dropped += lost - last.lost; ticks++; } // Buffering is neither good nor bad evidence.
    last = { id, total, lost };
    if (ticks < FRAME_LOSS_WINDOW_TICKS) return false;
    recent.push({ frames, dropped }); if (recent.length > FRAME_LOSS_WINDOWS) recent.shift();
    ticks = 0; frames = 0; dropped = 0;
    if (recent.length < FRAME_LOSS_WINDOWS) return false;
    const bad = recent.filter(item => item.frames >= FRAME_LOSS_MIN_FRAMES && item.dropped / item.frames >= FRAME_LOSS_RATIO).length;
    const allFrames = recent.reduce((sum, item) => sum + item.frames, 0), allDropped = recent.reduce((sum, item) => sum + item.dropped, 0);
    return bad >= FRAME_LOSS_MIN_BAD_WINDOWS && allDropped / allFrames >= FRAME_LOSS_RATIO;
  };
  return { sample, reset };
}
const frameLossWatch = createFrameLossWatch();
let frameLossPending = false, frameLossAnswered = false;
const videoFiltersActive = () => videoFilterState.brightness !== 100 || videoFilterState.contrast !== 100
  || videoFilterState.saturate !== 100 || videoFilterState.nightShield || videoFilterState.invert;
// Fast speeds, seeking and the ad's temporary 16x drop frames by design.
function frameLossComparable(video) {
  return !!video && !document.hidden && !video.paused && !video.ended && !video.seeking
    && video.playbackRate > 0 && video.playbackRate <= 2 && !adLifecycle.isActive(video);
}
// An idle-hidden panel is still open; it just shows the question at its next appearance.
export const frameLossPanelOpen = () => !!remoteSourceSession || document.getElementById('pvc-controller-popup')?.style.display === 'block';
export const frameLossState = () => frameLossPending && !frameLossAnswered;
function frameLossOffer() {
  const wanted = remotePresentation ? remotePresentation.frameLoss : frameLossPending;
  if (!wanted || frameLossAnswered) return null;
  const motion = !hudAccessibility.reduceMotion, filters = videoFiltersActive();
  if (motion && filters) return 'Video kare atlıyor. Panel animasyonları kapatılsın ve görüntü filtreleri sıfırlansın mı?';
  if (motion) return 'Video kare atlıyor. Panel animasyonları kapatılsın mı?';
  return filters ? 'Video kare atlıyor. Görüntü filtreleri sıfırlansın mı?' : null;
}
export function renderFrameLossNotice() {
  const notice = document.getElementById('pvc-frame-loss-notice');
  if (!notice) return;
  const offer = frameLossOffer(), next = offer ? 'block' : 'none';
  if (offer) setUiText(document.getElementById('pvc-frame-loss-text'), offer);
  if (notice.style.display === next) return;
  notice.style.display = next;
  clampPopupToViewport(document.getElementById('pvc-controller-popup'));
}
// Closing the panel is not an answer: a later open measures afresh.
export function clearFrameLossOffer() {
  frameLossPending = false; frameLossWatch.reset();
  renderFrameLossNotice();
}
// The answer the user gave in another frame.
export function settleFrameLoss(answered) { frameLossAnswered = answered; clearFrameLossOffer(); }
export function checkFrameLoss(video) {
  if (frameLossAnswered) return;
  const canHelp = !hudAccessibility.reduceMotion || videoFiltersActive();
  if (frameLossPending) {
    if (canHelp) renderFrameLossNotice(); else clearFrameLossOffer();
    return;
  }
  if (!frameLossWatch.sample(video, frameLossComparable(video)) || !canHelp) return;
  frameLossPending = true;
  renderFrameLossNotice();
  announceEvent('frameStateChanged'); // An idle panel's frame stops publishing on its own.
}
export function answerFrameLoss(accept) {
  frameLossAnswered = true; frameLossPending = false; frameLossWatch.reset();
  if (accept) {
    if (!hudAccessibility.reduceMotion) {
      hudAccessibility.reduceMotion = true;
      const checkbox = document.getElementById('pvc-a11y-reduceMotion'); if (checkbox) checkbox.checked = true;
      refreshUiAccessibility(document.getElementById('pvc-controller-popup'));
      syncHudPreferences();
    }
    if (videoFiltersActive()) resetVideoFilters();
  }
  if (remotePresentation) remoteControl('frame-loss-answered', true);
  else announceEvent('frameStateChanged');
  renderFrameLossNotice();
}
