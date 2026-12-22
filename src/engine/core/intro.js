/**
 * injected.js - FilmDeck by NOk v0.8.13.3 (Main World Engine)
 * Geliştirici: NOkrep
 * Repo: https://github.com/NOkrep/FilmDeck
 * 
 * Sıfır Veri Depolama (Zero Storage / In-Memory Stateless):
 * - localStorage, sessionStorage, cookies veya background storage KULLANILMAZ.
 * 
 * v0.5.2 İyileştirmeleri & Yeni Modüller:
 * 1. İzole Klavye Kısayolları Motoru ([ / ], R, M, Shift+Up/Down, Alt+Q, Alt+P, Ctrl+Shift+S).
 * 2. Görüntü Filtreleri (Parlaklık, Kontrast, Doygunluk) & Gece Kalkanı / Ters Renk Modülü.
 * 3. Bellek İçi Harici Altyazı (.srt / .vtt) Yükleyici ve ±100ms Senkronizasyon Motoru.
 * 4. Doğrudan Resim İçinde Resim (PiP) Kontrolü.
 * 5. Gelişmiş Küçültülmüş (Collapsed Mini-Pill) Bilgi & Hızlı Kontrol Barı.
 * 6. %300 Web Audio Ses Güçlendirici, Dinamik Kazanç (Gain) Renk Geçişi ve Çift Tıkla Slider Sıfırlama.
 * 7. 2D Mıknatıslı Kenar Hizalama (Magnetic Edge Snapping) ve Viewport Sınır Koruması (Clamping).
 */

(() => {
  const EXTENSION_VERSION = '0.8.13.3';
  const NOK_LOGO_URL = document.currentScript?.dataset?.logoUrl || window.__NOK_VIDEO_CONTROLLER_ASSETS__?.logoUrl || '';
  const FILMDECK_LOGO_URL = document.currentScript?.dataset?.productLogoUrl || window.__NOK_VIDEO_CONTROLLER_ASSETS__?.productLogoUrl || '';
  delete window.__NOK_VIDEO_CONTROLLER_ASSETS__;

  if (window.__NOK_VIDEO_CONTROLLER_INJECTED__) {
    window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');
    return;
  }
  window.__NOK_VIDEO_CONTROLLER_INJECTED__ = true;

