  // LOOP ENGINE: the whole video or an A–B range on the selected video (Y4, user design 19 Dec 2026).
  // RAM only. It turns itself off when an ad starts, when the video or its source changes and when the page goes.
  const LOOP_QUICK_SECONDS = [5, 10, 30];
  const LOOP_MIN_SECONDS = 1;
  // Why the loop stopped or refused; the code also travels to the top panel in the frame state.
  const LOOP_NOTICES = Object.freeze({ ad: 'Döngü kapandı: reklam başladı.', source: 'Döngü kapandı: video değişti.',
    gap: 'A ile B arasında en az 1 saniye olmalı.', unavailable: 'Bu videoda döngü kurulamıyor.' });
  const LOOP_OPS = ['mark-a', 'mark-b', 'set-a', 'set-b', 'nudge-a', 'nudge-b', 'clear-a', 'clear-b', 'quick', 'whole', 'clear', 'toggle'];
  function formatLoopTime(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '--:--';
    const total = Math.floor(seconds), h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    const pad = value => String(value).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  // ports: now(video, player), seek(video, player, seconds), changed(reason), toast(message).
  function createLoopEngine(ports) {
    // "paused" (v0.8.8.1): the repeat icon holds a set loop without forgetting it; the range stays, nothing wraps.
    const blank = () => ({ mode: 'off', paused: false, a: null, b: null, repeats: 0, video: null, player: null, src: '', srcObject: null });
    let state = blank(), notice = 'none', noticeId = 0;
    function say(code) { notice = code; noticeId = (noticeId + 1) % 2147483647; ports.toast(LOOP_NOTICES[code]); }
    const duration = video => Number.isFinite(video?.duration) && video.duration > 0 ? video.duration : 0;
    const sameSource = () => !!state.video && state.video.isConnected !== false
      && (state.video.currentSrc || state.video.src || '') === state.src && state.video.srcObject === state.srcObject;
    function detach() {
      state.video?.removeEventListener?.('timeupdate', onTime);
      state.video?.removeEventListener?.('ended', onEnded);
    }
    // Ends the loop and forgets both points. A reason other than "user" is announced only if a loop was set.
    function stop(reason = 'user') {
      const had = state.mode !== 'off' || state.a !== null || state.b !== null;
      detach(); state = blank();
      if (had) {
        if (reason === 'ad' || reason === 'source') say(reason);
        ports.changed(reason);
      }
      return had;
    }
    function bind(video, player) {
      if (state.video === video && sameSource()) { state.player = player || null; return true; }
      if (state.video) stop('source');
      if (!video || !duration(video)) return false;
      state.video = video; state.player = player || null; state.src = video.currentSrc || video.src || ''; state.srcObject = video.srcObject || null;
      video.addEventListener('timeupdate', onTime); video.addEventListener('ended', onEnded);
      return true;
    }
    function wrap(time) {
      const video = state.video;
      ports.seek(video, state.player, time); state.repeats += 1;
      if (video.paused || video.ended) video.play?.()?.catch?.(() => {});
      ports.changed('wrap');
    }
    function onTime() {
      if (!state.video) return;
      if (!sameSource()) { stop('source'); return; }
      if (state.mode === 'ab' && !state.paused && ports.now(state.video, state.player) >= state.b) wrap(state.a);
    }
    function onEnded() {
      if (!state.video || !sameSource() || state.paused) return;
      if (state.mode === 'whole') wrap(0);
      else if (state.mode === 'ab') wrap(state.a);
    }
    // The 750 ms page watch: another selected video, a new source or an ad ends the loop.
    function check(video, player, adShowing) {
      if (!state.video) return;
      if (adShowing) stop('ad');
      else if (video !== state.video || !sameSource()) stop('source');
      else state.player = player || null;
    }
    // A or B moves to a time; the pair is kept in order and must stay at least LOOP_MIN_SECONDS apart.
    function setPoint(point, time) {
      const length = duration(state.video);
      const t = Math.max(0, Math.min(length, time));
      let a = point === 'a' ? t : state.a, b = point === 'b' ? t : state.b;
      if (a !== null && b !== null) {
        if (b < a) [a, b] = [b, a];
        if (b - a < LOOP_MIN_SECONDS) { say('gap'); return false; }
      }
      const wasRunning = state.mode === 'ab';
      state.a = a; state.b = b; state.repeats = 0;
      if (a !== null && b !== null) {
        state.mode = 'ab';
        // A paused loop only moves its points; the jump to A waits for resume.
        const now = ports.now(state.video, state.player);
        if (!state.paused && (!wasRunning || now < a || now >= b)) ports.seek(state.video, state.player, a);
      } else { state.mode = 'off'; state.paused = false; }
      return true;
    }
    // The repeat icon: pauses or resumes a set loop (A–B or whole video). With one point or none it does nothing.
    function toggle(video, player) {
      if (state.mode === 'off' || state.video !== video || !sameSource()) return false;
      state.player = player || null; state.paused = !state.paused;
      if (!state.paused && state.mode === 'ab') {
        const now = ports.now(state.video, state.player);
        if (now < state.a || now >= state.b) ports.seek(state.video, state.player, state.a);
      }
      ports.changed('user');
      return true;
    }
    function apply(op, value, video, player) {
      if (!LOOP_OPS.includes(op)) return false;
      if (op === 'toggle') return toggle(video, player);
      if (op === 'clear') { if (!stop('user')) ports.changed('user'); return true; }
      if (!bind(video, player)) { say('unavailable'); return false; }
      const now = ports.now(state.video, state.player);
      let ok = true;
      switch (op) {
        case 'mark-a': ok = setPoint('a', now); break;
        case 'mark-b': ok = setPoint('b', now); break;
        case 'set-a': case 'set-b': ok = typeof value === 'number' && Number.isFinite(value) && setPoint(op.slice(-1), value); break;
        case 'nudge-a': case 'nudge-b': {
          const point = op.slice(-1), base = state[point];
          ok = base !== null && (value === 1 || value === -1) && setPoint(point, base + value); break;
        }
        case 'clear-a': case 'clear-b': state[op.slice(-1)] = null; state.mode = 'off'; state.paused = false; state.repeats = 0; break;
        case 'quick': {
          if (!LOOP_QUICK_SECONDS.includes(value)) { ok = false; break; }
          const a = Math.max(0, now - value);
          if (now - a < LOOP_MIN_SECONDS) { say('gap'); ok = false; break; }
          state.a = a; state.b = now; state.mode = 'ab'; state.paused = false; state.repeats = 0; ports.seek(state.video, state.player, a); break;
        }
        case 'whole': {
          const on = state.mode !== 'whole';
          state.a = null; state.b = null; state.repeats = 0; state.paused = false; state.mode = on ? 'whole' : 'off'; break;
        }
      }
      if (state.mode === 'off' && state.a === null && state.b === null) { detach(); state = blank(); }
      ports.changed('user');
      return ok;
    }
    // What the panel shows; -1 means "not set" or "not known".
    function view(video) {
      const own = !!state.video && state.video === video;
      const length = duration(video);
      return {
        available: length > 0, mode: own ? state.mode : 'off', paused: own && state.paused,
        a: own && state.a !== null ? state.a : -1, b: own && state.b !== null ? state.b : -1,
        repeats: own ? state.repeats : 0, duration: length || -1,
        clock: video && length ? Math.max(0, Math.min(length, ports.now(video, null))) : -1, notice, noticeId
      };
    }
    return Object.freeze({ apply, check, stop, view, isActive: () => state.mode !== 'off' || state.a !== null || state.b !== null });
  }
  const loopEngine = createLoopEngine({
    now: (video, player) => player && typeof player.currentTime === 'function' ? Number(player.currentTime()) || 0 : video.currentTime || 0,
    seek: (video, player, time) => { if (player && typeof player.currentTime === 'function') player.currentTime(time); else video.currentTime = time; },
    changed: () => announceEvent('loopChanged'),
    toast: message => showToast(message)
  });
  // The loop's part of the state that a frame sends to the top panel.
  function loopFrameState(video) {
    const view = loopEngine.view(video), clamp = value => value >= 0 ? Math.min(864000, value) : -1;
    return { mode: view.mode, paused: view.paused, a: clamp(view.a), b: clamp(view.b), repeats: Math.min(1000000, view.repeats), duration: clamp(view.duration),
      clock: clamp(view.clock), notice: view.notice, noticeId: view.noticeId };
  }
  window.addEventListener('pagehide', () => loopEngine.stop());
  // END LOOP ENGINE

