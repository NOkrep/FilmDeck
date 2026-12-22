  // FRAME PRESENTATION: bounded UI state; media stays in its owning document.
  const frameProtocol = globalThis.NOkFrameProtocol || null;
  let remotePresentation = null, remotePresentationSession = null;
  let hudCollapsed = false, hudPlacement = null; // Placement stays null until the user moves the panel.
  let hudPlacementResyncUntil = 0; // A fullscreen change can report its final viewport just after the handover.
  let localVideoSeen = false, localSearchAfterLoss = false, topBeforeNoVideoAlert = null;
  // The alert makes the panel taller. A low panel moves up to stay on screen and returns once the alert clears.
  function setNoVideoAlertVisible(show) {
    const alert = document.getElementById('pvc-no-video-alert'), next = show ? 'block' : 'none';
    if (!alert || alert.style.display === next) return;
    const popup = document.getElementById('pvc-controller-popup');
    const before = popup?.getBoundingClientRect().top;
    alert.style.display = next;
    if (!popup || popup.style.display === 'none') return;
    if (show) {
      clampPopupToViewport(popup);
      topBeforeNoVideoAlert = popup.getBoundingClientRect().top !== before ? before : null;
    } else if (topBeforeNoVideoAlert !== null) {
      popup.style.setProperty('top', `${Math.round(topBeforeNoVideoAlert)}px`, 'important');
      topBeforeNoVideoAlert = null;
      clampPopupToViewport(popup);
    }
  }
  let remoteSourceSession = null, remoteSourceOwner = null, remoteAncestorFullscreen = false, remoteSourceActive = true;
  let remoteSourceTarget = null;
  let pendingRemoteSourceSession = null;
  let remoteSourceRevision = 0, remoteSourceSignature = '', remoteSourceQualities = [], remoteSourceCandidates = [];
  let remoteRequestId = 0;
  let remoteFilterQueued = null, remoteFilterFlight = null, remoteFilterIntent = null;
  const remoteRequests = new Map(), retiredRemoteSessions = new Set(), remoteObjectTokens = new WeakMap();
  let remoteObjectToken = 0;
  function postHudSignal(type) {
    const session = remoteSourceSession || remotePresentationSession;
    window.postMessage(session ? { type, payload: { session } } : { type }, '*');
  }
  function clearRemoteSession(retire = true, keepOpen = false) {
    // A source frame that accepted a value but has not drawn it yet must still apply it.
    if (remoteSourceSession && filterUpdateFrame !== null) {
      cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null;
      cancelVideoFilterDraw(); applyVideoFiltersToElement();
    } else flushVideoFilterDraw();
    clearPipActivationPrompt();
    const hadRemote = remotePresentation || remoteSourceSession;
    if (retire) for (const session of [remotePresentationSession, remoteSourceSession, pendingRemoteSourceSession]) if (session) retiredRemoteSessions.add(session);
    while (retiredRemoteSessions.size > 8) retiredRemoteSessions.delete(retiredRemoteSessions.values().next().value);
    for (const pending of remoteRequests.values()) { clearTimeout(pending.timer); pending.resolve({ ok: false, code: 'stale' }); }
    remoteRequests.clear();
    remoteFilterQueued = null; remoteFilterFlight = null; remoteFilterIntent = null;
    if (filterUpdateFrame !== null) { cancelAnimationFrame(filterUpdateFrame); filterUpdateFrame = null; }
    remotePresentation = null; remotePresentationSession = null; remoteSourceSession = null; remoteSourceOwner = null;
    remoteSourceTarget = null;
    pendingRemoteSourceSession = null;
    remoteAncestorFullscreen = false; remoteSourceQualities = []; remoteSourceCandidates = [];
    remoteSourceActive = true;
    clearFrameLossOffer();
    if (hadRemote) {
      clearTimeout(qualityWatchTimer);
      const popup = document.getElementById('pvc-controller-popup'); if (popup && !keepOpen) popup.style.display = 'none';
      for (const id of ['pvc-error-modal', 'pvc-adapter-modal', 'pvc-drm-modal']) document.getElementById(id)?.remove();
    }
  }
  function remoteFullscreen() { return remoteAncestorFullscreen || isFullscreenMode(); }
  function remoteIdentityToken(object) {
    if (!object || !['object', 'function'].includes(typeof object)) return 0;
    if (!remoteObjectTokens.has(object)) remoteObjectTokens.set(object, ++remoteObjectToken);
    return remoteObjectTokens.get(object);
  }
  function syncRemoteMediaOwner(video, player) {
    // Primitive identities avoid retaining a removed video, SDK instance or MediaStream.
    const next = { video: remoteIdentityToken(video), player: remoteIdentityToken(player), source: getQualitySourceKey(video, player),
      sourceObject: remoteIdentityToken(video?.srcObject), epoch: video ? qualityMediaEpochs.get(video) || 0 : 0 };
    if (remoteSourceTarget && Object.keys(next).some(key => next[key] !== remoteSourceTarget[key])) {
      cancelVideoFilterDraw(); remoteSourceOwner = frameProtocol.newSession(); clearPipActivationPrompt();
    }
    remoteSourceTarget = next;
  }
  function buildRemoteSourceState() {
    if (!frameProtocol || !remoteSourceSession) return null;
    const selection = findVideoAndPlayer(), { video, player } = selection;
    const qualities = discoverStreamQualities(selection).slice(0, 128);
    syncRemoteMediaOwner(video, player);
    updateQualityVerification(video, player);
    const candidates = getMediaCandidates().slice(0, 32).map(item => item.video);
    const signature = JSON.stringify([qualityControlState.generation, userForcedAdapterName,
      qualities.map(item => [item.id, item.height, item.bitrate, item.sourceLabel, item.representationId]), candidates.map(remoteIdentityToken)]);
    if (signature !== remoteSourceSignature) {
      remoteSourceSignature = signature; remoteSourceRevision = (remoteSourceRevision + 1) % 2147483647;
    }
    remoteSourceQualities = qualities; remoteSourceCandidates = candidates;
    const request = readQualityDiagnostics(video, player);
    const bounded = (value, min, max, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
    return frameProtocol.cleanState({
      owner: remoteSourceOwner, revision: remoteSourceRevision, hasVideo: !!video && video.readyState > 0, fullscreen: remoteFullscreen(), hudCollapsed, hudPlacement, hudPreferences: currentHudPreferences(),
      paused: video?.paused !== false, muted: video?.muted === true,
      pipActive: !!video && ((video.ownerDocument || document).pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture'),
      width: Math.round(bounded(video?.videoWidth, 0, 16384)), height: Math.round(bounded(video?.videoHeight, 0, 8640)),
      rate: bounded(video?.playbackRate, 0, 16), requestedRate: targetEnforcedPlaybackRate,
      volume: bounded(video?.volume * 100, 0, 100), requestedVolume: currentAudioVolumePercent, audioMode: currentAudioMode,
      adapter: video ? currentActiveAdapterName : 'none', forcedAdapter: userForcedAdapterName || 'none', drm: !!video && detectDrmStatus(video).isDrm,
      qualities: qualities.map(item => ({ height: bounded(item.height, 0, 4320), bitrate: bounded(item.bitrate, 0, 1000000000) })),
      verification: request.verification, requestedHeight: request.requestedHeight || 0,
      requestedIndex: qualities.findIndex(item => item.id === qualityControlState.request?.id),
      decodedMatch: request.decodedMatch, renditionMatch: request.renditionMatch, playlistMapping: request.playlistMapping,
      subtitleLoaded: customSubtitleCues.length > 0, subtitleEnabled: subtitleOverlayEnabled,
      subtitleStatus: subtitleRenderStatus, subtitleOffset: subtitleOffsetMs, ...subtitleFrameState(video),
      subtitleDriftRate: subtitleDrift ? subtitleDrift.rate : 0, subtitleSyncPoint: subtitleSyncPoint ? bounded(subtitleSyncPoint.time, 0, 864000) : -1,
      // The file's clock now, for the top panel's "now this line" list; frame bridge only, never a report.
      subtitleClock: video && customSubtitleCues.length ? bounded(subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime), -1, 864000, -1) : -1,
      mediaTracks: readMediaTracks(video, player), loop: loopFrameState(video), sources: sourceMeter.view(video, player),
      appearance: { ...subtitleAppearance }, filters: { ...videoFilterState },
      candidates: candidates.map(item => ({ height: Math.round(bounded(item.videoHeight, 0, 8640)) })), target: candidates.indexOf(controlledVideo),
      frameLoss: frameLossState()
    });
  }
  function publishRemoteSourceState() {
    const state = buildRemoteSourceState();
    if (state) window.postMessage({ type: 'PVC_SOURCE_STATE', payload: { session: remoteSourceSession, state } }, '*');
    return state;
  }
  function startRemoteSource(session) {
    if (!frameProtocol || !frameProtocol.cleanSession(session)) {
      window.postMessage({ type: 'PVC_OPEN_IF_MEDIA' }, '*'); return;
    }
    if (retiredRemoteSessions.has(session)) return;
    if (remoteSourceSession === session) { publishRemoteSourceState(); return; }
    clearRemoteSession(pendingRemoteSourceSession !== session);
    const { video } = findVideoAndPlayer();
    if (!video || video.readyState === 0) {
      pendingRemoteSourceSession = session;
      window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*'); return;
    }
    remoteSourceSession = session; remoteSourceOwner = frameProtocol.newSession();
    remoteSourceRevision = 0; remoteSourceSignature = ''; hudPlacement = null;
    const popup = document.getElementById('pvc-controller-popup'); if (popup) popup.style.display = 'none';
    monitorVideoResolution(video);
    adoptMediaVolume(video);
    postHudSignal('PVC_HUD_OPENED');
    publishRemoteSourceState(); startQualityWatch();
    syncRemoteFullscreen();
  }
  function syncRemoteFullscreen() {
    if (!remoteSourceSession) return;
    let popup = document.getElementById('pvc-controller-popup');
    if (remoteFullscreen()) {
      popup ||= buildPvcPopup();
      const target = getActiveContainer(); if (popup.parentElement !== target) target.appendChild(popup);
      popup.classList.add('pvc-in-fullscreen'); popup.style.display = 'block';
      syncLocalMediaHud();
      hudPlacementResyncUntil = Date.now() + 1500;
      applyHudPlacement(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
    } else if (popup) { popup.style.display = 'none'; popup.classList.remove('pvc-in-fullscreen'); }
    publishRemoteSourceState();
  }
  function retryPendingRemoteSource() {
    if (pendingRemoteSourceSession) startRemoteSource(pendingRemoteSourceSession);
  }
  document.addEventListener('loadedmetadata', retryPendingRemoteSource, true);
  document.addEventListener('playing', retryPendingRemoteSource, true);
  function remoteControl(name, value) {
    if (!frameProtocol || !remotePresentation || !remotePresentationSession) return Promise.resolve({ ok: false, code: 'stale' });
    const command = frameProtocol.cleanCommand({ name, value, owner: remotePresentation.owner, revision: remotePresentation.revision });
    if (!command) { showToast('Gömülü oynatıcı bu isteği desteklemiyor.'); return Promise.resolve({ ok: false, code: 'unsupported' }); }
    const id = remoteRequestId = (remoteRequestId + 1) % 2147483647, session = remotePresentationSession;
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        remoteRequests.delete(id); showToast('Gömülü oynatıcı yanıt vermedi.'); resolve({ ok: false, code: 'timeout' });
      }, name === 'report' ? 10000 : 5000);
      remoteRequests.set(id, { owner: command.owner, session, name, resolve, timer });
      window.postMessage({ type: 'PVC_REMOTE_COMMAND', payload: { session, id, command } }, '*');
    });
  }
  function queueRemoteFilters(value) {
    if (!remotePresentation || !remotePresentationSession) return;
    rememberRemoteFilterIntent(value);
    remoteFilterQueued = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
    flushRemoteFilters();
  }
  function rememberRemoteFilterIntent(value) {
    remoteFilterIntent = { value: { ...value }, owner: remotePresentation.owner, session: remotePresentationSession };
  }
  function sameFilterValues(a, b) {
    return a && b && ['brightness', 'contrast', 'saturate', 'nightShield', 'invert'].every(key => a[key] === b[key]);
  }
  function syncRemoteFilters(state) {
    if (remoteFilterIntent && (remoteFilterIntent.owner !== state.owner || remoteFilterIntent.session !== remotePresentationSession)) remoteFilterIntent = null;
    if (remoteFilterIntent && (!sameFilterValues(state.filters, remoteFilterIntent.value)
        || remoteFilterFlight || remoteFilterQueued || filterUpdateFrame !== null)) return;
    remoteFilterIntent = null;
    videoFilterState = { ...state.filters };
  }
  function flushRemoteFilters() {
    if (remoteFilterFlight || !remoteFilterQueued) return;
    const queued = remoteFilterQueued; remoteFilterQueued = null;
    if (queued.owner !== remotePresentation?.owner || queued.session !== remotePresentationSession) return;
    remoteFilterFlight = queued;
    remoteControl('filters', queued.value).then(reply => {
      // Clearing/replacing a session must not let an old reply dispatch a new command.
      if (remoteFilterFlight !== queued) return;
      remoteFilterFlight = null;
      if (!reply.ok && !remoteFilterQueued && sameFilterValues(remoteFilterIntent?.value, queued.value)) remoteFilterIntent = null;
      flushRemoteFilters();
    });
  }
  function acceptRemoteReply(payload) {
    if (payload?.session !== remotePresentationSession) return;
    const reply = frameProtocol?.cleanReply(payload.reply), pending = reply && remoteRequests.get(reply.id);
    if (!pending || pending.owner !== reply.owner || pending.owner !== remotePresentation?.owner) return;
    clearTimeout(pending.timer); remoteRequests.delete(reply.id); pending.resolve(reply);
    if (!reply.ok) showToast(reply.code === 'stale' ? 'Kalite listesi değişti; yeniden seçin.'
      : pending.name === 'pip' ? pipFailureMessage(reply.code) : 'Gömülü oynatıcı bu isteği uygulayamadı.');
  }
  async function executeRemoteCommand(payload) {
    if (!frameProtocol || !remoteSourceSession || payload?.session !== remoteSourceSession) return;
    const command = frameProtocol.cleanCommand(payload.command), id = payload.id;
    if (!command || !Number.isInteger(id) || id < 0 || id > 2147483647) return;
    const session = remoteSourceSession, state = buildRemoteSourceState(), owner = remoteSourceOwner;
    let reply = { id, owner, ok: true, code: 'ok' };
    // Only index-based choices depend on inventory order. Every media command still pins its owner.
    if (!state || command.owner !== owner || (['quality', 'target'].includes(command.name) && command.revision !== state.revision)) reply = { ...reply, ok: false, code: 'stale' };
    else {
      try {
        const { video, player } = findVideoAndPlayer(), value = command.value;
        if ((!video || video.readyState === 0) && !['refresh', 'report', 'presentation-active', 'frame-loss-answered', 'hotkeys', 'hud-collapsed', 'hud-placement', 'hud-preferences'].includes(command.name)) throw new Error('no-media');
        switch (command.name) {
          case 'speed': if (!setSpeed(value)) throw new Error('speed'); break;
          case 'volume': setAudioVolume(value); break;
          case 'audio': setAudioMode(value); break;
          case 'hud-collapsed': setHudCollapsed(value); break;
          case 'hud-placement': hudPlacement = value; break;
          case 'hud-preferences': applyHudPreferences(value); break;
          case 'seek': if (!seekBy(value)) throw new Error('seek'); break;
          case 'quality': if (!remoteSourceQualities[value] || !requestQuality(remoteSourceQualities[value], video, player)) throw new Error('quality'); break;
          case 'target': controlledVideo = value < 0 ? null : remoteSourceCandidates[value]; if (value >= 0 && !controlledVideo) throw new Error('target'); break;
          case 'adapter': userForcedAdapterName = value === 'none' ? '' : value; getActiveAdapter(video, player); break;
          case 'filters': videoFilterState = { ...value }; scheduleVideoFilterUpdate(); break;
          case 'appearance': Object.assign(subtitleAppearance, value); updateSubtitleAppearanceControls();
            if (video.__nokSubtitleTrack?.cues) for (const cue of video.__nokSubtitleTrack.cues) { cue.snapToLines = false; cue.line = 100 - value.bottom; }
            renderCustomSubtitleCue(video); break;
          case 'subtitle-load': customSubtitleCues = value; subtitleFileName = 'External subtitles'; resetSubtitleTiming();
            subtitleOverlayEnabled = true; subtitleLoadStatus = 'loaded'; addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
            injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
          case 'subtitle-visible': subtitleOverlayEnabled = value; injectNativeTextTrackCues(video); renderCustomSubtitleCue(video); break;
          case 'subtitle-offset': if (value === 0) { resetSubtitleTiming(); applySubtitleTiming(); addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 }); } else shiftSubtitleSync(value); break;
          case 'subtitle-drift': if (value === 'mark') markSubtitleSyncPoint(); else clearSubtitleDrift(value); break;
          case 'subtitle-offset-set': setSubtitleOffset(value); break;
          case 'subtitle-align': alignSubtitleCueNow(value); break;
          case 'media-track': if (!selectMediaTrack(video, player, value)) throw new Error('media-track'); break;
          case 'loop': loopEngine.apply(value.op, value.value, video, player); break;
          case 'sources': if (!sourceMeter.apply(value.op, value.id, video, player) && value.op === 'select') throw new Error('sources'); break;
          case 'hotkeys': hotkeysEnabled = value; break;
          case 'presentation-active': remoteSourceActive = value; break;
          case 'frame-loss-answered': frameLossAnswered = value; clearFrameLossOffer(); break;
          case 'play': if (video.paused) await video.play(); else video.pause(); break;
          case 'pip': reply = { ...reply, ...await toggleLocalPictureInPicture() }; break;
          case 'report': reply.report = buildDiagnosticPayload(video ? 'USER_MANUAL_DIAGNOSTIC' : 'NO_VIDEO_FOUND'); break;
          case 'drm-info': break;
          case 'refresh': invalidateMediaDiscovery(); break;
          default: reply = { ...reply, ok: false, code: 'unsupported' };
        }
      } catch (_) { reply = { id, owner, ok: false, code: 'failed' }; }
    }
    if (remoteSourceSession !== session || remoteSourceOwner !== owner) return;
    const safe = frameProtocol.cleanReply(reply);
    if (safe) window.postMessage({ type: 'PVC_SOURCE_REPLY', payload: { session, reply: safe } }, '*');
    publishRemoteSourceState();
  }
  function acceptRemoteState(payload) {
    const session = frameProtocol?.cleanSession(payload?.session), state = frameProtocol?.cleanState(payload?.state);
    if (!session || !state || retiredRemoteSessions.has(session) || window !== window.top) return;
    const first = remotePresentationSession !== session;
    // A panel the user already has open keeps its place when a new source takes over.
    const wasOpen = document.getElementById('pvc-controller-popup')?.style.display === 'block';
    const leftFullscreen = !first && remotePresentation?.fullscreen === true && state.fullscreen === false;
    let resumePresentation = false;
    if (first) clearRemoteSession();
    if (remotePresentation && remotePresentation.owner !== state.owner) {
      for (const pending of remoteRequests.values()) { clearTimeout(pending.timer); pending.resolve({ ok: false, code: 'stale' }); }
      remoteRequests.clear();
      const popup = document.getElementById('pvc-controller-popup');
      if (popup) { resumePresentation = popup.__nokLastActivity === true; popup.__nokLastActivity = null; }
    }
    // A source engine that restarts inside the same session (e.g. the frame navigates) begins from defaults;
    // the visible top HUD's own choices go to it, or its defaults (toolbar layout, size, theme) would replace them.
    const newOwner = !first && !!remotePresentation && remotePresentation.owner !== state.owner;
    remotePresentationSession = session; remotePresentation = state;
    // The visible top HUD owns the initial preference; later snapshots carry source/fullscreen changes.
    if (first && state.hudCollapsed !== hudCollapsed) remoteControl('hud-collapsed', hudCollapsed);
    if (first && hudPlacement) remoteControl('hud-placement', hudPlacement);
    if (first || newOwner) remoteControl('hud-preferences', currentHudPreferences());
    renderRemoteHud();
    if (resumePresentation) document.getElementById('pvc-controller-popup')?.__nokActivity?.(true);
    if (leftFullscreen && state.hudPlacement) {
      hudPlacement = state.hudPlacement; hudPlacementResyncUntil = Date.now() + 1500;
      applyHudPlacement(document.getElementById('pvc-controller-popup'));
    }
    if (first) {
      const popup = document.getElementById('pvc-controller-popup'); if (!wasOpen) resetPopupToDefaultPosition(popup); clampPopupToViewport(popup); resetIdleTimer(popup);
    }
  }
  function renderRemoteHud() {
    const state = remotePresentation; if (!state) return;
    const popup = document.getElementById('pvc-controller-popup') || buildPvcPopup();
    popup.__nokActivity = active => {
      if (popup.__nokLastActivity === active) return;
      popup.__nokLastActivity = active; remoteControl('presentation-active', active);
    };
    const target = getActiveContainer();
    const blockedTarget = ['IFRAME', 'FRAME', 'VIDEO'].includes(target.tagName);
    if (!blockedTarget && popup.parentElement !== target) target.appendChild(popup);
    popup.style.display = state.fullscreen || blockedTarget ? 'none' : 'block';
    const text = (id, value) => setUiText(document.getElementById(id), value);
    const value = (id, next) => { const input = document.getElementById(id); if (input && document.activeElement !== input) input.value = String(next); };
    if (remoteRequests.size === 0) {
      currentAudioVolumePercent = state.requestedVolume; targetEnforcedPlaybackRate = state.requestedRate;
      currentAudioMode = state.audioMode; syncRemoteFilters(state); Object.assign(subtitleAppearance, state.appearance);
      applyHudPreferences(state.hudPreferences);
      syncAudioModeUi(currentAudioMode); setHudCollapsed(state.hudCollapsed);
      subtitleOverlayEnabled = state.subtitleEnabled; subtitleOffsetMs = state.subtitleOffset;
      // The top panel only shows the correction; the media frame computes and applies it.
      subtitleDrift = state.subtitleDriftRate ? { rate: state.subtitleDriftRate, anchor: 0 } : null;
      subtitleSyncPoint = state.subtitleSyncPoint >= 0 ? { time: state.subtitleSyncPoint, offset: 0 } : null;
      value('pvc-speed-slider', state.requestedRate); value('pvc-volume-slider', state.requestedVolume);
      updateVolumeSliderVisualGain(document.getElementById('pvc-volume-slider'), state.requestedVolume);
      updateFilterUiBadges(); updateSubtitleAppearanceControls();
    }
    userForcedAdapterName = state.forcedAdapter === 'none' ? '' : state.forcedAdapter;
    lastObservedResolution = state.hasVideo ? `${state.width}x${state.height} (${state.height}p)` : '—';
    text('pvc-realtime-res-badge', `Gerçek: ${lastObservedResolution}`); setUiWaiting('pvc-res-wait', false); text('pvc-mini-res-val', `${state.height || '—'}p`);
    text('pvc-hdr-speed-badge', `${state.requestedRate}x`); text('pvc-mini-speed-val', `${state.rate}x`);
    text('pvc-hdr-volume-badge', `%${state.requestedVolume}`); text('pvc-mini-vol-val', `%${state.volume} (${state.audioMode === 'mono' ? 'M' : 'S'})`);
    text('pvc-hdr-audio-badge', state.audioMode.toUpperCase()); text('pvc-active-adapter-badge', state.adapter);
    setUiTipStop(document.getElementById('pvc-active-adapter-badge'), adapterTip(state.adapter));
    updatePipButtonsState(state.pipActive);
    text('pvc-mini-adapter-val', state.adapter.replace('Adapter', ''));
    const miniDrm = document.getElementById('pvc-mini-drm-icon'); if (miniDrm) miniDrm.style.display = state.drm ? 'inline-flex' : 'none';
    text('pvc-sub-offset-badge', subtitleOffsetText(state.subtitleOffset, false));
    updateSubtitleDriftControls(); updateMediaTrackControls();
    setUiText(document.getElementById('pvc-sub-toggle-btn'), state.subtitleEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', state.subtitleEnabled ? 'eye' : 'eyeOff');
    // Easy-read on/off buttons are switch rows: the class drives the look, aria-checked tells screen readers.
    const subToggle = document.getElementById('pvc-sub-toggle-btn');
    subToggle?.classList.toggle('pvc-active', !!state.subtitleEnabled); subToggle?.setAttribute('aria-checked', String(!!state.subtitleEnabled));
    text('pvc-sub-status-text', state.subtitleLoaded ? 'Altyazı yüklü (oynatıcı çerçevesinde).' : 'Yüklü altyazı yok (Sıfır Depolama RAM Modu)');
    updateSubtitleExplanation(null);
    const drmBadge = document.getElementById('pvc-drm-status-badge'); if (drmBadge) drmBadge.style.display = state.drm ? 'block' : 'none';
    setNoVideoAlertVisible(!state.hasVideo);
    renderFrameLossNotice();
    renderRemoteQualities(); renderRemoteTargets();
    if (typeof renderRemoteLoop === 'function') renderRemoteLoop(state);
    // The frame's paused state is not shown anywhere in the classic panel, so the toolbar is told directly.
    // (The guard lets unit tests run this function on its own.)
    if (typeof scheduleToolbarSync === 'function') scheduleToolbarSync();
  }
  function renderRemoteQualities() {
    const state = remotePresentation, container = document.getElementById('pvc-dynamic-quality-container');
    if (!state || !container) return;
    const signature = JSON.stringify([state.owner, state.revision, uiLanguage, state.qualities, state.playlistMapping]);
    if (container.__nokRemoteSignature !== signature) {
      setUiMarkup(container, ''); container.__nokRemoteSignature = signature;
      state.qualities.forEach((quality, index) => {
        const button = document.createElement('button'); button.className = 'pvc-quality-chip-btn'; button.type = 'button';
        const label = quality.height > 0 ? `${quality.height}p` : quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${index + 1}`;
        setUiText(button, label); button.__nokRemoteIndex = index;
        button.__nokTipBase = quality.bitrate > 0 ? `${(quality.bitrate / 1000000).toFixed(1)} Mb/sn` : null;
        const owner = state.owner, revision = state.revision;
        button.onclick = e => { e.stopPropagation(); if (remotePresentation?.owner === owner && remotePresentation.revision === revision) remoteControl('quality', index); };
        container.appendChild(button);
      });
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, state.qualities.length ? 'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.' : 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.'); container.appendChild(note);
      if (state.playlistMapping === 'shared-playlist') {
        const warning = document.createElement('span'); warning.className = 'pvc-quality-inventory-note';
        setUiText(warning, 'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.'); container.appendChild(warning);
      }
    }
    for (const button of container.querySelectorAll('button')) {
      const selected = state.requestedIndex >= 0 && button.__nokRemoteIndex === state.requestedIndex;
      const confirmed = selected && ['confirmed', 'decoded-match'].includes(state.verification);
      button.classList.toggle('pvc-active', confirmed); button.classList.toggle('pvc-requested', selected && !confirmed); button.setAttribute('aria-pressed', String(confirmed));
      setUiTip(button, qualityChipTip(button.__nokTipBase, selected ? state.verification : null));
    }
    setUiText(document.getElementById('pvc-quality-count-badge'), `${state.qualities.length} seviye`);
    const labels = { pending: 'Bekleniyor', confirmed: 'Doğrulandı', 'decoded-match': 'Görüntü eşleşti', 'rendition-confirmed': 'Oynatıcı seçti; görüntü bekleniyor', 'timed-out': 'Doğrulanamadı', rejected: 'Reddedildi' };
    setQualityWaiting(state.verification);
    setUiText(document.getElementById('pvc-quality-status'), state.verification === 'not-verified' ? 'Kalite isteği yok.'
      : `İstenen ${state.requestedHeight ? state.requestedHeight + 'p' : '—'} · oynatılan ${state.height ? state.height + 'p' : '—'} · ${labels[state.verification]}`);
    setUiTipStop(document.getElementById('pvc-quality-status'), qualityChipTip(null, state.verification));
  }
  function renderRemoteTargets() {
    const select = document.getElementById('pvc-video-target'), state = remotePresentation;
    if (!select || !state || document.activeElement === select) return;
    const signature = JSON.stringify([state.owner, state.revision, state.candidates, uiLanguage]);
    if (select.__nokRemoteSignature !== signature) {
      setUiMarkup(select, ''); select.__nokRemoteSignature = signature;
      const automatic = document.createElement('option'); automatic.value = 'auto'; setUiText(automatic, 'Otomatik seçim'); select.appendChild(automatic);
      state.candidates.forEach((candidate, index) => {
        const option = document.createElement('option'); option.value = String(index); setUiText(option, `Video ${index + 1} · ${candidate.height ? candidate.height + 'p' : '—'}`); select.appendChild(option);
      });
    }
    select.value = state.target < 0 ? 'auto' : String(state.target);
  }
  function setHudCollapsed(value) {
    hudCollapsed = value;
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup) return;
    const changed = popup.classList.contains('pvc-collapsed') !== value;
    popup.classList.toggle('pvc-collapsed', value);
    const button = document.getElementById('pvc-collapse-btn');
    if (button) {
      if (changed || !button.firstChild) setUiMarkup(button, uiIcon(value ? 'plus' : 'minus'));
      button.setAttribute('aria-expanded', String(!value));
    }
    if (changed) clampPopupToViewport(popup);
  }
  function syncAudioModeUi(mode) {
    setUiText(document.getElementById('pvc-hdr-audio-badge'), mode.toUpperCase());
    for (const value of ['stereo', 'mono']) {
      const button = document.getElementById(`pvc-audio-${value}-btn`);
      button?.classList.toggle('pvc-audio-active', mode === value);
      button?.setAttribute('aria-pressed', String(mode === value));
    }
  }
  function syncLocalMediaHud() {
    if (remotePresentation) return;
    const speed = document.getElementById('pvc-speed-slider'); if (speed) speed.value = String(targetEnforcedPlaybackRate);
    const volume = document.getElementById('pvc-volume-slider');
    if (volume) { volume.value = String(currentAudioVolumePercent); updateVolumeSliderVisualGain(volume, currentAudioVolumePercent); }
    setUiText(document.getElementById('pvc-hdr-speed-badge'), `${targetEnforcedPlaybackRate}x`);
    setUiText(document.getElementById('pvc-hdr-volume-badge'), `%${currentAudioVolumePercent}`);
    syncAudioModeUi(currentAudioMode); setHudCollapsed(hudCollapsed);
    const toggle = document.getElementById('pvc-sub-toggle-btn');
    setUiText(toggle, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff'); toggle?.classList.toggle('pvc-active', subtitleOverlayEnabled); toggle?.setAttribute('aria-checked', String(subtitleOverlayEnabled));
    if (customSubtitleCues.length) setUiText(document.getElementById('pvc-sub-status-text'), `Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
    setUiText(document.getElementById('pvc-sub-offset-badge'), subtitleOffsetText(subtitleOffsetMs, false));
    updateSubtitleDriftControls();
    updateFilterUiBadges(); updateSubtitleAppearanceControls(); updateRealtimeResolutionBadge();
  }
  // END FRAME PRESENTATION

