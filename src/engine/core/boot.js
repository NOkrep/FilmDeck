  // The one way to show the panel, for both a first click (PVC_OPEN_POPUP) and a toggle. It reads the media's own
  // volume and speed; two copies of this once drifted apart and the first open showed 1x over a 1.5x video.
  function showPvcPopup(popup) {
    popup.style.display = 'block';
    resetPopupToDefaultPosition(popup); clearFrameLossOffer();
    clampPopupToViewport(popup);
    resetIdleTimer(popup);
    startQualityWatch();
    renderDynamicQualityButtons();
    updateRealtimeResolutionBadge();

    const { video } = findVideoAndPlayer();
    window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
    if (video && video.readyState > 0) {
      monitorVideoResolution(video);
      adoptMediaVolumeOutsideAds(video);
      const slider = popup.querySelector('#pvc-speed-slider');
      const hdrSpeed = popup.querySelector('#pvc-hdr-speed-badge');
      // During an ad the media runs at a temporary 16x; the panel shows the user's own speed.
      const shownRate = adLifecycle.isActive(video) ? targetEnforcedPlaybackRate : (video.playbackRate || 1.0);
      if (slider) slider.value = shownRate.toString();
      if (hdrSpeed) setUiText(hdrSpeed, `${shownRate}x`);
      initAudioGraphForVideo(video);
    }
    showToast(`FilmDeck Aktif (v${EXTENSION_VERSION})`);
  }

  function togglePvcPopup() {
    if (remotePresentation || remoteSourceSession) { postHudSignal('PVC_HUD_CLOSED'); clearRemoteSession(); return; }
    if (frameProtocol && window.parent !== window && !isFullscreenMode()) { window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return; }
    let popup = document.getElementById('pvc-controller-popup');
    const wasClosed = !popup || popup.style.display === 'none';
    if (!popup) {
      popup = buildPvcPopup();
    }
    syncFullscreenElements();
    if (wasClosed) { showPvcPopup(popup); return; }
    popup.style.display = 'none';
    postHudSignal('PVC_HUD_CLOSED'); localVideoSeen = false; localSearchAfterLoss = false;
  }

  if (window === window.top) {
    const platform = diagnosticPlatform(HOSTNAME);
    if (platform !== 'other') window.postMessage({ type: `PVC_PLATFORM_${platform}` }, '*');
  }
  window.__NOK_VIDEO_CONTROLLER_ENGINE_READY__ = true;
  window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');

})();
