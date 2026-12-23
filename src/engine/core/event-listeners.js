import { onEngineEvent } from './events.js';
import { toolbarShown } from '../ui/preferences.js';
import { remoteSourceSession } from '../frames/link.js';
import {
  publishRemoteSourceState, releaseDetachedRemoteSource, renderRemoteQualities, renderRemoteTargets,
  retryPendingRemoteSource
} from '../frames/remote.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { invalidateQualityVideo, releaseDetachedQualityContext } from '../quality/context.js';
import { updateCollapsedSummaryBar } from '../quality/watch.js';
import { releaseDetachedVideoFilter } from '../features/filters.js';
import { redrawSubtitleLine } from '../subtitles/overlay.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import { applyToolbarLayout, placeToastUnderToolbar, scheduleToolbarSync, sharedControlsOpen } from '../toolbar/layout.js';
import { renderRemoteLoop, updateLoopControls } from '../toolbar/loop.js';
import { publishSourcesSoon, updateSourceControls } from '../toolbar/sources.js';
import { redrawMediaTrackControls, updateMediaTrackControls } from '../toolbar/tracks.js';
import { renderRemoteHud, syncRemoteFullscreen } from '../frames/panel.js';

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
