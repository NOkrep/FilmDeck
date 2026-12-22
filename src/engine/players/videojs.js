  function refreshVideoJsBufferedQuality(video, vjs, choice) {
    // VHS may have selected the requested playlist while old rendition frames
    // still fill the buffer. Its fastQualityChange_ then skips a same-playlist
    // request. Reuse VHS's own reset/load path only for that exact bound case.
    // https://github.com/videojs/http-streaming/blob/v3.17.2/src/playlist-controller.js
    try {
      if (!video || video.isConnected === false || video.ended || video.readyState < 2
          || !(video.videoHeight > 0) || !(choice.height > 0) || video.videoHeight === choice.height
          || !(video.buffered?.length > 0) || findVideoJsPlayer(video, vjs) !== vjs) return false;
      const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
      const controller = vhs?.playlistController_;
      const id = choice.representationId ?? choice.raw?.id ?? vjs?.qualityLevels?.()[choice.index]?.id;
      const representation = id == null ? null : vhs?.representations?.().find(item => item.id === id);
      const media = controller?.mainPlaylistLoader_?.media?.();
      if (!representation?.playlist || representation.height !== choice.height || !representation.enabled()
          || media?.id !== id || controller.mainSegmentLoader_?.playlist_?.id !== id
          || typeof controller.runFastQualitySwitch_ !== 'function') return false;
      try { controller.runFastQualitySwitch_(); } catch (_) { /* One attempt per explicit request, even on SDK failure. */ }
      return true;
    } catch (_) { return false; }
  }

  function applyVideoJsEnabledSelection(levels, index) {
    const list = Array.from(levels || []), target = list[index];
    if (!target) return false;
    const read = level => typeof level.enabled === 'function' ? level.enabled() : level.enabled;
    const write = (level, enabled) => { if (typeof level.enabled === 'function') level.enabled(enabled); else level.enabled = enabled; };
    // VHS starts a fast switch only on a disabled -> enabled transition.
    // If the target is already in the ABR pool, keep another level active while
    // cycling that target; never transiently disable every level.
    if (read(target) === true && list.some((level, i) => i !== index && read(level) === true)) write(target, false);
    write(target, true);
    list.forEach((level, i) => { if (i !== index) write(level, false); });
    return true;
  }
  const VideoJsAdapter = {
    name: 'VideoJsAdapter',
    tier: 2,
    displayName: 'Video.js Kütüphanesi (Tier 2)',
    matches(video, player) {
      return !!findVideoJsPlayer(video, player);
    },
    getQualities(video, player) {
      const vjs = findVideoJsPlayer(video, player);
      if (typeof vjs?.getGroupedSrc === 'function' && typeof vjs?.currentResolution === 'function') {
        try {
          const groups = vjs.getGroupedSrc()?.label;
          const options = [], heights = new Set();
          for (const [sourceLabel, sources] of Object.entries(groups || {})) {
            if (!Array.isArray(sources)) continue;
            const numericLabel = sourceLabel.match(/^(\d{2,4})p?$/i);
            const height = sources.map(source => diagnosticNumber(Number(source.res), 100, 4320)).find(Boolean)
              || (numericLabel ? diagnosticNumber(Number(numericLabel[1]), 100, 4320) : null);
            if (!height || heights.has(height)) continue;
            heights.add(height);
            options.push({ id: `vjs_source_${height}`, height, label: `${height}p`, qualityApi: 'vjs-resolution-switcher', sourceLabel });
          }
          if (options.length) return options.sort((a, b) => b.height - a.height);
        } catch (_) {}
      }
      if (vjs && typeof vjs.qualityLevels === 'function') {
        try {
          const ql = vjs.qualityLevels();
          if (ql && ql.length > 0) {
            const res = [];
            for (let i = 0; i < ql.length; i++) {
              const h = ql[i].height || 0;
              // QualityLevels labels may be playlist IDs/URLs, not user-facing resolutions.
              res.push({ id: `vjs_${i}`, index: i, label: h ? `${h}p` : ql[i].bitrate > 0
                ? `${(ql[i].bitrate / 1000000).toFixed(1)} Mb/sn` : `Seviye ${i + 1}`, height: h, raw: ql[i] });
            }
            if (res.length > 0) return res.sort((a, b) => (b.height || 0) - (a.height || 0));
          }
        } catch (e) {}
      }
      try {
        const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
        const representations = vhs?.representations?.();
        if (Array.isArray(representations)) {
          return representations.map((rep, index) => typeof rep.enabled === 'function' ? ({
            id: `vjs_vhs_${index}`, index,
            label: rep.height > 0 ? `${rep.height}p` : rep.bandwidth > 0
              ? `${(rep.bandwidth / 1000000).toFixed(1)} Mb/sn` : `Seviye ${index + 1}`,
            height: diagnosticNumber(rep.height, 1, 4320) || 0, qualityApi: 'vhs-representations', representationId: rep.id
          }) : null).filter(Boolean).sort((a, b) => b.height - a.height);
        }
      } catch (_) {}
      return GenericAdapter.getQualities();
    },
    applyQuality(targetItem, video, player) {
      const vjs = findVideoJsPlayer(video, player);
      if (targetItem.qualityApi === 'vjs-resolution-switcher') {
        try {
          if (!vjs?.getGroupedSrc?.()?.label?.[targetItem.sourceLabel] || typeof vjs.currentResolution !== 'function') return false;
          vjs.currentResolution(targetItem.sourceLabel);
          return true;
        } catch (_) { return false; }
      }
      if (targetItem.qualityApi === 'vhs-representations') {
        try {
          const vhs = vjs?.tech_?.vhs || vjs?.tech?.({ IWillNotUseThisInPlugins: true })?.vhs;
          const representations = vhs?.representations?.();
          if (!Array.isArray(representations)) return false;
          const targetIndex = targetItem.representationId !== undefined
            ? representations.findIndex(rep => rep.id === targetItem.representationId) : targetItem.index;
          if (!Number.isInteger(targetIndex) || typeof representations[targetIndex]?.enabled !== 'function') return false;
          if (!applyVideoJsEnabledSelection(representations, targetIndex)) return false;
          showToast(`Video.js: ${targetItem.label} istendi`);
          return true;
        } catch (_) { return false; }
      }
      if (vjs && typeof vjs.qualityLevels === 'function') {
        try {
          const ql = vjs.qualityLevels();
          if (ql && ql.length > 0 && Number.isInteger(targetItem.index) && ql[targetItem.index]) {
            if (!applyVideoJsEnabledSelection(ql, targetItem.index)) return false;
            showToast(`Video.js: ${targetItem.label}`);
            return true;
          }
        } catch (e) {}
      }
      return false;
    }
  };

