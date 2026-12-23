  let hudPlacement = null; // Stays null until the user moves the panel.
  function setHudPlacement(placement) { hudPlacement = placement; }
  let hudPlacementResyncUntil = 0; // A fullscreen change can report its final viewport just after the handover.
  function expectHudPlacementResync() { hudPlacementResyncUntil = Date.now() + 1500; }
  let topBeforeNoVideoAlert = null;
  // The alert makes the panel taller. A low panel moves up to stay on screen and returns once the alert clears.
  function setNoVideoAlertVisible(show) {
    const alert = document.getElementById('pvc-no-video-alert'), next = show ? 'block' : 'none';
    if (!alert || alert.style.display === next) return;
    const popup = document.getElementById('pvc-controller-popup');
    const before = popup?.getBoundingClientRect().top;
    alert.style.display = next;
    if (!popup || popup.style.display === 'none') return;
    if (show) {
      clampPopupToViewport(popup);
      topBeforeNoVideoAlert = popup.getBoundingClientRect().top !== before ? before : null;
    } else if (topBeforeNoVideoAlert !== null) {
      popup.style.setProperty('top', `${Math.round(topBeforeNoVideoAlert)}px`, 'important');
      topBeforeNoVideoAlert = null;
      clampPopupToViewport(popup);
    }
  }

  // =========================================================================
  // 🧲 MIKNATISLI KENAR HİZALAMA (MAGNETIC EDGE SNAPPING) & VIEWPORT CLAMPING (MADDE 9)
  // =========================================================================
  const SNAP_THRESHOLD = 16;
  const EDGE_MARGIN = 12;
  const HUD_DEFAULT_TOP = 16;   // Araç çubuğu simgesinin hemen altı (sayfa içeriğinin üst kenarı)
  const HUD_RAIL_RIGHT = 16;    // Normal modda sağ ray: sağ kenardan boşluk

  function isFullscreenMode() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  }

  // Açılış sağ üsttedir; kullanıcı her iki modda da paneli yatay/dikey taşıyabilir.
  function resetPopupToDefaultPosition(popup) {
    if (!popup || isFullscreenMode()) return;
    hudPlacement = null; topBeforeNoVideoAlert = null;
    popup.style.setProperty('top', `${HUD_DEFAULT_TOP}px`, 'important');
    popup.style.setProperty('right', `${HUD_RAIL_RIGHT}px`, 'important');
    popup.style.setProperty('left', 'auto', 'important');
    popup.style.setProperty('bottom', 'auto', 'important');
  }

  // The part of the window the page shows, without a classic (always visible) scroll bar. With
  // innerWidth a panel could slide under the scroll bar, and its default corner gap would look 15 px wider.
  function visibleViewport() {
    const root = document.compatMode === 'BackCompat' ? document.body : document.documentElement;
    const innerW = window.innerWidth || 0, innerH = window.innerHeight || 0;
    const width = root?.clientWidth || innerW, height = root?.clientHeight || innerH;
    return { width: innerW ? Math.min(width, innerW) : width, height: innerH ? Math.min(height, innerH) : height };
  }

  function clampPopupToViewport(popup) {
    const target = popup || document.getElementById('pvc-controller-popup');
    if (!target || target.style.display === 'none') return;

    const { width: vw, height: vh } = visibleViewport();
    const rect = target.getBoundingClientRect();
    const w = rect.width || target.offsetWidth || 320;
    const h = rect.height || target.offsetHeight || 200;

    let newLeft = rect.left;
    let newTop = rect.top;

    if (newLeft < EDGE_MARGIN) newLeft = EDGE_MARGIN;
    if (newLeft + w > vw - EDGE_MARGIN) newLeft = Math.max(EDGE_MARGIN, vw - w - EDGE_MARGIN);
    if (newTop < EDGE_MARGIN) newTop = EDGE_MARGIN;
    if (newTop + h > vh - EDGE_MARGIN) newTop = Math.max(EDGE_MARGIN, vh - h - EDGE_MARGIN);

    target.style.setProperty('left', `${Math.round(newLeft)}px`, 'important');
    target.style.setProperty('top', `${Math.round(newTop)}px`, 'important');
    target.style.setProperty('right', 'auto', 'important');
    target.style.setProperty('bottom', 'auto', 'important');
  }

  window.addEventListener('resize', () => {
    const popup = document.getElementById('pvc-controller-popup');
    if (!popup) return;
    if (hudPlacement && Date.now() < hudPlacementResyncUntil) applyHudPlacement(popup);
    else clampPopupToViewport(popup);
  });

  // The normal and fullscreen panels of an embedded player are separate elements in separate
  // documents, so their shared place travels as a ratio of the free viewport space.
  function hudFreeSpace(rect) {
    const { width: vw, height: vh } = visibleViewport();
    return { x: Math.max(0, vw - rect.width - 2 * EDGE_MARGIN), y: Math.max(0, vh - rect.height - 2 * EDGE_MARGIN) };
  }
  function rememberHudPlacement(popup) {
    topBeforeNoVideoAlert = null; // The user's new place wins over an earlier automatic move.
    const rect = popup.getBoundingClientRect(), free = hudFreeSpace(rect);
    const ratio = (start, span) => span > 0 ? Math.round(Math.max(0, Math.min(1, (start - EDGE_MARGIN) / span)) * 1000) / 1000 : 0;
    hudPlacement = { x: ratio(rect.left, free.x), y: ratio(rect.top, free.y) };
    if (remotePresentation) remoteControl('hud-placement', hudPlacement);
    else announceEvent('frameStateChanged');
  }
  function applyHudPlacement(popup) {
    if (!hudPlacement || !popup || popup.style.display === 'none') return;
    const free = hudFreeSpace(popup.getBoundingClientRect());
    popup.style.setProperty('left', `${Math.round(EDGE_MARGIN + hudPlacement.x * free.x)}px`, 'important');
    popup.style.setProperty('top', `${Math.round(EDGE_MARGIN + hudPlacement.y * free.y)}px`, 'important');
    popup.style.setProperty('right', 'auto', 'important');
    popup.style.setProperty('bottom', 'auto', 'important');
    clampPopupToViewport(popup);
  }

  function makeDraggable(popup, header) {
    // Not: HUD üzerindeki olay izolasyonu (stopPropagation) 'mouseup' olayını document'a ulaştırmaz.
    // Bu yüzden bırakma olayları window üzerinde YAKALAMA (capture) aşamasında dinlenir; böylece HUD fareye yapışıp kalmaz.
    header.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, select, textarea, label')) return;

      e.preventDefault(); // Yerel metin/resim sürüklemesini engelle
      resetIdleTimer(popup);

      const rect = popup.getBoundingClientRect();
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const startLeft = rect.left;
      const startTop = rect.top;
      let ended = false;

      document.body.style.userSelect = 'none';
      popup.classList.add('pvc-dragging');

      const onMouseMove = (moveEvent) => {
        if (ended) return;
        // Fare düğmesi başka bir yerde (pencere dışı, sekme değişimi vb.) bırakıldıysa sürüklemeyi bitir
        if (moveEvent.buttons === 0) { endDrag(); return; }
        resetIdleTimer(popup);

        const { width: vw, height: vh } = visibleViewport();
        const w = popup.offsetWidth || 320;
        const h = popup.offsetHeight || 200;

        let candidateTop = startTop + (moveEvent.clientY - startClientY);
        let snapped = false;

        // Dikey mıknatıslı kenar yakalama (üst / alt)
        if (Math.abs(candidateTop - EDGE_MARGIN) <= SNAP_THRESHOLD) {
          candidateTop = EDGE_MARGIN;
          snapped = true;
        } else if (Math.abs((vh - h - EDGE_MARGIN) - candidateTop) <= SNAP_THRESHOLD) {
          candidateTop = vh - h - EDGE_MARGIN;
          snapped = true;
        }
        candidateTop = Math.max(EDGE_MARGIN, Math.min(vh - h - EDGE_MARGIN, candidateTop));
        popup.style.setProperty('top', `${Math.round(candidateTop)}px`, 'important');
        popup.style.setProperty('bottom', 'auto', 'important');

        {
          // Both embedded and fullscreen HUDs can move away from native player controls.
          let candidateLeft = startLeft + (moveEvent.clientX - startClientX);
          if (Math.abs(candidateLeft - EDGE_MARGIN) <= SNAP_THRESHOLD) {
            candidateLeft = EDGE_MARGIN;
            snapped = true;
          } else if (Math.abs((vw - w - EDGE_MARGIN) - candidateLeft) <= SNAP_THRESHOLD) {
            candidateLeft = vw - w - EDGE_MARGIN;
            snapped = true;
          }
          candidateLeft = Math.max(EDGE_MARGIN, Math.min(vw - w - EDGE_MARGIN, candidateLeft));
          popup.style.setProperty('left', `${Math.round(candidateLeft)}px`, 'important');
          popup.style.setProperty('right', 'auto', 'important');
        }

        popup.classList.toggle('pvc-snapped-edge', snapped);
      };

      const endDrag = () => {
        if (ended) return;
        ended = true;
        popup.classList.remove('pvc-dragging');
        setTimeout(() => popup.classList.remove('pvc-snapped-edge'), 350);
        document.body.style.userSelect = '';
        window.removeEventListener('mousemove', onMouseMove, true);
        window.removeEventListener('mouseup', endDrag, true);
        window.removeEventListener('pointerup', endDrag, true);
        window.removeEventListener('pointercancel', endDrag, true);
        window.removeEventListener('blur', endDrag, true);
        const moved = popup.getBoundingClientRect();
        if (moved.left !== startLeft || moved.top !== startTop) rememberHudPlacement(popup);
      };

      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', endDrag, true);
      window.addEventListener('pointerup', endDrag, true);
      window.addEventListener('pointercancel', endDrag, true);
      window.addEventListener('blur', endDrag, true);
    });
  }

