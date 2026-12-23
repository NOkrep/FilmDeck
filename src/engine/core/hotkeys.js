import { hotkeysEnabled } from '../ui/preferences.js';
import { UI_DIALOG_SELECTOR } from './state.js';
import { remotePresentation } from '../frames/link.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { togglePictureInPicture } from '../features/pip.js';
import { setSpeed, targetEnforcedPlaybackRate } from '../media/speed.js';
import { currentAudioMode, currentAudioVolumePercent, setAudioMode, setAudioVolume } from '../media/audio.js';
import { cycleNextQuality, isEditableTarget } from '../quality/control.js';
import { togglePvcPopup } from './boot.js';

// KEYBOARD SHORTCUTS: one listener for the whole page. It opens the panel and drives speed, volume, quality and PiP.
window.addEventListener('keydown', (e) => {
  const activeEl = document.activeElement || (document.activeElement && document.activeElement.shadowRoot && document.activeElement.shadowRoot.activeElement);
  if (isEditableTarget(e.target) || isEditableTarget(activeEl)) return;
  // This capture listener runs before an open FilmDeck dialog can keep its keys to itself.
  if (e.target?.closest?.(UI_DIALOG_SELECTOR) || activeEl?.closest?.(UI_DIALOG_SELECTOR)) return;

  // Ctrl + Shift + S -> HUD Gizle / Göster (Kısayollar kapalı olsa dahi çalışır)
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyS') {
    e.preventDefault();
    e.stopPropagation();
    togglePvcPopup();
    return;
  }

  if (!hotkeysEnabled) return;

  const { video } = remotePresentation ? { video: { playbackRate: remotePresentation.rate } } : findVideoAndPlayer();
  if (!video) return;

  // Shift + ArrowUp / ArrowDown -> %10 Ses Kontrolü (%0 - %300)
  if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.key === 'ArrowUp' ? 10 : -10;
    setAudioVolume(currentAudioVolumePercent + delta);
    return;
  }

  // Alt + Q -> Kalite Değiştir
  if (e.altKey && !e.ctrlKey && e.code === 'KeyQ') {
    e.preventDefault();
    e.stopPropagation();
    cycleNextQuality();
    return;
  }

  // Alt + P -> Resim İçinde Resim (PiP)
  if (e.altKey && !e.ctrlKey && e.code === 'KeyP') {
    e.preventDefault();
    e.stopPropagation();
    togglePictureInPicture();
    return;
  }

  if (e.ctrlKey || e.altKey || e.metaKey) return;

  // [ veya ] -> Oynatma Hızı -0.25x / +0.25x
  if (e.key === '[' || e.key === ']') {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.key === ']' ? 0.25 : -0.25;
    setSpeed((video.playbackRate || targetEnforcedPlaybackRate || 1.0) + delta);
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    e.stopPropagation();
    setSpeed(1.0);
  } else if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    e.stopPropagation();
    setAudioMode(currentAudioMode === 'stereo' ? 'mono' : 'stereo');
  }
}, { capture: true });
