  // LOOP CONTROLS (Y4): the chip after Seek and its popover. The frame that owns the video runs the engine;
  // a presenting top panel only sends commands and shows the frame's numbers.
  let loopDrag = null, remoteLoopNotice = { owner: '', id: 0 };
  function loopCommand(op, value = 0) {
    if (remotePresentation) { remoteControl('loop', { op, value }); return; }
    const { video, player } = findVideoAndPlayer();
    loopEngine.apply(op, value, video, player);
  }
  function loopChanged() {
    updateLoopControls();
    if (remoteSourceSession) publishRemoteSourceState();
  }
  function currentLoopView() {
    if (remotePresentation) return { ...remotePresentation.loop, available: remotePresentation.loop.duration > 0 };
    return loopEngine.view(findVideoAndPlayer().video);
  }
  function loopFrameState(video) {
    const view = loopEngine.view(video), clamp = value => value >= 0 ? Math.min(864000, value) : -1;
    return { mode: view.mode, paused: view.paused, a: clamp(view.a), b: clamp(view.b), repeats: Math.min(1000000, view.repeats), duration: clamp(view.duration),
      clock: clamp(view.clock), notice: view.notice, noticeId: view.noticeId };
  }
  // The frame's own toast is hidden while the top panel presents it, so the top says why the loop stopped.
  function renderRemoteLoop(state) {
    const loop = state.loop;
    if (remoteLoopNotice.owner === state.owner && loop.noticeId !== remoteLoopNotice.id && loop.notice !== 'none') showToast(LOOP_NOTICES[loop.notice]);
    remoteLoopNotice = { owner: state.owner, id: loop.noticeId };
  }
  function paintLoopBar(view, moving = {}) {
    const length = view.duration > 0 ? view.duration : 0, at = point => moving[point] ?? view[point];
    const place = (node, time) => { if (!node) return; node.hidden = !(length && time >= 0); if (!node.hidden) node.style.left = `${(Math.min(length, time) / length) * 100}%`; };
    const a = at('a'), b = at('b'), fill = document.getElementById('pvc-tb-loop-fill');
    place(document.getElementById('pvc-tb-loop-head'), view.clock);
    for (const [point, time] of [['a', a], ['b', b]]) {
      const handle = document.getElementById(`pvc-tb-loop-handle-${point}`);
      place(handle, time);
      if (handle && !handle.hidden) {
        handle.setAttribute('aria-valuemax', String(Math.round(length))); handle.setAttribute('aria-valuenow', String(Math.round(time)));
        handle.setAttribute('aria-valuetext', formatLoopTime(time));
      }
    }
    if (fill) {
      fill.hidden = !(length && a >= 0 && b >= 0);
      if (!fill.hidden) { const from = Math.min(a, b), to = Math.max(a, b); fill.style.left = `${(from / length) * 100}%`; fill.style.width = `${((to - from) / length) * 100}%`; }
    }
  }
  function updateLoopControls() {
    const chip = document.getElementById('pvc-tb-loop');
    if (!chip || !toolbarShown && !easyReadShown()) return;
    const byId = id => document.getElementById(id), view = currentLoopView();
    const text = (id, value) => { const node = byId(id); if (node && node.textContent !== value) node.textContent = value; };
    chip.hidden = !view.available;
    if (!view.available && toolbarOpenPopover?.panel.id === 'pvc-tb-pop-loop') closeToolbarPopover();
    const whole = view.mode === 'whole', hasA = view.a >= 0, hasB = view.b >= 0;
    // The repeat icon (v0.8.8.1): pressed while a loop runs; with one point or none it does nothing and looks dimmed.
    const running = view.mode !== 'off' && !view.paused, canToggle = view.mode !== 'off', icon = byId('pvc-tb-loop-menu');
    if (icon) {
      icon.classList.toggle('pvc-tb-on', running); icon.setAttribute('aria-pressed', String(running)); icon.setAttribute('aria-disabled', String(!canToggle));
      setUiTip(icon, !canToggle ? 'Döngü' : running ? 'Döngüyü duraklat (A ve B kalır)' : 'Döngüyü sürdür');
    }
    byId('pvc-tb-loop-bar')?.classList.toggle('pvc-tb-loop-paused', !!view.paused);
    byId('pvc-tb-loop-times').hidden = whole; byId('pvc-tb-loop-whole').hidden = !whole;
    for (const [point, set] of [['a', hasA], ['b', hasB]]) {
      const time = formatLoopTime(view[point]);
      text(`pvc-tb-loop-${point}`, time); text(`pvc-tb-loop-${point}-time`, time);
      byId(`pvc-tb-loop-${point}`)?.classList.toggle('pvc-tb-loop-unset', !set);
      for (const op of [`nudge-${point}`, `clear-${point}`]) document.querySelectorAll(`#pvc-controller-popup [data-pvc-loop="${op}"]`).forEach(button => { button.disabled = !set; });
    }
    const wholeOption = byId('pvc-tb-loop-whole-opt');
    if (wholeOption) { wholeOption.classList.toggle('pvc-tb-on', whole); wholeOption.setAttribute('aria-pressed', String(whole)); }
    const summary = view.mode === 'ab' ? (view.paused ? `${Math.round(view.b - view.a)} sn · duraklatıldı` : `${Math.round(view.b - view.a)} sn · ${view.repeats} kez tekrarlandı`)
      : whole ? (view.paused ? 'Tüm video · duraklatıldı' : `Tüm video · ${view.repeats} kez tekrarlandı`) : hasA || hasB ? 'Diğer noktayı işaretleyin' : 'Ayarlanmadı';
    setUiText(byId('pvc-tb-loop-summary'), summary);
    const clear = byId('pvc-tb-loop-clear'); if (clear) clear.disabled = view.mode === 'off' && !hasA && !hasB;
    // Easy-read has no chip: its badge says what the loop is doing and a button takes the repeat icon's place.
    const toggle = byId('pvc-tb-loop-toggle');
    if (toggle) {
      toggle.hidden = toolbarShown || !canToggle; toggle.classList.toggle('pvc-tb-on', running);
      setUiText(toggle, running ? 'Duraklat' : 'Sürdür');
    }
    if (!toolbarShown) {
      const section = byId('pvc-section-loop');
      if (section && section.hidden === view.available) section.hidden = !view.available;
      setUiText(byId('pvc-hdr-loop-badge'), view.mode !== 'off' && view.paused ? 'Duraklatıldı' : whole ? 'Tüm video'
        : hasA || hasB ? `${formatLoopTime(view.a)} – ${formatLoopTime(view.b)}` : 'Kapalı');
    }
    if (!loopDrag) paintLoopBar(view);
  }
  // A and B handles: drag to move (the time is sent on release), arrow keys move one second.
  function bindLoopBar(bar) {
    if (!bar) return;
    const timeAt = clientX => {
      const box = bar.getBoundingClientRect(), view = currentLoopView();
      return view.duration > 0 && box.width > 0 ? Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * view.duration : null;
    };
    for (const handle of bar.querySelectorAll('[data-pvc-loop-point]')) {
      const point = handle.getAttribute('data-pvc-loop-point');
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || loopDrag) return;
        event.preventDefault(); event.stopPropagation();
        handle.setPointerCapture?.(event.pointerId);
        loopDrag = { pointerId: event.pointerId, time: null };
      });
      handle.addEventListener('pointermove', event => {
        if (loopDrag?.pointerId !== event.pointerId) return;
        const time = timeAt(event.clientX); if (time === null) return;
        loopDrag.time = time; paintLoopBar(currentLoopView(), { [point]: time });
      });
      const end = event => {
        if (loopDrag?.pointerId !== event.pointerId) return;
        const { time } = loopDrag; loopDrag = null;
        if (time !== null && event.type === 'pointerup') loopCommand(`set-${point}`, Math.round(time * 10) / 10);
        updateLoopControls();
      };
      handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
      handle.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
        if (!step) return;
        event.preventDefault(); event.stopPropagation(); loopCommand(`nudge-${point}`, step);
      });
    }
  }
  // END LOOP CONTROLS

