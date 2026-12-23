// The build pastes this file at the top of the engine's function, before every module. It is not a module:
// `return` leaves the whole engine, so a second injection into the same page only reports that the first one is ready.
if (window.__NOK_VIDEO_CONTROLLER_INJECTED__) {
  delete window.__NOK_VIDEO_CONTROLLER_ASSETS__;
  window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');
  return;
}
window.__NOK_VIDEO_CONTROLLER_INJECTED__ = true;
