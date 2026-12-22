  let lastPingStatus = 'not-tested';
  // Manuel ölçüm: yalnızca HEAD, kimlik bilgisi/referrer yok, GET fallback yok. Yalnız kullanıcı isteğiyle çağrılır.
  async function requestMediaHead(url, onAbort) {
    const controller = new AbortController();
    onAbort?.(() => controller.abort());
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const startTime = performance.now();
      const response = await fetch(url, {
        method: 'HEAD', cache: 'no-store', mode: 'cors', credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error', signal: controller.signal
      });
      return response.ok ? { ms: performance.now() - startTime } : { error: 'http-rejected' };
    } catch (err) {
      return { error: controller.signal.aborted ? 'timeout' : 'blocked' };
    } finally { clearTimeout(timeout); }
  }

  // What the report says about response times: the last Measure, else whether the browser let us read the playing source.
  function mediaTimingStatus(video, player) {
    if (lastPingStatus !== 'not-tested') return lastPingStatus;
    if (!video) return 'no-video';
    const view = sourceMeter.view(video, player);
    return [...view.player, ...view.tried].some(item => item.on && item.ms >= 0) ? 'resource-timing' : 'timing-unavailable';
  }

  // Rapor sınırı: yalnızca sabit seçenekler, boolean'lar ve sınırlı sayılar.
  // Kaynak URL'leri, alan adları, konsol metinleri ve izleme konumu dışarı çıkmaz.
  function diagnosticChoice(value, choices, fallback = 'unknown') {
    return choices.includes(value) ? value : fallback;
  }

  function diagnosticCount(count) {
    return count === 0 ? '0' : count === 1 ? '1' : count <= 4 ? '2-4' : '5+';
  }

  const DIAGNOSTIC_PLATFORMS = Object.freeze({
      kick: ['kick.com'], trt: ['trt1.com.tr', 'trtizle.com', 'trt.com.tr'],
      now: ['nowtv.com.tr'], puhu: ['puhutv.com'], youtube: ['youtube.com'],
      twitch: ['twitch.tv'], reddit: ['reddit.com'], x: ['x.com'],
      netflix: ['netflix.com'], disney: ['disneyplus.com'], prime: ['primevideo.com'],
      tabii: ['tabii.com'], gain: ['gain.tv'], exxen: ['exxen.com']
  });
  let diagnosticPagePlatform = 'other';
  function diagnosticPlatform(hostname) {
    for (const [platform, domains] of Object.entries(DIAGNOSTIC_PLATFORMS)) {
      if (domains.some(domain => hostname === domain || hostname.endsWith('.' + domain))) return platform;
    }
    return 'other';
  }

  function diagnosticResolution(video) {
    const height = video?.videoHeight || 0;
    return height <= 0 ? 'unknown' : height < 720 ? 'sd' : height < 1080 ? 'hd'
      : height < 1440 ? 'fhd' : height < 2160 ? 'qhd' : 'uhd';
  }

  function diagnosticSourceKind(video) {
    if (!video) return 'none';
    if (video.srcObject) return 'media-object';
    const src = video.currentSrc || video.src || '';
    return !src ? 'none' : src.startsWith('blob:') ? 'blob'
      : /^https?:/i.test(src) ? 'http' : 'other';
  }

  function collectFrameDiagnostics() {
    const frames = [...document.querySelectorAll('iframe, frame')];
    let inaccessible = 0;
    for (const frame of frames) {
      try { if (!frame.contentDocument) inaccessible++; }
      catch (_) { inaccessible++; }
    }
    return {
      context: window === window.top ? 'top' : 'iframe',
      localFrameCount: diagnosticCount(frames.length),
      inaccessibleFrameCount: diagnosticCount(inaccessible)
    };
  }

  // Why no audio or subtitle choice is offered: where FilmDeck looks for tracks and how many each list holds,
  // plus which known player libraries the frame exposes. Counts and fixed names only; never a label, key or address.
  const DIAGNOSTIC_PLAYER_LIBRARIES = Object.freeze({
    hlsjs: 'Hls', shaka: 'shaka', videojs: 'videojs', dashjs: 'dashjs', jwplayer: 'jwplayer', plyr: 'Plyr',
    clappr: 'Clappr', playerjs: 'Playerjs', artplayer: 'Artplayer', dplayer: 'DPlayer', fluidplayer: 'fluidPlayer',
    flowplayer: 'flowplayer', mediaelement: 'MediaElementPlayer'
  });
  function diagnosticPlayerLibraries() {
    return Object.entries(DIAGNOSTIC_PLAYER_LIBRARIES).filter(([, name]) => {
      try { const value = window[name]; return typeof value === 'function' || (!!value && typeof value === 'object'); } catch (_) { return false; }
    }).map(([id]) => id);
  }
  function diagnosticMediaTracks(video, player) {
    const result = { source: 'none', audioCount: '0', textCount: '0', trackElementCount: '0',
      nativeAudioApi: typeof HTMLMediaElement === 'function' && 'audioTracks' in HTMLMediaElement.prototype };
    if (!video) return result;
    try {
      const found = mediaTrackSources(video, player);
      let audio = 0, text = 0;
      if (found.source === 'jw') { audio = found.audio.length; text = found.text.length; }
      else if (found.source === 'hls') { audio = found.hls.audioTracks?.length || 0; text = found.hls.subtitleTracks?.length || 0; }
      else if (found.source === 'shaka') { audio = found.shaka.getAudioLanguagesAndRoles?.()?.length || 0; text = found.shaka.getTextTracks?.()?.length || 0; }
      else { audio = found.audio.length; text = found.text.length; }
      result.source = diagnosticChoice(found.source, ['jw', 'hls', 'shaka', 'vjs', 'native'], 'none');
      result.audioCount = diagnosticCount(audio); result.textCount = diagnosticCount(text);
      result.trackElementCount = diagnosticCount(video.querySelectorAll?.('track').length || 0);
    } catch (_) {}
    return result;
  }
  function buildDiagnosticPayload(errorCode) {
    const { playerType, video, player } = findVideoAndPlayer();
    const hls = findLibraryPlayer(video, 'hls', player);
    const recordedQuality = readQualityDiagnostics(video, player);
    const adapter = recordedQuality.adapter;
    const requestedAdapter = ALL_ADAPTERS.find(item => item.name === userForcedAdapterName);
    const browserFamily = /firefox/i.test(navigator.userAgent) ? 'firefox'
      : /chrom(e|ium)|edg\//i.test(navigator.userAgent) ? 'chromium'
      : /safari/i.test(navigator.userAgent) ? 'safari' : 'other';
    // Uygulanmamış adaptörler kalite kontrolü sunmaz; istekler başarı kanıtı değildir.
    const qualityControl = !video || !adapter || adapter.name === 'DashJsAdapter' || (adapter.name === 'GenericAdapter' && recordedQuality.menuCount === 0)
      ? 'not-implemented' : 'requires-runtime-verification';
    return {
      reportSchemaVersion: 3,
      extensionVersion: EXTENSION_VERSION,
      errorCode: diagnosticChoice(errorCode, ['NO_VIDEO_FOUND', 'USER_MANUAL_DIAGNOSTIC'], 'USER_MANUAL_DIAGNOSTIC'),
      platform: 'other',
      platformScope: 'unlisted',
      browserFamily,
      playerType: diagnosticChoice(playerType, ['none', 'shadow-html5', 'native-html5', 'youtube-player',
        'amazon-ivs', 'videojs-attached', 'vjsPlayer', 'videojs-parent', 'videojs-global', 'hlsjs', 'shaka-player']),
      activeAdapter: adapter ? adapter.name : video ? 'unknown' : 'none',
      adapterTier: adapter ? adapter.tier : null,
      forcedAdapter: requestedAdapter ? requestedAdapter.name : 'none',
      forcedAdapterStatus: !requestedAdapter ? 'not-forced' : !video ? 'no-video'
        : requestedAdapter.name === adapter?.name ? 'selected' : 'unavailable',
      adapterSelectionStatus: video ? adapter ? diagnosticChoice(adapterHealthStatus, ['healthy', 'failed']) : 'not-evaluated' : 'no-video',
      frame: collectFrameDiagnostics(),
      videoCandidateCount: diagnosticCount(deepFindMediaElements().length),
      videoState: video ? {
        readyState: diagnosticNumber(video.readyState, 0, 4),
        networkState: diagnosticNumber(video.networkState, 0, 3),
        hasDecodedDimensions: video.videoWidth > 0 && video.videoHeight > 0,
        resolutionClass: diagnosticResolution(video),
        mediaMode: video.duration === Infinity ? 'live' : Number.isFinite(video.duration) && video.duration > 0 ? 'vod' : 'unknown',
        sourceKind: diagnosticSourceKind(video),
        paused: video.paused === true,
        muted: video.muted === true,
        requestedPlaybackRate: diagnosticNumber(targetEnforcedPlaybackRate, 0.25, 3, 0.01),
        playbackRateLock: trtRateGuards.get(video)?.active
          ? diagnosticChoice(trtRateGuards.get(video).mode, ['element', 'event']) : 'off',
        observedPlaybackRate: diagnosticNumber(video.playbackRate, 0.0625, 16, 0.01),
        requestedVolumePercent: diagnosticNumber(currentAudioVolumePercent, 0, 300),
        observedNativeVolumePercent: diagnosticNumber(typeof video.volume === 'number' ? video.volume * 100 : NaN, 0, 100),
        observedGain: audioSourceElementMap.has(video) && audioGainNodeInstance ? diagnosticNumber(audioGainNodeInstance.gain.value, 0, 3, 0.01) : null,
        audioContextState: audioContextInstance ? diagnosticChoice(audioContextInstance.state, ['running', 'suspended', 'closed', 'interrupted']) : 'not-created',
        audioSourceCreated: audioSourceElementMap.has(video),
        audioMode: diagnosticChoice(currentAudioMode, ['stereo', 'mono']),
        drmDetected: detectDrmStatus(video).isDrm === true,
        isShadowDom: isMediaInShadowDom === true,
        subtitleLoaded: customSubtitleCues.length > 0,
        subtitleLoadStatus: diagnosticChoice(subtitleLoadStatus, ['not-loaded', 'loaded', 'empty', 'read-error']),
        subtitleRenderStatus: diagnosticChoice(subtitleRenderStatus,
          ['not-loaded', 'disabled', 'no-video', 'no-active-cue', 'overlay-requested', 'native-requested', 'video-offscreen']),
        // The user's shift (at the second sync point when drift is corrected) and the drift per minute.
        // Neither reveals a line, the file or where the video is; the report never reads the playback position.
        subtitleOffsetMs: customSubtitleCues.length > 0 ? diagnosticNumber(subtitleOffsetMs, -21600000, 21600000, 10) : null,
        subtitleDriftMsPerMinute: customSubtitleCues.length > 0 ? diagnosticNumber(subtitleDrift ? subtitleDrift.rate * 60 : 0, -3000, 3000, 1) : null
      } : null,
      quality: {
        control: qualityControl,
        requestedHeight: qualityControl === 'not-implemented' ? null : diagnosticNumber(recordedQuality.requestedHeight, 1, 4320),
        cachedOptionCount: diagnosticCount(recordedQuality.cachedCount),
        // getQualities() ve applyQuality() burada çağrılmaz; rapor salt okunurdur.
        verification: diagnosticChoice(recordedQuality.verification,
          ['not-verified', 'pending', 'confirmed', 'decoded-match', 'rendition-confirmed', 'timed-out', 'rejected'], 'not-verified'),
        decodedMatch: recordedQuality.decodedMatch,
        renditionMatch: recordedQuality.renditionMatch,
        playlistMapping: recordedQuality.playlistMapping,
        inventoryScope: recordedQuality.menuCount > 0 ? 'player-and-source-menu' : hls ? 'bound-hls-player' : 'adapter',
        inventoryCompleteness: 'not-verified',
        adaptiveMode: hls ? hls.manualLevel === -1 ? 'auto' : Number.isInteger(hls.manualLevel) && hls.manualLevel >= 0 ? 'manual' : 'unknown' : 'unknown',
        playerLevelCount: hls ? diagnosticCount(hls.levels.length) : null,
        knownResolutionCount: hls ? diagnosticCount(hls.levels.filter(level => level.height > 0 || /^\d+x\d+$/i.test(level.attrs?.RESOLUTION || '')).length) : null,
        manifestObserved: hls ? observedHlsPlayers.get(hls)?.manifestObserved === true : false,
        declaredLevelCount: hls && Number.isInteger(observedHlsPlayers.get(hls)?.declaredLevelCount)
          ? diagnosticCount(observedHlsPlayers.get(hls).declaredLevelCount) : null
      },
      cdnMeasurementStatus: diagnosticChoice(mediaTimingStatus(video, player),
        ['not-tested', 'no-video', 'no-source', 'timing-unavailable', 'resource-timing', 'head', 'http-rejected', 'timeout', 'blocked']),
      trackInventory: diagnosticMediaTracks(video, player),
      playerLibraries: diagnosticPlayerLibraries(),
      recentEvents: collectDiagnosticEvents(),
      problem: !video || errorCode === 'NO_VIDEO_FOUND' ? 'detection' : 'unspecified'
    };
  }

  function reportAnonymousError(errorCode) {
    if (remotePresentation) { remoteControl('report').then(reply => { if (reply.ok && reply.report) showErrorModal(reply.report); }); return; }
    showErrorModal(buildDiagnosticPayload(errorCode));
  }

