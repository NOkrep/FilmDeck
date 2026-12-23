  // Amazon IVS Player Global Kanca
  let globalCapturedIvsPlayer = null;
  function rememberIvsPlayer(player) { globalCapturedIvsPlayer = player; return player; }
  // Yalnızca seçili video ile ilişkilendirilmiş gerçek instance'lar kullanılır.
  const mediaLibraryBindings = new WeakMap();
  const hookedLibraryMethods = new WeakSet();
  const observedHlsPlayers = new WeakMap();

  function observeHlsPlayer(hls, video) {
    if (observedHlsPlayers.has(hls)) { observedHlsPlayers.get(hls).video = video; return; }
    if (typeof hls.on !== 'function') return;
    const state = { video, manifestObserved: false, declaredLevelCount: null };
    observedHlsPlayers.set(hls, state);
    let pendingRefresh = false;
    const refresh = () => {
      if (pendingRefresh || state.video.isConnected === false) return;
      pendingRefresh = true;
      setTimeout(() => {
        pendingRefresh = false;
        if (state.video.isConnected !== false) announceEvent('hlsLevelsChanged', state.video);
      }, 100);
    };
    hls.on('hlsManifestLoading', () => {
      announceEvent('hlsSourceLoading', state.video);
      state.manifestObserved = false;
      state.declaredLevelCount = null;
      refresh();
    });
    hls.on('hlsManifestLoaded', (_event, data) => {
      state.manifestObserved = true;
      state.declaredLevelCount = Array.isArray(data?.levels) ? data.levels.length : null;
      refresh();
    });
    for (const event of ['hlsManifestParsed', 'hlsLevelsUpdated', 'hlsLevelSwitched']) hls.on(event, refresh);
  }

  function rememberMediaLibrary(video, kind, player) {
    if (video?.tagName !== 'VIDEO') return;
    const bindings = mediaLibraryBindings.get(video) || {};
    bindings[kind] = player;
    mediaLibraryBindings.set(video, bindings);
    video[kind === 'hls' ? '__nokHlsPlayer' : '__nokShakaPlayer'] = player;
    if (kind === 'hls') observeHlsPlayer(player, video);
  }

  function hookMediaLibraries() {
    const wrap = (prototype, method, kind) => {
      const original = prototype?.[method];
      if (typeof original !== 'function' || hookedLibraryMethods.has(original)) return;
      const wrapped = function (...args) {
        const result = original.apply(this, args);
        try {
          const media = kind === 'hls' ? (args[0]?.media || args[0])
            : method === 'attach' ? args[0] : this.getMediaElement?.();
          rememberMediaLibrary(media, kind, this);
        } catch (_) {}
        return result;
      };
      try { prototype[method] = wrapped; hookedLibraryMethods.add(wrapped); } catch (_) {}
    };
    wrap(window.Hls?.prototype, 'attachMedia', 'hls');
    wrap(window.shaka?.Player?.prototype, 'attach', 'shaka');
    wrap(window.shaka?.Player?.prototype, 'load', 'shaka');
  }

  function findLibraryPlayer(video, kind, hint) {
    if (!video) return null;
    const bound = mediaLibraryBindings.get(video)?.[kind];
    const candidates = [bound, hint, kind === 'hls' ? video.hls : video._shakaPlayer,
      kind === 'hls' ? video.__nokHlsPlayer : video.__nokShakaPlayer];
    // Shaka UI kendisine ait oynatıcıyı dışa açar; başka videonun instance'ı alınmaz.
    for (let node = video, depth = 0; node && depth < 6; node = node.parentElement, depth++) {
      candidates.push(kind === 'hls' ? node.hls : node._shakaPlayer);
      if (kind === 'shaka') {
        try {
          const controls = node.ui?.getControls?.();
          candidates.push(controls?.getLocalPlayer?.() || controls?.getPlayer?.());
        } catch (_) {}
      }
    }
    const view = video.ownerDocument?.defaultView || window;
    if (kind === 'hls' && Array.isArray(view.Hls?.instances)) candidates.push(...view.Hls.instances);
    for (const candidate of candidates) {
      try {
        if (kind === 'hls' && candidate?.media === video && Array.isArray(candidate.levels)) {
          observeHlsPlayer(candidate, video);
          return candidate;
        }
        if (kind === 'shaka' && typeof candidate?.getVariantTracks === 'function'
            && candidate.getMediaElement?.() === video) return candidate;
      } catch (_) {}
    }
    return null;
  }

  function findVideoJsPlayer(video, hint) {
    if (!video) return null;
    const candidates = [hint, video.player, video.vjsPlayer, video.parentElement?.player];
    const view = video.ownerDocument?.defaultView || window;
    try { candidates.push(...(view.videojs?.getAllPlayers?.() || [])); } catch (_) {}
    for (const candidate of candidates) {
      if (!candidate || typeof candidate !== 'object' || typeof candidate.currentTime !== 'function'
          || typeof candidate.playbackRate !== 'function') continue;
      try {
        const element = candidate.el?.();
        if (element?.contains(video) || candidate.tech_?.el_ === video
            || candidate === video.player || candidate === video.vjsPlayer
            || candidate === video.parentElement?.player) return candidate;
      } catch (_) {}
    }
    return null;
  }

  // JW Player keeps its audio and caption lists to itself: no exposed Hls.js, no <track>, no audioTracks (v0.8.7.1).
  // Its container is the ".jwplayer" element whose id names the instance; the instance must contain this very video.
  function findJwPlayer(video) {
    if (!video) return null;
    const view = video.ownerDocument?.defaultView || window;
    let jw = null;
    try { jw = view.jwplayer; } catch (_) { return null; }
    if (typeof jw !== 'function') return null;
    const container = video.closest?.('.jwplayer');
    const candidates = [];
    try { if (container?.id) candidates.push(jw(container.id)); } catch (_) {}
    try { candidates.push(jw()); } catch (_) {}
    for (const candidate of candidates) {
      try {
        if (candidate && typeof candidate.getAudioTracks === 'function' && typeof candidate.getCaptionsList === 'function'
            && candidate.getContainer?.()?.contains?.(video)) return candidate;
      } catch (_) {}
    }
    return null;
  }

  function findYouTubePlayer(video, hint) {
    if (!video || video.readyState === 0) return null;
    const doc = video.ownerDocument || document;
    for (const player of [hint, doc.getElementById?.('movie_player'), doc.querySelector?.('.html5-video-player')]) {
      try {
        if (typeof player?.getPlayerState !== 'function' || typeof player.getAvailableQualityLevels !== 'function') continue;
        if ((player.getVideoElement?.() || player.querySelector?.('video')) === video) return player;
      } catch (_) {}
    }
    return null;
  }

  // SCRIPT load yakalama, SDK yüklenmesi ile ilk attach arasındaki aralığı kapsar.
  document.addEventListener('load', event => {
    if (event.target?.tagName === 'SCRIPT') hookMediaLibraries();
  }, true);
  hookMediaLibraries();

  function isIvsBoundToVideo(player, video) {
    if (!player || !video) return false;
    try {
      if (typeof player.getHTMLVideoElement === 'function') return player.getHTMLVideoElement() === video;
      return video.__ivsPlayer === player || video._ivsPlayer === player;
    } catch (_) { return false; }
  }
  function ivsQualityKey(quality) {
    if (!quality || typeof quality.name !== 'string' || quality.name.length > 128
        || !Number.isFinite(quality.height) || quality.height < 0 || quality.height > 4320
        || !Number.isFinite(quality.bitrate) || quality.bitrate < 0 || quality.bitrate > 1000000000) return null;
    return JSON.stringify([quality.name, quality.height, quality.bitrate]);
  }
  function hookIvsInstance(player) {
    if (!player || typeof player !== 'object') return player;
    globalCapturedIvsPlayer = player;
    if (typeof player.attachHTMLVideoElement === 'function' && !player.__nokHookedAttach) {
      player.__nokHookedAttach = true;
      const origAttach = player.attachHTMLVideoElement;
      player.attachHTMLVideoElement = function (videoEl, ...args) {
        if (videoEl) videoEl.__ivsPlayer = this;
        globalCapturedIvsPlayer = this;
        addDiagnosticLog('INFO', 'IVS_ATTACHED');
        return origAttach.apply(this, [videoEl, ...args]);
      };
    }
    return player;
  }

  try {
    const hookIvsSdk = () => {
      hookMediaLibraries();
      if (window.IVSPlayer && typeof window.IVSPlayer.create === 'function' && !window.IVSPlayer.__nokHooked) {
        window.IVSPlayer.__nokHooked = true;
        const origCreate = window.IVSPlayer.create;
        window.IVSPlayer.create = function (...args) {
          const p = origCreate.apply(this, args);
          addDiagnosticLog('INFO', 'IVS_CREATED');
          return hookIvsInstance(p);
        };
        if (window.IVSPlayer.prototype && typeof window.IVSPlayer.prototype.attachHTMLVideoElement === 'function' && !window.IVSPlayer.prototype.__nokHooked) {
          window.IVSPlayer.prototype.__nokHooked = true;
          const origProtoAttach = window.IVSPlayer.prototype.attachHTMLVideoElement;
          window.IVSPlayer.prototype.attachHTMLVideoElement = function (videoEl, ...args) {
            if (videoEl) videoEl.__ivsPlayer = this;
            globalCapturedIvsPlayer = this;
            addDiagnosticLog('INFO', 'IVS_ATTACHED');
            return origProtoAttach.apply(this, [videoEl, ...args]);
          };
        }
      }
      if (window.AmazonIVS && typeof window.AmazonIVS.createMediaPlayer === 'function' && !window.AmazonIVS.__nokHooked) {
        window.AmazonIVS.__nokHooked = true;
        const origCreate2 = window.AmazonIVS.createMediaPlayer;
        window.AmazonIVS.createMediaPlayer = function (...args) {
          const p = origCreate2.apply(this, args);
          addDiagnosticLog('INFO', 'IVS_CREATED');
          return hookIvsInstance(p);
        };
      }
    };
    hookIvsSdk();
    setInterval(hookIvsSdk, 1500);

    let _rawIVS = window.IVSPlayer;
    try {
      Object.defineProperty(window, 'IVSPlayer', {
        configurable: true,
        enumerable: true,
        get() { return _rawIVS; },
        set(val) {
          _rawIVS = val;
          hookIvsSdk();
        }
      });
    } catch (e) {}
  } catch (e) {}

