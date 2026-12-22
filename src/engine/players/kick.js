  function simulateFullPointerClick(el) {
    if (!el) return false;
    const initialScrollX = window.scrollX;
    const initialScrollY = window.scrollY;
    let clickAttempted = false;
    try {
      const rect = el.getBoundingClientRect();
      const x = rect.left + (rect.width ? rect.width / 2 : 10);
      const y = rect.top + (rect.height ? rect.height / 2 : 10);
      const commonOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: x,
        clientY: y,
        screenX: x,
        screenY: y,
        view: window
      };

      el.dispatchEvent(new PointerEvent('pointerover', commonOpts));
      el.dispatchEvent(new MouseEvent('mouseover', commonOpts));
      el.dispatchEvent(new PointerEvent('pointerdown', { ...commonOpts, isPrimary: true, button: 0, buttons: 1, pointerType: 'mouse' }));
      el.dispatchEvent(new MouseEvent('mousedown', { ...commonOpts, button: 0, buttons: 1 }));
      if (typeof el.focus === 'function') {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
      }
      el.dispatchEvent(new PointerEvent('pointerup', { ...commonOpts, isPrimary: true, button: 0, buttons: 0, pointerType: 'mouse' }));
      el.dispatchEvent(new MouseEvent('mouseup', { ...commonOpts, button: 0, buttons: 0 }));
      clickAttempted = true;
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { ...commonOpts, button: 0, buttons: 0 }));
    } catch (e) {
      if (!clickAttempted && typeof el.click === 'function') {
        try { el.click(); } catch (err) {}
      }
    } finally {
      if (window.scrollY !== initialScrollY || window.scrollX !== initialScrollX) {
        window.scrollTo(initialScrollX, initialScrollY);
      }
    }
    return true;
  }

  function setReactInputValue(input, val) {
    if (!input) return;
    try {
      const proto = window.HTMLInputElement ? window.HTMLInputElement.prototype : null;
      const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
      if (descriptor && descriptor.set) {
        descriptor.set.call(input, val);
      } else {
        input.value = val;
      }
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    } catch (e) {
      input.value = val;
    }
  }

  function searchFiberTree(startFiber, visitor, maxNodes = 600) {
    if (!startFiber) return false;
    let curr = startFiber;
    let upDepth = 0;
    while (curr && upDepth < 35) {
      if (visitor(curr)) return true;
      curr = curr.return;
      upDepth++;
    }

    const queue = [startFiber];
    const visited = new Set();
    let count = 0;

    while (queue.length > 0 && count < maxNodes) {
      const node = queue.shift();
      if (!node || visited.has(node)) continue;
      visited.add(node);
      count++;

      if (visitor(node)) return true;

      if (node.child) queue.push(node.child);
      if (node.sibling) queue.push(node.sibling);
    }
    return false;
  }

  // Kick.com React Fiber 0ms Hızlı Önbelleği
  let cachedKickVolSetter = null;
  let cachedKickVolHook = null;
  let cachedKickSpeedSetter = null;
  let cachedKickSpeedHook = null;
  let cachedKickVolOwner = null;
  let cachedKickSpeedOwner = null;
  let kickSpeedUiTimer = null;

  function invokeKickVolumeSlider(percent) {
    const roots = document.querySelectorAll('[data-testid="volume-slider"], .volume-slider, [role="slider"][aria-label*="volume" i], [role="slider"][aria-label*="ses" i], input[type="range"][aria-label*="volume" i]');
    for (const root of roots) {
      const key = Object.keys(root).find(name => name.startsWith('__reactFiber$') || name.startsWith('__reactInternalInstance$') || name.startsWith('__reactProps$'));
      if (!key) continue;
      let invoked = false;
      searchFiberTree(key.startsWith('__reactProps$') ? { memoizedProps: root[key] } : root[key], node => {
        const props = node.memoizedProps;
        if (typeof props?.onValueChange !== 'function' || !Array.isArray(props.value || props.defaultValue)) return false;
        const declaredMax = props.max ?? root.getAttribute?.('aria-valuemax') ?? root.querySelector?.('[role="slider"]')?.getAttribute('aria-valuemax') ?? root.max;
        const max = declaredMax == null || declaredMax === '' ? 100 : Number(declaredMax);
        if (max !== 1 && max !== 100) return false;
        try {
          props.onValueChange([percent / 100 * max]);
          cachedKickVolHook = { dispatch: props.onValueChange, type: 'array', max };
          cachedKickVolOwner = root;
          invoked = true;
          return true;
        } catch (_) { return false; }
      }, 60);
      if (invoked) return true;
    }
    return false;
  }

  function scheduleKickSpeedUi(rate) {
    clearTimeout(kickSpeedUiTimer);
    const settings = document.querySelector('[data-testid="player-settings-button"], [data-testid="settings-button"]');
    if (!settings) { addDiagnosticLog('WARN', 'KICK_SPEED_UI_UNAVAILABLE'); return; }
    const items = () => [...document.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], [data-radix-popper-content-wrapper] button')]
      .filter(item => !item.closest?.('#pvc-controller-popup') && item.getClientRects().length > 0);
    const rateValue = item => {
      const text = (item.textContent || '').trim().toLowerCase().replace(/\s+/g, '');
      if (text === 'normal') return 1;
      const match = text.match(/^(\d+(?:[.,]\d+)?)\s*[x×]$/);
      return match ? Number(match[1].replace(',', '.')) : NaN;
    };
    const selectRate = () => {
      const item = items().find(candidate => rateValue(candidate) === rate);
      if (!item) return false;
      simulateFullPointerClick(item);
      addDiagnosticLog('INFO', 'KICK_SPEED_UI_INVOKED', { rate });
      return true;
    };
    const isSpeedMenu = item => /^(playback speed|speed|oynatma hızı|hız)(\s|$)/i.test((item.textContent || '').trim());
    const openedByUs = settings.getAttribute('aria-expanded') !== 'true' && !items().some(isSpeedMenu);
    const unavailable = () => {
      addDiagnosticLog('WARN', 'KICK_SPEED_UI_UNAVAILABLE');
      if (openedByUs && settings.getAttribute('aria-expanded') === 'true') simulateFullPointerClick(settings);
    };
    // Yalnızca gerçek menü seçenekleri tıklanır; router veya tahmini React hook'u değiştirilmez.
    if (selectRate()) return;
    if (openedByUs) simulateFullPointerClick(settings);
    kickSpeedUiTimer = setTimeout(() => {
      if (selectRate()) return;
      const submenu = items().find(isSpeedMenu);
      if (!submenu) { unavailable(); return; }
      simulateFullPointerClick(submenu);
      kickSpeedUiTimer = setTimeout(() => {
        if (!selectRate()) unavailable();
      }, 120);
    }, 120);
  }

  const KickAdapter = {
    name: 'KickAdapter',
    matches() {
      return HOSTNAME.includes('kick.com') || (!!document.querySelector('#channel-player, [class*="kick-player"]') && !HOSTNAME.includes('trt') && !HOSTNAME.includes('puhu') && !HOSTNAME.includes('nowtv'));
    },
    isVodPage() {
      const { video } = findVideoAndPlayer();
      return (Number.isFinite(video?.duration) && video.duration > 0)
        || window.location.pathname.includes('/video/') || window.location.pathname.includes('/videos/');
    },
    findIvsPlayer(video) {
      if (isIvsBoundToVideo(globalCapturedIvsPlayer, video) && typeof globalCapturedIvsPlayer.getQualities === 'function') return globalCapturedIvsPlayer;
      if (isIvsBoundToVideo(video?.__ivsPlayer, video) && typeof video.__ivsPlayer.getQualities === 'function') return video.__ivsPlayer;
      if (isIvsBoundToVideo(video?._ivsPlayer, video) && typeof video._ivsPlayer.getQualities === 'function') return video._ivsPlayer;
      for (const candidate of [window.ivsPlayer, window.__ivsPlayer, window.player]) {
        if (isIvsBoundToVideo(candidate, video) && typeof candidate.getQualities === 'function') return (globalCapturedIvsPlayer = candidate);
      }

      const candidates = [
        video,
        video ? video.parentElement : null,
        video ? video.closest('#channel-player') : null,
        video ? video.closest('.player-container') : null,
        document.querySelector('#channel-player'),
        document.querySelector('.player-container'),
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('div[data-testid="video-player"]')
      ].filter(Boolean);

      for (const el of candidates) {
        if (isIvsBoundToVideo(el.__ivsPlayer, video) && typeof el.__ivsPlayer.getQualities === 'function') return (globalCapturedIvsPlayer = el.__ivsPlayer);
        try {
          const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
          if (fiberKey && el[fiberKey]) {
            let foundPlayer = null;
            searchFiberTree(el[fiberKey], (node) => {
              const props = node.memoizedProps;
              const state = node.memoizedState;
              if (props && typeof props === 'object') {
                const p = props.player || props.ivsPlayer || props.mediaPlayer || (props.stream && props.stream.player);
                if (p && typeof p.getQualities === 'function') { foundPlayer = p; return true; }
              }
              if (state) {
                let hook = state;
                let hookDepth = 0;
                while (hook && typeof hook === 'object' && hookDepth < 35) {
                  const m = hook.memoizedState;
                  if (m && typeof m === 'object') {
                    if (typeof m.getQualities === 'function') { foundPlayer = m; return true; }
                    if (m.current && typeof m.current.getQualities === 'function') { foundPlayer = m.current; return true; }
                    if (m.player && typeof m.player.getQualities === 'function') { foundPlayer = m.player; return true; }
                  }
                  hook = hook.next;
                  hookDepth++;
                }
              }
              return false;
            }, 350);

            if (isIvsBoundToVideo(foundPlayer, video)) {
              globalCapturedIvsPlayer = foundPlayer;
              if (video) video.__ivsPlayer = foundPlayer;
              return foundPlayer;
            }
          }
        } catch (e) {}
      }
      return null;
    },
    findAndInvokeReactQuality(targetLabel, targetHeight) {
      if (!targetLabel) return false;
      const cleanDigits = (targetLabel.match(/\d+/) || [''])[0];
      const rootCandidates = [
        document.querySelector('#channel-player'),
        document.querySelector('.player-container'),
        document.querySelector('video') ? document.querySelector('video').parentElement : null,
        document.querySelector('div[data-testid="player-controls"]')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const setterNames = ['setQuality', 'onQualityChange', 'changeQuality', 'handleQualitySelect', 'setSelectedQuality'];
            for (const name of setterNames) {
              if (typeof props[name] === 'function') {
                try { props[name](targetLabel); success = true; return true; } catch (e) {}
              }
            }
          }
          return false;
        }, 400);
        if (success) return true;
      }
      return false;
    },
    findAndInvokeReactSpeed(rate) {
      const rateLabel = `${rate}x`;
      if (cachedKickSpeedOwner?.isConnected === false) { cachedKickSpeedSetter = null; cachedKickSpeedHook = null; }
      if (cachedKickSpeedSetter) {
        try { cachedKickSpeedSetter(rate); return true; } catch (e) { cachedKickSpeedSetter = null; }
      }
      if (cachedKickSpeedHook && typeof cachedKickSpeedHook.dispatch === 'function') {
        try {
          cachedKickSpeedHook.dispatch(cachedKickSpeedHook.type === 'string' ? (rate === 1 ? '1x' : rateLabel) : rate);
          return true;
        } catch (e) { cachedKickSpeedHook = null; }
      }

      const rootCandidates = [
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('#channel-player'),
        document.querySelector('.player-container')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(fiberKey.startsWith('__reactProps$') ? { memoizedProps: root[fiberKey] } : root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const speedSetters = ['setPlaybackRate', 'setSpeed', 'onPlaybackRateChange', 'handlePlaybackRateChange'];
            for (const name of speedSetters) {
              if (typeof props[name] === 'function') {
                try {
                  props[name](rate);
                  cachedKickSpeedSetter = props[name];
                  cachedKickSpeedOwner = root;
                  success = true;
                  return true;
                } catch (e) {}
              }
            }
          }
          return false;
        }, 80);
        if (success) return true;
      }
      return false;
    },
    findAndInvokeReactVolume(percent) {
      const normalizedVol = Math.max(0, Math.min(1, percent / 100));
      if (cachedKickVolOwner?.isConnected === false) { cachedKickVolSetter = null; cachedKickVolHook = null; }
      if (cachedKickVolSetter) {
        try { cachedKickVolSetter(normalizedVol); return true; } catch (e) { cachedKickVolSetter = null; }
      }
      if (cachedKickVolHook && typeof cachedKickVolHook.dispatch === 'function') {
        try {
          if (cachedKickVolHook.type === 'array') cachedKickVolHook.dispatch([normalizedVol * (cachedKickVolHook.max || 1)]);
          else if (cachedKickVolHook.type === 'percent') cachedKickVolHook.dispatch(percent);
          else cachedKickVolHook.dispatch(normalizedVol);
          return true;
        } catch (e) { cachedKickVolHook = null; }
      }
      if (invokeKickVolumeSlider(percent)) return true;

      const rootCandidates = [
        document.querySelector('div[data-testid="volume-slider"]'),
        document.querySelector('.volume-slider'),
        document.querySelector('div[data-testid="player-controls"]'),
        document.querySelector('#channel-player')
      ].filter(Boolean);

      for (const root of rootCandidates) {
        const fiberKey = Object.keys(root).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$') || k.startsWith('__reactProps$'));
        if (!fiberKey || !root[fiberKey]) continue;

        let success = false;
        searchFiberTree(fiberKey.startsWith('__reactProps$') ? { memoizedProps: root[fiberKey] } : root[fiberKey], (node) => {
          const props = node.memoizedProps;
          if (props && typeof props === 'object') {
            const volSetters = ['setVolume', 'onVolumeChange', 'handleVolumeChange', 'setVolumeLevel'];
            for (const name of volSetters) {
              if (typeof props[name] === 'function') {
                try {
                  props[name](normalizedVol);
                  cachedKickVolSetter = props[name];
                  cachedKickVolOwner = root;
                  success = true;
                  return true;
                } catch (e) {}
              }
            }
          }
          return false;
        }, 80);
        if (success) return true;
      }
      return false;
    },
    syncKickPlayerVolume(percent) {
      try {
        const { video } = findVideoAndPlayer();
        const validPercent = Math.max(0, Math.min(100, Math.round(percent)));
        const normalizedVol = validPercent / 100;
        const reactInvoked = this.findAndInvokeReactVolume(validPercent);

        if (video) {
          video.muted = (validPercent === 0);
        }

        const sliders = document.querySelectorAll('input[type="range"][aria-label*="volume" i], input[type="range"][aria-label*="ses" i], [data-testid="volume-slider"] input');
        sliders.forEach(slider => {
          const max = Number(slider.max || 100), min = Number(slider.min || 0);
          setReactInputValue(slider, min + normalizedVol * (max - min));
          slider.style.setProperty('--slider-fill', `${validPercent}%`);
        });

        const ivs = this.findIvsPlayer(video);
        if (ivs) {
          if (typeof ivs.setVolume === 'function') ivs.setVolume(normalizedVol);
          if (typeof ivs.setMuted === 'function') ivs.setMuted(validPercent === 0);
        }
        addDiagnosticLog('INFO', 'KICK_VOLUME_SYNC', {
          reactInvoked: reactInvoked ? 1 : 0,
          ivsInvoked: ivs && typeof ivs.setVolume === 'function' ? 1 : 0
        });
      } catch (e) { addDiagnosticLog('WARN', 'KICK_SYNC_FAILED'); }
    },
    syncKickPlayerSpeed(rate) {
      try {
        clearTimeout(kickSpeedUiTimer);
        const { video } = findVideoAndPlayer();
        const ivs = this.findIvsPlayer(video);
        if (ivs && typeof ivs.setPlaybackRate === 'function') ivs.setPlaybackRate(rate);
        const reactInvoked = this.findAndInvokeReactSpeed(rate);
        if (!reactInvoked && this.isVodPage()) scheduleKickSpeedUi(rate);
        if (video) {
          video.playbackRate = rate;
          video.defaultPlaybackRate = rate;
          video.dispatchEvent(new Event('ratechange', { bubbles: true }));
        }
        addDiagnosticLog('INFO', 'KICK_SPEED_SYNC', {
          reactInvoked: reactInvoked ? 1 : 0,
          ivsInvoked: ivs && typeof ivs.setPlaybackRate === 'function' ? 1 : 0
        });
      } catch (e) { addDiagnosticLog('WARN', 'KICK_SYNC_FAILED'); }
    },
    triggerKickUiQuality(targetLabel) {
      try {
        if (!targetLabel) return;
        const digits = (targetLabel.match(/\d+/) || [''])[0];
        const settingsBtn = document.querySelector('[data-testid="player-settings-button"], [data-testid="settings-button"]');
        if (!settingsBtn) return;
        simulateFullPointerClick(settingsBtn);
        setTimeout(() => {
          const popoverContainers = Array.from(document.querySelectorAll('div[data-radix-popper-content-wrapper], div[data-radix-portal] div[role="menu"]'));
          for (const cont of popoverContainers) {
            const items = Array.from(cont.querySelectorAll('button, div[role="menuitem"], span, div'));
            const match = items.find(el => {
              const txt = (el.textContent || '').trim().toLowerCase();
              return txt.length <= 25 && digits && txt.includes(digits);
            });
            if (match) { simulateFullPointerClick(match); break; }
          }
        }, 120);
      } catch (e) {}
    },
    getQualities(video) {
      const results = [];
      const ivs = this.findIvsPlayer(video);
      if (ivs && typeof ivs.getQualities === 'function') {
        try {
          const qList = ivs.getQualities();
          if (Array.isArray(qList) && qList.length > 0) {
            qList.slice(0, 128).forEach((q, idx) => {
              const key = ivsQualityKey(q); if (!key || (!q.height && !q.bitrate)) return;
              const h = q.height || 0;
              results.push({ id: `ivs_${key}`, index: idx, label: h ? `${h}p` : `${(q.bitrate / 1000000).toFixed(1)} Mb/sn`,
                height: h, bitrate: q.bitrate || 0, qualityApi: 'ivs', raw: q });
            });
            return results.sort((a, b) => (b.height || 0) - (a.height || 0));
          }
        } catch (e) {}
      }
      return []; // No guessed renditions when the selected player has no inventory.
    },
    applyQuality(targetItem, video) {
      const ivs = this.findIvsPlayer(video);
      if (ivs && typeof ivs.getQualities === 'function') {
        try {
          const qList = ivs.getQualities();
          const key = ivsQualityKey(targetItem.raw);
          const targetQuality = key && Array.isArray(qList) ? qList.find(q => ivsQualityKey(q) === key) : null;
          if (!targetQuality || typeof ivs.setQuality !== 'function') return false;
          ivs.setQuality(targetQuality);
          return true;
        } catch (e) {}
      }
      return false;
    }
  };

