import { EXTENSION_VERSION } from '../core/intro.js';
import { setUiAttribute, setUiMarkup, setUiText } from '../ui/messages.js';
import { clampPopupToViewport } from '../ui/viewport.js';
import { choosePanelTab, hotkeysEnabled, hudAccessibility, panelTab } from '../ui/preferences.js';
import { resetIdleTimer } from '../ui/idle.js';
import { createThemePicker, decorateUiComponents } from '../ui/themes.js';
import {
  applyUiAccessibility, refreshUiAccessibility, syncHudPreferences, TEXT_SCALES, textScaleButtons,
  updateTextScaleControls
} from '../ui/accessibility.js';
import { buildSwitchRow, setHotkeysEnabled } from '../ui/switches.js';

// PANEL NAVIGATION: the tabs of the panel, and the accessibility, theme and about boxes of the Settings tab.
// Shows the chosen tab without waking an idle panel, because the other frame can choose it too.
export function showPanelTab(popup = document.getElementById('pvc-controller-popup')) {
  if (!popup) return;
  for (const tab of popup.querySelectorAll('.pvc-hud-tab')) {
    const on = tab.id === `pvc-tab-${panelTab}`;
    tab.setAttribute('aria-selected', String(on)); tab.tabIndex = on ? 0 : -1;
  }
  for (const panel of popup.querySelectorAll('.pvc-hud-panel')) panel.hidden = panel.id !== `pvc-panel-${panelTab}`;
  clampPopupToViewport(popup);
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
    choosePanelTab(groups[index].id); showPanelTab(popup);
    if (moveFocus) tabs[index].focus();
    resetIdleTimer(popup); syncHudPreferences();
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
  createThemePicker(settings, popup, syncHudPreferences);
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
  showPanelTab(popup); resetIdleTimer(popup);
}
