import { targetPuhuSmilLevel } from '../core/state.js';
import { addDiagnosticLog } from '../report/log.js';
import { activeDrmState } from '../media/drm.js';
import { targetNowBvrBandwidth, targetTrtQualitySuffix } from '../players/now-trt.js';

export let lastCapturedDygApiUrl = '';
// =========================================================================
// 🌐 ÇİFT CDN VE SMIL / BVR / TRT AĞ KANCASI (XHR / FETCH)
// =========================================================================
export let lastCapturedTrtStreamUrl = '';

function transformStreamRequestUrl(url) {
  if (typeof url !== 'string') return url;

  if (url.includes('dygvideo.dygdigital.com/api/video_info')) {
    lastCapturedDygApiUrl = url;
    addDiagnosticLog('INFO', 'STREAM_DETECTED');
    if (targetPuhuSmilLevel === '1080p.smil' && url.includes('akamai=true')) {
      const redirectUrl = url.replace('akamai=true', 'akamai=false');
      addDiagnosticLog('INFO', 'STREAM_REDIRECTED');
      return redirectUrl;
    }
  }

  if (url.includes('erbvr.com') || url.includes('ercdn.net')) {
    if (url.includes('.smil/playlist.m3u8') || url.includes('.m3u8')) {
      addDiagnosticLog('INFO', 'STREAM_DETECTED');
    }

    if (targetNowBvrBandwidth && (url.includes('bvr_bw=') || url.includes('.ts') || url.includes('.m4s') || url.includes('.mp4'))) {
      if (url.includes('bvr_bw=')) {
        return url.replace(/bvr_bw=\d+/g, `bvr_bw=${targetNowBvrBandwidth}`);
      } else {
        const separator = url.includes('?') ? '&' : '?';
        return `${url}${separator}bvr_bw=${targetNowBvrBandwidth}`;
      }
    }
  }

  if (url.includes('cdn-v.pr.trt.com.tr') || url.includes('trt.com.tr') || url.includes('trtizle.com')) {
    if (url.includes('.m3u8') || url.includes('.ts')) {
      lastCapturedTrtStreamUrl = url;
    }
    if (targetTrtQualitySuffix && !activeDrmState.isDrm && (url.includes('master') || url.includes('.m3u8') || url.includes('.ts'))) {
      const regex = /master(1080p|720p|576p|480p|360p|240p)?/i;
      if (regex.test(url)) {
        return url.replace(regex, `master${targetTrtQualitySuffix}`);
      }
    }
  }

  return url;
}

(function hookNetworkRequests() {
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    try {
      if (typeof url === 'string') {
        const transformedUrl = transformStreamRequestUrl(url);
        return originalOpen.call(this, method, transformedUrl, ...rest);
      }
    } catch (e) {}
    return originalOpen.call(this, method, url, ...rest);
  };

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      if (typeof input === 'string') {
        const transformedUrl = transformStreamRequestUrl(input);
        return originalFetch.call(this, transformedUrl, init);
      } else if (input instanceof Request && input.url) {
        const transformedUrl = transformStreamRequestUrl(input.url);
        if (transformedUrl !== input.url) {
          const newRequest = new Request(transformedUrl, input);
          return originalFetch.call(this, newRequest, init);
        }
      }
    } catch (e) {}
    return originalFetch.apply(this, arguments);
  };
})();
