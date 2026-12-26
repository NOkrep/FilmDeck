import { announceEvent } from '../core/events.js';
import { clampPopupToViewport } from './viewport.js';
import {
  chooseHudLayout, choosePanelTab, chooseToolbarGroup, hudAccessibility, hudLayout, panelTab, toolbarGroup, toolbarShown
} from './preferences.js';
import { resetIdleTimer } from './idle.js';
import {
  applyUiTheme, currentUiThemeId, setUiThemeId, UI_ROOT_IDS, UI_THEMES, updateThemeControls
} from './themes.js';
import { setUiTip } from './tooltip.js';
import { remoteControl, remotePresentation } from '../frames/link.js';

// ACCESSIBILITY: applies the preferences and the theme to the panel, dialogs and messages, and keeps the other frame in step.
// Easy-read (the classic panel) enlarges in steps; the toolbar keeps its own size. Widths match injected.css.
export const TEXT_SCALES = [100, 125, 150];
const CLASSIC_PANEL_WIDTH = 388;
export const textScaleButtons = [];
function textScaleFits(scale) {
  return CLASSIC_PANEL_WIDTH * scale / 100 + 24 <= (window.innerWidth || document.documentElement?.clientWidth || 0);
}
// The chosen step, or the largest smaller one that still fits the window; nothing while the toolbar is shown.
function effectiveTextScale() {
  if (toolbarShown) return 100;
  return [...TEXT_SCALES].reverse().find(scale => scale <= hudAccessibility.textScale && textScaleFits(scale)) || 100;
}
export function applyUiAccessibility(root) {
  if (!root) return;
  applyUiTheme(root);
  for (const [key, className] of Object.entries({
    highContrast: 'pvc-a11y-contrast', reduceMotion: 'pvc-a11y-reduce-motion'
  })) root.classList.toggle(className, hudAccessibility[key]);
  const scale = effectiveTextScale();
  if (root.id === 'pvc-controller-popup') {
    root.classList.toggle('pvc-a11y-scale-125', scale === 125); root.classList.toggle('pvc-a11y-scale-150', scale === 150);
  } else root.classList.toggle('pvc-a11y-large-text', scale > 100); // Dialogs and toasts keep the single larger text size.
  if (root.id === 'pvc-quick-toast') root.style.setProperty('transition', hudAccessibility.reduceMotion
    ? 'none' : 'opacity 0.2s ease, transform 0.2s ease', 'important');
}
export function refreshUiAccessibility(popup) {
  for (const id of UI_ROOT_IDS) {
    applyUiAccessibility(document.getElementById(id));
  }
  updateThemeControls(); updateTextScaleControls();
  resetIdleTimer(popup);
  clampPopupToViewport(popup);
}
// Step buttons show the chosen size; a step the window cannot hold is disabled and says why.
export function updateTextScaleControls() {
  for (const button of textScaleButtons) {
    const scale = Number(button.getAttribute('data-pvc-scale')), on = scale === hudAccessibility.textScale, fits = textScaleFits(scale);
    button.classList.toggle('pvc-chip-active', on); button.setAttribute('aria-checked', String(on));
    button.disabled = !fits; setUiTip(button, fits ? null : 'Pencere bu boyut için dar');
  }
}
const HUD_ACCESSIBILITY_KEYS = ['keepVisible', 'textScale', 'highContrast', 'reduceMotion'];
export function currentHudPreferences() {
  return { theme: currentUiThemeId, layout: hudLayout, group: toolbarGroup, tab: panelTab, ...Object.fromEntries(HUD_ACCESSIBILITY_KEYS.map(key => [key, hudAccessibility[key]])) };
}
// Applies the other frame's choice without echoing it back or waking an idle panel.
export function applyHudPreferences(next) {
  if (!next) return;
  if (next.group && next.group !== toolbarGroup) { chooseToolbarGroup(next.group); announceEvent('toolbarGroupReceived'); }
  if (next.tab && next.tab !== panelTab) { choosePanelTab(next.tab); announceEvent('panelTabReceived'); }
  const layout = next.layout === 'toolbar' ? 'toolbar' : 'classic';
  if (next.theme === currentUiThemeId && layout === hudLayout && HUD_ACCESSIBILITY_KEYS.every(key => next[key] === hudAccessibility[key])) return;
  if (layout !== hudLayout) { chooseHudLayout(layout); announceEvent('layoutChanged'); }
  if (UI_THEMES.some(theme => theme.id === next.theme)) setUiThemeId(next.theme);
  for (const key of HUD_ACCESSIBILITY_KEYS) {
    hudAccessibility[key] = next[key];
    const checkbox = document.getElementById(`pvc-a11y-${key}`);
    if (checkbox) checkbox.checked = next[key];
  }
  for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id));
  updateThemeControls(); updateTextScaleControls();
  const popup = document.getElementById('pvc-controller-popup');
  if (popup && popup.style.display !== 'none') clampPopupToViewport(popup);
}
export function syncHudPreferences() {
  if (remotePresentation) remoteControl('hud-preferences', currentHudPreferences());
  else announceEvent('frameStateChanged');
}
