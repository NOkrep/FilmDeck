// VIEWPORT: the visible part of the window, and keeping the panel inside it. Needs no other part.
export const EDGE_MARGIN = 12;

export function isFullscreenMode() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
}

// The part of the window the page shows, without a classic (always visible) scroll bar. With
// innerWidth a panel could slide under the scroll bar, and its default corner gap would look 15 px wider.
export function visibleViewport() {
  const root = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
  const innerW = window.innerWidth || 0, innerH = window.innerHeight || 0;
  const width = root?.clientWidth || innerW, height = root?.clientHeight || innerH;
  return { width: innerW ? Math.min(width, innerW) : width, height: innerH ? Math.min(height, innerH) : height };
}

export function clampPopupToViewport(popup) {
  const target = popup || document.getElementById('pvc-controller-popup');
  if (!target || target.style.display === 'none') return;

  const { width: vw, height: vh } = visibleViewport();
  const rect = target.getBoundingClientRect();
  const w = rect.width || target.offsetWidth || 320;
  const h = rect.height || target.offsetHeight || 200;

  let newLeft = rect.left;
  let newTop = rect.top;

  if (newLeft < EDGE_MARGIN) newLeft = EDGE_MARGIN;
  if (newLeft + w > vw - EDGE_MARGIN) newLeft = Math.max(EDGE_MARGIN, vw - w - EDGE_MARGIN);
  if (newTop < EDGE_MARGIN) newTop = EDGE_MARGIN;
  if (newTop + h > vh - EDGE_MARGIN) newTop = Math.max(EDGE_MARGIN, vh - h - EDGE_MARGIN);

  target.style.setProperty('left', `${Math.round(newLeft)}px`, 'important');
  target.style.setProperty('top', `${Math.round(newTop)}px`, 'important');
  target.style.setProperty('right', 'auto', 'important');
  target.style.setProperty('bottom', 'auto', 'important');
}
