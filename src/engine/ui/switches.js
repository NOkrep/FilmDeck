import { announceEvent } from '../core/events.js';
import { setUiText } from './messages.js';
import { setHotkeysValue } from './preferences.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { showToast } from './fullscreen-toast.js';

// SETTINGS SWITCHES: the row both layouts use, and the switch for the keyboard shortcuts.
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
export function setHotkeysEnabled(on) {
  setHotkeysValue(on);
  if (remotePresentation) remoteControl('hotkeys', on);
  const toggle = document.getElementById('pvc-hotkeys-toggle'); if (toggle) toggle.checked = on;
  showToast(on ? 'Klavye Kısayolları Aktif' : 'Klavye Kısayolları Devre Dışı');
  announceEvent('hotkeysChanged');
}
