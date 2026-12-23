import { announceEvent } from '../core/events.js';
import { isFullscreenMode } from '../ui/viewport.js';

// FRAME LINK: which frame presents which, and the commands between them. The top panel presents a player that lives in
// a frame ("presentation"); that frame is the "source". Every part may read these values; only this part changes them.
// What the panel shows of the other frame is in frames/remote.js.
export const frameProtocol = globalThis.NOkFrameProtocol || null;
export let remotePresentation = null, remotePresentationSession = null;
export let remoteSourceSession = null, remoteSourceOwner = null, remoteAncestorFullscreen = false, remoteSourceActive = true;
export let pendingRemoteSourceSession = null;
let remoteRequestId = 0;
export const remoteRequests = new Map(), retiredRemoteSessions = new Set(), remoteObjectTokens = new WeakMap();
let remoteObjectToken = 0;
export function postHudSignal(type) {
  const session = remoteSourceSession || remotePresentationSession;
  window.postMessage(session ? { type, payload: { session } } : { type }, '*');
}
export function remoteFullscreen() { return remoteAncestorFullscreen || isFullscreenMode(); }
export function remoteIdentityToken(object) {
  if (!object || !['object', 'function'].includes(typeof object)) return 0;
  if (!remoteObjectTokens.has(object)) remoteObjectTokens.set(object, ++remoteObjectToken);
  return remoteObjectTokens.get(object);
}
export function openRemoteSource(session) { remoteSourceSession = session; remoteSourceOwner = frameProtocol.newSession(); }
export function renewRemoteSourceOwner() { remoteSourceOwner = frameProtocol.newSession(); }
export function setPendingRemoteSource(session) { pendingRemoteSourceSession = session; }
export function setRemoteSourceActive(active) { remoteSourceActive = active; }
export function setRemoteAncestorFullscreen(on) { remoteAncestorFullscreen = on; }
export function presentRemoteState(session, state) { remotePresentationSession = session; remotePresentation = state; }
export function rejectRemoteRequests() {
  for (const pending of remoteRequests.values()) { clearTimeout(pending.timer); pending.resolve({ ok: false, code: 'stale' }); }
  remoteRequests.clear();
}
// The request that this reply answers, or null for a reply from an older session or media owner.
export function settleRemoteRequest(session, reply) {
  const pending = session === remotePresentationSession ? remoteRequests.get(reply.id) : null;
  if (!pending || pending.owner !== reply.owner || pending.owner !== remotePresentation?.owner) return null;
  clearTimeout(pending.timer); remoteRequests.delete(reply.id); pending.resolve(reply);
  return pending;
}
export function resetFrameLink(retire) {
  if (retire) for (const session of [remotePresentationSession, remoteSourceSession, pendingRemoteSourceSession]) if (session) retiredRemoteSessions.add(session);
  while (retiredRemoteSessions.size > 8) retiredRemoteSessions.delete(retiredRemoteSessions.values().next().value);
  rejectRemoteRequests();
  remotePresentation = null; remotePresentationSession = null; remoteSourceSession = null; remoteSourceOwner = null;
  pendingRemoteSourceSession = null; remoteAncestorFullscreen = false; remoteSourceActive = true;
}
export function remoteControl(name, value) {
  if (!frameProtocol || !remotePresentation || !remotePresentationSession) return Promise.resolve({ ok: false, code: 'stale' });
  const command = frameProtocol.cleanCommand({ name, value, owner: remotePresentation.owner, revision: remotePresentation.revision });
  if (!command) { announceEvent('remoteCommandFailed', 'Gömülü oynatıcı bu isteği desteklemiyor.'); return Promise.resolve({ ok: false, code: 'unsupported' }); }
  const id = remoteRequestId = (remoteRequestId + 1) % 2147483647, session = remotePresentationSession;
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      remoteRequests.delete(id); announceEvent('remoteCommandFailed', 'Gömülü oynatıcı yanıt vermedi.'); resolve({ ok: false, code: 'timeout' });
    }, name === 'report' ? 10000 : 5000);
    remoteRequests.set(id, { owner: command.owner, session, name, resolve, timer });
    window.postMessage({ type: 'PVC_REMOTE_COMMAND', payload: { session, id, command } }, '*');
  });
}
