// "📱 View on phone" — a small tab at the top of websites. One click shows this page inside a phone, right here
// (the phone view; change the phone in its top bar). It can be hidden for one site or everywhere, and comes back
// as soon as it's shown again (right-click menu, or the Phone Simulator page in the recorder). Lives in a closed shadow root so it can't clash
// with the site's styles, and talks only to the extension.
(() => {
  if (window.top !== window || window.__mtrLauncher || !/^https?:$/.test(location.protocol)) return;
  window.__mtrLauncher = true;
  // after the extension was updated or reloaded, an older copy of the button may still be on the page: replace it
  document.querySelectorAll('[data-mtr-launcher]').forEach((n) => n.remove());
  const api = globalThis.browser || globalThis.chrome;
  // The phone view was open when this page loaded (a reload, or a link that opened in the whole tab): open it again.
  // A page that keeps leaving the phone right away ("frame-busting") is given up on after two tries.
  let note = '';
  try {
    const pv = JSON.parse(sessionStorage.getItem('mtrPhoneView') || 'null');
    if (pv) {
      const quick = Date.now() - pv.since < 4000;
      const bounces = quick ? (pv.bounces || 0) + 1 : 0;
      if (bounces >= 2) { sessionStorage.removeItem('mtrPhoneView'); note = 'This site leaves the phone view by itself'; }
      else {
        sessionStorage.setItem('mtrPhoneView', JSON.stringify({ since: pv.since, bounces }));
        api.runtime.sendMessage({ type: 'mtr-phoneview-open' }).catch(() => {});
      }
    }
  } catch { /* storage blocked */ }

  let shown = false;
  const allowed = (st) => !st.launcherOff && !(st.launcherHidden || []).includes(location.host);
  const check = () => api.storage.local.get(['launcherOff', 'launcherHidden']).then((st) => { if (!shown && allowed(st)) show(); }).catch(() => {});
  check();
  // shown again from somewhere else (right-click menu, the recorder): appear without a reload
  try { api.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.launcherOff || ch.launcherHidden)) check(); }); } catch { /* extension reloaded */ }

  function show() {
    shown = true;
    const host = document.createElement('div');
    host.setAttribute('data-mtr-launcher', '');
    host.style.cssText = 'all:initial;position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483646;';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      :host{all:initial}
      .tab{font:600 12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;background:#0f9488;border-radius:0 0 12px 12px;
        box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;align-items:center;gap:4px;padding:0 4px 0 0;opacity:.92;transition:opacity .15s;position:relative}
      .tab:hover{opacity:1}
      .go{all:unset;cursor:pointer;padding:5px 6px 5px 12px;font:600 12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff}
      .x{all:unset;cursor:pointer;color:#d9f5f1;padding:2px 6px;font:12px system-ui,sans-serif}
      .menu{position:absolute;top:100%;right:0;margin-top:4px;background:#fff;color:#1b2332;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:none;overflow:hidden}
      .menu.show{display:block}
      .menu div{padding:7px 12px;cursor:pointer;white-space:nowrap;font:12px system-ui,sans-serif}
      .menu div:hover{background:#eef6f5}
      .hint{margin:0;padding:7px 12px 9px;max-width:230px;white-space:normal;font:11px/1.4 system-ui,sans-serif;color:#5d6477;border-top:1px solid #e6e9ef}
    </style>
    <div class="tab" title="APP UI Recorder — see this page on a phone">
      <button class="go" id="go">📱 View on phone</button><button class="x" id="x" title="Hide">✕</button>
      <div class="menu" id="menu"><div id="hideSite">Hide on ${location.host.replace(/^www\./, '')}</div><div id="hideAll">Hide on all websites</div>
        <p class="hint">To bring it back: right-click the page → <b>Show the 📱 View on phone button</b>. The extension icon always opens the phone view.</p></div>
    </div>`;
    const $ = (id) => root.getElementById(id);
    if (note) { $('go').textContent = `📱 ${note}`; $('go').title = 'It refuses to be shown inside a frame, so it can only be viewed at full size.'; }
    // one click: this page opens inside the phone (the last phone used; change it in the phone view's top bar)
    $('go').onclick = () => {
      try { api.runtime.sendMessage({ type: 'mtr-phoneview-open' }).catch(() => { $('go').textContent = '📱 Reload this page to use'; }); }
      catch { $('go').textContent = '📱 Reload this page to use'; } // the extension was updated since this page loaded
    };
    $('x').onclick = (e) => { e.stopPropagation(); $('menu').classList.toggle('show'); };
    $('hideSite').onclick = async () => {
      const h = (await api.storage.local.get('launcherHidden')).launcherHidden || [];
      await api.storage.local.set({ launcherHidden: [...new Set([...h, location.host])] });
      host.remove();
    };
    $('hideAll').onclick = async () => { await api.storage.local.set({ launcherOff: true }); host.remove(); };
    // on <html> (not <body>), and put back if the page's own scripts remove it (single-page apps often rebuild the page)
    let gone = false;
    const attach = () => {
      if (!api.runtime || !api.runtime.id) { gone = true; host.remove(); return; } // extension reloaded: a newer copy takes over
      if (!gone && !host.isConnected && document.documentElement) document.documentElement.appendChild(host);
    };
    attach();
    new MutationObserver(attach).observe(document.documentElement, { childList: true });
    setInterval(attach, 2000);
    const stop = () => { gone = true; shown = false; host.remove(); };
    root.getElementById('hideSite').addEventListener('click', stop);
    root.getElementById('hideAll').addEventListener('click', stop);
    // the extension was reloaded or removed: this copy can't talk to it any more
    try { api.runtime.onMessage.addListener(() => {}); } catch { stop(); }
  }
})();
