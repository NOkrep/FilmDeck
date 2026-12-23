import { HOSTNAME } from '../core/state.js';
import { diagnosticNumber } from '../report/log.js';

// NATIVE QUALITY MENU: the quality menu that the site's own player already shows on the page. It belongs to no single
// adapter; PuhuTV, the generic adapter, the ad control and the quality choice all read it.
export const nativeQualityHandles = new WeakMap();
const QUALITY_PLAYER_ROOT = '.video-js, .plyr, .jwplayer, .vds-player, [data-player]';
export function getNativeQualityMenuOptions(video, allowNamedPuhu = false) {
  const root = video?.closest?.(QUALITY_PLAYER_ROOT);
  if (!root || root.closest?.('#pvc-controller-popup')) return [];
  // A shared layout containing several videos cannot establish ownership of a menu.
  const ownedVideos = [...root.querySelectorAll('video')].filter(item => item.closest(QUALITY_PLAYER_ROOT) === root);
  if (ownedVideos.length !== 1 || ownedVideos[0] !== video) return [];
  const namedPuhu = allowNamedPuhu && /(^|\.)puhutv\.com$/.test(HOSTNAME);
  const nodes = root.querySelectorAll('button[data-plyr="quality"][value], .vjs-resolution-button .vjs-menu-item, .vjs-quality-selector .vjs-menu-item, .vjs-quality-button .vjs-menu-item.item-quality, .jw-settings-submenu-quality button[data-value]'
    + (namedPuhu ? ', .vjs-quality-selector .vjs-quality-item' : ''));
  const options = [], heights = new Set();
  for (const node of nodes) {
    if (node.closest(QUALITY_PLAYER_ROOT) !== root || node.disabled || node.getAttribute('aria-disabled') === 'true') continue;
    // Only a strict numeric resolution is exported to our UI. No arbitrary page text.
    const videoJsMenu = !(namedPuhu && node.classList?.contains('vjs-quality-item'))
      && node.classList?.contains('item-quality') && !!node.closest?.('.vjs-quality-button');
    // This plugin appends decorative HD/FullHD icons to the numeric text node.
    // Read only its own numeric caption, never a nested badge's arbitrary text.
    const label = (videoJsMenu ? [...(node.childNodes || [])].filter(child => child.nodeType === 3)
      .map(child => child.textContent).join(' ') : node.textContent || '').trim();
    const match = label.match(/^(\d{2,4})\s*p?(?:\s*(?:HD|FHD|QHD|UHD|4K|\(HD\)|\(FHD\)))?$/i);
    const named = namedPuhu && node.classList?.contains('vjs-quality-item')
      && /^(?:Düşük|Standart|Yüksek|Low|Standard|High)$/i.test(label)
      && /^(?:[1-9]\d{2,3})$/.test(node.id || '');
    const height = diagnosticNumber(Number(match ? match[1] : named ? node.id : 0), 100, 4320);
    if (!height || heights.has(height)) continue;
    heights.add(height);
    const option = { id: `menu_${height}`, label: `${height}p`, height, qualityApi: 'native-menu' };
    nativeQualityHandles.set(option, { node, root, video, source: video.currentSrc || video.src || '',
      selectionClass: named ? 'selected' : videoJsMenu ? 'vjs-checked' : null });
    options.push(option);
  }
  return options.sort((a, b) => b.height - a.height);
}
export function applyNativeQualityMenu(item, video) {
  const handle = nativeQualityHandles.get(item);
  if (!handle || handle.video !== video || handle.node.isConnected === false || handle.video.isConnected === false
      || handle.root !== video.closest?.(QUALITY_PLAYER_ROOT) || !handle.root.contains(handle.node)
      || handle.source !== (video.currentSrc || video.src || '') || handle.node.disabled || handle.node.getAttribute('aria-disabled') === 'true') return false;
  handle.node.click();
  return true; // Invocation only. Decoded dimensions are checked separately.
}
// END NATIVE QUALITY MENU
