import { setUiText } from '../ui/messages.js';
import { addDiagnosticLog } from '../report/log.js';

// =========================================================================
// 🛡️ DRM / EME GÜVENLİK VE ŞİFRELEME TESPİT MOTORU (DRM SENTINEL)
// =========================================================================
export let activeDrmState = { isDrm: false, keySystem: '', label: '' };
try {
  const origSetMediaKeys = HTMLMediaElement.prototype.setMediaKeys;
  if (origSetMediaKeys && !HTMLMediaElement.prototype.__nokHookedDrm) {
    HTMLMediaElement.prototype.__nokHookedDrm = true;
    HTMLMediaElement.prototype.setMediaKeys = function (mediaKeys) {
      if (mediaKeys) {
        this.__nokHasMediaKeys = true;
        this.__nokKeySystem = mediaKeys.keySystem || 'Widevine/FairPlay EME';
        addDiagnosticLog('WARN', 'DRM_DETECTED');
        updateDrmHudBadge(this);
      }
      return origSetMediaKeys.apply(this, arguments);
    };
  }
} catch (e) {}

document.addEventListener('encrypted', (e) => {
  if (e.target && e.target.tagName === 'VIDEO') {
    e.target.__nokEncryptedEvent = true;
    addDiagnosticLog('WARN', 'DRM_DETECTED');
    updateDrmHudBadge(e.target);
  }
}, { capture: true, passive: true });

export function detectDrmStatus(video) {
  if (!video) return { isDrm: false, keySystem: 'Yok', label: 'Standart Akış' };
  
  const hasMediaKeys = !!video.mediaKeys || !!video.__nokHasMediaKeys;
  const hasEncrypted = !!video.__nokEncryptedEvent;
  const hasLegacy = !!video.webkitKeys || !!video.msKeys;
  const isDrm = hasMediaKeys || hasEncrypted || hasLegacy;

  let keySystem = 'Yok';
  if (isDrm) {
    if (video.mediaKeys && video.mediaKeys.keySystem) keySystem = video.mediaKeys.keySystem;
    else if (video.__nokKeySystem) keySystem = video.__nokKeySystem;
    else keySystem = 'EME Korumalı (Widevine / FairPlay)';
  }

  const state = {
    isDrm,
    keySystem,
    label: isDrm ? 'DRM Korumalı Akış' : 'Standart Akış'
  };
  activeDrmState = state;
  return state;
}

export function updateDrmHudBadge(video) {
  const drmBadge = document.getElementById('pvc-drm-status-badge');
  const drmStatus = detectDrmStatus(video);
  if (!drmBadge) return;
  if (drmStatus.isDrm) {
    drmBadge.style.display = 'block';
    setUiText(drmBadge, `DRM Korumalı Akış (${drmStatus.keySystem})`);
  } else {
    drmBadge.style.display = 'none';
  }
}
