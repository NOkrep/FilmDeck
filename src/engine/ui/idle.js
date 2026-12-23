import { hudAccessibility } from './preferences.js';

// IDLE PANEL: fades the panel after 2 s without use and hides it 2 s later.
let idleDelaySeconds = 2;
let idleTimerStep1 = null;
let idleTimerStep2 = null;
export function resetIdleTimer(popup) {
  if (!popup) return;
  popup.classList.remove('pvc-idle-hidden', 'pvc-idle-semi');
  popup.__nokActivity?.(true);

  clearTimeout(idleTimerStep1);
  clearTimeout(idleTimerStep2);
  if (hudAccessibility.keepVisible) return;

  idleTimerStep1 = setTimeout(() => {
    const keyboardFocus = () => popup.__nokKeyboardFocus !== false && popup.contains(document.activeElement);
    if (!popup.matches(':hover') && !keyboardFocus()) {
      popup.classList.add('pvc-idle-semi');
    }
    idleTimerStep2 = setTimeout(() => {
      if (!popup.matches(':hover') && !keyboardFocus()) {
        popup.classList.add('pvc-idle-hidden');
        popup.__nokActivity?.(false);
      }
    }, 2000);
  }, idleDelaySeconds * 1000);
}
// END IDLE PANEL
