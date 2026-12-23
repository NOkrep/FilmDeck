import { EXTENSION_VERSION, FILMDECK_LOGO_URL, NOK_LOGO_URL } from '../core/intro.js';
import { localizeUi, setUiLanguage, setUiMarkup, uiIcon, uiLabel, uiLanguage } from '../ui/messages.js';
import { resetIdleTimer } from '../ui/idle.js';
import { postHudSignal, remoteControl, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { clearRemoteSession, hudCollapsed, publishRemoteSourceState, setHudCollapsed } from '../frames/remote.js';
import { updateRealtimeResolutionBadge } from '../quality/watch.js';
import { togglePictureInPicture } from '../features/pip.js';
import { seekBy, togglePlayback } from '../media/audio.js';
import { clampPopupToViewport } from '../ui/placement.js';

// Panel header: brand, language row and the summary bar of the collapsed panel.
export function panelHeaderMarkup() {
  return `
      <div id="pvc-drag-header" class="pvc-menu-header" title="Sürüklemek için basılı tutun (Kenarlara 16px yaklaşınca mıknatıslı hizalanır)">
        <div class="pvc-menu-brand" title="FilmDeck v${EXTENSION_VERSION}">
          <span id="pvc-brand-text" class="pvc-menu-title">FilmDeck</span>
        </div>
        <div class="pvc-header-actions">
          <button id="pvc-pip-btn" class="pvc-icon-btn" title="Resim İçinde Resim (PiP) Aç/Kapat (Alt+P)" aria-label="Resim İçinde Resim">${uiIcon('pip')}</button>
          <button id="pvc-collapse-btn" class="pvc-icon-btn" title="Paneli Küçült / Büyüt" aria-label="Paneli Küçült veya Büyüt">${uiIcon('minus')}</button>
          <button id="pvc-close-popup-btn" class="pvc-icon-btn pvc-close" title="Kapat (Ctrl+Shift+S)" aria-label="Denetim Masasını Kapat">${uiIcon('close')}</button>
        </div>
      </div>

      <label class="pvc-language-row" title="Dil seçimi yalnızca bu sayfa açıkken tutulur.">
        <span>${uiIcon('globe')} <span>Dil</span></span>
        <select id="pvc-language-select" aria-label="Dil">
          <option value="tr" lang="tr" data-pvc-i18n-skip>Türkçe</option>
          <option value="en" lang="en" data-pvc-i18n-skip>English</option>
        </select>
      </label>

      <!-- Küçültülmüş (Collapsed Mini-Pill) Detaylı Bilgi ve Hızlı Kontrol Barı (Madde 6) -->
      <div id="pvc-collapsed-summary-bar">
        <div class="pvc-mini-metrics-row">
          <span id="pvc-mini-res-val" style="color: var(--pvc-accent-ink, #92bfd5);">${uiLabel('video', '---')}</span>
          <span id="pvc-mini-speed-val" style="color: var(--pvc-text, #edf2f3);">${uiLabel('speed', '1.0x')}</span>
          <span id="pvc-mini-vol-val" style="color: var(--pvc-success, #34d399);">${uiLabel('volume', '%100 (S)')}</span>
          <span id="pvc-mini-adapter-val" style="color: var(--pvc-accent-ink, #92bfd5); font-size: 9.5px;"><span id="pvc-mini-drm-icon" style="display:none;">${uiIcon('shield')}</span><span data-pvc-ui-label>Generic</span></span>
        </div>
        <div class="pvc-mini-quick-controls">
          <button id="pvc-mini-seek-m10" class="pvc-action-btn" title="10s Geri">${uiLabel('rewind', '-10s')}</button>
          <button id="pvc-mini-play-pause" class="pvc-action-btn" title="Oynat / Duraklat">${uiLabel('play', 'Oynat')}</button>
          <button id="pvc-mini-seek-p10" class="pvc-action-btn" title="10s İleri">${uiLabel('forward', '+10s')}</button>
          <button id="pvc-mini-pip-btn" class="pvc-action-btn" title="PiP Aç/Kapat">${uiLabel('pip', 'PiP')}</button>
        </div>
      </div>
`;
}

export function showPanelLogos(popup) {
  // Local brand images keep a text fallback when the asset or page CSP blocks loading.
  for (const brand of [
    { selector: '.pvc-menu-brand', url: FILMDECK_LOGO_URL, alt: 'FilmDeck', className: 'pvc-product-logo', fallback: '#pvc-brand-text' },
    { selector: '#pvc-brand-footer', url: NOK_LOGO_URL, alt: 'NOk', className: 'pvc-brand-logo', fallback: '#pvc-footer-brand-text' }
  ]) {
    if (!/^(chrome|moz)-extension:\/\//.test(brand.url)) continue;
    const brandEl = popup.querySelector(brand.selector);
    if (brandEl) {
      const logoImg = document.createElement('img');
      logoImg.className = brand.className;
      logoImg.alt = brand.alt;
      logoImg.draggable = false; // Başlıktaki mousedown sürüklemesini tarayıcının yerel resim sürüklemesi bozmasın
      logoImg.addEventListener('load', () => {
        if (brand.className === 'pvc-product-logo') {
          brandEl.classList.add('pvc-product-ready');
        }
        const t = popup.querySelector(brand.fallback); if (t) t.style.display = 'none';
      });
      logoImg.addEventListener('error', () => {
        logoImg.remove();
        brandEl.classList.remove('pvc-product-ready');
        const fallback = popup.querySelector(brand.fallback);
        if (fallback) fallback.style.removeProperty('display');
      });
      logoImg.src = brand.url;
      brandEl.insertBefore(logoImg, popup.querySelector(brand.fallback));
    }
  }
}

export function setupPanelHeader(popup) {
  const languageSelect = popup.querySelector('#pvc-language-select');
  languageSelect.value = uiLanguage;
  languageSelect.addEventListener('change', e => {
    e.stopPropagation();
    setUiLanguage(languageSelect.value);
    resetIdleTimer(popup);
    clampPopupToViewport(popup);
  });

  // PiP ve Kısayol Anahtarı Butonları
  popup.querySelector('#pvc-pip-btn').onclick = (e) => {
    e.stopPropagation();
    resetIdleTimer(popup);
    togglePictureInPicture();
  };

  // Küçültülmüş Mini-Bar Hızlı Butonları (Madde 6)
  popup.querySelector('#pvc-mini-seek-m10').onclick = (e) => { e.stopPropagation(); seekBy(-10); };
  popup.querySelector('#pvc-mini-seek-p10').onclick = (e) => { e.stopPropagation(); seekBy(10); };
  popup.querySelector('#pvc-mini-pip-btn').onclick = (e) => { e.stopPropagation(); togglePictureInPicture(); };
  popup.querySelector('#pvc-mini-play-pause').onclick = (e) => {
    e.stopPropagation();
    const button = e.currentTarget, nowPaused = togglePlayback();
    if (nowPaused === null) return;
    // Rebuilt through setUiMarkup: assigning outerHTML is refused on pages with Trusted Types.
    setUiMarkup(button, uiLabel(nowPaused ? 'play' : 'pause', nowPaused ? 'Oynat' : 'Duraklat'));
    localizeUi(button);
  };

  popup.querySelector('#pvc-close-popup-btn').onclick = (e) => {
    e.stopPropagation();
    popup.style.display = 'none';
    postHudSignal('PVC_HUD_CLOSED');
    if (remotePresentation || remoteSourceSession) clearRemoteSession();
  };

  // Küçültme / Genişletme (➖ / ➕) (Madde 6)
  popup.querySelector('#pvc-collapse-btn').onclick = (e) => {
    e.stopPropagation();
    resetIdleTimer(popup);
    setHudCollapsed(!hudCollapsed);
    if (remotePresentation) remoteControl('hud-collapsed', hudCollapsed);
    else if (remoteSourceSession) publishRemoteSourceState();
    updateRealtimeResolutionBadge();
    clampPopupToViewport(popup);
  };
}
