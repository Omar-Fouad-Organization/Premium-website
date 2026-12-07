/** Upgrade old public hash URLs after private proofs have been captured and scrubbed. */
export function cleanLegacyRoute(location: Pick<Location, 'hash' | 'pathname'>, history: Pick<History, 'state' | 'replaceState'>): void {
  if (location.pathname !== '/' || !location.hash.startsWith('#/')) return;
  const target = location.hash.slice(1);
  if (target.startsWith('//') || /[\\\u0000-\u001f]/.test(target) || /^\/(?:api|ERP|storage|assets)(?:[/?#]|$)/i.test(target)) return;
  history.replaceState(history.state, '', target);
}
if (typeof window !== 'undefined') cleanLegacyRoute(window.location, window.history);
// Legacy CMS links clicked while already on the home page must re-enter the proof scrubbing boundary.
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => {
  if (window.location.pathname === '/' && window.location.hash.startsWith('#/')) window.location.reload();
});
