import { HOSTNAME } from './state.js';
import { diagnosticPlatform } from '../report/payload.js';

// Loads after every other part: tells the page that the engine is ready.
if (window === window.top) {
  const platform = diagnosticPlatform(HOSTNAME);
  if (platform !== 'other') window.postMessage({ type: `PVC_PLATFORM_${platform}` }, '*');
}
window.__NOK_VIDEO_CONTROLLER_ENGINE_READY__ = true;
window.postMessage({ type: 'PVC_ENGINE_READY' }, '*');
