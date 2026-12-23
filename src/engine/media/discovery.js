import { announceEvent } from '../core/events.js';
import { HOSTNAME } from '../core/state.js';
import {
  findLibraryPlayer, findVideoJsPlayer, findYouTubePlayer, globalCapturedIvsPlayer, isIvsBoundToVideo
} from '../players/libraries.js';
import { activeDrmState, detectDrmStatus } from './drm.js';
import { releaseDetachedKickHandlers } from '../players/kick.js';
import { releaseDetachedAudioSources } from './audio.js';

export let isMediaInShadowDom = false;
// =========================================================================
// 🔍 DERİN MEDYA VE SHADOW DOM TARAYICISI (DEEP BFS MEDIA DISCOVERY)
// =========================================================================
export function deepFindMediaElements() {
  const discovered = [];
  const visitedShadowRoots = new Set();

  function traverse(node, inShadow = false) {
    if (!node) return;

    if (node.nodeType === 1 && node.tagName === 'VIDEO') {
      discovered.push({
        video: node,
        isShadow: inShadow,
        parent: node.parentElement || node.parentNode
      });
    }

    if (node.shadowRoot && !visitedShadowRoots.has(node.shadowRoot)) {
      visitedShadowRoots.add(node.shadowRoot);
      traverse(node.shadowRoot, true);
    }

    if (node.children) {
      for (let i = 0; i < node.children.length; i++) {
        traverse(node.children[i], inShadow);
      }
    }

    if (node.nodeType === 1 && (node.tagName === 'IFRAME' || node.tagName === 'FRAME')) {
      try {
        const doc = node.contentDocument || (node.contentWindow && node.contentWindow.document);
        if (doc) {
          traverse(doc.body || doc.documentElement, false);
        }
      } catch (e) {}
    }
  }

  traverse(document.body || document.documentElement, false);

  if (discovered.length === 0) {
    try {
      const customHosts = document.querySelectorAll('video-js, mux-player, youtube-video, shreddit-player, [data-player], .html5-video-player');
      customHosts.forEach(host => {
        if (host.shadowRoot && !visitedShadowRoots.has(host.shadowRoot)) {
          traverse(host.shadowRoot, true);
        }
        const innerVid = host.querySelector('video');
        if (innerVid && !discovered.some(d => d.video === innerVid)) {
          discovered.push({ video: innerVid, isShadow: true, parent: host });
        }
      });
    } catch (e) {}
  }

  return discovered;
}

// Cache discovery, not player instances: library attachment can change between calls.
export let mediaDiscoveryCache = { at: -Infinity, candidates: [] };
export let controlledVideo = null; // The user's choice; null means automatic.
export function setControlledVideo(video) { controlledVideo = video; }
export function invalidateMediaDiscovery() { mediaDiscoveryCache.at = -Infinity; }
export function getMediaCandidates() {
  const now = performance.now();
  if (now - mediaDiscoveryCache.at > 1000 || mediaDiscoveryCache.candidates.some(item => item.video.isConnected === false)) {
    mediaDiscoveryCache = { at: now, candidates: deepFindMediaElements() };
  }
  return mediaDiscoveryCache.candidates;
}
// Attributes (including filter sliders and video styles) never invalidate the scan.
if (typeof MutationObserver === 'function') {
  const mediaObserver = new MutationObserver(records => {
    const isUiNode = node => node?.nodeType === 1 && (node.id?.startsWith('pvc-') || node.closest?.('[id^="pvc-"]'));
    const mayChangeMedia = node => node?.nodeType === 1 && !isUiNode(node)
      && (['VIDEO', 'IFRAME', 'FRAME'].includes(node.tagName) || node.shadowRoot || node.tagName?.includes('-')
        || node.querySelector?.('video, iframe, frame'));
    if (records.some(record => !isUiNode(record.target)
        && [...record.addedNodes, ...record.removedNodes].some(mayChangeMedia))) {
      invalidateMediaDiscovery();
      releaseDetachedMediaState();
      announceEvent('pageMediaChanged');
    }
  });
  mediaObserver.observe(document.documentElement, { childList: true, subtree: true });
}
document.addEventListener('playing', invalidateMediaDiscovery, true);
document.addEventListener('loadedmetadata', invalidateMediaDiscovery, true);
// END MEDIA DISCOVERY CACHE

// Higher parts let go of a removed video on 'pageMediaChanged'.
function releaseDetachedMediaState() {
  releaseDetachedAudioSources();
  mediaDiscoveryCache.candidates = mediaDiscoveryCache.candidates.filter(item => item.video.isConnected !== false);
  if (controlledVideo?.isConnected === false) controlledVideo = null;
  const select = document.getElementById('pvc-video-target');
  if (select?.__nokVideos?.some(video => video.isConnected === false)) select.__nokVideos = null;
  releaseDetachedKickHandlers();
}

function scoreVideoCandidate(video) {
  if (!video) return -999;
  let score = 0;

  if (document.pictureInPictureElement === video) score += 200;
  if (!video.paused && video.currentTime > 0 && !video.ended) score += 120;
  if (!video.muted && video.volume > 0) score += 40;
  if (video.readyState >= 2) score += 25;
  else if (video.readyState === 0) score -= 300;

  try {
    const rect = video.getBoundingClientRect();
    const w = video.clientWidth || video.videoWidth || rect.width || 0;
    const h = video.clientHeight || video.videoHeight || rect.height || 0;
    const area = w * h;

    if (area > 200000) score += 40;
    else if (area > 40000) score += 20;
    if (w === 0 || h === 0) score -= 60;

    const inViewport = (
      rect.bottom > 0 &&
      rect.top < (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right > 0 &&
      rect.left < (window.innerWidth || document.documentElement.clientWidth)
    );
    if (inViewport && area > 0) score += 30;
  } catch (e) {}

  return score;
}

export function findVideoAndPlayer() {
  const discoveredList = getMediaCandidates();
  if (discoveredList.length === 0) {
    controlledVideo = null;
    isMediaInShadowDom = false;
    return { video: null, player: null, playerType: 'none', platform: HOSTNAME, isShadow: false };
  }

  // Score each candidate once; sorting previously repeated layout reads in its comparator.
  let bestCandidate = discoveredList[0], bestScore = -Infinity;
  for (const candidate of discoveredList) {
    const score = scoreVideoCandidate(candidate.video);
    if (score > bestScore) { bestCandidate = candidate; bestScore = score; }
  }
  if (controlledVideo) {
    const controlled = discoveredList.find(item => item.video === controlledVideo && item.video.isConnected !== false);
    if (controlled) bestCandidate = controlled;
    else controlledVideo = null;
  }
  const selectedVideo = bestCandidate.video;
  isMediaInShadowDom = bestCandidate.isShadow;

  detectDrmStatus(selectedVideo);

  let player = null;
  let playerType = bestCandidate.isShadow ? 'shadow-html5' : 'native-html5';
  const shaka = findLibraryPlayer(selectedVideo, 'shaka');
  const hls = findLibraryPlayer(selectedVideo, 'hls');
  const vjs = findVideoJsPlayer(selectedVideo);
  const attachedIvs = selectedVideo.__ivsPlayer || selectedVideo._ivsPlayer;
  const ivs = attachedIvs && isIvsBoundToVideo(attachedIvs, selectedVideo) ? attachedIvs
    : globalCapturedIvsPlayer && isIvsBoundToVideo(globalCapturedIvsPlayer, selectedVideo) ? globalCapturedIvsPlayer : null;

  const yt = findYouTubePlayer(selectedVideo);
  if (yt) {
    playerType = 'youtube-player';
    player = yt;
  } else if (ivs) {
    player = ivs;
    playerType = 'amazon-ivs';
  } else if (shaka) {
    player = shaka;
    playerType = 'shaka-player';
  } else if (hls) {
    player = hls;
    playerType = 'hlsjs';
  } else if (vjs) {
    player = vjs;
    playerType = 'videojs-attached';
  }

  return { 
    video: selectedVideo, 
    player, 
    playerType, 
    platform: HOSTNAME, 
    isShadow: isMediaInShadowDom,
    isDrm: activeDrmState.isDrm
  };
}
