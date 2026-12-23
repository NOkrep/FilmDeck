import { uiIcon, uiLabel } from '../ui/messages.js';
import { resetIdleTimer } from '../ui/idle.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { resetVideoFilters, scheduleVideoFilterUpdate, videoFilterState } from '../features/filters.js';
import { reportAnonymousError, showPermissionsGuideModal } from '../ui/dialogs.js';

// Sections of the settings tab: filters, sources, and the footer below them.
export function panelFiltersMarkup() {
  return `
      <!-- 4. BÖLÜM: Görüntü Filtreleri & Gece Kalkanı (Madde 3) -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-filters">
        <div class="pvc-section-header" data-target="pvc-content-filters">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('sliders', 'Görüntü Filtreleri & Gece Kalkanı')}</span>
          </div>
          <span id="pvc-hdr-filter-badge" class="pvc-val-badge">Standart</span>
        </div>
        <div id="pvc-content-filters" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Parlaklık">${uiIcon('sun')}</span>
            <input type="range" id="pvc-filter-brightness" aria-label="Parlaklık" min="50" max="150" step="5" value="100" class="pvc-range-slider" title="Parlaklık (%50-%150) • Çift tıkla sıfırla" />
            <span id="pvc-val-brightness" class="pvc-slider-bound">%100</span>
          </div>
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Kontrast">${uiIcon('contrast')}</span>
            <input type="range" id="pvc-filter-contrast" aria-label="Kontrast" min="50" max="150" step="5" value="100" class="pvc-range-slider" title="Kontrast (%50-%150) • Çift tıkla sıfırla" />
            <span id="pvc-val-contrast" class="pvc-slider-bound">%100</span>
          </div>
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound" title="Doygunluk">${uiIcon('palette')}</span>
            <input type="range" id="pvc-filter-saturate" aria-label="Doygunluk" min="0" max="200" step="10" value="100" class="pvc-range-slider" title="Doygunluk (%0-%200) • Çift tıkla sıfırla" />
            <span id="pvc-val-saturate" class="pvc-slider-bound">%100</span>
          </div>
          <button id="pvc-btn-night-shield" class="pvc-switch-btn" role="switch" aria-checked="false" title="Mavi ışığı azaltan sıcak Gece Kalkanı">${uiLabel('moon', 'Gece Modu')}</button>
          <button id="pvc-btn-invert-color" class="pvc-switch-btn" role="switch" aria-checked="false" title="Renkleri ters çevir">${uiLabel('contrast', 'Ters Renk')}</button>
          <button id="pvc-btn-reset-filters" class="pvc-action-btn pvc-full-btn pvc-raise" title="Tüm filtreleri sıfırla">${uiLabel('reset', 'Sıfırla')}</button>
        </div>
      </div>
`;
}

export function panelSettingsMarkup() {
  return `
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-sources">
        <div class="pvc-section-header" id="pvc-hdr-sources" data-target="pvc-content-sources">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('signal', 'Kaynaklar')}</span>
          </div>
          <span id="pvc-hdr-sources-badge" class="pvc-val-badge" hidden></span>
        </div>
        <div id="pvc-content-sources" class="pvc-section-content"><div id="pvc-host-sources" class="pvc-er-host"></div></div>
      </div>

      <!-- Footer: Rehber/Kısayollar ve Teşhis -->
      <div class="pvc-menu-footer" id="pvc-menu-footer">
        <button id="pvc-perms-btn" class="pvc-footer-btn pvc-btn-sky pvc-raise" title="Klavye Kısayolları & İzin Rehberi">${uiLabel('keyboard', 'Kısayollar')}</button>
        <button id="pvc-report-err-btn" class="pvc-footer-btn pvc-btn-amber pvc-raise" title="Zenginleştirilmiş teşhis paketini aç">${uiLabel('report', 'Teşhis')}</button>
      </div>
      <div id="pvc-brand-footer" class="pvc-brand-footer pvc-hide-on-collapse" title="by NOk">
        <span class="pvc-maker-prefix">by</span>
        <span id="pvc-footer-brand-text" class="pvc-menu-title">NOk</span>
      </div>
    `;
}

export function setupPanelFilters(popup) {
  const bindFilterSlider = (id, key) => {
    const el = popup.querySelector(id);
    if (!el) return;
    el.addEventListener('input', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      videoFilterState[key] = parseInt(e.target.value, 10);
      scheduleVideoFilterUpdate();
    });
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      videoFilterState[key] = 100;
      scheduleVideoFilterUpdate();
      showToast('Filtre %100 değerine sıfırlandı');
    });
  };
  bindFilterSlider('#pvc-filter-brightness', 'brightness');
  bindFilterSlider('#pvc-filter-contrast', 'contrast');
  bindFilterSlider('#pvc-filter-saturate', 'saturate');

  popup.querySelector('#pvc-btn-night-shield').onclick = (e) => {
    e.stopPropagation();
    videoFilterState.nightShield = !videoFilterState.nightShield;
    scheduleVideoFilterUpdate();
    showToast(videoFilterState.nightShield ? 'Gece Kalkanı Aktif' : 'Gece Kalkanı Kapatıldı');
  };

  popup.querySelector('#pvc-btn-invert-color').onclick = (e) => {
    e.stopPropagation();
    videoFilterState.invert = !videoFilterState.invert;
    scheduleVideoFilterUpdate();
    showToast(videoFilterState.invert ? 'Ters Renk Modu Aktif' : 'Ters Renk Kapatıldı');
  };

  popup.querySelector('#pvc-btn-reset-filters').onclick = (e) => {
    e.stopPropagation();
    resetVideoFilters();
  };
}

export function setupPanelFooter(popup) {
  popup.querySelector('#pvc-perms-btn').onclick = (e) => {
    e.stopPropagation();
    showPermissionsGuideModal();
  };

  popup.querySelector('#pvc-report-err-btn').onclick = (e) => {
    e.stopPropagation();
    reportAnonymousError('USER_MANUAL_DIAGNOSTIC');
  };
}
