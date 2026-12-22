  // =========================================================================
  // ⌨️ İZOLE KLAVYE KISAYOLLARI MOTORU (STATELESS KEYBINDINGS - MADDE 1)
  // =========================================================================
  function isEditableTarget(el) {
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    if (el.getAttribute && (el.getAttribute('contenteditable') === 'true' || el.getAttribute('role') === 'textbox')) return true;
    return false;
  }

  function requestQuality(chosen, video, player) {
    const binding = qualityChoiceBindings.get(chosen);
    if (!binding || binding.video !== video || binding.player !== player || binding.generation !== qualityControlState.generation
        || binding.source !== getQualitySourceKey(video, player) || binding.epoch !== (qualityMediaEpochs.get(video) || 0)) {
      showToast('Kalite listesi değişti; yeniden seçin.');
      return false;
    }
    const adapter = getActiveAdapter(video, player);
    const liveChoice = discoverStreamQualities({ video, player }).find(item => item.id === chosen.id);
    if (!liveChoice || (chosen.raw && liveChoice.raw !== chosen.raw && chosen.qualityApi !== 'ivs')) {
      showToast('Kalite listesi değişti; yeniden seçin.');
      return false;
    }
    chosen = liveChoice;
    clearTimeout(pendingTimeoutTimer); pendingQualityLabel = ''; pendingQualityHeight = 0;
    addDiagnosticLog('INFO', 'QUALITY_REQUESTED', { height: chosen.height });
    qualityControlState.request = { video, id: chosen.id, height: chosen.height || 0, choice: chosen,
      qualityApi: chosen.qualityApi || '', status: 'pending', started: performance.now(), decodedMatch: false, renditionMatch: null };
    let accepted = false;
    try { accepted = (chosen.qualityApi === 'native-menu' ? applyNativeQualityMenu(chosen, video)
      : adapter.applyQuality(chosen, video, player)) === true; } catch (_) {}
    if (!accepted) {
      qualityControlState.request.status = 'rejected';
      activeForcedQualityId = ''; activeForcedQualityLabel = '';
      addDiagnosticLog('WARN', 'QUALITY_REJECTED');
      showToast('Bu oynatıcıda kalite seçimi uygulanamadı.');
      updateQualityStatusText(video);
      return false;
    }
    activeForcedQualityId = chosen.id;
    activeForcedQualityLabel = chosen.label;
    pendingQualityLabel = chosen.label;
    pendingQualityHeight = chosen.height || 0;
    clearTimeout(pendingTimeoutTimer);
    const request = qualityControlState.request;
    pendingTimeoutTimer = setTimeout(() => {
      if (qualityControlState.request !== request) return;
      updateQualityVerification(video, findVideoAndPlayer().player, true);
    }, 12000);
    updateQualityVerification(video, player);
    return true;
  }

  function updateQualityVerification(video, player, expired = false) {
    if (!qualityContextMatches(video, player)) return;
    const request = qualityControlState.request;
    if (!request || request.status === 'rejected') { updateQualityStatusText(video); return; }
    const chosen = request.choice;
    let rendition = null;
    try {
      if (chosen.qualityApi === 'native-menu') {
        const handle = nativeQualityHandles.get(chosen), node = handle?.node;
        rendition = node ? node.getAttribute('aria-checked') === 'true' || node.getAttribute('aria-selected') === 'true'
          || !!(handle.selectionClass && node.classList.contains(handle.selectionClass)) : null;
      } else if (chosen.id.startsWith('hls_')) {
        const hls = findLibraryPlayer(video, 'hls', player);
        if (hls) rendition = hls.currentLevel === chosen.index && (!chosen.raw || hls.levels[chosen.index] === chosen.raw);
      } else if (chosen.qualityApi === 'ivs') {
        const ivs = KickAdapter.findIvsPlayer(video);
        if (ivs?.getQuality) rendition = ivsQualityKey(ivs.getQuality()) === ivsQualityKey(chosen.raw);
      } else if (chosen.id.startsWith('shaka_')) {
        const shaka = findLibraryPlayer(video, 'shaka', player);
        if (shaka) rendition = shaka.getVariantTracks().some(track => track.id === chosen.trackId && track.active
          && (!(chosen.height > 0) || track.height === chosen.height));
      } else if (chosen.id.startsWith('vjs_')) {
        const vjs = findVideoJsPlayer(video, player);
        if (chosen.qualityApi === 'vjs-resolution-switcher') {
          rendition = vjs?.currentResolution?.()?.label === chosen.sourceLabel;
        } else if (chosen.qualityApi !== 'vhs-representations') {
          const levels = vjs?.qualityLevels?.();
          if (Number.isInteger(levels?.selectedIndex) && levels.selectedIndex >= 0) rendition = levels.selectedIndex === chosen.index
            && (!chosen.raw || levels[chosen.index] === chosen.raw);
        } else {
          const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
          const selected = vhs?.playlists?.media?.();
          if (selected?.id != null && chosen.representationId != null) rendition = selected.id === chosen.representationId;
        }
      }
    } catch (_) {}
    request.renditionMatch = rendition;
    if (rendition === true && chosen.id.startsWith('vjs_') && !request.bufferRefreshAttempted
        && video.videoHeight !== request.height && performance.now() - request.started >= 250) {
      request.bufferRefreshAttempted = refreshVideoJsBufferedQuality(video, findVideoJsPlayer(video, player), chosen);
    }
    request.decodedMatch = request.height > 0 && video.readyState >= 2 && video.videoHeight === request.height;
    request.status = request.decodedMatch ? rendition === true ? 'confirmed' : 'decoded-match'
      : expired || performance.now() - request.started >= 12000 ? 'timed-out'
      : rendition === true ? 'rendition-confirmed' : 'pending';
    if (request.status === 'confirmed' || request.status === 'decoded-match' || request.status === 'timed-out') {
      pendingQualityLabel = ''; pendingQualityHeight = 0; clearTimeout(pendingTimeoutTimer);
    }
    updateQualityStatusText(video);
  }
  function setQualityWaiting(status) {
    const waiting = status === 'pending' || status === 'rendition-confirmed';
    setUiWaiting('pvc-quality-wait', waiting); setUiWaiting('pvc-tb-quality-wait', waiting);
  }
  function updateQualityStatusText(video) {
    const status = document.getElementById('pvc-quality-status');
    if (!status) return;
    const request = qualityControlState.request;
    setQualityWaiting(request?.status);
    const labels = { pending: 'Bekleniyor', confirmed: 'Doğrulandı', 'decoded-match': 'Görüntü eşleşti',
      'rendition-confirmed': 'Oynatıcı seçti; görüntü bekleniyor', 'timed-out': 'Doğrulanamadı', rejected: 'Reddedildi' };
    setUiTipStop(status, request ? qualityChipTip(null, request.status) : null);
    if (!request) { setUiText(status, 'Kalite isteği yok.'); return; }
    const observed = video?.videoHeight > 0 ? `${video.videoHeight}p` : '—';
    setUiText(status, `İstenen ${request.height ? request.height + 'p' : '—'} · oynatılan ${observed} · ${labels[request.status]}`);
  }

  function cycleNextQuality() {
    if (remotePresentation) {
      const index = remotePresentation.requestedIndex;
      if (remotePresentation.qualities.length) remoteControl('quality', (index + 1) % remotePresentation.qualities.length);
      return;
    }
    const qualities = discoverStreamQualities();
    if (!qualities || qualities.length === 0) return;

    let currentIdx = qualities.findIndex(q => q.id === activeForcedQualityId || q.label === activeForcedQualityLabel);
    const nextIdx = (currentIdx + 1) % qualities.length;
    const chosen = qualities[nextIdx];

    const { video, player } = findVideoAndPlayer();
    requestQuality(chosen, video, player);
    renderDynamicQualityButtons();
  }

  window.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement || (document.activeElement && document.activeElement.shadowRoot && document.activeElement.shadowRoot.activeElement);
    if (isEditableTarget(e.target) || isEditableTarget(activeEl)) return;
    // This capture listener runs before an open FilmDeck dialog can keep its keys to itself.
    if (e.target?.closest?.(UI_DIALOG_SELECTOR) || activeEl?.closest?.(UI_DIALOG_SELECTOR)) return;

    // Ctrl + Shift + S -> HUD Gizle / Göster (Kısayollar kapalı olsa dahi çalışır)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyS') {
      e.preventDefault();
      e.stopPropagation();
      togglePvcPopup();
      return;
    }

    if (!hotkeysEnabled) return;

    const { video } = remotePresentation ? { video: { playbackRate: remotePresentation.rate } } : findVideoAndPlayer();
    if (!video) return;

    // Shift + ArrowUp / ArrowDown -> %10 Ses Kontrolü (%0 - %300)
    if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === 'ArrowUp' ? 10 : -10;
      setAudioVolume(currentAudioVolumePercent + delta);
      return;
    }

    // Alt + Q -> Kalite Değiştir
    if (e.altKey && !e.ctrlKey && e.code === 'KeyQ') {
      e.preventDefault();
      e.stopPropagation();
      cycleNextQuality();
      return;
    }

    // Alt + P -> Resim İçinde Resim (PiP)
    if (e.altKey && !e.ctrlKey && e.code === 'KeyP') {
      e.preventDefault();
      e.stopPropagation();
      togglePictureInPicture();
      return;
    }

    if (e.ctrlKey || e.altKey || e.metaKey) return;

    // [ veya ] -> Oynatma Hızı -0.25x / +0.25x
    if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === ']' ? 0.25 : -0.25;
      setSpeed((video.playbackRate || targetEnforcedPlaybackRate || 1.0) + delta);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      e.stopPropagation();
      setSpeed(1.0);
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      e.stopPropagation();
      setAudioMode(currentAudioMode === 'stereo' ? 'mono' : 'stereo');
    }
  }, { capture: true });

  function renderDynamicQualityButtons() {
    if (remotePresentation) { updatePuhuSourceRetryButton(null); renderRemoteQualities(); return; }
    const container = document.getElementById('pvc-dynamic-quality-container');
    if (!container) return;

    const selection = findVideoAndPlayer();
    updatePuhuSourceRetryButton(selection);
    const qualities = discoverStreamQualities(selection);
    updateQualityVerification(selection.video, selection.player);
    const countBadge = document.getElementById('pvc-quality-count-badge');
    if (countBadge) {
      setUiText(countBadge, `${qualities.length} seviye`);
    }

    const request = qualityControlState.request;
    const signature = JSON.stringify([qualityControlState.generation, uiLanguage,
      qualities.map(item => [item.id, item.label, item.height, item.sourceLabel, item.representationId]), qualityControlState.playlistMapping]);
    const sameRaw = container.__nokQualities?.every((item, i) => item.raw === qualities[i]?.raw);
    if (container.__nokQualitySignature === signature && sameRaw) { updateQualityButtonStates(container); return; }
    const focusedId = container.contains(document.activeElement) ? document.activeElement.__nokQualityId : null;
    container.__nokQualitySignature = signature; container.__nokQualities = qualities;
    setUiMarkup(container, '');
    if (qualities.some(q => q.qualityApi === 'native-menu')) {
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, 'Kaynak menüsü ve oynatıcı seviyeleri birlikte listelenir; tüm kaynakların bulunduğu doğrulanmadı.');
      container.appendChild(note);
    }
    if (currentActiveAdapterName === 'HlsJsAdapter' || qualities.some(q => q.id.startsWith('hls_'))) {
      const note = document.createElement('span');
      note.className = 'pvc-quality-inventory-note';
      setUiText(note, qualities.length === 1
        ? 'Oynatıcı 1 seviye bildiriyor; kaynakta başka kalite olup olmadığı doğrulanmadı.'
        : 'Oynatıcının bildirdiği seviyeler. “Oynatılan” etiketi anlık görüntü ölçümüdür.');
      container.appendChild(note);
    }
    if (qualityControlState.playlistMapping === 'shared-playlist') {
      const note = document.createElement('span'); note.className = 'pvc-quality-inventory-note';
      setUiText(note, 'Farklı kalite etiketleri aynı oynatma listesine bağlı. Gerçek görüntü kalitesi etiketlerden farklı olabilir.'); container.appendChild(note);
    }
    if (qualities.length === 0) {
      const message = document.createElement('span'); message.className = 'pvc-quality-inventory-note';
      setUiText(message, 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.');
      container.appendChild(message);
    }

    qualities.forEach(q => {
      const btn = document.createElement('button');
      btn.__nokQualityId = q.id;
      const requested = request?.id === q.id;
      const confirmed = requested && ['confirmed', 'decoded-match'].includes(request.status);
      btn.className = `pvc-quality-chip-btn ${confirmed ? 'pvc-active' : requested ? 'pvc-requested' : ''}`;
      btn.setAttribute('aria-pressed', String(confirmed));
      setUiText(btn, String(q.label).replace(/\s*\(.*\)\s*$/, '') || q.label);
      btn.__nokTipBase = q.resolutionSource === 'observed-video'
        ? 'Çözünürlük akışta belirtilmemiş; değer oynatılan videodan ölçüldü. Başka bir kalite seçeneği anlamına gelmez.'
        : q.bitrate > 0 ? `${(q.bitrate / 1000000).toFixed(1)} Mb/sn` : null;
      setUiTip(btn, qualityChipTip(btn.__nokTipBase, requested ? request.status : null));

      btn.onclick = (e) => {
        e.stopPropagation();
        const { video, player } = findVideoAndPlayer();
        requestQuality(q, video, player);
        renderDynamicQualityButtons();
        updateRealtimeResolutionBadge();
      };

      container.appendChild(btn);
      if (focusedId === q.id) btn.focus();
    });
  }

  function updateQualityButtonStates(container) {
    const request = qualityControlState.request;
    for (const button of container.querySelectorAll('button')) {
      const requested = request?.id === button.__nokQualityId;
      const confirmed = requested && ['confirmed', 'decoded-match'].includes(request.status);
      button.classList.toggle('pvc-active', confirmed);
      button.classList.toggle('pvc-requested', requested && !confirmed);
      button.setAttribute('aria-pressed', String(confirmed));
      setUiTip(button, qualityChipTip(button.__nokTipBase, requested ? request.status : null));
    }
  }

  let puhuSourceRetryInFlight = false;
  function canRetryPuhuSource(video, player) {
    return !remotePresentation && /(^|\.)puhutv\.com$/.test(HOSTNAME) && !!video && video.isConnected !== false
      && video.readyState > 0 && !detectDrmStatus(video).isDrm && !!player && findVideoJsPlayer(video, player) === player;
  }
  function updatePuhuSourceRetryButton(selection) {
    const button = document.getElementById('pvc-puhu-retry-source-btn');
    if (!button) return;
    const player = selection?.video && findVideoJsPlayer(selection.video, selection.player);
    button.hidden = !canRetryPuhuSource(selection?.video, player);
    button.disabled = puhuSourceRetryInFlight;
    button.setAttribute('aria-busy', String(puhuSourceRetryInFlight));
    setUiWaiting('pvc-puhu-retry-wait', puhuSourceRetryInFlight); setUiWaiting('pvc-tb-retry-wait', puhuSourceRetryInFlight);
  }
  async function retryPuhuSource(event) {
    event.stopPropagation();
    const selection = findVideoAndPlayer();
    const player = findVideoJsPlayer(selection.video, selection.player);
    if (puhuSourceRetryInFlight || !canRetryPuhuSource(selection.video, player)) return false;
    puhuSourceRetryInFlight = true; updatePuhuSourceRetryButton(selection);
    try { await switchToPuhuMncdnDirectly(selection.video, player); return true; }
    finally { puhuSourceRetryInFlight = false; updatePuhuSourceRetryButton(findVideoAndPlayer()); }
  }

  async function switchToPuhuMncdnDirectly(video, player) {
    if (!canRetryPuhuSource(video, player)) return;
    const source = getQualitySourceKey(video, player);
    const current = () => canRetryPuhuSource(video, player) && findVideoAndPlayer().video === video
      && getQualitySourceKey(video, player) === source;
    showToast('1080p FHD MNCDN akışı aranıyor...');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      if (lastCapturedDygApiUrl) {
        const mnApiUrl = new URL(lastCapturedDygApiUrl);
        if (mnApiUrl.protocol !== 'https:' || mnApiUrl.hostname !== 'dygvideo.dygdigital.com' || mnApiUrl.pathname !== '/api/video_info') return;
        mnApiUrl.searchParams.set('akamai', 'false');
        const res = await fetch(mnApiUrl.href, { method: 'POST', signal: controller.signal });
        if (res.ok) {
          const json = await res.json();
          const videoUrl = json && json.data && (json.data.video_url || json.data.hls_url || (json.data.files && json.data.files[0] && json.data.files[0].url));
          const candidate = typeof videoUrl === 'string' ? new URL(videoUrl) : null;
          if (!current()) return;
          if (candidate?.protocol === 'https:' && /(^|\.)mncdn\.com$/.test(candidate.hostname)) {
            const mncdn1080Url = videoUrl.replace(/\d+p\.smil/i, '1080p.smil');
            targetPuhuSmilLevel = '1080p.smil';
            smoothPlayerSourceSwitch(player, video, mncdn1080Url, '1080p FHD (MNCDN)');
            renderDynamicQualityButtons();
            return;
          }
        }
      }
    } catch (err) {}
    finally { clearTimeout(timeout); }
    if (!current()) return;
    showToast('1080p FHD MNCDN akışı için sayfa yenileniyor...');
    setTimeout(() => { if (current()) window.location.reload(); }, 400);
  }

