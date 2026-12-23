import { announceEvent } from '../core/events.js';
import { setUiAttribute, setUiText } from '../ui/messages.js';
import { currentActiveAdapterName, HOSTNAME } from '../core/state.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { findLibraryPlayer } from '../players/libraries.js';
import { addDiagnosticLog } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from './discovery.js';
import { KickAdapter } from '../players/kick.js';

// =========================================================================
// ⚡ HIZ, %300 SES GÜÇLENDİRİCİ VE KAZANÇ (GAIN) RENK MOTORU (MADDE 8)
// =========================================================================
export let targetEnforcedPlaybackRate = 1.0;
// Only stores the value; setSpeed also applies it to the video.
export function setTargetPlaybackRate(rate) { targetEnforcedPlaybackRate = rate; }
export const trtRateGuards = new WeakMap();

export function armTrtRateGuard(video, rate, player) {
  let state = trtRateGuards.get(video);
  if (!state) {
    state = { rate, player, attempts: 0, timer: null, active: false, mode: 'event', lastLog: -Infinity };
    trtRateGuards.set(video, state);
    state.release = () => {
      state.active = false;
      clearTimeout(state.timer);
      state.timer = null;
      const own = Object.getOwnPropertyDescriptor(video, 'playbackRate');
      if (state.get && own?.get === state.get && own?.set === state.set) delete video.playbackRate;
      state.get = null; state.set = null; state.mode = 'off';
    };
    const correctRate = () => {
      if (!state.active || state.timer !== null || video.isConnected === false || video.ended
          || video.readyState < 2 || Math.abs(video.playbackRate - state.rate) < 0.01
          || video.playbackRate !== 1) return;
      state.timer = setTimeout(() => {
        state.timer = null;
        if (!state.active || video.isConnected === false || video.ended || video.readyState < 2
            || video.playbackRate !== 1 || Math.abs(state.rate - 1) < 0.01) return;
        state.attempts++;
        try {
          const shaka = findLibraryPlayer(video, 'shaka', state.player);
          if (typeof shaka?.trickPlay === 'function') shaka.trickPlay(state.rate, false);
          video.playbackRate = state.rate;
          if (performance.now() - state.lastLog >= 5000) {
            state.lastLog = performance.now();
            addDiagnosticLog('INFO', 'TRT_RATE_REAPPLIED', { rate: state.rate });
          }
        } catch (_) { state.release(); addDiagnosticLog('WARN', 'SPEED_FAILED'); }
      }, state.attempts < 5 ? 200 : 1000);
    };
    video.addEventListener('ratechange', correctRate);
    video.addEventListener('playing', correctRate);
    video.addEventListener('emptied', state.release);
    video.addEventListener('ended', state.release);
  }
  clearTimeout(state.timer);
  Object.assign(state, { rate, player, attempts: 0, timer: null, active: rate !== 1 });
  if (rate === 1) { state.release(); return; }
  if (state.get) return;
  // Yalnızca bu elementteki otomatik 1x yazımını yönlendir. Başka bir own accessor ezilmez.
  if (!Object.getOwnPropertyDescriptor(video, 'playbackRate')) {
    let prototype = Object.getPrototypeOf(video), descriptor;
    while (prototype && !descriptor) {
      descriptor = Object.getOwnPropertyDescriptor(prototype, 'playbackRate');
      prototype = Object.getPrototypeOf(prototype);
    }
    if (descriptor?.get && descriptor?.set) {
      state.get = () => descriptor.get.call(video);
      state.set = value => {
        const redirect = state.active && Number(value) === 1 && state.rate !== 1
          && video.isConnected !== false && !video.ended && video.readyState >= 2;
        descriptor.set.call(video, redirect ? state.rate : value);
        if (redirect && performance.now() - state.lastLog >= 5000) {
          state.lastLog = performance.now();
          addDiagnosticLog('INFO', 'TRT_RATE_INTERCEPTED', { rate: state.rate });
        }
      };
      try {
        Object.defineProperty(video, 'playbackRate', { configurable: true, enumerable: descriptor.enumerable,
          get: state.get, set: state.set });
        state.mode = 'element';
      } catch (_) { state.get = null; state.set = null; state.mode = 'event'; }
    }
  }
  if (state.mode === 'off') state.mode = 'event';
}

export function setSpeed(rate) {
  if (remotePresentation) { remoteControl('speed', Math.max(0.25, Math.min(3, rate))); return true; }
  const { video, player } = findVideoAndPlayer();
  if (!video) {
    showToast('Video elementi bulunamadı');
    return false;
  }

  try {
    const validRate = Math.min(3.0, Math.max(0.25, parseFloat(rate.toFixed(2))));
    targetEnforcedPlaybackRate = validRate;
    addDiagnosticLog('INFO', 'SPEED_REQUESTED', { rate: validRate });
    if (currentActiveAdapterName === 'TrtAdapter' || /(^|\.)(trt1\.com\.tr|trtizle\.com|trt\.com\.tr)$/.test(HOSTNAME)) {
      armTrtRateGuard(video, validRate, player);
    }
    video.playbackRate = validRate;
    video.defaultPlaybackRate = validRate;
    const shaka = findLibraryPlayer(video, 'shaka', player);
    if (shaka && typeof shaka.trickPlay === 'function') {
      try { shaka.trickPlay(validRate, false); } catch (_) {}
    }
    
    if (player && typeof player.playbackRate === 'function') {
      try { player.playbackRate(validRate); } catch (e) {}
    } else if (player && typeof player.setPlaybackRate === 'function') {
      try { player.setPlaybackRate(validRate); } catch (e) {}
    }

    if (HOSTNAME.includes('kick.com')) {
      KickAdapter.syncKickPlayerSpeed(validRate, video);
    }

    const slider = document.getElementById('pvc-speed-slider');
    const hdrBadge = document.getElementById('pvc-hdr-speed-badge');
    if (slider) slider.value = validRate.toString();
    if (hdrBadge) {
      setUiText(hdrBadge, `${validRate}x`);
      setUiAttribute(hdrBadge, 'title', trtRateGuards.get(video)?.active
        ? 'TRT hız kilidi açık. Panelden 1x seçerek veya hız çubuğuna çift tıklayarak kapatın.' : 'Oynatma hızı');
    }

    announceEvent('playbackChanged');
    showToast(`Hız: ${validRate}x`);
    return true;
  } catch (err) {
    addDiagnosticLog('WARN', 'SPEED_FAILED');
    return false;
  }
}
