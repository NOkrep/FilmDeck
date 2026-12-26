import { addDiagnosticLog } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';

// =========================================================================
// ⚡ PÜRÜZSÜZ TAMPON & OYNATICI KAYNAK DEĞİŞTİRME MOTORU
// =========================================================================
let smoothSwitchInterval = null;
let smoothSwitchTimeout = null;

export function smoothPlayerSourceSwitch(player, video, newSrcUrl, label) {
  if (!player) return;
  const curTime = video ? video.currentTime : 0;
  const wasPaused = video ? video.paused : false;

  if (smoothSwitchInterval) clearInterval(smoothSwitchInterval);
  if (smoothSwitchTimeout) clearTimeout(smoothSwitchTimeout);

  if (video && !wasPaused) {
    video.pause();
  }
  showToast(`${label}: Tampon dolduruluyor...`);
  addDiagnosticLog('INFO', 'SOURCE_SWITCH_STARTED');

  if (player.tech_ && player.tech_.vhs) {
    player.tech_.vhs.bandwidth = 99999999;
    if (player.tech_.vhs.masterPlaylistController_) {
      player.tech_.vhs.masterPlaylistController_.fastQualityChange_ = true;
    }
    player.tech_.vhs.GOAL_BUFFER_LENGTH = 30;
    player.tech_.vhs.MAX_GOAL_BUFFER_LENGTH = 60;
  }

  if (typeof player.src === 'function') {
    player.src({ src: newSrcUrl, type: 'application/x-mpegURL' });
  }

  let resumed = false;
  const resumePlayback = () => {
    if (resumed) return;
    resumed = true;
    if (smoothSwitchInterval) clearInterval(smoothSwitchInterval);
    if (smoothSwitchTimeout) clearTimeout(smoothSwitchTimeout);

    if (!wasPaused && typeof player.play === 'function') {
      player.play().catch(() => {});
    }
    showToast(`${label} Kilitlendi (Akıcı Oynatılıyor)`);
    addDiagnosticLog('INFO', 'SOURCE_SWITCH_COMPLETED');
  };

  smoothSwitchTimeout = setTimeout(() => {
    resumePlayback();
  }, 2000);

  if (typeof player.one === 'function') {
    player.one('loadedmetadata', () => {
      if (curTime > 0 && typeof player.currentTime === 'function') {
        player.currentTime(curTime);
      }

      if (resumed) return;

      smoothSwitchInterval = setInterval(() => {
        if (video && video.buffered && video.buffered.length > 0) {
          for (let i = 0; i < video.buffered.length; i++) {
            if (video.buffered.start(i) <= curTime && video.buffered.end(i) >= curTime + 1.2) {
              resumePlayback();
              return;
            }
          }
        }
      }, 150);
    });
  }
}
