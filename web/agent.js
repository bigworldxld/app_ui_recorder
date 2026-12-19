// Phone Simulator (websites): the recorder's helper inside the site, only in the APP UI Recorder's phone
// frame. It describes the page as an element tree (same shape as Android's, so the recorder, Inspector, checks
// and replays work unchanged) and carries out taps, typing and scrolling. Talks only to the recorder page around
// it, with the frame's own channel token.
(() => {
  let cfg = null;
  try { if (typeof window.name === 'string' && window.name.startsWith('mtr:')) cfg = JSON.parse(window.name.slice(4)); } catch { /* not ours */ }
  if (!cfg || window.top === window) return;
  const anc = location.ancestorOrigins;
  if (!anc || anc[0] !== `chrome-extension://${chrome.runtime.id}`) return;
  if (window.__mtrAgent) return;
  window.__mtrAgent = true;
  const TOKEN = cfg.token, parentOrigin = anc[0];
  const send = (m) => window.parent.postMessage({ mtr: TOKEN, ...m }, parentOrigin);

  // ---------------------------------------------------------------- page → element tree
  const MAX = 2500;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/\n/g, '&#10;');
  const CLICKABLE_ROLES = /^(button|link|tab|checkbox|radio|switch|menuitem|menuitemcheckbox|menuitemradio|option|combobox|textbox|searchbox|slider|spinbutton|treeitem)$/;
  const TEXTY = /^(text|email|password|search|tel|url|number|date|datetime-local|month|time|week)$/;
  function isEditable(el) {
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return !el.disabled && !el.readOnly;
    return el.tagName === 'INPUT' && TEXTY.test(el.type || 'text') && !el.disabled && !el.readOnly;
  }
  function isClickable(el, cs) {
    const t = el.tagName;
    if (/^(A|BUTTON|SELECT|SUMMARY|LABEL|OPTION)$/.test(t) || (t === 'INPUT' && el.type !== 'hidden') || t === 'TEXTAREA') return true;
    const role = el.getAttribute('role');
    if (role && CLICKABLE_ROLES.test(role)) return true;
    if (el.hasAttribute('onclick') || (el.tabIndex >= 0 && el.hasAttribute('tabindex'))) return true;
    return cs.cursor === 'pointer' && !(el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer');
  }
  function ownText(el) {
    let s = '';
    for (const n of el.childNodes) if (n.nodeType === 3) s += n.nodeValue;
    return s.replace(/\s+/g, ' ').trim();
  }
  function cssPath(el) {
    if (el.id && /^[A-Za-z][\w-]*$/.test(el.id) && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    for (const a of ['data-testid', 'data-test', 'data-qa', 'data-cy']) {
      const v = el.getAttribute(a);
      if (v) { const s = `[${a}="${CSS.escape(v)}"]`; if (document.querySelectorAll(s).length === 1) return s; }
    }
    if (el.name && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName)) { const s = `${el.tagName.toLowerCase()}[name="${CSS.escape(el.name)}"]`; if (document.querySelectorAll(s).length === 1) return s; }
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      if (e.id && /^[A-Za-z][\w-]*$/.test(e.id) && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { parts.unshift('#' + CSS.escape(e.id)); break; }
      let p = e.tagName.toLowerCase();
      const sib = e.parentElement ? [...e.parentElement.children].filter((c) => c.tagName === e.tagName) : [];
      if (sib.length > 1) p += `:nth-of-type(${sib.indexOf(e) + 1})`;
      parts.unshift(p);
    }
    return parts.join(' > ');
  }
  const elById = new Map();
  let seq = 0;
  function dump() {
    elById.clear(); seq = 0;
    const W = window.innerWidth, H = window.innerHeight;
    let count = 0;
    const walk = (el, depth) => {
      if (count > MAX || el.nodeType !== 1) return '';
      const t = el.tagName;
      if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|META|LINK|HEAD|BR|svg|path)$/i.test(t)) return '';
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || (t === 'INPUT' && el.type === 'hidden')) return '';
      const r = el.getBoundingClientRect();
      let kids = '';
      for (const c of el.children) kids += walk(c, depth + 1);
      if (el.shadowRoot) for (const c of el.shadowRoot.children) kids += walk(c, depth + 1);
      if (t === 'IFRAME') kids = '';
      const edit = isEditable(el), click = isClickable(el, cs);
      const label = el.getAttribute('aria-label') || el.getAttribute('alt') || (t !== 'INPUT' ? el.getAttribute('title') : '') || '';
      let text = '';
      if (edit) text = el.isContentEditable ? el.innerText.trim() : (el.type === 'password' ? '' : el.value || '');
      else if (t === 'INPUT' && /^(submit|button|reset)$/.test(el.type)) text = el.value || '';
      else if (/^(BUTTON|A|LABEL|OPTION|SUMMARY|H[1-6])$/.test(t) || (click && el.innerText && el.innerText.length < 80)) text = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      else text = ownText(el).slice(0, 200);
      const testid = el.getAttribute('data-testid') || el.getAttribute('data-test') || el.getAttribute('data-qa') || '';
      const rid = testid || el.id || '';
      const visible = r.width > 0 && r.height > 0 && r.bottom > -2 && r.right > -2 && r.top < H + 2000 && r.left < W + 2;
      const informative = edit || click || text || label || rid || /^(IMG|VIDEO|CANVAS|SELECT)$/.test(t);
      // keep structure for containers that hold something, skip empty decorations
      if (!informative && !kids) return '';
      if (!visible && !kids) return '';
      const id = ++seq; count++;
      elById.set(id, el);
      const tag = t.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'el';
      const cls = edit ? (el.isContentEditable ? 'contenteditable' : tag === 'textarea' ? 'textarea' : 'input') : tag;
      const b = `[${Math.round(r.left)},${Math.round(r.top)}][${Math.round(r.right)},${Math.round(r.bottom)}]`;
      const attrs = `index="${id}" class="${cls}" text="${esc(text)}" resource-id="${esc(rid)}" content-desc="${esc(label)}"` +
        `${el.placeholder ? ` hint="${esc(el.placeholder)}"` : ''}${el.type && t === 'INPUT' ? ` type="${esc(el.type)}"` : ''}${el.getAttribute('href') ? ` href="${esc(el.getAttribute('href'))}"` : ''}` +
        ` clickable="${click || edit}" focusable="${edit || el.tabIndex >= 0}" focused="${document.activeElement === el}" enabled="${!el.disabled}"` +
        ` checkable="${el.type === 'checkbox' || el.type === 'radio'}" checked="${!!el.checked}" password="${el.type === 'password'}"` +
        ` scrollable="${el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(cs.overflowY)}"` +
        ` bounds="${b}" displayed="${visible}" css="${esc(cssPath(el))}" mtr-id="${id}"`;
      return kids ? `<${tag} ${attrs}>${kids}</${tag}>` : `<${tag} ${attrs}/>`;
    };
    const body = document.body ? walk(document.body, 1) : '';
    return `<?xml version="1.0" encoding="UTF-8"?>\n<hierarchy index="0" class="hierarchy" rotation="0" width="${W}" height="${H}" url="${esc(location.href)}" title="${esc(document.title)}">` +
      `<html index="0" class="html" text="" resource-id="" content-desc="" clickable="false" bounds="[0,0][${W},${H}]" displayed="true">${body}</html></hierarchy>`;
  }

  // ---------------------------------------------------------------- actions
  function target(a) {
    let el = null;
    if (a.css) { try { el = document.querySelector(a.css); } catch { el = null; } }
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) { el.scrollIntoView({ block: 'center', inline: 'center' }); }
      const r2 = el.getBoundingClientRect();
      return { el, x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 };
    }
    el = document.elementFromPoint(a.x, a.y);
    return el ? { el, x: a.x, y: a.y } : null;
  }
  function fire(el, type, x, y, Ctor = MouseEvent, extra = {}) {
    el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window, button: 0, buttons: type.endsWith('down') ? 1 : 0, ...extra }));
  }
  function tap(a) {
    const t = target(a);
    if (!t) throw new Error('Nothing to tap there.');
    let { el } = t; const { x, y } = t;
    // the element really at that point (an overlay may cover it, as on a real phone)
    const top = document.elementFromPoint(x, y);
    if (top && (el.contains(top) || !a.css)) el = top;
    const pe = { pointerId: 1, pointerType: 'touch', isPrimary: true, width: 10, height: 10, pressure: 0.5 };
    fire(el, 'pointerdown', x, y, PointerEvent, pe);
    try {
      const touch = new Touch({ identifier: 1, target: el, clientX: x, clientY: y, pageX: x + scrollX, pageY: y + scrollY });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, composed: true, touches: [touch], targetTouches: [touch], changedTouches: [touch] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, composed: true, touches: [], targetTouches: [], changedTouches: [touch] }));
    } catch { /* no touch events */ }
    fire(el, 'pointerup', x, y, PointerEvent, pe);
    fire(el, 'mousedown', x, y);
    const focusable = el.closest('input, textarea, select, button, a, [tabindex], [contenteditable]');
    if (focusable && focusable.focus) focusable.focus({ preventScroll: true });
    // the field typed into next (the recorder keeps the keyboard, so the field may not stay focused)
    lastField = focusable && (isEditable(focusable) || focusable.tagName === 'SELECT') ? focusable : (el.closest('label') && el.closest('label').control) || null;
    fire(el, 'mouseup', x, y);
    if (typeof el.click === 'function') el.click(); else fire(el, 'click', x, y);
    return true;
  }
  let lastField = null;
  function editable() {
    if (lastField && lastField.isConnected) return lastField;
    let el = document.activeElement;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el && (isEditable(el) || el.tagName === 'SELECT') ? el : null;
  }
  function setValue(el, v) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, v);
    el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: v }));
  }
  function type(a) {
    const el = editable();
    if (!el) throw new Error('Tap a text field first.');
    for (const ch of a.text) {
      if (ch === '\n') { press({ key: 'Enter' }); continue; }
      el.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true, composed: true }));
      if (el.isContentEditable) document.execCommand('insertText', false, ch); else setValue(el, (el.value || '') + ch);
      el.dispatchEvent(new KeyboardEvent('keyup', { key: ch, bubbles: true, composed: true }));
    }
    return true;
  }
  function clear(a) {
    const el = editable();
    if (!el) return true;
    if (el.isContentEditable) { el.textContent = el.textContent.slice(0, Math.max(0, el.textContent.length - (a.n || 1e9))); el.dispatchEvent(new InputEvent('input', { bubbles: true })); }
    else setValue(el, a.n ? (el.value || '').slice(0, Math.max(0, el.value.length - a.n)) : '');
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function press(a) {
    const el = document.activeElement || document.body;
    el.dispatchEvent(new KeyboardEvent('keydown', { key: a.key, code: a.key, keyCode: a.key === 'Enter' ? 13 : 0, which: a.key === 'Enter' ? 13 : 0, bubbles: true, cancelable: true, composed: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { key: a.key, bubbles: true, composed: true }));
    if (a.key === 'Enter' && el.form && el.tagName === 'INPUT') {
      el.dispatchEvent(new Event('change', { bubbles: true }));
      if (el.form.requestSubmit) el.form.requestSubmit(); else el.form.submit();
    }
    return true;
  }
  function scroll(a) {
    const dy = { up: 0.7, down: -0.7, left: 0, right: 0 }[a.dir] * innerHeight, dx = { left: 0.7, right: -0.7, up: 0, down: 0 }[a.dir] * innerWidth;
    // the scrollable area under the middle of the screen, or the page
    let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (el && el !== document.body && !(el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    (el && el !== document.body ? el : window).scrollBy({ top: a.delta != null ? a.delta : dy, left: dx, behavior: 'instant' });
    return true;
  }
  function timing() {
    const n = performance.getEntriesByType('navigation')[0];
    const lcp = performance.getEntriesByType('largest-contentful-paint').pop();
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return { load: n ? Math.round(n.loadEventEnd || n.domContentLoadedEventEnd) : null, dcl: n ? Math.round(n.domContentLoadedEventEnd) : null,
      fcp: fcp ? Math.round(fcp.startTime) : null, lcp: lcp ? Math.round(lcp.startTime) : null, ready: document.readyState };
  }
  const OPS = { dump, tap, type, clear, press, scroll, timing, back: () => { history.back(); return true; }, url: () => location.href };

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== window.parent || e.origin !== parentOrigin || !m || m.mtr !== TOKEN || !m.op) return;
    let res;
    try {
      const f = OPS[m.op];
      if (!f) throw new Error(`Unknown action ${m.op}`);
      res = { id: m.id, ok: true, result: f(m.args || {}) };
    } catch (err) { res = { id: m.id, ok: false, error: err.message }; }
    send(res);
  });

  // tell the recorder when the page changes, so it re-reads it (like the phone's live picture)
  let pending = false;
  const changed = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; send({ ev: 'changed' }); }, 250); };
  const start = () => {
    new MutationObserver(changed).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    addEventListener('scroll', changed, true);
    addEventListener('resize', changed);
    send({ ev: 'ready', url: location.href, title: document.title });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  addEventListener('load', changed);
})();
