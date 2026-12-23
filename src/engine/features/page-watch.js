import { announceEvent } from '../core/events.js';
import { customSubtitleCues } from '../subtitles/state.js';
import { remotePresentation } from '../frames/link.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { loopEngine } from './loop.js';
import { sourceMeter } from './source-latency.js';
import { adLifecycle, hasSelectedAdMarker } from './ads.js';
import { checkFrameLoss, frameLossPanelOpen } from './frame-loss.js';
import { renderCustomSubtitleCue } from '../subtitles/overlay.js';
import { monitorVideoResolution } from '../quality/watch.js';

// PAGE WATCH: the one 750 ms timer that checks ads, the loop, sources, frame loss and the subtitle line.
let adWatchTimer = null, pageArmed = false;
function startAdWatch() {
  if (adWatchTimer !== null) return;
  const tick = () => {
    // A presenting frame shows another frame's media; that frame runs its own watch.
    if (!remotePresentation) {
      const selection = findVideoAndPlayer();
      const adShowing = hasSelectedAdMarker(selection.video);
      adLifecycle.tick(selection, adShowing);
      loopEngine.check(selection.video, selection.player, adShowing);
      sourceMeter.check(selection.video, selection.player, adShowing);
      announceEvent('mediaWatchTick');
      checkFrameLoss(frameLossPanelOpen() ? selection.video : null);
      // A replaced element has no listeners yet, and with no video the last line must not stay on screen.
      if (customSubtitleCues.length) {
        if (selection.video) monitorVideoResolution(selection.video);
        renderCustomSubtitleCue(selection.video);
      }
    }
    adWatchTimer = setTimeout(tick, 750);
  };
  adWatchTimer = setTimeout(tick, 750);
}
// Nothing watches the page until the toolbar is pressed. After that, minimising or closing the panel changes nothing.
export function armPage() {
  if (pageArmed) return;
  pageArmed = true;
  startAdWatch();
  const { video } = findVideoAndPlayer();
  if (video) monitorVideoResolution(video);
}
