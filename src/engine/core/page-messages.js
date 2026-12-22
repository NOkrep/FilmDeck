  // Messages from content.js. On the top floor, because they reach the panel, the frames, quality and ads alike.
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
      setRemoteAncestorFullscreen(event.data.payload.value); syncRemoteFullscreen(); return;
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
      showPvcPopup(document.getElementById('pvc-controller-popup') || buildPvcPopup());
    }
  });

