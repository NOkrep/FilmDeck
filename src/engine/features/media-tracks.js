  // MEDIA TRACKS (D-06): the video's own audio and subtitle tracks, from its player library or the browser.
  // A key names the source, the kind, the index and a short fingerprint of the track ("hls:a:1:k3x9q2",
  // "native:t:-1" is subtitles off). The fingerprint ties a key to that very track: if the player reorders or
  // replaces its list, an old key no longer matches and nothing is chosen. Labels are plain text for the panel only.
  const MEDIA_TRACK_KEY = /^(jw|hls|shaka|vjs|native):([at]):(?:(-1)|(\d{1,3}):([0-9a-z]{1,7}))$/;
  function mediaTrackFingerprint(...parts) {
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
  function mediaTrackSources(video, player) {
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
  function readMediaTracks(video, player) {
    const none = { source: 'none', audio: [], text: [] };
    if (!video) return none;
    try {
      const found = mediaTrackSources(video, player);
      let audio = [], text = [];
      if (found.source === 'jw') {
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
        return list.slice(0, kind === 'a' ? 16 : 32).map((item, i) => {
          const active = item.active && !chosen; chosen = chosen || active;
          return { key: `${found.source}:${kind}:${i}:${item.id}`, label: item.label, active };
        });
      };
      return { source: found.source, audio: audio.length > 1 ? keyed(audio, 'a') : [], text: keyed(text, 't') };
    } catch (_) { return none; }
  }
  function selectMediaTrack(video, player, key) {
    const match = MEDIA_TRACK_KEY.exec(String(key));
    if (!video || !match) return false;
    const [, source, kind, off] = match, index = off ? -1 : Number(match[4]);
    if (kind === 'a' && off) return false;
    const live = readMediaTracks(video, player), list = kind === 'a' ? live.audio : live.text;
    // The index must still hold the same track; a reordered or replaced list refuses the old key.
    if (live.source !== source || (index >= 0 && list[index]?.key !== key)) return false;
    try {
      const found = mediaTrackSources(video, player);
      if (source === 'jw') {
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
  // END MEDIA TRACKS

  let mediaTrackSignature = '';
  function currentMediaTracks() {
    if (remotePresentation) return remotePresentation.mediaTracks || { source: 'none', audio: [], text: [] };
    const { video, player } = findVideoAndPlayer();
    return readMediaTracks(video, player);
  }
  function chooseMediaTrack(key) {
    const match = MEDIA_TRACK_KEY.exec(String(key));
    if (!match) return;
    const tracks = currentMediaTracks(), kind = match[2];
    const label = match[3] ? uiText('Kapalı') : (kind === 'a' ? tracks.audio : tracks.text).find(item => item.key === key)?.label || '';
    const done = ok => {
      if (!ok) { showToast('Bu parça seçilemedi.'); return; }
      showToast(kind === 'a' ? `Ses parçası: ${label}` : `Videonun altyazısı: ${label}`);
      mediaTrackSignature = ''; updateMediaTrackControls();
    };
    if (remotePresentation) { remoteControl('media-track', key).then(reply => done(reply?.ok === true)); return; }
    const { video, player } = findVideoAndPlayer();
    done(selectMediaTrack(video, player, key));
  }
  // Rebuilds the lists only when the tracks, the choice or the panel language changed.
  function updateMediaTrackControls() {
    const tracks = currentMediaTracks(), signature = JSON.stringify(tracks) + uiLanguage;
    if (signature === mediaTrackSignature) return;
    mediaTrackSignature = signature;
    const offKey = `${tracks.source}:t:-1`, activeText = tracks.text.find(item => item.active), activeAudio = tracks.audio.find(item => item.active);
    const textItems = tracks.text.length ? [{ value: offKey, label: uiText('Kapalı') }, ...tracks.text.map(item => ({ value: item.key, label: item.label }))] : [];
    const audioItems = tracks.audio.map(item => ({ value: item.key, label: item.label }));
    const fillSelect = (select, row, items, value) => {
      if (!select || !row) return;
      row.hidden = items.length === 0;
      setUiMarkup(select, '');
      for (const item of items) { const option = document.createElement('option'); option.value = item.value; option.textContent = item.label; select.appendChild(option); }
      if (items.length) select.value = value;
    };
    fillSelect(document.getElementById('pvc-sub-tracks-select'), document.getElementById('pvc-sub-tracks-row'), textItems, activeText?.key || offKey);
    fillSelect(document.getElementById('pvc-audio-tracks-select'), document.getElementById('pvc-audio-tracks-row'), audioItems, activeAudio?.key || '');
    const chip = document.getElementById('pvc-tb-sub-tracks');
    if (chip) {
      chip.hidden = textItems.length === 0;
      const value = document.getElementById('pvc-tb-sub-tracks-val');
      if (value) value.textContent = activeText ? activeText.label : uiText('Videonun altyazısı');
      setUiTip(chip, 'Videonun kendi altyazısı');
    }
    const subList = document.getElementById('pvc-tb-subtracks-list');
    fillToolbarList(subList, textItems); markToolbarList(subList, activeText?.key || offKey);
    // Audio: its own chip, shown only when the player offers a choice (two or more tracks; one track lists nothing).
    const audioChip = document.getElementById('pvc-tb-audio-tracks'), audioList = document.getElementById('pvc-tb-audiotracks-list');
    if (audioChip) {
      audioChip.hidden = audioItems.length === 0;
      const word = document.getElementById('pvc-tb-audio-tracks-val'), count = document.getElementById('pvc-tb-audio-tracks-count');
      // "Ses" alone already means Volume elsewhere, so this word is set here instead of through the dictionary.
      if (word) word.textContent = uiLanguage === 'tr' ? 'Ses' : 'Audio';
      if (count) count.textContent = audioItems.length ? String(audioItems.length) : '';
      const name = activeAudio ? `Ses parçası: ${activeAudio.label}` : 'Ses parçası';
      setUiTip(audioChip, name); setUiAttribute(audioChip, 'aria-label', name);
    }
    fillToolbarList(audioList, audioItems); markToolbarList(audioList, activeAudio?.key || '');
    if (textItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-subtracks') closeToolbarPopover();
    if (audioItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-audiotracks') closeToolbarPopover();
  }
  function bindMediaTrackControls(root) {
    for (const id of ['pvc-sub-tracks-select', 'pvc-audio-tracks-select']) {
      root.querySelector(`#${id}`)?.addEventListener('change', event => { event.stopPropagation(); chooseMediaTrack(event.target.value); });
    }
    for (const id of ['pvc-tb-subtracks-list', 'pvc-tb-audiotracks-list']) {
      root.querySelector(`#${id}`)?.addEventListener('click', event => {
        const option = event.target.closest?.('[data-pvc-value]');
        if (!option) return;
        event.stopPropagation(); chooseMediaTrack(option.getAttribute('data-pvc-value'));
      });
    }
  }

