import { setUiText } from '../ui/messages.js';
import { HOSTNAME } from '../core/state.js';
import { findLibraryPlayer, findVideoJsPlayer, findYouTubeOwner, isIvsBoundToVideo, ivsQualityKey } from '../players/libraries.js';
import { addDiagnosticLog } from '../report/log.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { applyNativeQualityMenu, getNativeQualityMenuOptions, nativeQualityHandles } from '../players/native-menu.js';
import { KickAdapter } from '../players/kick.js';
import { applyVideoJsEnabledSelection } from '../players/videojs.js';
import { updateCollapsedSummaryBar } from '../quality/summary-bar.js';
import { armTrtRateGuard, setTargetPlaybackRate, trtRateGuards } from '../media/speed.js';
import { adoptMediaVolume } from '../media/audio.js';

// AD LIFECYCLE: one selected media owner, no URL/text/duration heuristics.
function createAdLifecycle(ports) {
  let active = null;
  const safely = fn => { try { return fn(); } catch (_) {} };
  // SDK and native setters are independent: one that fails must not prevent the other.
  function silence() {
    if (!active.video.muted) { safely(() => active.setMuted?.(true)); safely(() => { active.video.muted = true; }); }
  }
  // A player may turn the sound on itself, as YouTube does for the next ad of a break; that must not wait for the next
  // tick. A site that keeps unmuting gets a few answers per tick, never an endless exchange.
  function onSoundChange() { if (active && active.answers > 0 && !active.video.muted) { active.answers--; silence(); } }
  function stop(restorePlayer = true) {
    if (!active) return;
    const saved = active; active = null;
    safely(() => saved.video.removeEventListener('volumechange', onSoundChange));
    // A player with its own mute knows the user's last choice, also one made on the site during the ad.
    saved.muted = safely(() => saved.ownMute?.()) ?? saved.muted;
    // Native state belongs to the captured element, never a replacement video.
    safely(() => { saved.video.playbackRate = 1; saved.video.defaultPlaybackRate = 1; });
    // The ad only mutes. A non-zero level set meanwhile is the player's own (YouTube sets one per content).
    safely(() => { if (saved.video.volume === 0) saved.video.volume = saved.volume; saved.video.muted = saved.muted; });
    if (restorePlayer) {
      safely(() => saved.setRate?.(1)); safely(() => saved.setMuted?.(saved.muted));
      safely(() => saved.restoreQuality?.());
      ports.panelAfterAd(saved.video);
    }
    ports.log('AD_CONTROL_ENDED');
  }
  function tick(selection, marked) {
    const video = selection?.video;
    if (active && (active.video !== video || active.player !== selection.player || !video?.isConnected || video.ended)) stop(false);
    if (!video || !video.isConnected || video.ended) return;
    if (!marked) { stop(); return; }
    if (!active) {
      const controls = safely(() => ports.capture(selection)) || {};
      active = { ...controls, video, player: selection.player, volume: video.volume, muted: video.muted };
      safely(() => controls.lowerQuality?.());
      safely(() => video.addEventListener('volumechange', onSoundChange));
      ports.log('AD_CONTROL_STARTED');
    }
    active.answers = 10;
    // An unsupported 16x must not prevent mute.
    if (video.playbackRate !== 16) { safely(() => active.setRate?.(16)); safely(() => { video.playbackRate = 16; }); }
    silence();
  }
  // The user chose a level in the panel, which has just unmuted the video: the choice waits for the end of the ad.
  function levelRequested({ video, percent }) {
    if (active?.video !== video) return;
    active.muted = percent === 0;
    if (percent > 0) active.volume = Math.min(1, percent / 100);
    silence();
  }
  return Object.freeze({ tick, stop, levelRequested, isActive: video => active?.video === video });
}
export function hasSelectedAdMarker(video) {
  const root = video?.closest?.('#channel-player, #injected-channel-player, [data-testid="video-player"], .video-js, .jwplayer, .html5-video-player, .plyr');
  if (!root || root.querySelectorAll('video').length !== 1 || !root.contains(video)) return false;
  const visible = node => {
    const rect = node.getBoundingClientRect(), style = getComputedStyle(node);
    return node.isConnected !== false && rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };
  if (!visible(root)) return false;
  if (root.matches('.video-js.vjs-ad-playing, .jwplayer.jw-flag-ads, .html5-video-player.ad-showing')) return true;
  // A data-testid marker is used only on the supported Kick host and inside this player.
  return /(^|\.)kick\.com$/.test(HOSTNAME) && [...root.querySelectorAll('[data-testid="ad-badge"]')].some(visible);
}
// IVS and hls.js levels carry bitrate; a Video.js representation carries bandwidth.
function lowestAdLevel(levels) {
  return [...levels].map((level, index) => ({ level, index })).filter(item => item.level.height > 0)
    .sort((a, b) => a.level.height - b.level.height || (a.level.bitrate || a.level.bandwidth || 0) - (b.level.bitrate || b.level.bandwidth || 0))[0];
}
function captureAdControls({ video, player }) {
  if (trtRateGuards.get(video)?.active) armTrtRateGuard(video, 1, player);
  const source = video.currentSrc || video.src || '', sourceObject = video.srcObject;
  const current = () => video.isConnected !== false && video === findVideoAndPlayer().video
    && player === findVideoAndPlayer().player && source === (video.currentSrc || video.src || '') && sourceObject === video.srcObject;
  const result = {};
  const youtube = findYouTubeOwner(video, player);
  if (youtube) result.ownMute = () => youtube.isMuted?.();
  const ivs = KickAdapter.findIvsPlayer(video);
  if (ivs && isIvsBoundToVideo(ivs, video)) {
    result.setRate = rate => { if (isIvsBoundToVideo(ivs, video)) ivs.setPlaybackRate?.(rate); };
    result.setMuted = muted => { if (isIvsBoundToVideo(ivs, video)) ivs.setMuted?.(muted); };
    if (typeof ivs.getQuality === 'function' && typeof ivs.isAutoQualityMode === 'function' && typeof ivs.setQuality === 'function' && typeof ivs.setAutoQualityMode === 'function') {
      const levels = ivs.getQualities(), previous = ivs.getQuality(), automatic = ivs.isAutoQualityMode();
      const lowest = lowestAdLevel(levels)?.level;
      const previousKey = ivsQualityKey(previous);
      if (lowest && (automatic || (previousKey && levels.some(level => ivsQualityKey(level) === previousKey)))) {
        result.lowerQuality = () => ivs.setQuality(lowest);
        result.restoreQuality = () => { if (current() && isIvsBoundToVideo(ivs, video)) {
          if (automatic) ivs.setAutoQualityMode(true);
          else { const live = ivs.getQualities().find(level => ivsQualityKey(level) === previousKey); if (live) ivs.setQuality(live); }
        } };
      }
    }
    return result;
  }
  const hls = findLibraryPlayer(video, 'hls', player);
  if (hls) {
    const levels = [...(hls.levels || [])], previous = hls.manualLevel;
    const lowest = lowestAdLevel(levels);
    if (lowest && Number.isInteger(previous) && previous >= -1 && previous < levels.length) {
      result.lowerQuality = () => { hls.currentLevel = lowest.index; };
      result.restoreQuality = () => { if (current() && levels.length === hls.levels.length && levels.every((level, i) => level === hls.levels[i])) hls.currentLevel = previous; };
    }
    return result;
  }
  const vjs = findVideoJsPlayer(video, player);
  if (vjs) {
    result.setRate = rate => vjs.playbackRate?.(rate);
    result.setMuted = muted => vjs.muted?.(muted);
    let representations = false;
    const readLevels = () => {
      const levels = vjs.qualityLevels ? Array.from(vjs.qualityLevels()) : [];
      if (levels.length) return levels;
      representations = true;
      return (vjs.tech_?.vhs || vjs.tech?.({ IWillNotUseThisInPlugins: true })?.vhs)?.representations?.() || [];
    };
    const levels = readLevels(), previous = levels.map(level => typeof level.enabled === 'function' ? level.enabled() : level.enabled);
    const lowest = lowestAdLevel(levels);
    const enable = (level, value) => { if (typeof level.enabled === 'function') level.enabled(value); else level.enabled = value; };
    if (lowest && previous.every(value => typeof value === 'boolean') && previous.some(Boolean)) {
      result.lowerQuality = () => applyVideoJsEnabledSelection(levels, lowest.index);
      result.restoreQuality = () => {
        const live = readLevels();
        const same = live.length === levels.length && live.every((level, index) => representations
          ? level.id !== undefined && level.id === levels[index].id && level.height === levels[index].height
          : level === levels[index]);
        if (current() && same) {
          live.forEach((level, index) => { if (previous[index]) enable(level, true); });
          live.forEach((level, index) => { if (!previous[index]) enable(level, false); });
        }
      };
      return result;
    }
  }
  // A checked native numeric menu item is an exact, restorable selection.
  const menu = getNativeQualityMenuOptions(video), checked = menu.find(item => {
    const node = nativeQualityHandles.get(item)?.node;
    return node?.getAttribute('aria-checked') === 'true' || node?.getAttribute('aria-selected') === 'true';
  });
  const lowest = [...menu].filter(item => item.height > 0).sort((a, b) => a.height - b.height || (a.bitrate || 0) - (b.bitrate || 0))[0];
  if (checked && lowest) {
    result.lowerQuality = () => applyNativeQualityMenu(lowest, video);
    result.restoreQuality = () => { if (current()) applyNativeQualityMenu(checked, video); };
  }
  return result;
}
export const adLifecycle = createAdLifecycle({ capture: captureAdControls,
  panelAfterAd: video => {
    setTargetPlaybackRate(1);
    const slider = document.getElementById('pvc-speed-slider');
    if (slider) slider.value = '1';
    setUiText(document.getElementById('pvc-hdr-speed-badge'), '1x');
    // Firefox sends no volumechange for mute changes at 16x, so the listener alone is not enough.
    adoptMediaVolume(video);
    updateCollapsedSummaryBar();
  },
  log: event => addDiagnosticLog('INFO', event) });
// During an ad the video is muted by FilmDeck itself; that level is not the user's, so the panel does not take it over.
export function adoptMediaVolumeOutsideAds(video) { if (!adLifecycle.isActive(video)) adoptMediaVolume(video); }
// A restored page keeps its timer, so only the temporary ad state is undone here.
window.addEventListener('pagehide', () => adLifecycle.stop());
