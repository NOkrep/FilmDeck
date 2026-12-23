import { announceEvent } from '../core/events.js';
import { setUiText, uiLanguage } from './messages.js';
import { clampPopupToViewport } from './viewport.js';
import { remoteFullscreen, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { applyUiAccessibility } from './accessibility.js';
import { addDiagnosticLog } from '../report/log.js';

export function getActiveContainer() {
  return document.fullscreenElement ||
         document.webkitFullscreenElement ||
         document.mozFullScreenElement ||
         document.msFullscreenElement ||
         document.body ||
         document.documentElement;
}

// =========================================================================
// 🖥️ TAM EKRAN DİNAMİK YENİDEN YERLEŞİM (FULLSCREEN STACKING MANAGER)
// =========================================================================
export function syncFullscreenElements() {
  if (remotePresentation) { announceEvent('remoteViewStale'); return; }
  const activeTarget = getActiveContainer();
  const popup = document.getElementById('pvc-controller-popup');
  const toast = document.getElementById('pvc-quick-toast');
  const subOverlay = document.getElementById('pvc-subtitle-overlay');

  if (popup && popup.parentElement !== activeTarget) {
    activeTarget.appendChild(popup);
    if (document.fullscreenElement) {
      popup.classList.add('pvc-in-fullscreen');
      addDiagnosticLog('INFO', 'FULLSCREEN_ENTERED');
    } else {
      popup.classList.remove('pvc-in-fullscreen');
      addDiagnosticLog('INFO', 'FULLSCREEN_EXITED');
    }
    clampPopupToViewport(popup);
  }

  if (toast && toast.parentElement !== activeTarget) {
    activeTarget.appendChild(toast);
  }

  if (subOverlay && subOverlay.parentElement !== activeTarget) {
    activeTarget.appendChild(subOverlay);
  }
  announceEvent('fullscreenChanged');
}

['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
  document.addEventListener(evt, syncFullscreenElements);
});

export function showToast(msg) {
  if (remoteSourceSession && !remoteFullscreen()) return;
  try {
    const existing = document.getElementById('pvc-quick-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'pvc-quick-toast';
    toast.className = 'pvc-toast pvc-toast-visible';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.setAttribute('aria-atomic', 'true');
    toast.setAttribute('lang', uiLanguage);
    setUiText(toast, msg);
    
    toast.style.cssText = `
        position: fixed !important;
        top: 24px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        background: var(--pvc-surface) !important;
        color: var(--pvc-accent-ink, #92bfd5) !important;
        border: 1px solid color-mix(in srgb, var(--pvc-accent) 45%, transparent) !important;
        padding: 8px 22px !important;
        border-radius: 24px !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45) !important;
        z-index: 2147483647 !important;
        pointer-events: none !important;
        display: block !important;
        opacity: 1 !important;
        letter-spacing: 0.3px !important;
        transition: opacity 0.2s ease, transform 0.2s ease !important;
      `;

    announceEvent('toastCreated', toast);

    const container = getActiveContainer();
    container.appendChild(toast);
    applyUiAccessibility(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(-10px)';
        setTimeout(() => {
          if (toast.parentElement) toast.remove();
        }, 250);
      }
    }, 2200);
  } catch (e) {
    console.log('[NOk Toast]', msg);
  }
}
