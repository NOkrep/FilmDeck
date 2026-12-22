  function buildPvcPopup() {
    let popup = document.getElementById('pvc-controller-popup');
    if (popup) return popup;

    popup = document.createElement('div');
    popup.id = 'pvc-controller-popup';
    popup.className = 'pvc-floating-menu';
    popup.setAttribute('role', 'region');
    setUiAttribute(popup, 'aria-label', 'FilmDeck Denetim Masası');
    popup.setAttribute('tabindex', '0');

    setUiMarkup(popup, `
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

      <!-- Canlı Render Çözünürlüğü Rozeti -->
      <div id="pvc-realtime-res-container" class="pvc-info-bar" title="Oynatıcıda o an işlenen video piksel boyutu">
        ${uiWaiting('pvc-res-wait')}<span id="pvc-realtime-res-badge" class="pvc-info-value" aria-live="polite">
          ${uiLabel('video', 'Gerçek: Ölçülüyor...')}
        </span>
        <button id="pvc-refresh-res-btn" class="pvc-mini-btn pvc-mini-icon" title="Çözünürlük ve Paketleri Yenile">${uiIcon('refresh')}</button>
      </div>

      <!-- Basamaklı Adaptör Durumu & Manuel Seçici Barı -->
      <div id="pvc-adapter-bar" class="pvc-info-bar">
        <div class="pvc-info-group">
          <span class="pvc-info-label">Adaptör:</span>
          <span id="pvc-active-adapter-badge" class="pvc-val-badge">Otomatik</span>
        </div>
        <button id="pvc-change-adapter-btn" class="pvc-mini-btn pvc-raise" title="Adaptör Listesini Aç ve Değiştir">${uiLabel('chevron', 'Değiştir')}</button>
      </div>

      <label class="pvc-video-target-row"><span>Video hedefi</span><select id="pvc-video-target" aria-label="Video hedefi"><option value="auto">Otomatik seçim</option></select></label>

      <!-- DRM Koruma Rozeti -->
      <button type="button" id="pvc-drm-status-badge" class="pvc-alert pvc-alert-warning" style="display: none;">
        <span>${uiLabel('shield', 'DRM Korumalı Akış (Güvenli Mod)')}</span>
      </button>

      <!-- Sürekli kare kaybı önerisi: yalnız kullanıcı yanıtlarsa bir şey değişir -->
      <div id="pvc-frame-loss-notice" class="pvc-hide-on-collapse" role="status" style="display: none;">
        <p id="pvc-frame-loss-text"></p>
        <div class="pvc-frame-loss-actions">
          <button type="button" id="pvc-frame-loss-yes" class="pvc-chip-btn">Evet</button>
          <button type="button" id="pvc-frame-loss-no" class="pvc-chip-btn">Hayır</button>
        </div>
      </div>

      <!-- Video Bulunamadı Uyarısı -->
      <div id="pvc-no-video-alert" class="pvc-alert pvc-alert-danger" style="display: none;">
        <div class="pvc-alert-title">${uiLabel('warning', 'Aktif Oynatıcı Bekleniyor')}</div>
        <div class="pvc-alert-text">Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.</div>
        <div class="pvc-alert-actions">
          <button id="pvc-rescan-btn" class="pvc-mini-btn pvc-mini-btn-strong">${uiLabel('refresh', 'Yeniden Tara')}</button>
          <button id="pvc-quick-report-btn" class="pvc-mini-btn">${uiLabel('report', 'Teşhis Raporu')}</button>
        </div>
      </div>

      <!-- 1. BÖLÜM: Oynatma Hızı & Sarma -->
      <div class="pvc-menu-section" id="pvc-section-speed">
        <div class="pvc-section-header" data-target="pvc-content-speed">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('speed', 'Oynatma Hızı & Sarma')}</span>
          </div>
          <span id="pvc-hdr-speed-badge" class="pvc-val-badge">1.0x</span>
        </div>
        <div id="pvc-content-speed" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">0.25x</span>
            <input type="range" id="pvc-speed-slider" aria-label="Oynatma hızı" min="0.25" max="3.0" step="0.25" value="1.0" class="pvc-range-slider" title="Çift tıklayarak 1.0x değerine sıfırlayabilirsiniz ([ / ])" />
            <span class="pvc-slider-bound">3.0x</span>
          </div>
          <div class="pvc-quick-speed-buttons">
            <button class="pvc-chip-btn" data-speed="1.0">1.0x</button>
            <button class="pvc-chip-btn" data-speed="1.25">1.25x</button>
            <button class="pvc-chip-btn" data-speed="1.5">1.5x</button>
            <button class="pvc-chip-btn" data-speed="2.0">2.0x</button>
          </div>
          <div class="pvc-btn-grid-4" style="margin-top: 6px;">
            <button id="pvc-seek-m30" class="pvc-action-btn">${uiLabel('rewind', '-30s')}</button>
            <button id="pvc-seek-m10" class="pvc-action-btn">${uiLabel('rewind', '-10s')}</button>
            <button id="pvc-seek-p10" class="pvc-action-btn">${uiLabel('forward', '+10s')}</button>
            <button id="pvc-seek-p30" class="pvc-action-btn">${uiLabel('forward', '+30s')}</button>
          </div>
        </div>
      </div>

      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-loop" hidden>
        <div class="pvc-section-header" data-target="pvc-content-loop">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('repeat', 'Döngü')}</span>
          </div>
          <span id="pvc-hdr-loop-badge" class="pvc-val-badge"></span>
        </div>
        <div id="pvc-content-loop" class="pvc-section-content"><div id="pvc-host-loop" class="pvc-er-host"></div></div>
      </div>

      <!-- 2. BÖLÜM: Ses Düzeyi (%0 - %300 Booster) & Stereo/Mono (Madde 8) -->
      <div class="pvc-menu-section" id="pvc-section-audio">
        <div class="pvc-section-header" data-target="pvc-content-audio">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('volume', 'Ses Seviyesi & Kanallar')}</span>
          </div>
          <div style="display: flex; gap: 4px; align-items: center;">
            <span id="pvc-hdr-audio-badge" class="pvc-val-badge">STEREO</span>
            <span id="pvc-hdr-volume-badge" class="pvc-val-badge">%100</span>
          </div>
        </div>
        <div id="pvc-content-audio" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">%0</span>
            <input type="range" id="pvc-volume-slider" aria-label="Ses" min="0" max="300" step="5" value="100" class="pvc-range-slider pvc-gain-normal" title="Ses (%0-%300 Güçlendirici) • Çift tıklayarak %100'e sıfırlayın" />
            <span class="pvc-slider-bound" style="color: var(--pvc-danger, #f43f5e);" title="Maksimum %300 Ses Güçlendirici">%300</span>
          </div>
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; margin-top: 4px;">
            <div class="pvc-quick-speed-buttons" style="flex: 1 1 100%;">
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="0">%0</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="100">%100</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="200">%200</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="300">%300</button>
            </div>
            <div class="pvc-segment" role="group" aria-label="Ses kanalı">
              <button id="pvc-audio-stereo-btn" class="pvc-audio-mode-btn pvc-audio-active" title="Stereo (M)">${uiLabel('headphones', 'Stereo')}</button>
              <button id="pvc-audio-mono-btn" class="pvc-audio-mode-btn" title="Mono (M)">${uiLabel('monoSource', 'Mono')}</button>
            </div>
          </div>
          <label id="pvc-audio-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Ses parçası</span><select id="pvc-audio-tracks-select" aria-label="Ses parçası"></select></label>
        </div>
      </div>

      <!-- 3. BÖLÜM: Akış Paket Kaliteleri -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-quality">
        <div class="pvc-section-header" data-target="pvc-content-quality">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('video', 'Akış Paket Kaliteleri')}</span>
          </div>
          <span id="pvc-quality-count-badge" class="pvc-val-badge">Paketler...</span>
        </div>
        <div id="pvc-content-quality" class="pvc-section-content">
          <div id="pvc-dynamic-quality-container" class="pvc-quality-chips"></div>
          <div class="pvc-wait-row">${uiWaiting('pvc-quality-wait')}<p id="pvc-quality-status" class="pvc-settings-note" aria-live="polite">Kalite isteği yok.</p></div>
          <button type="button" id="pvc-puhu-retry-source-btn" class="pvc-action-btn pvc-raise" hidden title="Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.">${uiLabel('refresh', '1080p kaynağını yeniden dene')}${uiWaiting('pvc-puhu-retry-wait')}</button>
        </div>
      </div>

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

      <!-- 5. BÖLÜM: Bellek İçi Harici Altyazı (.srt / .vtt) & Senkron (Madde 4) -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-subtitles">
        <div class="pvc-section-header" data-target="pvc-content-subtitles">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('subtitles', 'Harici Altyazı & Senkron')}</span>
          </div>
          <span id="pvc-sub-offset-badge" class="pvc-val-badge">0ms</span>
        </div>
        <div id="pvc-content-subtitles" class="pvc-section-content">
          <input type="file" id="pvc-sub-file-input" accept=".srt,.vtt" style="display: none !important;" />
          <button id="pvc-sub-load-btn" class="pvc-action-btn pvc-full-btn pvc-raise" title="RAM üzerinden .srt veya .vtt dosyası yükle">${uiLabel('folder', '.SRT / .VTT Yükle')}</button>
          <button id="pvc-sub-toggle-btn" class="pvc-switch-btn pvc-active" role="switch" aria-checked="true" title="Altyazı katmanını göster/gizle">${uiLabel('eye', 'Altyazı: Açık')}</button>
          <label id="pvc-sub-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Videonun kendi altyazısı</span><select id="pvc-sub-tracks-select" aria-label="Videonun kendi altyazısı"></select></label>
          <div id="pvc-sub-status-text" class="pvc-status-line">
            Yüklü altyazı yok (Sıfır Depolama RAM Modu)
          </div>
          <p id="pvc-sub-why" class="pvc-settings-note" hidden></p>
          <div class="pvc-btn-grid-3">
            <button id="pvc-sub-sync-m100" class="pvc-action-btn" title="Altyazıyı 100ms geri çek">${uiLabel('rewind', '-100ms')}</button>
            <button id="pvc-sub-sync-reset" class="pvc-action-btn" title="Senkron kaymasını sıfırla">${uiLabel('reset', '0ms Sıfırla')}</button>
            <button id="pvc-sub-sync-p100" class="pvc-action-btn" title="Altyazıyı 100ms ileri al">${uiLabel('forward', '+100ms')}</button>
          </div>
          <div class="pvc-sub-drift" aria-label="Zamanla kayma düzeltmesi">
            <p id="pvc-sub-drift-status" class="pvc-settings-note">Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.</p>
            <div class="pvc-btn-grid-2">
              <button id="pvc-sub-drift-mark" class="pvc-action-btn pvc-raise">${uiLabel('pin', '1. noktayı kaydet')}</button>
              <button id="pvc-sub-drift-cancel" class="pvc-action-btn pvc-raise" data-pvc-drift-action="cancel" hidden>Vazgeç</button>
            </div>
          </div>
          <details id="pvc-sub-jump" class="pvc-sub-appearance">
            <summary>Kaymayı yaz veya satır seç</summary>
            <label class="pvc-sub-field"><span>Kaymayı yaz (− erken, + geç)</span>
              <span class="pvc-sub-field-row"><span class="pvc-line pvc-line-one"><input type="text" id="pvc-sub-offset-input" class="pvc-sub-input" placeholder="örn. -41:35 veya +2.5" autocomplete="off" spellcheck="false" /></span><button id="pvc-sub-offset-apply" class="pvc-action-btn pvc-raise">Uygula</button></span></label>
            <label class="pvc-sub-field"><span>Şu an bu satır</span>
              <span class="pvc-line pvc-line-one"><input type="search" id="pvc-sub-line-search" class="pvc-sub-input" placeholder="Duyduğunuz bir kelimeyi yazın" autocomplete="off" spellcheck="false" /></span></label>
            <div id="pvc-sub-lines" class="pvc-sub-lines" role="listbox" aria-label="Altyazı satırları"></div>
            <p class="pvc-settings-note">Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.</p>
          </details>
          <details class="pvc-sub-appearance">
            <summary>Altyazı görünümü</summary>
            <label>Yazı boyutu <output id="pvc-sub-fontSize-value">20px</output><input id="pvc-sub-fontSize" type="range" min="12" max="48" value="20" class="pvc-range-slider" /></label>
            <label>Alt kenardan uzaklık <output id="pvc-sub-bottom-value">%8</output><input id="pvc-sub-bottom" type="range" min="0" max="40" value="8" class="pvc-range-slider" /></label>
            <label>Arka plan opaklığı <output id="pvc-sub-background-value">%82</output><input id="pvc-sub-background" type="range" min="0" max="100" value="82" class="pvc-range-slider" /></label>
            <label>Yazı rengi <select id="pvc-sub-color"><option value="white">Beyaz</option><option value="yellow">Sarı</option></select></label>
            <button id="pvc-sub-appearance-reset" class="pvc-action-btn">${uiLabel('reset', 'Görünümü sıfırla')}</button>
            <p class="pvc-settings-note">Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.</p>
          </details>
        </div>
      </div>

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
    `);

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

    getActiveContainer().appendChild(popup);
    popup.setAttribute('lang', uiLanguage);
    localizeUi(popup);
    const languageSelect = popup.querySelector('#pvc-language-select');
    languageSelect.value = uiLanguage;
    languageSelect.addEventListener('change', e => {
      e.stopPropagation();
      setUiLanguage(languageSelect.value);
      resetIdleTimer(popup);
      clampPopupToViewport(popup);
    });
    const videoTarget = popup.querySelector('#pvc-video-target');
    videoTarget.addEventListener('change', e => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('target', videoTarget.value === 'auto' ? -1 : Number(videoTarget.value)); return; }
      const candidate = videoTarget.__nokVideos?.[Number(videoTarget.value)];
      controlledVideo = videoTarget.value !== 'auto' && candidate?.isConnected !== false ? candidate || null : null;
      renderDynamicQualityButtons(); updateRealtimeResolutionBadge(); resetIdleTimer(popup);
    });
    updateVideoTargetControls();

    // Olay İzolasyonu (e.stopPropagation). keypress too: a site listening for it on the page would otherwise
    // see what is typed into the panel's fields (N-035 F2); keydown and keyup were already kept inside.
    ['click', 'pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'keydown', 'keypress', 'keyup'].forEach(evtType => {
      popup.addEventListener(evtType, (e) => {
        e.stopPropagation();
      }, { capture: false });
    });

    const dragHeader = popup.querySelector('#pvc-drag-header');
    makeDraggable(popup, dragHeader);

    popup.addEventListener('focusin', () => resetIdleTimer(popup));
    popup.addEventListener('focusout', () => resetIdleTimer(popup));
    popup.addEventListener('pointerdown', () => { popup.__nokKeyboardFocus = false; resetIdleTimer(popup); });
    popup.addEventListener('keydown', () => { popup.__nokKeyboardFocus = true; resetIdleTimer(popup); });
    popup.addEventListener('mouseenter', () => resetIdleTimer(popup));
    popup.addEventListener('mouseleave', () => resetIdleTimer(popup));
    bindTooltips(popup);
    popup.addEventListener('mousemove', () => resetIdleTimer(popup));
    popup.addEventListener('mousedown', () => resetIdleTimer(popup));

    window.addEventListener('mousemove', () => {
      if (popup && popup.style.display !== 'none') {
        if (popup.classList.contains('pvc-idle-hidden')) {
          popup.classList.remove('pvc-idle-hidden');
          popup.classList.add('pvc-idle-semi');
        }
        resetIdleTimer(popup);
      }
    }, { passive: true });

    // Akordeon Başlıkları (Çoklu açık kalabilir - Madde 7)
    popup.querySelectorAll('.pvc-section-header').forEach(header => {
      header.setAttribute('role', 'button');
      header.setAttribute('tabindex', '0');
      header.setAttribute('aria-controls', header.getAttribute('data-target'));
      header.setAttribute('aria-expanded', String(!header.closest('.pvc-menu-section').classList.contains('pvc-section-collapsed')));
      header.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); header.click(); }
      });
      header.addEventListener('click', (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        const section = header.closest('.pvc-menu-section');
        if (section) {
          section.classList.toggle('pvc-section-collapsed');
          header.setAttribute('aria-expanded', String(!section.classList.contains('pvc-section-collapsed')));
          clampPopupToViewport(popup);
        }
      });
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

    // Hız Slider + Çift Tıkla Sıfırlama (Madde 8)
    const speedSlider = popup.querySelector('#pvc-speed-slider');
    speedSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setSpeed(parseFloat(e.target.value));
    });
    speedSlider.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      setSpeed(1.0);
    });

    popup.querySelectorAll('.pvc-chip-btn[data-speed]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        setSpeed(parseFloat(btn.getAttribute('data-speed')));
      };
    });

    // Ses Slider (%0 - %300) + Görsel Renk Geçişi + Çift Tıkla Sıfırlama (Madde 8)
    const volumeSlider = popup.querySelector('#pvc-volume-slider');
    updateVolumeSliderVisualGain(volumeSlider, currentAudioVolumePercent);
    volumeSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setAudioVolume(parseInt(e.target.value, 10));
    });
    volumeSlider.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      setAudioVolume(100);
    });

    popup.querySelectorAll('.pvc-vol-preset-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        resetIdleTimer(popup);
        setAudioVolume(parseInt(btn.getAttribute('data-vol'), 10));
      };
    });

    popup.querySelector('#pvc-audio-stereo-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('stereo'); };
    popup.querySelector('#pvc-audio-mono-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('mono'); };

    // Sarma Butonları
    popup.querySelector('#pvc-seek-m30').onclick = (e) => { e.stopPropagation(); seekBy(-30); };
    popup.querySelector('#pvc-seek-m10').onclick = (e) => { e.stopPropagation(); seekBy(-10); };
    popup.querySelector('#pvc-seek-p10').onclick = (e) => { e.stopPropagation(); seekBy(10); };
    popup.querySelector('#pvc-seek-p30').onclick = (e) => { e.stopPropagation(); seekBy(30); };

    // Görüntü Filtreleri Kontrolleri + Çift Tıkla Sıfırlama (Madde 3 & 8)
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

    // Harici Altyazı Kontrolleri (Madde 4)
    const subFileInput = popup.querySelector('#pvc-sub-file-input');
    const subStatusText = popup.querySelector('#pvc-sub-status-text');
    const subToggleBtn = popup.querySelector('#pvc-sub-toggle-btn');

    popup.querySelector('#pvc-sub-load-btn').onclick = (e) => {
      e.stopPropagation();
      subFileInput.click();
    };

    subFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (remotePresentation && file.size > 4000000) { subFileInput.value = ''; showToast('Altyazı dosyası gömülü oynatıcı için çok büyük.'); return; }
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        const bytes = loadEvt.target && loadEvt.target.result;
        const decoded = bytes instanceof ArrayBuffer
          ? decodeSubtitleBytes(new Uint8Array(bytes), subtitleLanguageHints(file.name, [document.documentElement?.lang, ...(navigator.languages || [])]))
          : null;
        const content = decoded?.text;
        if (typeof content === 'string') {
          const parsedCues = parseSrtOrVttContent(content);
          subFileInput.value = '';
          if (parsedCues.length === 0) {
            subtitleLoadStatus = 'empty';
            addDiagnosticLog('WARN', 'SUBTITLE_PARSE_EMPTY');
            if (subStatusText) {
              setUiText(subStatusText, 'Geçerli altyazı satırı okunamadı. SRT/VTT biçimini kontrol edin.');
              subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
            }
            showToast('Altyazı yüklenemedi: geçerli zamanlanmış satır bulunamadı.');
            return;
          }
          customSubtitleCues = parsedCues;
          // Loading a file is an explicit request to show it, even after a previous hide.
          subtitleOverlayEnabled = true;
          subToggleBtn.classList.add('pvc-active');
          setUiText(subToggleBtn, 'Altyazı: Açık', 'eye');
          subtitleLoadStatus = 'loaded';
          addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
          subtitleFileName = file.name;
          resetSubtitleTiming();
          setUiText(document.getElementById('pvc-sub-offset-badge'), '0ms');
          updateSubtitleDriftControls();
          if (subStatusText) {
            setUiText(subStatusText, `${subtitleFileName} (${customSubtitleCues.length} satır RAM'de)`);
            subStatusText.style.color = 'var(--pvc-success, #34d399)';
          }
          const { video } = findVideoAndPlayer();
          if (remotePresentation) {
            setUiText(subStatusText, 'Altyazı aktarılıyor...');
            remoteControl('subtitle-load', parsedCues).then(reply => {
              if (!reply.ok) showToast('Gömülü oynatıcı bu isteği uygulayamadı.');
              else showToast(`Altyazı Yüklendi: ${parsedCues.length} satır`);
            });
            return;
          } else if (video) {
            monitorVideoResolution(video);
            injectNativeTextTrackCues(video);
            renderCustomSubtitleCue(video);
          }
          showToast(`Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
        }
      };
      reader.onerror = () => {
        subtitleLoadStatus = 'read-error';
        addDiagnosticLog('WARN', 'SUBTITLE_READ_FAILED');
        subFileInput.value = '';
        if (subStatusText) {
          setUiText(subStatusText, 'Altyazı dosyası okunamadı.');
          subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
        }
        showToast('Altyazı dosyası okunamadı.');
      };
      reader.readAsArrayBuffer(file);
    });

    subToggleBtn.onclick = (e) => {
      e.stopPropagation();
      subtitleOverlayEnabled = !subtitleOverlayEnabled;
      subToggleBtn.classList.toggle('pvc-active', subtitleOverlayEnabled); subToggleBtn.setAttribute('aria-checked', String(subtitleOverlayEnabled));
      setUiText(subToggleBtn, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff');
      if (remotePresentation) { remoteControl('subtitle-visible', subtitleOverlayEnabled); return; }
      const { video } = findVideoAndPlayer();
      if (video) {
        injectNativeTextTrackCues(video);
        renderCustomSubtitleCue(video);
      }
    };

    popup.querySelector('#pvc-sub-sync-m100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(-100); };
    for (const key of ['fontSize', 'bottom', 'background', 'color']) {
      const input = popup.querySelector(`#pvc-sub-${key}`);
      input.value = String(subtitleAppearance[key]);
      input.addEventListener(key === 'color' ? 'change' : 'input', e => {
        e.stopPropagation(); resetIdleTimer(popup);
        setSubtitleAppearance(key, key === 'color' ? input.value : Number(input.value));
      });
    }
    popup.querySelector('#pvc-sub-appearance-reset').onclick = e => {
      e.stopPropagation();
      for (const [key, value] of Object.entries({ fontSize: 20, bottom: 8, background: 82, color: 'white' })) setSubtitleAppearance(key, value);
    };
    popup.querySelector('#pvc-sub-sync-p100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(100); };
    popup.querySelector('#pvc-sub-sync-reset').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('subtitle-offset', 0); return; }
      resetSubtitleTiming(); applySubtitleTiming();
      addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 });
      showToast('Altyazı Senkronu Sıfırlandı (0ms)');
    };
    popup.querySelector('#pvc-sub-drift-mark').onclick = e => { e.stopPropagation(); markSubtitleSyncPoint(); };
    popup.querySelector('#pvc-sub-drift-cancel').onclick = e => {
      e.stopPropagation(); clearSubtitleDrift(e.currentTarget.getAttribute('data-pvc-drift-action') === 'cancel' ? 'cancel' : 'clear');
    };
    bindSubtitleOffsetInput(popup.querySelector('#pvc-sub-offset-input'), popup.querySelector('#pvc-sub-offset-apply'));
    bindSubtitleLinePicker(popup.querySelector('#pvc-sub-line-search'), popup.querySelector('#pvc-sub-lines'));
    popup.querySelector('#pvc-sub-jump').addEventListener('toggle', event => {
      if (event.target.open) renderSubtitleLines(popup.querySelector('#pvc-sub-lines'), popup.querySelector('#pvc-sub-line-search').value);
    });
    updateSubtitleDriftControls();

    // Çözünürlük, Adaptör, DRM ve Footer Butonları
    popup.querySelector('#pvc-refresh-res-btn').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('refresh'); return; }
      updateRealtimeResolutionBadge();
      renderDynamicQualityButtons();
      showToast(`Güncellendi: ${lastObservedResolution}`);
    };

    popup.querySelector('#pvc-change-adapter-btn').onclick = (e) => {
      e.stopPropagation();
      showAdapterPickerModal();
    };

    popup.querySelector('#pvc-drm-status-badge').onclick = (e) => {
      e.stopPropagation();
      showDrmInfoModal();
    };

    popup.querySelector('#pvc-rescan-btn').onclick = (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('refresh'); return; }
      const { video } = findVideoAndPlayer();
      if (video) {
        monitorVideoResolution(video);
        updateRealtimeResolutionBadge();
        renderDynamicQualityButtons();
        showToast('Video başarıyla yakalandı!');
      } else {
        showToast('Video henüz bulunamadı');
      }
    };

    popup.querySelector('#pvc-quick-report-btn').onclick = (e) => {
      e.stopPropagation();
      reportAnonymousError('NO_VIDEO_FOUND');
    };

    popup.querySelector('#pvc-perms-btn').onclick = (e) => {
      e.stopPropagation();
      showPermissionsGuideModal();
    };

    popup.querySelector('#pvc-frame-loss-yes').onclick = (e) => { e.stopPropagation(); answerFrameLoss(true); };
    popup.querySelector('#pvc-frame-loss-no').onclick = (e) => { e.stopPropagation(); answerFrameLoss(false); };
    popup.querySelector('#pvc-report-err-btn').onclick = (e) => {
      e.stopPropagation();
      reportAnonymousError('USER_MANUAL_DIAGNOSTIC');
    };
    popup.querySelector('#pvc-puhu-retry-source-btn').onclick = retryPuhuSource;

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

    setupHudNavigation(popup);
    setupCompactToolbar(popup);
    applyToolbarLayout();
    updateSubtitleAppearanceControls();
    if (!remotePresentation) syncLocalMediaHud();
    startQualityWatch();
    renderDynamicQualityButtons();
    updateCollapsedSummaryBar();
    bindMediaTrackControls(popup); mediaTrackSignature = ''; updateMediaTrackControls();
    return popup;
  }

