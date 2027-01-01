import { isFullscreenMode } from './viewport.js';

// TOP LAYER: a site can open its player in a <dialog> or a popover. The browser draws those above every z-index, so the
// panel was open but covered. While such a layer is open FilmDeck's own elements become popovers too. Outside a modal
// dialog nothing can be clicked, so there they also have to live inside the dialog.
const ownLayer = node => !!node.id?.startsWith('pvc-');
function openSiteLayers(selector) {
  // Browsers before popovers do not know the selector and have no such layers.
  try { return [...document.querySelectorAll(selector)].filter(node => !ownLayer(node)); } catch (_) { return []; }
}
let modalsByAge = []; // The page's order says nothing about which dialog was opened last.
// The site's layer that has to hold FilmDeck's elements, or null for the page itself. A light popover closes when the
// user clicks outside it, so the panel of a player in one counts as inside as well.
export function siteLayerHost() {
  const open = openSiteLayers('dialog:modal');
  modalsByAge = [...modalsByAge.filter(node => open.includes(node)), ...open.filter(node => !modalsByAge.includes(node))];
  return modalsByAge.at(-1)
    || openSiteLayers(':popover-open').filter(node => node.popover !== 'manual' && node.querySelector('video, iframe')).at(-1) || null;
}
export function siteLayerOpen() { return !isFullscreenMode() && openSiteLayers('dialog:modal, :popover-open').length > 0; }

// Draws an element above the site's layers, or makes it an ordinary element again. The one shown last is on top;
// "again" repeats that after the site has opened another layer.
export function keepOnTop(node, lifted, again = false) {
  if (!node) return;
  if (!lifted) { if (node.hasAttribute('popover')) node.removeAttribute('popover'); return; }
  if (typeof node.showPopover !== 'function' || !node.isConnected) return;
  if (node.getAttribute('popover') !== 'manual') node.setAttribute('popover', 'manual');
  if (again && node.matches(':popover-open')) node.hidePopover();
  if (!node.matches(':popover-open')) node.showPopover();
}

// A site can close its layer or throw it away with FilmDeck's elements inside. Watches only while they are in one.
let watchedHost = null, hostObserver = null;
export function watchLayerHost(host, onGone) {
  if (host === watchedHost) return;
  hostObserver?.disconnect(); hostObserver = null; watchedHost = host;
  if (!host) return;
  hostObserver = new MutationObserver(() => { if (!host.isConnected || host.open === false) onGone(); });
  hostObserver.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
}
