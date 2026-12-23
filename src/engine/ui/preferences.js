import { EXTENSION_VERSION } from '../core/intro.js';
import { announceEvent } from '../core/events.js';
import { setUiAttribute, setUiMarkup, setUiText } from './messages.js';
import {
  applyUiTheme, createThemePicker, currentUiThemeId, decorateUiComponents, setUiThemeId, UI_ROOT_IDS, UI_THEMES,
  updateThemeControls
} from './themes.js';
import { setUiTip } from './tooltip.js';
import { resetIdleTimer } from './idle.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { showToast } from './fullscreen-toast.js';
import { clampPopupToViewport } from './placement.js';

// Presentation preferences stay in RAM and reach only the panel's other frame; never added to diagnostics.
export const hudAccessibility = {
  keepVisible: false, textScale: 100, highContrast: false,
  reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
};
// Easy-read (the classic panel) enlarges in steps; the toolbar keeps its own size. Widths match injected.css.
const TEXT_SCALES = [100, 125, 150];
const CLASSIC_PANEL_WIDTH = 388;
const textScaleButtons = [];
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
// The user's layout choice (user decision, 14 Nov): the toolbar is the default; 'classic' is Easy-read.
export let hudLayout = 'toolbar';
export function chooseHudLayout(layout) { hudLayout = layout === 'toolbar' ? 'toolbar' : 'classic'; }
// Compact toolbar state that lower floors read as well (see COMPACT TOOLBAR).
export let toolbarShown = false;
export function setToolbarShown(show) { toolbarShown = show; }
export function currentHudPreferences() {
  return { theme: currentUiThemeId, layout: hudLayout, ...Object.fromEntries(HUD_ACCESSIBILITY_KEYS.map(key => [key, hudAccessibility[key]])) };
}
// Applies the other frame's choice without echoing it back or waking an idle panel.
export function applyHudPreferences(next) {
  if (!next) return;
  const layout = next.layout === 'toolbar' ? 'toolbar' : 'classic';
  if (next.theme === currentUiThemeId && layout === hudLayout && HUD_ACCESSIBILITY_KEYS.every(key => next[key] === hudAccessibility[key])) return;
  if (layout !== hudLayout) { hudLayout = layout; announceEvent('layoutChanged'); }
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
// END HUD ACCESSIBILITY

// One settings row with a switch: Accessibility options, keyboard shortcuts and the layout choice.
export function buildSwitchRow(id, label, checked, onChange) {
  const row = document.createElement('label'); row.className = 'pvc-setting-row';
  const caption = document.createElement('span'); setUiText(caption, label);
  const control = document.createElement('span'); control.className = 'pvc-switch';
  const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.id = id; checkbox.checked = checked;
  checkbox.setAttribute('role', 'switch');
  const track = document.createElement('span'); track.className = 'pvc-switch-track'; track.setAttribute('aria-hidden', 'true');
  control.appendChild(checkbox); control.appendChild(track); row.appendChild(caption); row.appendChild(control);
  checkbox.addEventListener('change', event => { event.stopPropagation(); onChange(checkbox.checked); });
  return row;
}
export let hotkeysEnabled = true;
// Only stores the value; setHotkeysEnabled also tells the user and the other frame.
export function setHotkeysValue(on) { hotkeysEnabled = on; }
export function setHotkeysEnabled(on) {
  hotkeysEnabled = on;
  if (remotePresentation) remoteControl('hotkeys', on);
  const toggle = document.getElementById('pvc-hotkeys-toggle'); if (toggle) toggle.checked = on;
  showToast(on ? 'Klavye Kısayolları Aktif' : 'Klavye Kısayolları Devre Dışı');
  announceEvent('hotkeysChanged');
}
export function setupHudNavigation(popup) {
  const navigation = document.createElement('div');
  navigation.className = 'pvc-hud-tabs pvc-hide-on-collapse';
  navigation.setAttribute('role', 'tablist');
  navigation.setAttribute('aria-orientation', 'vertical');
  setUiAttribute(navigation, 'aria-label', 'Kontrol grupları');
  const groups = [
    { id: 'player', label: 'Oynatıcı', icon: '<path d="m9 5 10 7-10 7Z"/>', nodes: ['#pvc-section-speed', '#pvc-section-loop', '#pvc-section-audio', '#pvc-section-quality', '#pvc-adapter-bar', '.pvc-video-target-row'] },
    { id: 'subtitles', label: 'Altyazı', icon: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10h4m2 0h4M7 14h7m2 0h1"/>', nodes: ['#pvc-section-subtitles'] },
    { id: 'settings', label: 'Ayarlar', icon: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>', nodes: ['.pvc-language-row', '#pvc-section-filters', '#pvc-section-sources', '#pvc-menu-footer'] }
  ];
  const panels = [], tabs = [];
  const body = document.createElement('div');
  body.id = 'pvc-hud-body'; body.className = 'pvc-hud-body pvc-hide-on-collapse';
  const content = document.createElement('div'); content.className = 'pvc-hud-content';
  popup.insertBefore(body, popup.querySelector('#pvc-section-speed'));
  body.appendChild(navigation); body.appendChild(content);
  for (const group of groups) {
    const tab = document.createElement('button');
    tab.type = 'button'; tab.id = `pvc-tab-${group.id}`; tab.className = 'pvc-hud-tab';
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', `pvc-panel-${group.id}`);
    const icon = document.createElement('span'); icon.className = 'pvc-tab-icon';
    icon.setAttribute('aria-hidden', 'true');
    // Fixed, bundled geometry; no site/user data is interpolated into SVG markup.
    setUiMarkup(icon, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">${group.icon}</svg>`);
    const caption = document.createElement('span'); caption.className = 'pvc-tab-caption'; setUiText(caption, group.label);
    tab.appendChild(icon); tab.appendChild(caption); navigation.appendChild(tab); tabs.push(tab);
    const panel = document.createElement('div');
    panel.id = `pvc-panel-${group.id}`; panel.className = 'pvc-hud-panel pvc-hide-on-collapse';
    panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id);
    // Every panel has a focus stop, including Settings whose first item is a label.
    panel.tabIndex = 0;
    for (const selector of group.nodes) {
      const node = popup.querySelector(selector);
      if (node) panel.appendChild(node); // Move existing controls; retain values, state and listeners.
    }
    content.appendChild(panel); panels.push(panel);
    if (group.id === 'subtitles') {
      panel.querySelector('.pvc-menu-section')?.classList.remove('pvc-section-collapsed');
      panel.querySelector('.pvc-section-header')?.setAttribute('aria-expanded', 'true');
    }
  }
  function activate(index, moveFocus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (moveFocus) tabs[index].focus();
    resetIdleTimer(popup); clampPopupToViewport(popup);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', e => { e.stopPropagation(); activate(index); });
    tab.addEventListener('keydown', e => {
      let next;
      if (e.key === 'ArrowDown') next = (index + 1) % tabs.length;
      if (e.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      e.preventDefault(); e.stopPropagation(); activate(next, true);
    });
  });
  const settings = panels.find(panel => panel.id === 'pvc-panel-settings');
  const accessibility = document.createElement('details');
  accessibility.id = 'pvc-accessibility'; accessibility.className = 'pvc-accessibility';
  const summary = document.createElement('summary');
  setUiText(summary, 'Erişilebilirlik'); accessibility.appendChild(summary);
  const options = [
    ['keepVisible', 'Paneli açık tut'], ['textScale'],
    ['highContrast', 'Yüksek kontrast'], ['reduceMotion', 'Panel animasyonlarını azalt']
  ];
  for (const [key, label] of options) {
    if (key === 'textScale') {
      // Stepwise enlargement replaces the old on/off "larger text" switch (user decision, 14 Nov).
      const row = document.createElement('div'); row.className = 'pvc-setting-row pvc-scale-row';
      const caption = document.createElement('span'); caption.id = 'pvc-a11y-scale-label'; setUiText(caption, 'Yazı ve denetim boyutu');
      const group = document.createElement('div'); group.className = 'pvc-scale-options'; group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-labelledby', caption.id);
      for (const scale of TEXT_SCALES) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'pvc-chip-btn pvc-scale-btn';
        button.setAttribute('data-pvc-scale', String(scale)); button.setAttribute('role', 'radio');
        setUiText(button, `%${scale}`);
        button.addEventListener('click', e => {
          e.stopPropagation(); if (button.disabled) return;
          hudAccessibility.textScale = scale; refreshUiAccessibility(popup); syncHudPreferences();
        });
        group.appendChild(button); textScaleButtons.push(button);
      }
      row.appendChild(caption); row.appendChild(group); accessibility.appendChild(row);
      updateTextScaleControls();
      continue;
    }
    accessibility.appendChild(buildSwitchRow(`pvc-a11y-${key}`, label, hudAccessibility[key], on => {
      hudAccessibility[key] = on;
      refreshUiAccessibility(popup);
      syncHudPreferences();
    }));
  }
  accessibility.appendChild(buildSwitchRow('pvc-hotkeys-toggle', 'Klavye Kısayolları', hotkeysEnabled, on => { resetIdleTimer(popup); setHotkeysEnabled(on); }));
  const note = document.createElement('p'); note.className = 'pvc-settings-note';
  setUiText(note, 'Bu tercihler sayfa yenilenince sıfırlanır.');
  accessibility.appendChild(note);
  settings.insertBefore(accessibility, settings.querySelector('#pvc-section-filters'));
  accessibility.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
  createThemePicker(settings, popup);
  const about = document.createElement('details');
  about.id = 'pvc-about'; about.className = 'pvc-about';
  const aboutSummary = document.createElement('summary'); setUiText(aboutSummary, 'FilmDeck Hakkında');
  about.appendChild(aboutSummary);
  const makerBrand = popup.querySelector('#pvc-brand-footer');
  if (makerBrand) about.appendChild(makerBrand);
  for (const text of ['FilmDeck by NOk', `Sürüm ${EXTENSION_VERSION}`, 'Video ve altyazı kontrolleri.']) {
    const line = document.createElement('p'); setUiText(line, text); about.appendChild(line);
  }
  const sourceLink = document.createElement('a');
  sourceLink.href = 'https://github.com/NOkrep/FilmDeck';
  sourceLink.target = '_blank'; sourceLink.rel = 'noopener noreferrer';
  setUiText(sourceLink, 'GPL-3.0 lisansı · Kaynak kodu');
  sourceLink.addEventListener('click', e => e.stopPropagation()); about.appendChild(sourceLink);
  about.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
  settings.appendChild(about);
  decorateUiComponents(popup);
  applyUiAccessibility(popup);
  activate(0);
}
// END HUD NAVIGATION
