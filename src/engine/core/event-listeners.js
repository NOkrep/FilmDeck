  // EVENT LISTENERS: the only place that says who reacts to which engine event (core/events.js). The order in a line is
  // the order in which they run.
  const publishToTopPanel = () => { if (remoteSourceSession) publishRemoteSourceState(); };
  onEngineEvent('loopChanged', updateLoopControls, publishToTopPanel);
  onEngineEvent('sourcesChanged', updateSourceControls, publishSourcesSoon);
  onEngineEvent('mediaWatchTick', () => { if (!toolbarShown || sharedControlsOpen('loop')) updateLoopControls(); },
    () => { if (!toolbarShown || sharedControlsOpen('sources')) updateSourceControls(); });
  onEngineEvent('playbackChanged', updateCollapsedSummaryBar);
  onEngineEvent('frameStateChanged', publishToTopPanel);
  onEngineEvent('remoteStateShown', renderRemoteLoop, scheduleToolbarSync);
  onEngineEvent('remoteSourceOpened', syncRemoteFullscreen);
  onEngineEvent('remoteViewStale', renderRemoteHud);
  onEngineEvent('remoteQualitiesStale', renderRemoteQualities);
  onEngineEvent('remoteTargetsStale', renderRemoteTargets);
  onEngineEvent('hotkeysChanged', scheduleToolbarSync);
  onEngineEvent('subtitleDriftChanged', scheduleToolbarSync);
  onEngineEvent('mediaTracksStale', updateMediaTrackControls);
  onEngineEvent('mediaTrackChosen', redrawMediaTrackControls);
  onEngineEvent('toastCreated', placeToastUnderToolbar);
  onEngineEvent('layoutChanged', applyToolbarLayout);
  onEngineEvent('fullscreenChanged', redrawSubtitleLine, () => { if (remoteSourceSession) syncRemoteFullscreen(); });
  // The frame's list of qualities is dropped while the quality context still names the removed video, so it goes first.
  onEngineEvent('pageMediaChanged', releaseDetachedVideoFilter, releaseDetachedRemoteSource, releaseDetachedQualityContext, retryPendingRemoteSource);
  onEngineEvent('hlsSourceLoading', invalidateQualityVideo);
  onEngineEvent('hlsLevelsChanged', video => { if (findVideoAndPlayer().video === video) renderDynamicQualityButtons(); });
  // END EVENT LISTENERS

