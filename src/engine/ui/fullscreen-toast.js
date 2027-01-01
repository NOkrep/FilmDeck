import { announceEvent } from '../core/events.js';
import { setUiText, uiLanguage } from './messages.js';
import { clampPopupToViewport, isFullscreenMode } from './viewport.js';
import { remoteFullscreen, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { applyUiAccessibility } from './accessibility.js';
import { addDiagnosticLog } from '../report/log.js';
import { keepOnTop, siteLayerHost, siteLayerOpen, watchLayerHost } from './top-layer.js';

export function getActiveContainer() {
  return document.fullscreenElement ||
         document.webkitFullscreenElement ||
         document.mozFullScreenElement ||
         document.msFullscreenElement ||
         siteLayerHost() ||
         document.body ||
         document.documentElement;
}

// Puts one of FilmDeck's elements where the user can see and use it: the fullscreen element, the site's open layer or the page.
export function placeOnPage(node) {
  getActiveContainer().appendChild(node);
  keepOnTop(node, siteLayerOpen());
}

const PLACED_IDS = ['pvc-subtitle-overlay', 'pvc-controller-popup', 'pvc-error-modal', 'pvc-permissions-modal', 'pvc-adapter-modal',
  'pvc-drm-modal', 'pvc-pip-activation-container', 'pvc-quick-toast']; // From bottom to top.
const nodesInSiteLayer = new Map(); // A site can throw its layer away with these inside.
// Follows the site's dialogs and popovers (ui/top-layer.js). "opened": the site has just opened one above FilmDeck.
export function syncSiteLayer(opened = false) {
  if (!document.getElementById('pvc-controller-popup') && !nodesInSiteLayer.size) return;
  const fullscreen = isFullscreenMode(), host = fullscreen ? null : siteLayerHost(), lifted = siteLayerOpen(), target = getActiveContainer();
  for (const id of PLACED_IDS) {
    const lost = nodesInSiteLayer.get(id), node = document.getElementById(id)
      // FilmDeck removes its own windows and messages itself; only what went away with the site's layer comes back.
      || (lost && !lost.isConnected && (lost.parentElement || id === 'pvc-controller-popup') ? lost : null);
    if (host && node) nodesInSiteLayer.set(id, node); else nodesInSiteLayer.delete(id);
    if (!node) continue;
    if (!fullscreen && node.parentElement !== target) {
      const focused = node.contains(document.activeElement) ? document.activeElement : null;
      target.appendChild(node);
      focused?.focus({ preventScroll: true });
    }
    keepOnTop(node, lifted, opened);
  }
  watchLayerHost(host, syncSiteLayer);
}
document.addEventListener('toggle', ({ target, newState }) => {
  if (!target.id?.startsWith('pvc-') && (target.tagName === 'DIALOG' || target.hasAttribute('popover'))) syncSiteLayer(newState === 'open');
}, true);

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
    const fullscreen = !!document.fullscreenElement;
    if (fullscreen || popup.classList.contains('pvc-in-fullscreen')) addDiagnosticLog('INFO', fullscreen ? 'FULLSCREEN_ENTERED' : 'FULLSCREEN_EXITED');
    popup.classList.toggle('pvc-in-fullscreen', fullscreen);
    clampPopupToViewport(popup);
  }

  if (toast && toast.parentElement !== activeTarget) {
    activeTarget.appendChild(toast);
  }

  if (subOverlay && subOverlay.parentElement !== activeTarget) {
    activeTarget.appendChild(subOverlay);
  }
  syncSiteLayer();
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

    placeOnPage(toast);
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
