import { localizeUi, setUiAttribute, setUiMarkup, uiLanguage } from '../ui/messages.js';
import { clampPopupToViewport } from '../ui/viewport.js';
import { resetIdleTimer } from '../ui/idle.js';
import { bindTooltips } from '../ui/tooltip.js';
import { remotePresentation } from '../frames/link.js';
import { syncLocalMediaHud } from '../frames/remote.js';
import { getActiveContainer } from '../ui/fullscreen-toast.js';
import { updateCollapsedSummaryBar } from '../quality/summary-bar.js';
import { updateSubtitleAppearanceControls } from '../subtitles/parse-look.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import { startQualityWatch } from '../quality/watch.js';
import { makeDraggable } from '../ui/placement.js';
import { applyToolbarLayout } from '../toolbar/layout.js';
import { bindMediaTrackControls, redrawMediaTrackControls } from '../toolbar/tracks.js';
import { setupCompactToolbar } from '../toolbar/setup.js';
import { panelHeaderMarkup, setupPanelHeader, showPanelLogos } from './header.js';
import { panelStatusMarkup, setupPanelStatus } from './status.js';
import { panelPlayerMarkup, setupPanelPlayer } from './player.js';
import { panelSubtitlesMarkup, setupPanelSubtitles } from './subtitles.js';
import { panelFiltersMarkup, panelSettingsMarkup, setupPanelFilters, setupPanelFooter } from './settings.js';
import { setupHudNavigation } from './navigation.js';

// Builds the panel from its parts. A part has a markup function and a setup function that wires its controls;
// a new control belongs in the part that shows it, not here.
function setupPanelShell(popup) {
  // Olay İzolasyonu (e.stopPropagation). keypress too: a site listening for it on the page would otherwise
  // see what is typed into the panel's fields (N-035 F2); keydown and keyup were already kept inside.
  ['click', 'pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'keydown', 'keypress', 'keyup'].forEach(evtType => {
    popup.addEventListener(evtType, (e) => {
      e.stopPropagation();
    }, { capture: false });
  });

  const dragHeader = popup.querySelector('#pvc-drag-header');
  makeDraggable(popup, dragHeader);

  popup.addEventListener('focusin', () => resetIdleTimer(popup));
  popup.addEventListener('focusout', () => resetIdleTimer(popup));
  popup.addEventListener('pointerdown', () => { popup.__nokKeyboardFocus = false; resetIdleTimer(popup); });
  popup.addEventListener('keydown', () => { popup.__nokKeyboardFocus = true; resetIdleTimer(popup); });
  popup.addEventListener('mouseenter', () => resetIdleTimer(popup));
  popup.addEventListener('mouseleave', () => resetIdleTimer(popup));
  bindTooltips(popup);
  popup.addEventListener('mousemove', () => resetIdleTimer(popup));
  popup.addEventListener('mousedown', () => resetIdleTimer(popup));

  window.addEventListener('mousemove', () => {
    if (popup && popup.style.display !== 'none') {
      if (popup.classList.contains('pvc-idle-hidden')) {
        popup.classList.remove('pvc-idle-hidden');
        popup.classList.add('pvc-idle-semi');
      }
      resetIdleTimer(popup);
    }
  }, { passive: true });
}

// Akordeon Başlıkları (Çoklu açık kalabilir - Madde 7)
function setupPanelSections(popup) {
  popup.querySelectorAll('.pvc-section-header').forEach(header => {
    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');
    header.setAttribute('aria-controls', header.getAttribute('data-target'));
    header.setAttribute('aria-expanded', String(!header.closest('.pvc-menu-section').classList.contains('pvc-section-collapsed')));
    header.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); header.click(); }
    });
    header.addEventListener('click', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      const section = header.closest('.pvc-menu-section');
      if (section) {
        section.classList.toggle('pvc-section-collapsed');
        header.setAttribute('aria-expanded', String(!section.classList.contains('pvc-section-collapsed')));
        clampPopupToViewport(popup);
      }
    });
  });
}

export function buildPvcPopup() {
  let popup = document.getElementById('pvc-controller-popup');
  if (popup) return popup;

  popup = document.createElement('div');
  popup.id = 'pvc-controller-popup';
  popup.className = 'pvc-floating-menu';
  popup.setAttribute('role', 'region');
  setUiAttribute(popup, 'aria-label', 'FilmDeck Denetim Masası');
  popup.setAttribute('tabindex', '0');

  setUiMarkup(popup, panelHeaderMarkup() + panelStatusMarkup() + panelPlayerMarkup()
    + panelFiltersMarkup() + panelSubtitlesMarkup() + panelSettingsMarkup());
  showPanelLogos(popup);

  getActiveContainer().appendChild(popup);
  popup.setAttribute('lang', uiLanguage);
  localizeUi(popup);

  setupPanelHeader(popup);
  setupPanelStatus(popup);
  setupPanelShell(popup);
  setupPanelSections(popup);
  setupPanelPlayer(popup);
  setupPanelFilters(popup);
  setupPanelSubtitles(popup);
  setupPanelFooter(popup);

  setupHudNavigation(popup);
  setupCompactToolbar(popup);
  applyToolbarLayout();
  updateSubtitleAppearanceControls();
  if (!remotePresentation) syncLocalMediaHud();
  startQualityWatch();
  renderDynamicQualityButtons();
  updateCollapsedSummaryBar();
  bindMediaTrackControls(popup); redrawMediaTrackControls();
  return popup;
}
