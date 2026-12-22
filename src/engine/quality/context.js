  let activeForcedQualityId = '';
  let activeForcedQualityLabel = '';
  let pendingQualityLabel = '';
  let cachedDiscoveredQualities = [];
  // A quality choice belongs to a particular media/player/source, never just a label.
  const qualityControlState = { context: null, request: null, generation: 0, playlistMapping: 'unknown' };
  const qualityMediaEpochs = new WeakMap();
  const qualityObservedVideos = new WeakSet();
  const qualityChoiceBindings = new WeakMap();
  const nativeQualityHandles = new WeakMap();
  const QUALITY_PLAYER_ROOT = '.video-js, .plyr, .jwplayer, .vds-player, [data-player]';
  function getQualitySourceKey(video, player) {
    return typeof player?.url === 'string' ? player.url : video?.currentSrc || video?.src || '';
  }
  function invalidateQualityVideo(video) {
    if (video) qualityMediaEpochs.set(video, (qualityMediaEpochs.get(video) || 0) + 1);
  }
  function observeQualityVideo(video) {
    if (!video || qualityObservedVideos.has(video)) return;
    qualityObservedVideos.add(video);
    for (const event of ['emptied', 'loadstart']) video.addEventListener(event, () => invalidateQualityVideo(video));
  }
  function qualityContextMatches(video, player, context = qualityControlState.context) {
    return !!video && !!context && context.video === video && context.player === player
      && context.source === getQualitySourceKey(video, player) && context.epoch === (qualityMediaEpochs.get(video) || 0);
  }
  function resetQualityContext(video, player, adapter) {
    if (qualityContextMatches(video, player) && qualityControlState.context.adapter === adapter) return;
    clearTimeout(pendingTimeoutTimer);
    const pending = qualityControlState.request;
    const expectedSwitch = video && pending?.video === video && ['native-menu', 'vjs-resolution-switcher'].includes(pending.qualityApi)
      && performance.now() - pending.started < 12000 && ['pending', 'rendition-confirmed'].includes(pending.status);
    qualityControlState.context = video ? { video, player, adapter, source: getQualitySourceKey(video, player), epoch: qualityMediaEpochs.get(video) || 0 } : null;
    qualityControlState.request = expectedSwitch ? pending : null;
    qualityControlState.playlistMapping = 'unknown';
    qualityControlState.generation++;
    activeForcedQualityId = ''; activeForcedQualityLabel = '';
    pendingQualityLabel = '';
    cachedDiscoveredQualities = [];
  }
  function releaseDetachedQualityContext() {
    if (qualityControlState.context?.video?.isConnected !== false) return;
    resetQualityContext(null, null, GenericAdapter);
    const qualities = document.getElementById('pvc-dynamic-quality-container');
    if (qualities) { qualities.__nokQualities = null; qualities.__nokQualitySignature = ''; setUiMarkup(qualities, ''); }
  }
  function getNativeQualityMenuOptions(video, allowNamedPuhu = false) {
    const root = video?.closest?.(QUALITY_PLAYER_ROOT);
    if (!root || root.closest?.('#pvc-controller-popup')) return [];
    // A shared layout containing several videos cannot establish ownership of a menu.
    const ownedVideos = [...root.querySelectorAll('video')].filter(item => item.closest(QUALITY_PLAYER_ROOT) === root);
    if (ownedVideos.length !== 1 || ownedVideos[0] !== video) return [];
    const namedPuhu = allowNamedPuhu && /(^|\.)puhutv\.com$/.test(HOSTNAME);
    const nodes = root.querySelectorAll('button[data-plyr="quality"][value], .vjs-resolution-button .vjs-menu-item, .vjs-quality-selector .vjs-menu-item, .vjs-quality-button .vjs-menu-item.item-quality, .jw-settings-submenu-quality button[data-value]'
      + (namedPuhu ? ', .vjs-quality-selector .vjs-quality-item' : ''));
    const options = [], heights = new Set();
    for (const node of nodes) {
      if (node.closest(QUALITY_PLAYER_ROOT) !== root || node.disabled || node.getAttribute('aria-disabled') === 'true') continue;
      // Only a strict numeric resolution is exported to our UI. No arbitrary page text.
      const videoJsMenu = !(namedPuhu && node.classList?.contains('vjs-quality-item'))
        && node.classList?.contains('item-quality') && !!node.closest?.('.vjs-quality-button');
      // This plugin appends decorative HD/FullHD icons to the numeric text node.
      // Read only its own numeric caption, never a nested badge's arbitrary text.
      const label = (videoJsMenu ? [...(node.childNodes || [])].filter(child => child.nodeType === 3)
        .map(child => child.textContent).join(' ') : node.textContent || '').trim();
      const match = label.match(/^(\d{2,4})\s*p?(?:\s*(?:HD|FHD|QHD|UHD|4K|\(HD\)|\(FHD\)))?$/i);
      const named = namedPuhu && node.classList?.contains('vjs-quality-item')
        && /^(?:Düşük|Standart|Yüksek|Low|Standard|High)$/i.test(label)
        && /^(?:[1-9]\d{2,3})$/.test(node.id || '');
      const height = diagnosticNumber(Number(match ? match[1] : named ? node.id : 0), 100, 4320);
      if (!height || heights.has(height)) continue;
      heights.add(height);
      const option = { id: `menu_${height}`, label: `${height}p`, height, qualityApi: 'native-menu' };
      nativeQualityHandles.set(option, { node, root, video, source: video.currentSrc || video.src || '',
        selectionClass: named ? 'selected' : videoJsMenu ? 'vjs-checked' : null });
      options.push(option);
    }
    return options.sort((a, b) => b.height - a.height);
  }
  function applyNativeQualityMenu(item, video) {
    const handle = nativeQualityHandles.get(item);
    if (!handle || handle.video !== video || handle.node.isConnected === false || handle.video.isConnected === false
        || handle.root !== video.closest?.(QUALITY_PLAYER_ROOT) || !handle.root.contains(handle.node)
        || handle.source !== (video.currentSrc || video.src || '') || handle.node.disabled || handle.node.getAttribute('aria-disabled') === 'true') return false;
    handle.node.click();
    return true; // Invocation only. Decoded dimensions are checked separately.
  }
  function readVideoJsPlaylistMapping(video, player) {
    try {
      const vjs = findVideoJsPlayer(video, player);
      const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
      const reps = vhs?.representations?.();
      if (!Array.isArray(reps) || reps.length < 2 || reps.length > 128) return 'unknown';
      const sources = new Map(), heights = new Set();
      for (const rep of reps) {
        const uri = rep.playlist?.resolvedUri, height = diagnosticNumber(rep.height, 1, 4320);
        if (!height || typeof uri !== 'string' || !uri) return 'unknown';
        heights.add(height);
        if (!sources.has(uri)) sources.set(uri, new Set());
        sources.get(uri).add(height);
      }
      // Compare only in RAM; URLs, headers and playlist contents never leave this function.
      return heights.size < 2 ? 'unknown' : [...sources.values()].some(group => group.size > 1) ? 'shared-playlist' : 'distinct-playlists';
    } catch (_) { return 'unknown'; }
  }
  function readQualityDiagnostics(video, player) {
    const current = qualityContextMatches(video, player);
    const request = current ? qualityControlState.request : null;
    return { current, adapter: current ? qualityControlState.context.adapter : null,
      verification: request && ['pending', 'rendition-confirmed'].includes(request.status) && performance.now() - request.started >= 12000
        ? 'timed-out' : request?.status || 'not-verified',
      requestedHeight: request?.height || null,
      decodedMatch: request?.decodedMatch ?? null, renditionMatch: request?.renditionMatch ?? null,
      playlistMapping: current ? qualityControlState.playlistMapping : 'unknown',
      cachedCount: current ? cachedDiscoveredQualities.length : 0,
      menuCount: current ? cachedDiscoveredQualities.filter(item => item.qualityApi === 'native-menu').length : 0 };
  }
  // END QUALITY CONTEXT

