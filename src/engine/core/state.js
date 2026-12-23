import { EXTENSION_VERSION } from './intro.js';

console.log(`[NOkrep] FilmDeck v${EXTENSION_VERSION} aktif.`);

export const GITHUB_REPO_URL = 'https://github.com/NOkrep/FilmDeck';
export const HOSTNAME = window.location.hostname;
export const UI_DIALOG_SELECTOR = '[role="dialog"][id^="pvc-"]';

// Bellek içi geçici durumlar (Stateless / In-Memory Only)
export let currentActiveAdapterName = 'GenericAdapter';
export function setActiveAdapterName(name) { currentActiveAdapterName = name; }
export let userForcedAdapterName = ''; // Empty means automatic.
export function forceAdapter(name) { userForcedAdapterName = name; }
// What the player adapters ask of the request hook in net/stream-hooks.
export let targetPuhuSmilLevel = null;
export function requestPuhuSmilLevel(level) { targetPuhuSmilLevel = level; }
export let targetNowBvrBandwidth = null;
export function requestNowBvrBandwidth(bandwidth) { targetNowBvrBandwidth = bandwidth; }
export let targetTrtQualitySuffix = null;
export function requestTrtQualitySuffix(suffix) { targetTrtQualitySuffix = suffix; }
