import { announceEvent } from '../core/events.js';
import { setUiText } from '../ui/messages.js';
import { currentActiveAdapterName } from '../core/state.js';
import { remotePresentation } from '../frames/link.js';
import { activeDrmState } from '../media/drm.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { targetEnforcedPlaybackRate } from '../media/speed.js';
import { currentAudioMode, currentAudioVolumePercent } from '../media/audio.js';

// =========================================================================
// 📊 KÜÇÜLTÜLMÜŞ (MINI-PILL) DETAYLI BİLGİ BARI GÜNCELLEYİCİSİ (MADDE 6)
// =========================================================================
export function updateCollapsedSummaryBar() {
  if (remotePresentation) { announceEvent('remoteViewStale'); return; }
  const miniRes = document.getElementById('pvc-mini-res-val');
  const miniSpeed = document.getElementById('pvc-mini-speed-val');
  const miniVol = document.getElementById('pvc-mini-vol-val');
  const miniAdapter = document.getElementById('pvc-mini-adapter-val');

  const { video } = findVideoAndPlayer();
  const shortRes = (video && video.videoHeight > 0) ? `${video.videoHeight}p` : '---';
  if (miniRes) setUiText(miniRes, `${shortRes}`);
  if (miniSpeed) setUiText(miniSpeed, `${targetEnforcedPlaybackRate}x`);
  if (miniVol) setUiText(miniVol, `%${currentAudioVolumePercent} (${currentAudioMode === 'mono' ? 'M' : 'S'})`);
  if (miniAdapter) {
    setUiText(miniAdapter, currentActiveAdapterName.replace('Adapter', ''));
    const miniDrm = document.getElementById('pvc-mini-drm-icon'); if (miniDrm) miniDrm.style.display = activeDrmState.isDrm ? 'inline-flex' : 'none';
  }
}
