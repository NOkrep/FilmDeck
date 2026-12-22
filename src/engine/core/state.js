  console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

  const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
  const HOSTNAME = window.location.hostname;
  const UI_DIALOG_SELECTOR = '[role="dialog"][id^="pvc-"]';

  // Bellek içi geçici durumlar (Stateless / In-Memory Only)
  let currentActiveAdapterName = 'GenericAdapter';
  let userForcedAdapterName = '';
  let activeDrmState = { isDrm: false, keySystem: '', label: '' };
  let targetPuhuSmilLevel = null;

  // Bellek İçi Harici Altyazı Durumu (In-Memory)
  let customSubtitleCues = []; // [{ start: number, end: number, text: string }]
  let subtitleOffsetMs = 0; // With a drift correction this is the offset at drift.anchor.
  let subtitleDrift = null; // { rate: ms per video second, anchor: video seconds } once two sync points are set.
  let subtitleSyncPoint = null; // The first sync point { time, offset } while the second one is awaited.
  let subtitleFileName = '';
  let subtitleOverlayEnabled = true;
  let subtitleLoadStatus = 'not-loaded';
  let subtitleRenderStatus = 'not-loaded';

