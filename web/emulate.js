// Phone Simulator (websites): runs in the page itself, before the site's own scripts, but only inside the
// Mobile Test Recorder's phone frame (the frame's name carries the chosen phone). It makes the site see that
// phone: its user agent, platform, touch support and pixel density. Everywhere else it does nothing.
(() => {
  let cfg = null;
  try { if (typeof window.name === 'string' && window.name.startsWith('mtr:')) cfg = JSON.parse(window.name.slice(4)); } catch { /* not ours */ }
  if (!cfg || window.top === window) return;
  const anc = location.ancestorOrigins;
  // inside the recorder's phone frame, or the phone view drawn over the website itself
  if (!cfg.view && (!anc || !anc.length || !String(anc[0]).startsWith('chrome-extension://'))) return;
  const def = (obj, prop, value) => { try { Object.defineProperty(obj, prop, { get: () => value, configurable: true }); } catch { /* ignore */ } };
  def(Navigator.prototype, 'userAgent', cfg.ua);
  def(Navigator.prototype, 'appVersion', cfg.ua.replace(/^Mozilla\//, ''));
  def(Navigator.prototype, 'platform', cfg.ios ? 'iPhone' : 'Linux armv81');
  def(Navigator.prototype, 'maxTouchPoints', 5);
  def(Navigator.prototype, 'vendor', cfg.ios ? 'Apple Computer, Inc.' : 'Google Inc.');
  if (cfg.ios) def(Navigator.prototype, 'userAgentData', undefined);
  else if (navigator.userAgentData) {
    const uad = { brands: [{ brand: 'Chromium', version: '131' }, { brand: 'Google Chrome', version: '131' }], mobile: true, platform: 'Android',
      getHighEntropyValues: async () => ({ mobile: true, platform: 'Android', model: cfg.model || '', platformVersion: '15.0.0' }), toJSON() { return { brands: this.brands, mobile: true, platform: 'Android' }; } };
    def(Navigator.prototype, 'userAgentData', uad);
  }
  def(window, 'devicePixelRatio', cfg.dpr);
  if (!('ontouchstart' in window)) { try { window.ontouchstart = null; } catch { /* ignore */ } }
  // (pointer: coarse) / (hover: none), as on a phone
  const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => {
    const s = String(q);
    if (/\(\s*(any-)?pointer\s*:\s*coarse\s*\)|\(\s*(any-)?hover\s*:\s*none\s*\)/.test(s)) return Object.assign(Object.create(MediaQueryList.prototype), { matches: true, media: s, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false });
    if (/\(\s*(any-)?pointer\s*:\s*fine\s*\)|\(\s*(any-)?hover\s*:\s*hover\s*\)/.test(s)) return Object.assign(Object.create(MediaQueryList.prototype), { matches: false, media: s, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false });
    return mm(q);
  };
})();
