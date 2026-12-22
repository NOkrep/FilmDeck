  // UI TOOLTIP: own code. One element inside the panel, driven by data-pvc-tip; text only.
  // Timers and window listeners exist only while it is opening or open.
  const TOOLTIP_DELAY_MS = 400, TOOLTIP_SKIP_WINDOW_MS = 300, TOOLTIP_HIDE_GRACE_MS = 120, TOOLTIP_FOLLOW_MS = 200;
  const TOOLTIP_LONG_PRESS_MS = 500, TOOLTIP_TOUCH_SLOP_PX = 10, TOOLTIP_MARGIN_PX = 8;
  const ADAPTER_TIERS = { KickAdapter: 1, TrtAdapter: 1, NowTvAdapter: 1, PuhuTvAdapter: 1, YouTubeAdapter: 2, VideoJsAdapter: 2,
    HlsJsAdapter: 2, ShakaPlayerAdapter: 2, DashJsAdapter: 2, GenericAdapter: 3 };
  const ADAPTER_TIER_TIPS = {
    1: 'Siteye özel bağlantı: hız, ses ve kalite sitenin kendi oynatıcısı üzerinden kontrol edilir.',
    2: 'Oynatıcı kütüphanesi bağlantısı: kalite listesi oynatıcının bildirdiği seviyelerden gelir.',
    3: 'Evrensel mod: yalnız sayfadaki video öğesi kontrol edilir; kalite seçeneği olmayabilir.'
  };
  const QUALITY_STATUS_TIPS = {
    pending: 'İstek oynatıcıya iletildi, sonucu bekleniyor.',
    confirmed: 'Oynatıcı bu seçimi doğruladı.',
    'decoded-match': 'Oynatılan görüntünün çözünürlüğü istenenle eşleşiyor.',
    'rendition-confirmed': 'Oynatıcı bu seviyeyi seçti; görüntünün değiştiği henüz görülmedi.',
    'timed-out': 'Görüntü beklenen sürede istenen kaliteye geçmedi. Oynatıcı yine de sonradan geçebilir.',
    rejected: 'Oynatıcı bu seçimi uygulamadı.'
  };
  const adapterTip = name => ADAPTER_TIER_TIPS[ADAPTER_TIERS[name]] || null;
  const qualityChipTip = (base, status) => QUALITY_STATUS_TIPS[status] || base || null;
  function setUiTip(element, source) {
    if (!element || element.__nokTipSource === (source || null)) return;
    element.__nokTipSource = source || null;
    if (source) setUiAttribute(element, 'data-pvc-tip', source);
    else element.removeAttribute('data-pvc-tip');
  }
  // For a status that is not a control: reachable by keyboard only while it has something to explain.
  function setUiTipStop(element, source) {
    if (!element) return;
    setUiTip(element, source);
    if (source) element.setAttribute('tabindex', '0'); else element.removeAttribute('tabindex');
  }
  function tooltipPosition(target, size, viewport, margin = TOOLTIP_MARGIN_PX) {
    const clamp = (value, min, max) => Math.max(min, Math.min(value, Math.max(min, max)));
    const fitsAbove = target.top - size.height - margin >= margin;
    const below = !fitsAbove && viewport.height - target.bottom > target.top;
    const top = clamp(below ? target.bottom + margin : target.top - size.height - margin, margin, viewport.height - size.height - margin);
    const center = target.left + target.width / 2;
    const left = clamp(center - size.width / 2, margin, viewport.width - size.width - margin);
    return { left, top, below, originX: Math.max(0, Math.min(size.width, center - left)) };
  }
  function bindTooltips(popup) {
    const tip = document.createElement('div');
    tip.id = 'pvc-tooltip'; tip.className = 'pvc-tooltip'; tip.hidden = true;
    tip.setAttribute('role', 'tooltip'); tip.setAttribute('data-pvc-i18n-skip', '');
    popup.appendChild(tip);
    let opener = null, showTimer = null, hideTimer = null, followTimer = null, closedAt = -Infinity, suppressed = null, press = null, pressFired = false;
    const tipOwner = node => node?.closest?.('[data-pvc-tip]') || null;
    const isOpen = () => !tip.hidden;
    const cancelShow = () => { clearTimeout(showTimer); showTimer = null; };
    const cancelHide = () => { clearTimeout(hideTimer); hideTimer = null; };
    function place() {
      const at = tooltipPosition(opener.getBoundingClientRect(), { width: tip.offsetWidth, height: tip.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
      tip.style.setProperty('left', `${at.left}px`, 'important');
      tip.style.setProperty('top', `${at.top}px`, 'important');
      tip.style.setProperty('transform-origin', `${at.originX}px ${at.below ? 'top' : 'bottom'}`, 'important');
    }
    // While open it follows scrolling, a changing explanation and a target that disappears.
    function follow() {
      followTimer = null;
      if (!isOpen()) return;
      const text = opener.getAttribute('data-pvc-tip');
      if (!text || !opener.isConnected || !opener.getClientRects().length || popup.style.display === 'none' || popup.classList.contains('pvc-idle-hidden')) { close(); return; }
      if (tip.textContent !== text) tip.textContent = text;
      place();
      followTimer = setTimeout(follow, TOOLTIP_FOLLOW_MS);
    }
    function open(node, instant) {
      cancelShow(); cancelHide();
      const text = node.getAttribute('data-pvc-tip');
      if (!text) return;
      if (isOpen()) opener.removeAttribute('aria-describedby');
      else {
        window.addEventListener('keydown', onKey, true);
        document.addEventListener('pointerdown', onOutside, true);
        followTimer = setTimeout(follow, TOOLTIP_FOLLOW_MS);
      }
      opener = node; suppressed = null;
      tip.textContent = text;
      tip.toggleAttribute('data-instant', instant);
      tip.removeAttribute('data-open');
      tip.hidden = false;
      place();
      node.setAttribute('aria-describedby', tip.id);
      void tip.offsetWidth; // The start state must be painted for the entrance to run.
      tip.setAttribute('data-open', '');
    }
    function close() {
      cancelShow(); cancelHide();
      if (!isOpen()) return;
      clearTimeout(followTimer); followTimer = null;
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onOutside, true);
      opener.removeAttribute('aria-describedby');
      tip.hidden = true; tip.removeAttribute('data-open');
      closedAt = performance.now();
    }
    function onKey(event) {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.stopPropagation();
      suppressed = opener; close();
    }
    function onOutside(event) {
      if (!tip.contains(event.target) && !opener?.contains(event.target)) close();
    }
    const scheduleClose = () => {
      cancelShow();
      if (!isOpen() || hideTimer !== null || opener.matches(':focus-visible')) return;
      hideTimer = setTimeout(close, TOOLTIP_HIDE_GRACE_MS);
    };
    popup.addEventListener('pointerover', event => {
      if (event.pointerType === 'touch') return;
      if (tip.contains(event.target)) { cancelHide(); return; }
      const node = tipOwner(event.target);
      if (!node) { scheduleClose(); return; }
      if (node === suppressed) return;
      if (node === opener && isOpen()) { cancelHide(); return; }
      cancelHide(); cancelShow();
      // Moving between neighbours feels instant once the first one has been waited for.
      if (isOpen() || performance.now() - closedAt < TOOLTIP_SKIP_WINDOW_MS) open(node, true);
      else showTimer = setTimeout(() => open(node, false), TOOLTIP_DELAY_MS);
    });
    popup.addEventListener('pointerout', event => {
      if (event.pointerType === 'touch') return;
      const to = event.relatedTarget;
      if (suppressed && !suppressed.contains(to)) suppressed = null;
      if (to && (tip.contains(to) || (isOpen() && opener.contains(to)))) return;
      scheduleClose();
    });
    const endPress = () => {
      if (!press) return;
      clearTimeout(press.timer); popup.removeEventListener('pointermove', onPressMove); press = null;
    };
    function onPressMove(event) {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > TOOLTIP_TOUCH_SLOP_PX) endPress();
    }
    popup.addEventListener('pointerdown', event => {
      const node = tipOwner(event.target);
      if (event.pointerType !== 'touch') {
        cancelShow();
        if (node) { close(); suppressed = node; }
        return;
      }
      endPress();
      pressFired = false;
      if (!node) return;
      press = { node, x: event.clientX, y: event.clientY, timer: setTimeout(() => { pressFired = true; open(node, false); }, TOOLTIP_LONG_PRESS_MS) };
      popup.addEventListener('pointermove', onPressMove);
    });
    popup.addEventListener('pointerup', event => {
      if (event.pointerType !== 'touch' || !press) return;
      const { node } = press, fired = pressFired;
      endPress();
      // A control's tap belongs to the control; a status has no other use for a tap.
      if (!fired && !node.matches('button, [role="button"], a, input, select, label')) { if (isOpen() && opener === node) close(); else open(node, false); }
    });
    popup.addEventListener('pointercancel', endPress);
    // The release of a long press must not run the button it explained.
    popup.addEventListener('click', event => {
      if (!pressFired) return;
      pressFired = false;
      event.preventDefault(); event.stopPropagation();
    }, true);
    popup.addEventListener('contextmenu', event => { if (pressFired && tipOwner(event.target)) event.preventDefault(); });
    popup.addEventListener('focusin', event => {
      if (event.target.hasAttribute?.('data-pvc-tip') && event.target.matches(':focus-visible')) open(event.target, true);
    });
    popup.addEventListener('focusout', event => {
      if (suppressed === event.target) suppressed = null;
      if (isOpen() && opener === event.target && !opener.matches(':hover')) close();
    });
  }
  // END UI TOOLTIP

