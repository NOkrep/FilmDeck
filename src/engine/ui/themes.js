import { setUiAttribute, setUiMarkup, setUiText } from './messages.js';
import { hudAccessibility, syncHudPreferences } from './preferences.js';
import { resetIdleTimer } from './idle.js';
import { clampPopupToViewport } from './placement.js';

// Palette facts inspected on sevengrid.app, 2026-10-19. No site scripts/assets are bundled.
// id, family, scheme, background, surface, elevated, border, text, muted, action
const UI_THEME_DEFINITIONS = [
  ['aurora', 'standard', 'dark', '#0A0F12', '#11181D', '#1A2228', '#2A3338', '#F5F7F8', '#8B9499', '#1DC7B7'],
  ['daylight', 'light', 'light', '#FBFAF7', '#F2F0EA', '#E9E6DD', '#D7D3C8', '#1A1C1E', '#5C6063', '#0A6E63'],
  ['daybreak', 'light', 'light', '#FEF9F6', '#FCEDE4', '#F5E3D7', '#E4CFC2', '#1F1C1A', '#615F5D', '#A34F1E'],
  ['cream', 'light', 'light', '#F9F6EA', '#F1ECD9', '#E9E3CB', '#D7D0B6', '#1D1C18', '#605F5C', '#6B4423'],
  ['sage', 'light', 'light', '#F6FCF6', '#E8F3E8', '#DCEADB', '#C7D8C7', '#1A1D1A', '#5E605E', '#2F6B47'],
  ['glacier', 'light', 'light', '#F5FBFF', '#E5F2FC', '#D8E9F5', '#C3D6E4', '#1A1D1F', '#5D6061', '#2F6B8F'],
  ['paper', 'light', 'light', '#FAFAFA', '#F0F0F0', '#E6E6E6', '#D3D3D3', '#1C1C1C', '#5F5F5F', '#4F46E5'],
  ['blossom', 'light', 'light', '#FFF9FB', '#FDECF2', '#F7E1E8', '#E6CDD5', '#1F1B1C', '#625F60', '#8E2F73'],
  ['mocha', 'standard', 'dark', '#15110D', '#1E1812', '#2A2118', '#3A2F22', '#F1ECE2', '#9A8E7E', '#B5876F'],
  ['forge', 'standard', 'dark', '#06171E', '#0F1F26', '#14262E', '#2A3D46', '#E8EEF1', '#9AA8AE', '#FD7D00'],
  ['ember', 'standard', 'dark', '#0F1014', '#15171B', '#1C1E23', '#2A2D33', '#F0EFEC', '#8A8985', '#D4AF37'],
  ['pine', 'standard', 'dark', '#0C1611', '#14201A', '#1C2922', '#2E3C34', '#F0EFE8', '#8B9387', '#5BA66E'],
  ['atlas', 'standard', 'dark', '#0A1418', '#131F25', '#1B2A33', '#2C3C46', '#ECEFF2', '#8A95A0', '#5F99B9'],
  ['plum', 'standard', 'dark', '#150D14', '#1E1421', '#291828', '#3A2A39', '#F2EAEF', '#998796', '#C084FC'],
  ['cinder', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#C98F6B'],
  ['onyx', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#D4AF37'],
  ['obsidian', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#5BA66E'],
  ['eclipse', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#1DC7B7'],
  ['midnight', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#A5B4FC'],
  ['nocturne', 'oled', 'dark', '#000000', '#0A0A0A', '#141414', '#1F1F1F', '#EDEDED', '#8A8A8A', '#C084FC']
];
function uiColorLuminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(part => parseInt(part, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function uiColorContrast(a, b) {
  const x = uiColorLuminance(a), y = uiColorLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function uiReadableColor(color, backgrounds, minimum = 4.5) {
  const target = uiColorLuminance(backgrounds[0]) < 0.3 ? '#ffffff' : '#000000';
  const rgb = value => value.slice(1).match(/../g).map(part => parseInt(part, 16));
  const start = rgb(color), end = rgb(target);
  for (let step = 0; step <= 100; step++) {
    const mixed = '#' + start.map((value, i) => Math.round(value + (end[i] - value) * step / 100).toString(16).padStart(2, '0')).join('');
    if (backgrounds.every(background => uiColorContrast(mixed, background) >= minimum)) return mixed;
  }
  return target;
}
// The fill behind "on" and "chosen" controls: 18% of the accent over the background, less where text on it would drop below 4.5.
function uiAccentFill(background, accent, inks) {
  const rgb = value => value.slice(1).match(/../g).map(part => parseInt(part, 16));
  const start = rgb(background), end = rgb(accent);
  for (let share = 18; share > 0; share--) {
    const mixed = '#' + start.map((value, i) => Math.round(value + (end[i] - value) * share / 100).toString(16).padStart(2, '0')).join('');
    if (inks.every(ink => uiColorContrast(ink, mixed) >= 4.5)) return mixed;
  }
  return background;
}
export const UI_THEMES = ['standard', 'light', 'oled'].flatMap(family => UI_THEME_DEFINITIONS.filter(theme => theme[1] === family))
  .map(([id, family, scheme, bg, surface, elevated, border, text, muted, accent]) => {
  const backgrounds = [bg, surface, elevated];
  const accentInk = uiReadableColor(accent, backgrounds);
  const success = uiReadableColor('#34d399', backgrounds), warning = uiReadableColor('#f59e0b', backgrounds);
  return { id, family, scheme, name: id[0].toUpperCase() + id.slice(1), colors: {
    bg, surface, elevated, text, accent,
    border: uiReadableColor(border, backgrounds, 3),
    muted: uiReadableColor(muted, backgrounds),
    'accent-ink': accentInk,
    'accent-fill': uiAccentFill(bg, accent, [accentInk, success, warning]),
    'accent-on': uiColorContrast('#111111', accent) >= uiColorContrast('#ffffff', accent) ? '#111111' : '#ffffff',
    success, warning,
    danger: uiReadableColor('#f43f5e', backgrounds)
  } };
});
export let currentUiThemeId = 'atlas';
// Only stores the choice; setUiTheme also paints it.
export function setUiThemeId(id) { currentUiThemeId = id; }
export const UI_ROOT_IDS = ['pvc-controller-popup', 'pvc-error-modal', 'pvc-permissions-modal', 'pvc-adapter-modal', 'pvc-drm-modal', 'pvc-quick-toast', 'pvc-pip-activation-container'];
export function applyUiTheme(root) {
  if (!root) return;
  const theme = UI_THEMES.find(item => item.id === currentUiThemeId);
  root.setAttribute('data-pvc-theme', theme.id);
  for (const [key, value] of Object.entries(theme.colors)) root.style.setProperty(`--pvc-${key}`, value);
  root.style.setProperty('--pvc-scheme', theme.scheme);
  root.style.setProperty('--pvc-logo-filter', theme.scheme === 'dark' ? 'brightness(0) invert(1)' : 'brightness(0)');
}
export function updateThemeControls() {
  const theme = UI_THEMES.find(item => item.id === currentUiThemeId);
  const select = document.getElementById('pvc-theme-select');
  if (select) select.value = theme.id;
  setUiText(document.getElementById('pvc-theme-name'), theme.name);
  setUiText(document.getElementById('pvc-theme-position'), `Tema ${UI_THEMES.indexOf(theme) + 1} / ${UI_THEMES.length}`);
  const note = document.getElementById('pvc-theme-contrast-note');
  if (note) note.hidden = !hudAccessibility.highContrast;
}
export function setUiTheme(id) {
  if (!UI_THEMES.some(theme => theme.id === id)) return false;
  currentUiThemeId = id;
  UI_ROOT_IDS.forEach(rootId => applyUiTheme(document.getElementById(rootId)));
  updateThemeControls();
  const popup = document.getElementById('pvc-controller-popup');
  if (popup) { resetIdleTimer(popup); clampPopupToViewport(popup); }
  return true;
}
export function createThemePicker(settings, popup) {
  const details = document.createElement('details'); details.id = 'pvc-themes'; details.className = 'pvc-themes';
  const summary = document.createElement('summary');
  const title = document.createElement('span'); setUiText(title, 'Temalar'); summary.appendChild(title);
  const name = document.createElement('span'); name.id = 'pvc-theme-name'; summary.appendChild(name); details.appendChild(summary);
  const label = document.createElement('label'); label.className = 'pvc-theme-field';
  const caption = document.createElement('span'); setUiText(caption, 'Tema seç'); label.appendChild(caption);
  const select = document.createElement('select'); select.id = 'pvc-theme-select';
  for (const [family, name] of [['standard', 'Standart / koyu'], ['light', 'Açık'], ['oled', 'OLED']]) {
    const group = document.createElement('optgroup'); setUiAttribute(group, 'label', name);
    for (const theme of UI_THEMES.filter(item => item.family === family)) {
      const option = document.createElement('option'); option.value = theme.id; setUiText(option, theme.name); group.appendChild(option);
    }
    select.appendChild(group);
  }
  label.appendChild(select); details.appendChild(label);
  select.addEventListener('change', e => { e.stopPropagation(); setUiTheme(select.value); syncHudPreferences(); });
  const controls = document.createElement('div'); controls.className = 'pvc-theme-controls';
  for (const [delta, text] of [[-1, 'Önceki'], [1, 'Sonraki']]) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'pvc-action-btn';
    button.id = delta === -1 ? 'pvc-theme-previous' : 'pvc-theme-next'; setUiText(button, text);
    button.addEventListener('click', e => {
      e.stopPropagation(); const index = UI_THEMES.findIndex(theme => theme.id === currentUiThemeId);
      setUiTheme(UI_THEMES[(index + delta + UI_THEMES.length) % UI_THEMES.length].id);
      syncHudPreferences();
    }); controls.appendChild(button);
  }
  const position = document.createElement('span'); position.id = 'pvc-theme-position'; position.setAttribute('aria-live', 'polite'); controls.appendChild(position);
  details.appendChild(controls);
  const swatches = document.createElement('div'); swatches.className = 'pvc-theme-swatches'; swatches.setAttribute('aria-hidden', 'true');
  for (const color of ['bg', 'surface', 'elevated', 'text', 'accent']) {
    const swatch = document.createElement('span'); swatch.style.background = `var(--pvc-${color})`; swatches.appendChild(swatch);
  }
  details.appendChild(swatches);
  const note = document.createElement('p'); note.id = 'pvc-theme-contrast-note'; note.className = 'pvc-settings-note';
  setUiText(note, 'Yüksek kontrast açıkken tema renkleri geçici olarak geçersiz kılınır.'); details.appendChild(note);
  settings.insertBefore(details, settings.querySelector('#pvc-accessibility'));
  details.addEventListener('toggle', () => { resetIdleTimer(popup); clampPopupToViewport(popup); });
  updateThemeControls();
}
// END UI THEMES

// Adapted from a user-selected MIT component; see THIRD_PARTY_NOTICES.md.
export function decorateUiComponents(root) {
  for (const checkbox of root.querySelectorAll?.('.pvc-report-field input[type="checkbox"]') || []) {
    if (checkbox.classList.contains('pvc-check-input')) continue;
    checkbox.classList.add('pvc-check-input');
    const visual = document.createElement('span'); visual.className = 'pvc-check-visual'; visual.setAttribute('aria-hidden', 'true');
    setUiMarkup(visual, '<svg viewBox="0 0 18 18"><path d="M1 9c0-5 3-8 8-8 5 0 8 4 8 8 0 4-4 8-8 8-4 0-8-4-8-8Z"/><polyline points="1 9 7 14 15 4"/></svg>');
    checkbox.after(visual);
  }
}
// END UI COMPONENTS
