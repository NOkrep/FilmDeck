  console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

  const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
  const HOSTNAME = window.location.hostname;
  const UI_DIALOG_SELECTOR = '[role="dialog"][id^="pvc-"]';

  // Bellek içi geçici durumlar (Stateless / In-Memory Only)
  let currentActiveAdapterName = 'GenericAdapter';
  function setActiveAdapterName(name) { currentActiveAdapterName = name; }
  let userForcedAdapterName = ''; // Empty means automatic.
  function forceAdapter(name) { userForcedAdapterName = name; }
  let targetPuhuSmilLevel = null;
  function requestPuhuSmilLevel(level) { targetPuhuSmilLevel = level; }

