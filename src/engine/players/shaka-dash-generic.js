  const ShakaPlayerAdapter = {
    name: 'ShakaPlayerAdapter',
    tier: 2,
    displayName: 'Shaka Player (Tier 2)',
    matches(video, player) {
      return !!findLibraryPlayer(video, 'shaka', player);
    },
    getQualities(video, player) {
      const shaka = findLibraryPlayer(video, 'shaka', player);
      if (!shaka) return [];
      const tracks = shaka.getVariantTracks();
      const active = tracks.find(track => track.active);
      const heights = new Set();
      return tracks.filter(track => {
        if (!(track.height > 0) || (active?.language && track.language !== active.language)
            || (active?.audioId != null && track.audioId !== active.audioId) || heights.has(track.height)) return false;
        heights.add(track.height);
        return true;
      }).map(track => ({ id: `shaka_${track.id}`, label: `${track.height}p`, height: track.height, trackId: track.id }))
        .sort((a, b) => b.height - a.height);
    },
    applyQuality(targetItem, video, player) {
      const shaka = findLibraryPlayer(video, 'shaka', player);
      const track = shaka?.getVariantTracks().find(item => item.id === targetItem.trackId);
      if (!track || typeof shaka.configure !== 'function' || typeof shaka.selectVariantTrack !== 'function') return false;
      if (shaka.configure({ abr: { enabled: false } }) === false) return false;
      shaka.selectVariantTrack(track, true);
      showToast(`Shaka: ${targetItem.label} istendi`);
      return true;
    }
  };

  const DashJsAdapter = {
    name: 'DashJsAdapter',
    tier: 2,
    displayName: 'Dash.js (Tier 2)',
    matches() { return false; },
    getQualities() { return []; },
    applyQuality() { return false; }
  };

  const GenericAdapter = {
    name: 'GenericAdapter',
    tier: 3,
    displayName: 'Evrensel HTML5 & Shadow DOM (Tier 3)',
    matches() { return true; },
    getQualities(video) { return getNativeQualityMenuOptions(video); },
    applyQuality(item, video) { return applyNativeQualityMenu(item, video); }
  };

