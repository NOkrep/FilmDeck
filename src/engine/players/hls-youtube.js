import { findLibraryPlayer, findYouTubeOwner, findYouTubePlayer } from './libraries.js';
import { diagnosticNumber } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { GenericAdapter } from './shaka-dash-generic.js';

export const HlsJsAdapter = {
  name: 'HlsJsAdapter',
  matches(video, player) {
    return !!findLibraryPlayer(video, 'hls', player);
  },
  getQualities(video, player) {
    const hls = findLibraryPlayer(video, 'hls', player);
    const results = [];
    if (hls && hls.levels && hls.levels.length > 0) {
      hls.levels.forEach((lvl, idx) => {
        const resolution = typeof lvl.attrs?.RESOLUTION === 'string'
          ? lvl.attrs.RESOLUTION.match(/^(\d+)x(\d+)$/i) : null;
        const declaredHeight = diagnosticNumber(lvl.height, 1, 4320)
          || (resolution ? diagnosticNumber(Number(resolution[2]), 1, 4320) : null);
        const current = hls.currentLevel === idx || (hls.levels.length === 1 && video.readyState >= 2);
        const observedHeight = current ? diagnosticNumber(video.videoHeight, 1, 4320) : null;
        const bitrate = diagnosticNumber(lvl.bitrate, 1, 1000000000);
        const label = declaredHeight ? `${declaredHeight}p`
          : observedHeight ? `${observedHeight}p · oynatılan`
          : bitrate ? `${(bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${idx + 1}`;
        results.push({ id: `hls_${idx}`, index: idx, label, height: declaredHeight || 0,
          resolutionSource: declaredHeight ? 'manifest' : observedHeight ? 'observed-video' : 'unknown',
          bitrate: bitrate || 0, raw: lvl });
      });
    }
    return results.sort((a, b) => (b.height || 0) - (a.height || 0));
  },
  applyQuality(targetItem, video, player) {
    const hls = findLibraryPlayer(video, 'hls', player);
    if (hls && Number.isInteger(targetItem.index) && hls.levels[targetItem.index]) {
      hls.currentLevel = targetItem.index;
      showToast(`HLS.js: ${targetItem.label}`);
      return true;
    }
    return false;
  }
};

export const YouTubeAdapter = {
  name: 'YouTubeAdapter',
  tier: 2,
  displayName: 'YouTube Oynatıcı (Tier 2)',
  matches(video, player) { return !!findYouTubePlayer(video, player); },
  // YouTube keeps its own level, corrects it for each video's loudness and writes it to the video again on every new
  // one. A level given only to the video is lost there, so the level is read from and given to the player.
  readVolume(video) {
    try {
      const yt = findYouTubeOwner(video), level = yt?.isMuted?.() ? 0 : yt?.getVolume?.();
      return Number.isFinite(level) ? Math.round(level) : null;
    } catch (e) { return null; }
  },
  setVolume(percent, video) {
    const yt = findYouTubeOwner(video);
    if (!['setVolume', 'mute', 'unMute'].every(name => typeof yt?.[name] === 'function')) return false;
    try {
      if (percent === 0) yt.mute();
      else { yt.unMute(); yt.setVolume(Math.min(100, percent)); }
      return true;
    } catch (e) { return false; }
  },
  getQualities(video, player) {
    const yt = findYouTubePlayer(video, player);
    if (yt && typeof yt.getAvailableQualityLevels === 'function') {
      try {
        const levels = yt.getAvailableQualityLevels();
        if (Array.isArray(levels) && levels.length > 0) {
          const labelMap = {
            'hd2160': { label: '2160p (4K)', height: 2160 },
            'hd1440': { label: '1440p (2K)', height: 1440 },
            'hd1080': { label: '1080p (FHD)', height: 1080 },
            'hd720': { label: '720p (HD)', height: 720 },
            'large': { label: '480p (SD)', height: 480 },
            'medium': { label: '360p (Düşük)', height: 360 },
            'small': { label: '240p (Düşük)', height: 240 },
            'tiny': { label: '144p (Mobil)', height: 144 },
            'auto': { label: 'Otomatik', height: 0 }
          };
          return levels.map(lvl => ({
            id: `yt_${lvl}`,
            label: labelMap[lvl] ? labelMap[lvl].label : lvl,
            height: labelMap[lvl] ? labelMap[lvl].height : 0,
            raw: lvl
          }));
        }
      } catch (e) {}
    }
    return GenericAdapter.getQualities();
  },
  applyQuality(targetItem, video, player) {
    const yt = findYouTubePlayer(video, player);
    if (yt && typeof yt.setPlaybackQualityRange === 'function' && targetItem.raw) {
      try {
        yt.setPlaybackQualityRange(targetItem.raw, targetItem.raw);
        showToast(`YouTube: ${targetItem.label}`);
        return true;
      } catch (e) {}
    }
    return false;
  }
};
