  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.type === 'PVC_PAGE_ARMED') { armPage(); return; }
    if (event.data.type === 'PVC_REMOTE_SOURCE_START') { startRemoteSource(event.data.payload?.session); return; }
    if (event.data.type === 'PVC_REMOTE_CLEAR') { clearRemoteSession(true, event.data.payload?.keepOpen === true); return; }
    if (event.data.type === 'PVC_RESCAN_OPEN_HUD') {
      const popup = document.getElementById('pvc-controller-popup');
      if (!popup || popup.style.display === 'none') return;
      invalidateMediaDiscovery();
      startQualityWatch(); renderDynamicQualityButtons(); updateRealtimeResolutionBadge();
      const { video } = findVideoAndPlayer();
      if (!video || video.readyState === 0) window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      return;
    }
    if (event.data.type === 'PVC_REMOTE_SOURCE_SUSPEND') { clearRemoteSession(false); return; }
    if (event.data.type === 'PVC_REMOTE_STATE') { acceptRemoteState(event.data.payload); return; }
    if (event.data.type === 'PVC_REMOTE_REPLY') { acceptRemoteReply(event.data.payload); return; }
    if (event.data.type === 'PVC_EXEC_REMOTE_COMMAND') { executeRemoteCommand(event.data.payload); return; }
    if (event.data.type === 'PVC_SOURCE_FULLSCREEN' && remoteSourceSession === event.data.payload?.session
        && typeof event.data.payload?.value === 'boolean') {
      remoteAncestorFullscreen = event.data.payload.value; syncRemoteFullscreen(); return;
    }
    if (typeof event.data.type === 'string' && event.data.type.startsWith('PVC_APPLY_PLATFORM_')) {
      const platform = event.data.type.slice('PVC_APPLY_PLATFORM_'.length);
      if (Object.hasOwn(DIAGNOSTIC_PLATFORMS, platform)) diagnosticPagePlatform = platform;
      return;
    }
    if (event.data.type === 'PVC_APPLY_LANGUAGE_TR' || event.data.type === 'PVC_APPLY_LANGUAGE_EN') {
      setUiLanguage(event.data.type === 'PVC_APPLY_LANGUAGE_TR' ? 'tr' : 'en', false);
      return;
    }
    if (event.data.type === 'PVC_TOGGLE_POPUP' || event.data.type === 'PVC_TOGGLE_UI' || event.data.type === 'NOK_CONTROLLER_TOGGLE') {
      togglePvcPopup();
    } else if (event.data.type === 'PVC_OPEN_IF_MEDIA') {
      if (deepFindMediaElements().some(item => item.video.readyState > 0)) {
        window.postMessage({ type: 'PVC_OPEN_POPUP' }, '*');
      } else window.postMessage({ type: 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
    } else if (event.data.type === 'PVC_HIDE_POPUP') {
      const popup = document.getElementById('pvc-controller-popup');
      if (popup) popup.style.display = 'none';
    } else if (event.data.type === 'PVC_OPEN_POPUP') {
      if (frameProtocol && window.parent !== window && !isFullscreenMode() && !remoteSourceSession) {
        window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return;
      }
      const popup = document.getElementById('pvc-controller-popup') || buildPvcPopup();
      popup.style.display = 'block';
      resetPopupToDefaultPosition(popup);
      clampPopupToViewport(popup);
      resetIdleTimer(popup);
      startQualityWatch();
      renderDynamicQualityButtons();
      updateRealtimeResolutionBadge();
      const { video } = findVideoAndPlayer();
      window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      if (video && video.readyState > 0) { monitorVideoResolution(video); adoptMediaVolume(video); }
      showToast(`FilmDeck Aktif (v${EXTENSION_VERSION})`);
    }
  });

  console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

  const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
  const HOSTNAME = window.location.hostname;

  // Bellek içi geçici durumlar (Stateless / In-Memory Only)
  let idleDelaySeconds = 2;
  let idleTimerStep1 = null;
  let idleTimerStep2 = null;
  let activeForcedQualityId = '';
  let activeForcedQualityLabel = '';
  let pendingQualityLabel = '';
  let pendingQualityHeight = 0;
  let pendingTimeoutTimer = null;
  let lastObservedResolution = 'Ölçülüyor...';
  let cachedDiscoveredQualities = [];
  let currentActiveAdapterName = 'GenericAdapter';
  let userForcedAdapterName = '';
  let adapterHealthStatus = 'healthy';
  let activeDrmState = { isDrm: false, keySystem: '', label: '' };
  let isMediaInShadowDom = false;
  let targetPuhuMediaLevel = null;
  let targetPuhuSmilLevel = null;
  let puhuFallbackAttempted = false;
  let lastCapturedDygApiUrl = '';

  // Klavye Kısayolları Durumu (In-Memory)
  let hotkeysEnabled = true;

  // Web Audio API State (Ses Yükseltme %0 - %300 & Mono/Stereo)
  let currentAudioVolumePercent = 100;
  let currentAudioMode = 'stereo'; // 'stereo' | 'mono'
  let audioContextInstance = null;
  let audioGainNodeInstance = null;
  let audioSplitterNodeInstance = null;
  let audioMergerNodeInstance = null;
  let audioSourceElementMap = new WeakMap();

  // Görüntü Filtreleri ve Gece Kalkanı Durumu (In-Memory)
  let videoFilterState = {
    brightness: 100, // 50 - 150
    contrast: 100,   // 50 - 150
    saturate: 100,   // 0 - 200
    nightShield: false,
    invert: false
  };

  // Bellek İçi Harici Altyazı Durumu (In-Memory)
  let customSubtitleCues = []; // [{ start: number, end: number, text: string }]
  let subtitleOffsetMs = 0; // With a drift correction this is the offset at drift.anchor.
  let subtitleDrift = null; // { rate: ms per video second, anchor: video seconds } once two sync points are set.
  let subtitleSyncPoint = null; // The first sync point { time, offset } while the second one is awaited.
  let subtitleFileName = '';
  let subtitleOverlayEnabled = true;
  let subtitleLoadStatus = 'not-loaded';
  let subtitleRenderStatus = 'not-loaded';

  // Amazon IVS Player Global Kanca
  let globalCapturedIvsPlayer = null;

