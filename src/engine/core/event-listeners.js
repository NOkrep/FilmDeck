import { onEngineEvent } from './events.js';
import { toolbarGroup, toolbarShown } from '../ui/preferences.js';
import { remoteSourceSession } from '../frames/link.js';
import {
  publishRemoteSourceState, releaseDetachedRemoteSource, renderRemoteQualities, renderRemoteTargets,
  retryPendingRemoteSource
} from '../frames/remote.js';
import { showToast, syncSiteLayer } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { invalidateQualityVideo, releaseDetachedQualityContext } from '../quality/context.js';
import { updateCollapsedSummaryBar } from '../quality/summary-bar.js';
import { adLifecycle } from '../features/ads.js';
import { releaseDetachedVideoFilter } from '../features/filters.js';
import { redrawSubtitleLine } from '../subtitles/overlay.js';
import { releaseDetachedAudioSources } from '../media/audio.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import { updateRealtimeResolutionBadge } from '../quality/watch.js';
import {
  applyToolbarLayout, placeToastUnderToolbar, scheduleToolbarSync, setToolbarGroup, sharedControlsOpen
} from '../toolbar/layout.js';
import { dropLoopDrag, renderRemoteLoop, updateLoopControls } from '../toolbar/loop.js';
import { publishSourcesSoon, updateSourceControls } from '../toolbar/sources.js';
import { redrawMediaTrackControls, updateMediaTrackControls } from '../toolbar/tracks.js';
import { syncToolbar } from '../toolbar/setup.js';
import { showPanelTab } from '../panel/navigation.js';
import { renderRemoteHud, syncRemoteFullscreen } from '../frames/panel.js';

// EVENT LISTENERS: the only place that says who reacts to which engine event (core/events.js). The order in a line is
// the order in which they run.
const publishToTopPanel = () => { if (remoteSourceSession) publishRemoteSourceState(); };
onEngineEvent('loopChanged', updateLoopControls, publishToTopPanel);
onEngineEvent('sourcesChanged', updateSourceControls, publishSourcesSoon);
// Older browsers do not say that a site opened a dialog, so the watch looks as well.
onEngineEvent('mediaWatchTick', () => syncSiteLayer(), () => { if (!toolbarShown || sharedControlsOpen('loop')) updateLoopControls(); },
  () => { if (!toolbarShown || sharedControlsOpen('sources')) updateSourceControls(); });
onEngineEvent('playbackChanged', updateCollapsedSummaryBar);
onEngineEvent('volumeRequested', adLifecycle.levelRequested);
onEngineEvent('frameStateChanged', publishToTopPanel);
onEngineEvent('remoteStateShown', renderRemoteLoop, scheduleToolbarSync);
onEngineEvent('remoteSourceOpened', syncRemoteFullscreen);
onEngineEvent('remoteCommandFailed', showToast);
onEngineEvent('remoteViewStale', renderRemoteHud);
onEngineEvent('remoteQualitiesStale', renderRemoteQualities);
onEngineEvent('remoteTargetsStale', renderRemoteTargets);
onEngineEvent('hotkeysChanged', scheduleToolbarSync);
onEngineEvent('subtitleDriftChanged', scheduleToolbarSync);
onEngineEvent('qualityChosen', updateRealtimeResolutionBadge);
onEngineEvent('mediaTracksStale', updateMediaTrackControls);
onEngineEvent('mediaTrackChosen', redrawMediaTrackControls);
onEngineEvent('toastCreated', placeToastUnderToolbar);
onEngineEvent('toolbarStale', syncToolbar);
onEngineEvent('sharedControlsMoved', dropLoopDrag);
onEngineEvent('layoutChanged', applyToolbarLayout);
onEngineEvent('toolbarGroupReceived', () => setToolbarGroup(toolbarGroup));
onEngineEvent('panelTabReceived', () => showPanelTab());
onEngineEvent('fullscreenChanged', redrawSubtitleLine, () => { if (remoteSourceSession) syncRemoteFullscreen(); });
// The frame's list of qualities is dropped while the quality context still names the removed video, so it goes first.
onEngineEvent('pageMediaChanged', releaseDetachedAudioSources, releaseDetachedVideoFilter, releaseDetachedRemoteSource,
  releaseDetachedQualityContext, retryPendingRemoteSource);
onEngineEvent('hlsSourceLoading', invalidateQualityVideo);
onEngineEvent('hlsLevelsChanged', video => { if (findVideoAndPlayer().video === video) renderDynamicQualityButtons(); });
