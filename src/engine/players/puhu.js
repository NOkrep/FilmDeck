import { HOSTNAME } from '../core/state.js';
import { findLibraryPlayer, findVideoJsPlayer } from './libraries.js';
import { applyNativeQualityMenu, getNativeQualityMenuOptions } from './native-menu.js';
import { HlsJsAdapter } from './hls-youtube.js';
import { VideoJsAdapter } from './videojs.js';

// =========================================================================
// 🧩 MODÜLER ADAPTÖR MİMARİSİ (3-KADEMELİ BASAMAKLI HAT)
// =========================================================================
export const PuhuTvAdapter = {
  name: 'PuhuTvAdapter',
  matches() {
    return /(^|\.)puhutv\.com$/.test(HOSTNAME) || !!document.querySelector('.puhu-player, .vjs-puhu-skin');
  },
  getQualities(video, player) {
    // Only the selected player's declared renditions; CDN names cannot prove an inventory.
    const menu = getNativeQualityMenuOptions(video, true);
    const vjs = findVideoJsPlayer(video, player);
    const hls = findLibraryPlayer(video, 'hls', player);
    // The older site player is Video.js 5 with no quality API over its own Hls.js, so an empty list falls through.
    let declared = vjs ? VideoJsAdapter.getQualities(video, vjs) : [];
    if (!declared.length && hls) declared = HlsJsAdapter.getQualities(video, hls);
    if (!menu.length) return declared;
    // Use the site's real control for named choices so its own selection state
    // updates too. Keep additional renditions declared by the bound SDK.
    const byHeight = new Map(menu.map(item => [item.height, item])), seen = new Set();
    return [...declared.map(item => byHeight.get(item.height) || item), ...menu]
      .filter(item => { if (seen.has(item.id)) return false; seen.add(item.id); return true; })
      .sort((a, b) => b.height - a.height);
  },
  applyQuality(item, video, player) {
    if (item.qualityApi === 'native-menu') return applyNativeQualityMenu(item, video);
    const hls = findLibraryPlayer(video, 'hls', player);
    if (hls && String(item.id).startsWith('hls_')) return HlsJsAdapter.applyQuality(item, video, hls);
    const vjs = findVideoJsPlayer(video, player);
    if (vjs) return VideoJsAdapter.applyQuality(item, video, vjs);
    return hls ? HlsJsAdapter.applyQuality(item, video, hls) : false;
  }
};
