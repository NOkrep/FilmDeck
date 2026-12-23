import { HOSTNAME } from '../core/state.js';
import { lastCapturedTrtStreamUrl } from '../net/stream-hooks.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { detectDrmStatus } from '../media/drm.js';
import { HlsJsAdapter } from './hls-youtube.js';
import { VideoJsAdapter } from './videojs.js';
import { ShakaPlayerAdapter } from './shaka-dash-generic.js';

// Read by the request hook in net/stream-hooks.
export let targetNowBvrBandwidth = null;
export let targetTrtQualitySuffix = null;
export const NowTvAdapter = {
  name: 'NowTvAdapter',
  matches(video) {
    return HOSTNAME.includes('nowtv.com.tr') || HOSTNAME.includes('fox.com.tr') || (video && (video.src?.includes('erbvr.com') || video.currentSrc?.includes('erbvr.com')));
  },
  getQualities(video) {
    const currentHeight = video && video.videoHeight ? video.videoHeight : 360;
    return [
      { id: 'now_bvr_max', label: 'Max Bitrate (ErCDN Boost)', height: 1080, bitrate: 12000000, isBoost: true },
      { id: 'now_bvr_hd', label: 'Yüksek Bitrate (HD Zorla)', height: 720, bitrate: 5500000, isBoost: true },
      { id: 'now_current', label: `Doğal Akış (${currentHeight}p)`, height: currentHeight, bitrate: 0, isBoost: false }
    ];
  },
  applyQuality(targetItem) {
    targetNowBvrBandwidth = targetItem.isBoost ? (targetItem.bitrate || 12000000) : null;
    showToast(`Now TV: ${targetItem.label}`);
    return true;
  }
};

export const TrtAdapter = {
  name: 'TrtAdapter',
  matches(video) {
    return HOSTNAME.includes('trt1.com.tr') || HOSTNAME.includes('trtizle.com') || HOSTNAME.includes('trt.com.tr') || (video && video.currentSrc?.includes('trt.com.tr'));
  },
  syncTrtUiVolume(percent) {
    try {
      const val = Math.max(0, Math.min(100, Math.round(percent)));
      const volumeBars = document.querySelectorAll('[class*="volume-progress"], [class*="volume-fill"], [class*="volume-level"], .vjs-volume-level');
      volumeBars.forEach(bar => bar.style.setProperty('width', `${val}%`, 'important'));
    } catch (e) {}
  },
  getQualities(video, player) {
    for (const adapter of [ShakaPlayerAdapter, HlsJsAdapter, VideoJsAdapter]) {
      if (adapter.matches(video, player)) {
        const qualities = adapter.getQualities(video, player);
        if (qualities.length) return qualities;
      }
    }
    // Yalnızca bilinen eski TRT manifest rotasında ağ fallback'i gösterilir.
    if (detectDrmStatus(video).isDrm || !/\/master(?:1080p|720p|576p|480p|360p|240p)?[_.]/i.test(lastCapturedTrtStreamUrl)) return [];
    return [
      { id: 'trt_1080', label: '1080p (FHD)', height: 1080, suffix: '1080p' },
      { id: 'trt_720', label: '720p (HD)', height: 720, suffix: '720p' },
      { id: 'trt_576', label: '576p (PAL)', height: 576, suffix: '576p' },
      { id: 'trt_480', label: '480p (SD)', height: 480, suffix: '480p' },
      { id: 'trt_360', label: '360p (Düşük)', height: 360, suffix: '360p' }
    ];
  },
  applyQuality(targetItem, video, player) {
    const providers = { shaka_: ShakaPlayerAdapter, hls_: HlsJsAdapter, vjs_: VideoJsAdapter };
    for (const [prefix, adapter] of Object.entries(providers)) {
      if (String(targetItem.id).startsWith(prefix)) {
        targetTrtQualitySuffix = null;
        return adapter.applyQuality(targetItem, video, player);
      }
    }
    if (!this.getQualities(video, player).some(item => item.id === targetItem.id)) return false;
    if (targetItem.suffix) targetTrtQualitySuffix = targetItem.suffix;
    if (video && video.currentTime > 0) {
      try { video.currentTime = Math.max(0, video.currentTime + 0.001); } catch (e) {}
    }
    showToast(`TRT: ${targetItem.label}`);
    return true;
  }
};
