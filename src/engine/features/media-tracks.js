import { announceEvent } from '../core/events.js';
import { uiLanguage, uiText } from '../ui/messages.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { findJwPlayer, findLibraryPlayer, findVideoJsPlayer, findYouTubeOwner } from '../players/libraries.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';

// MEDIA TRACKS (D-06): the video's own audio and subtitle tracks, from its player library or the browser.
// A key names the source, the kind, the index and a short fingerprint of the track ("hls:a:1:k3x9q2",
// "native:t:-1" is subtitles off). The fingerprint ties a key to that very track: if the player reorders or
// replaces its list, an old key no longer matches and nothing is chosen. Labels are plain text for the panel only.
const MEDIA_TRACK_KEY = /^(youtube|jw|hls|shaka|vjs|native):([at]):(?:(-1)|(\d{1,3}):([0-9a-z]{1,7}))$/;
// How many tracks a list may hold; the frame rules (frame-protocol.js) allow the same numbers.
const MEDIA_TRACK_LIMIT = { a: 100, t: 200 };
export function mediaTrackFingerprint(...parts) {
  let hash = 0x811c9dc5; // FNV-1a over the track's own identity fields; never shown, only compared.
  for (const char of parts.map(part => String(part ?? '')).join('\u0001')) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash.toString(36);
}
function mediaTrackLanguageName(lang) {
  if (!lang || typeof lang !== 'string') return '';
  try { return new Intl.DisplayNames([uiLanguage === 'en' ? 'en' : 'tr'], { type: 'language' }).of(lang) || lang; } catch (_) { return lang; }
}
function mediaTrackLabel(name, lang, index) {
  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return clean(name) || clean(mediaTrackLanguageName(lang)) || uiText(`Parça ${index + 1}`);
}
// Subtitle and caption tracks of the element or library, without FilmDeck's own track for a loaded file.
function isOwnSubtitleTrack(track, video) {
  return ['subtitles', 'captions'].includes(track?.kind) && track !== video.__nokSubtitleTrack && track.label !== 'NOk Harici Altyazı';
}
// JW Player's caption list starts with its own "Off" entry; FilmDeck's list holds only real tracks.
function jwCaptionOffset(list) { return String(list?.[0]?.id ?? '').toLowerCase() === 'off' ? 1 : 0; }
export function mediaTrackSources(video, player) {
  // YouTube's page player: the same lists as its own menu, chosen through the same calls. During an ad its caption calls
  // answer for the ad, so nothing is listed until the video is back. Asked also while the video loads: a language
  // change reloads it, and the lists must not blink away.
  const youtube = findYouTubeOwner(video, player);
  if (youtube) {
    const ad = youtube.classList?.contains('ad-showing') === true;
    return { source: 'youtube', youtube, audio: ad ? [] : Array.from(youtube.getAvailableAudioTracks?.() || []),
      text: ad ? [] : Array.from(youtube.getOption?.('captions', 'tracklist', { includeAsr: true }) || []) };
  }
  // JW first: it may run an Hls.js of its own, and switching that directly would leave JW's menu out of step.
  const jw = findJwPlayer(video);
  if (jw) {
    const audio = Array.from(jw.getAudioTracks() || []), captions = Array.from(jw.getCaptionsList() || []);
    const offset = jwCaptionOffset(captions), text = captions.slice(offset);
    if (audio.length > 1 || text.length > 0) return { source: 'jw', jw, audio, text, offset };
  }
  const hls = findLibraryPlayer(video, 'hls', player);
  if (hls && (hls.audioTracks?.length > 1 || hls.subtitleTracks?.length > 0)) return { source: 'hls', hls };
  const shaka = findLibraryPlayer(video, 'shaka', player);
  if (shaka) return { source: 'shaka', shaka };
  const vjs = findVideoJsPlayer(video, player);
  if (vjs && (typeof vjs.audioTracks === 'function' || typeof vjs.textTracks === 'function')) {
    const audio = Array.from(vjs.audioTracks?.() || []), text = Array.from(vjs.textTracks?.() || []).filter(track => isOwnSubtitleTrack(track, video));
    if (audio.length > 1 || text.length > 0) return { source: 'vjs', audio, text };
  }
  return { source: 'native', audio: Array.from(video.audioTracks || []), text: Array.from(video.textTracks || []).filter(track => isOwnSubtitleTrack(track, video)) };
}
export function readMediaTracks(video, player) {
  const none = { source: 'none', audio: [], text: [] };
  if (!video) return none;
  try {
    const found = mediaTrackSources(video, player);
    let audio = [], text = [];
    if (found.source === 'youtube') {
      const language = track => track?.getLanguageInfo?.() || {};
      const currentAudio = language(found.youtube.getAudioTrack?.()).id, currentCaption = found.youtube.getOption?.('captions', 'track')?.vss_id;
      audio = found.audio.map((track, i) => { const { id, name } = language(track);
        return { label: mediaTrackLabel(name, String(id ?? '').split('.')[0], i), active: !!id && id === currentAudio, id: mediaTrackFingerprint(id, name) }; });
      text = found.text.map((track, i) => ({ label: mediaTrackLabel(track.displayName || track.languageName, track.languageCode, i),
        active: !!track.vss_id && track.vss_id === currentCaption, id: mediaTrackFingerprint(track.vss_id, track.languageCode, track.kind) }));
    } else if (found.source === 'jw') {
      const currentAudio = found.jw.getCurrentAudioTrack?.(), currentCaptions = found.jw.getCurrentCaptions?.();
      audio = found.audio.map((track, i) => ({ label: mediaTrackLabel(track.name ?? track.label, track.language, i), active: currentAudio === i,
        id: mediaTrackFingerprint(track.name, track.label, track.language, track.groupid) }));
      text = found.text.map((track, i) => ({ label: mediaTrackLabel(track.label ?? track.name, track.language, i), active: currentCaptions === i + found.offset,
        id: mediaTrackFingerprint(track.id, track.label, track.language, track.kind) }));
    } else if (found.source === 'hls') {
      const hls = found.hls;
      audio = (hls.audioTracks || []).map((track, i) => ({ label: mediaTrackLabel(track.name, track.lang, i), active: hls.audioTrack === i,
        id: mediaTrackFingerprint(track.id, track.groupId, track.name, track.lang, track.url) }));
      text = (hls.subtitleTracks || []).map((track, i) => ({ label: mediaTrackLabel(track.name, track.lang, i), active: hls.subtitleTrack === i && hls.subtitleDisplay !== false,
        id: mediaTrackFingerprint(track.id, track.groupId, track.name, track.lang, track.url) }));
    } else if (found.source === 'shaka') {
      const shaka = found.shaka, current = (shaka.getVariantTracks?.() || []).find(track => track.active);
      const roles = current ? [...(current.audioRoles || []), ...(current.roles || [])].filter(Boolean) : [];
      // A role must match the playing variant's role; an empty role matches only a variant without one.
      audio = (shaka.getAudioLanguagesAndRoles?.() || []).map((track, i) => ({
        label: mediaTrackLabel(track.label, track.language, i) + (track.role ? ` (${String(track.role).slice(0, 20)})` : ''),
        active: !!current && current.language === track.language && (track.role ? roles.includes(track.role) : roles.length === 0),
        id: mediaTrackFingerprint(track.language, track.role, track.label) }));
      const visible = shaka.isTextTrackVisible?.() === true;
      text = (shaka.getTextTracks?.() || []).map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: visible && track.active === true,
        id: mediaTrackFingerprint(track.id, track.language, track.label, track.kind, (track.roles || []).join(',')) }));
    } else {
      audio = found.audio.map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: track.enabled === true,
        id: mediaTrackFingerprint(track.id, track.kind, track.label, track.language) }));
      text = found.text.map((track, i) => ({ label: mediaTrackLabel(track.label, track.language, i), active: track.mode === 'showing',
        id: mediaTrackFingerprint(track.id, track.kind, track.label, track.language) }));
    }
    // At most one chosen item per list, so the panel never shows two.
    const keyed = (list, kind) => {
      let chosen = false;
      return list.slice(0, MEDIA_TRACK_LIMIT[kind]).map((item, i) => {
        const active = item.active && !chosen; chosen = chosen || active;
        return { key: `${found.source}:${kind}:${i}:${item.id}`, label: item.label, active };
      });
    };
    return { source: found.source, audio: audio.length > 1 ? keyed(audio, 'a') : [], text: keyed(text, 't') };
  } catch (_) { return none; }
}
export function selectMediaTrack(video, player, key) {
  const match = MEDIA_TRACK_KEY.exec(String(key));
  if (!video || !match) return false;
  const [, source, kind, off] = match, index = off ? -1 : Number(match[4]);
  if (kind === 'a' && off) return false;
  const live = readMediaTracks(video, player), list = kind === 'a' ? live.audio : live.text;
  // The index must still hold the same track; a reordered or replaced list refuses the old key.
  if (live.source !== source || (index >= 0 && list[index]?.key !== key)) return false;
  try {
    const found = mediaTrackSources(video, player);
    if (source === 'youtube') {
      if (kind === 'a') return found.youtube.setAudioTrack(found.audio[index]) !== false;
      if (found.text.length === 0) return false;
      // The list's own item: with a copy of its fields YouTube shows the written captions instead of the automatic ones.
      found.youtube.setOption('captions', 'track', index < 0 ? {} : found.text[index]);
    } else if (source === 'jw') {
      if (kind === 'a') found.jw.setCurrentAudioTrack(index);
      else if (index >= 0) found.jw.setCurrentCaptions(index + found.offset);
      else if (found.offset === 1) found.jw.setCurrentCaptions(0);
      else return false;
    } else if (source === 'hls') {
      if (kind === 'a') found.hls.audioTrack = index;
      else { found.hls.subtitleTrack = index; if (index >= 0) found.hls.subtitleDisplay = true; }
    } else if (source === 'shaka') {
      if (kind === 'a') { const track = found.shaka.getAudioLanguagesAndRoles()[index]; found.shaka.selectAudioLanguage(track.language, track.role || undefined); }
      else if (index < 0) found.shaka.setTextTrackVisibility(false);
      else { found.shaka.selectTextTrack(found.shaka.getTextTracks()[index]); found.shaka.setTextTrackVisibility(true); }
    } else if (kind === 'a') found.audio.forEach((track, i) => { track.enabled = i === index; });
    else found.text.forEach((track, i) => { track.mode = i === index ? 'showing' : 'disabled'; });
    return true;
  } catch (_) { return false; }
}

export function currentMediaTracks() {
  if (remotePresentation) return remotePresentation.mediaTracks || { source: 'none', audio: [], text: [] };
  const { video, player } = findVideoAndPlayer();
  return readMediaTracks(video, player);
}
export function chooseMediaTrack(key) {
  const match = MEDIA_TRACK_KEY.exec(String(key));
  if (!match) return;
  const tracks = currentMediaTracks(), kind = match[2];
  const label = match[3] ? uiText('Kapalı') : (kind === 'a' ? tracks.audio : tracks.text).find(item => item.key === key)?.label || '';
  const done = ok => {
    if (!ok) { showToast('Bu parça seçilemedi.'); return; }
    showToast(kind === 'a' ? `Ses parçası: ${label}` : `Videonun altyazısı: ${label}`);
    announceEvent('mediaTrackChosen');
  };
  if (remotePresentation) { remoteControl('media-track', key).then(reply => done(reply?.ok === true)); return; }
  const { video, player } = findVideoAndPlayer();
  done(selectMediaTrack(video, player, key));
}
