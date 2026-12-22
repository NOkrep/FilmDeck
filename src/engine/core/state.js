  console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

  const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
  const HOSTNAME = window.location.hostname;
  const UI_DIALOG_SELECTOR = '[role="dialog"][id^="pvc-"]';

  // Bellek içi geçici durumlar (Stateless / In-Memory Only)
  let currentActiveAdapterName = 'GenericAdapter';
  let userForcedAdapterName = '';
  let activeDrmState = { isDrm: false, keySystem: '', label: '' };
  let targetPuhuSmilLevel = null;

