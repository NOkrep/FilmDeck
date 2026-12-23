import { setUiText } from '../ui/messages.js';
import { adapterTip, setUiTipStop } from '../ui/tooltip.js';
import { setActiveAdapterName, userForcedAdapterName } from '../core/state.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { getNativeQualityMenuOptions } from '../players/native-menu.js';
import { GenericAdapter } from '../players/shaka-dash-generic.js';
import { ALL_ADAPTERS } from '../players/registry.js';
import {
  cachedDiscoveredQualities, getQualitySourceKey, observeQualityVideo, qualityChoiceBindings, qualityControlState,
  qualityMediaEpochs, readVideoJsPlaylistMapping, resetQualityContext, setDiscoveredQualities
} from './context.js';
import { updateCollapsedSummaryBar } from './summary-bar.js';

// QUALITY ADAPTER: which player adapter controls the selected video, and the qualities it reports.
export let adapterHealthStatus = 'healthy';
function probeAdapterHealth(adapter, video, player) {
  if (!adapter) return false;
  try {
    if (!video && adapter.tier !== 3) return false;
    if (typeof adapter.getQualities === 'function') {
      const qList = adapter.getQualities(video, player);
      if (!Array.isArray(qList)) return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function resolveCascadeAdapter(video, player) {
  if (!video) {
    setActiveAdapterName(GenericAdapter.name);
    adapterHealthStatus = 'failed';
    updateAdapterHudBadge(GenericAdapter);
    return GenericAdapter;
  }
  if (userForcedAdapterName) {
    const forced = ALL_ADAPTERS.find(a => a.name === userForcedAdapterName);
    if (forced && forced.matches(video, player) && probeAdapterHealth(forced, video, player)) {
      setActiveAdapterName(forced.name);
      adapterHealthStatus = 'healthy';
      updateAdapterHudBadge(forced);
      return forced;
    }
  }

  for (const tierLevel of [1, 2]) {
    const tierAdapters = ALL_ADAPTERS.filter(a => a.tier === tierLevel);
    for (const a of tierAdapters) {
      if (a.matches(video, player) && probeAdapterHealth(a, video, player)) {
        setActiveAdapterName(a.name);
        adapterHealthStatus = 'healthy';
        updateAdapterHudBadge(a);
        return a;
      }
    }
  }

  setActiveAdapterName(GenericAdapter.name);
  adapterHealthStatus = video ? 'healthy' : 'failed';
  updateAdapterHudBadge(GenericAdapter);
  return GenericAdapter;
}

export function getActiveAdapter(video, player) {
  const adapter = resolveCascadeAdapter(video, player);
  resetQualityContext(video, player, adapter);
  return adapter;
}

export function updateAdapterHudBadge(adapter) {
  const badge = document.getElementById('pvc-active-adapter-badge');
  if (badge && adapter) {
    const tierTag = adapter.tier ? `Tier ${adapter.tier}` : 'Tier 3';
    setUiText(badge, `${adapter.name} (${tierTag})`);
    setUiTipStop(badge, adapterTip(adapter.name));
  }
  updateCollapsedSummaryBar();
}

export function discoverStreamQualities(selection = findVideoAndPlayer()) {
  const { video, player } = selection;
  observeQualityVideo(video);
  const adapter = getActiveAdapter(video, player);

  setDiscoveredQualities([]);
  if (video && typeof adapter.getQualities === 'function') {
    try {
      const found = adapter.getQualities(video, player);
      if (found && found.length > 0) {
        setDiscoveredQualities(found);
      }
    } catch (e) {}
  }

  if (video && adapter !== GenericAdapter) {
    const menu = getNativeQualityMenuOptions(video);
    const menuHeights = new Set(menu.map(item => item.height));
    // Keep separately declared source menu choices even if this HLS manifest exposes one level.
    setDiscoveredQualities([...menu, ...cachedDiscoveredQualities.filter(item => !menuHeights.has(item.height)
      && !(menu.length > 0 && item.resolutionSource === 'observed-video'))]);
  }
  for (const option of cachedDiscoveredQualities) qualityChoiceBindings.set(option, {
    video, player, source: getQualitySourceKey(video, player), epoch: qualityMediaEpochs.get(video) || 0, generation: qualityControlState.generation
  });
  qualityControlState.playlistMapping = ['VideoJsAdapter', 'PuhuTvAdapter'].includes(adapter.name)
    ? readVideoJsPlaylistMapping(video, player) : 'unknown';
  return cachedDiscoveredQualities;
}
