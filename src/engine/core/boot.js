  function togglePvcPopup() {
    if (remotePresentation || remoteSourceSession) { postHudSignal('PVC_HUD_CLOSED'); clearRemoteSession(); return; }
    if (frameProtocol && window.parent !== window && !isFullscreenMode()) { window.postMessage({ type: 'PVC_REQUEST_TOP_TOGGLE' }, '*'); return; }
    let popup = document.getElementById('pvc-controller-popup');
    const wasClosed = !popup || popup.style.display === 'none';
    if (!popup) {
      popup = buildPvcPopup();
    }
    syncFullscreenElements();
    popup.style.display = wasClosed ? 'block' : 'none';
    if (!wasClosed) { postHudSignal('PVC_HUD_CLOSED'); localVideoSeen = false; localSearchAfterLoss = false; }
    if (popup.style.display === 'block') {
      if (wasClosed) { resetPopupToDefaultPosition(popup); clearFrameLossOffer(); }
      clampPopupToViewport(popup);
      resetIdleTimer(popup);
      startQualityWatch();
      renderDynamicQualityButtons();
      updateRealtimeResolutionBadge();

      const { video } = findVideoAndPlayer();
      window.postMessage({ type: video && video.readyState > 0 ? 'PVC_HUD_OPENED' : 'PVC_OPEN_IN_CHILD_FRAMES' }, '*');
      if (video && video.readyState > 0) {
        monitorVideoResolution(video);
        adoptMediaVolume(video);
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
  }

  if (window === window.top) {
    const platform = diagnosticPlatform(HOSTNAME);
    if (platform !== 'other') window.postMessage({ type: `PVC_PLATFORM_${platform}` }, '*');
  }
  window.__NOK_VIDEO_CONTROLLER_ENGINE_READY__ = true;
  window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');

})();
