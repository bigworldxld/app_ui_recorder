// Toolbar icon: on a website, shows that page inside a phone, in the same tab ("Phone view"); click again to close.
// Anywhere else (new tab, chrome:// pages) it opens the APP UI Recorder. Right-click the icon for the recorder.
const api = globalThis.browser || globalThis.chrome;
const PAGE = api.runtime.getURL('recorder.html');
let recorderTabId = null;

async function openRecorder() {
  if (recorderTabId == null && api.storage.session) {
    recorderTabId = (await api.storage.session.get('recorderTabId')).recorderTabId ?? null;
  }
  if (recorderTabId != null) {
    try {
      const tab = await api.tabs.update(recorderTabId, { active: true });
      await api.windows.update(tab.windowId, { focused: true });
      return;
    } catch { /* tab was closed */ }
  }
  const tab = await api.tabs.create({ url: PAGE });
  recorderTabId = tab.id;
  if (api.storage.session) await api.storage.session.set({ recorderTabId });
}

// ---------------------------------------------------------------- phone view (web/phoneview.js)
const ruleIds = (tabId) => { const k = 1000000 + (tabId % 500000000) * 2; return [k, k + 1]; }; // session rule ids must stay below 2^31
/** For this tab only: send the phone's user agent, and let the page show inside the phone (frame headers removed). */
async function phoneRules(tabId, ua, ios, mobile) {
  const [a, b] = ruleIds(tabId);
  await api.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [a, b],
    addRules: [
      { id: a, priority: 2, condition: { tabIds: [tabId], resourceTypes: ['sub_frame', 'xmlhttprequest', 'script', 'stylesheet', 'image', 'font', 'media', 'other'] },
        action: { type: 'modifyHeaders', requestHeaders: [
          { header: 'user-agent', operation: 'set', value: ua },
          { header: 'sec-ch-ua-mobile', operation: 'set', value: mobile ? '?1' : '?0' },
          { header: 'sec-ch-ua-platform', operation: 'set', value: ios ? '"iOS"' : '"Android"' }] } },
      { id: b, priority: 2, condition: { tabIds: [tabId], resourceTypes: ['sub_frame'] },
        action: { type: 'modifyHeaders', responseHeaders: [
          { header: 'x-frame-options', operation: 'remove' }, { header: 'content-security-policy', operation: 'remove' }] } },
    ],
  });
}
async function clearPhoneRules(tabId) { await api.declarativeNetRequest.updateSessionRules({ removeRuleIds: ruleIds(tabId) }).catch(() => {}); }
async function phoneView(tab) {
  // (web/emulate.js is built in: the page in the phone also sees the phone in JavaScript — user agent, touch, pixel density)
  await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['web/phoneview.js'] });
}

api.action.onClicked.addListener(async (tab) => {
  // Chrome's own pages (new tab, settings, the Web Store) can't be changed by extensions: open the recorder there
  const ownPage = !tab || tab.id == null || /^(chrome|edge|brave|about|chrome-extension|devtools|view-source):/.test(tab.url || tab.pendingUrl || '') ||
    /^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(tab.url || '');
  if (!ownPage) {
    try { await phoneView(tab); return; } catch (e) { console.warn('Phone view not available on this page:', e && e.message); }
  }
  openRecorder();
});
api.tabs.onRemoved.addListener((tabId) => clearPhoneRules(tabId));

api.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || !sender.tab) return;
  const tabId = sender.tab.id;
  if (m.type === 'mtr-phoneview-rules') {
    phoneRules(tabId, m.ua, m.ios, m.mobile).then(() => reply({ ok: true }), (e) => reply({ ok: false, error: e.message }));
    return true; // answers once the rules are in place, so the page loads with them
  }
  if (m.type === 'mtr-phoneview-close') { clearPhoneRules(tabId); return; }
  if (m.type === 'mtr-phoneview-open') { phoneView(sender.tab).catch(() => {}); return; }
  // "⏺ Record & run tests": open that page in the recorder's Phone Simulator as the chosen phone
  if (m.type === 'mtr-open-site' && /^https?:/.test(m.url || '')) {
    (async () => {
      if (api.storage.session) await api.storage.session.set({ openSite: m.url, openDevice: m.device || null, openNow: true });
      await openRecorder();
    })();
  }
});

/** The "📱 View on phone" button on the websites already open (after install, update or a browser restart). */
async function launcherOnOpenTabs() {
  const { launcherOff } = await api.storage.local.get('launcherOff');
  if (launcherOff || !(await api.permissions.contains({ origins: ['<all_urls>'] }).catch(() => false))) return;
  const tabs = await api.tabs.query({ url: ['http://*/*', 'https://*/*'] }).catch(() => []);
  for (const t of tabs) api.scripting.executeScript({ target: { tabId: t.id }, files: ['web/launcher.js'] }).catch(() => {});
}
api.runtime.onInstalled.addListener(async () => {
  // earlier versions registered these scripts themselves; they're built in now
  await api.scripting.unregisterContentScripts({ ids: ['mtr-launcher', 'mtr-emulate', 'mtr-agent'] }).catch(() => {});
  launcherOnOpenTabs();
});
api.runtime.onStartup && api.runtime.onStartup.addListener(() => launcherOnOpenTabs());

if (api.contextMenus) {
  const add = () => {
    api.contextMenus.create({ id: 'mtr-open-recorder', title: 'Open APP UI Recorder', contexts: ['action'] }, () => void api.runtime.lastError);
    api.contextMenus.create({ id: 'mtr-phone-view', title: 'View this page on a phone', contexts: ['page'], documentUrlPatterns: ['http://*/*', 'https://*/*'] }, () => void api.runtime.lastError);
    api.contextMenus.create({ id: 'mtr-show-button', title: 'Show the 📱 View on phone button', contexts: ['page'], documentUrlPatterns: ['http://*/*', 'https://*/*'] }, () => void api.runtime.lastError);
    api.contextMenus.create({ id: 'mtr-open-site', title: 'Record this page in Phone Simulator', contexts: ['page', 'link'], documentUrlPatterns: ['http://*/*', 'https://*/*'] }, () => void api.runtime.lastError);
  };
  api.runtime.onInstalled.addListener(add);
  api.runtime.onStartup && api.runtime.onStartup.addListener(add);
  api.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'mtr-open-recorder') return openRecorder();
    if (info.menuItemId === 'mtr-phone-view' && tab) return phoneView(tab).catch(() => {});
    if (info.menuItemId === 'mtr-show-button' && tab) {
      // un-hide it on this site (and turn it back on if it was hidden on all websites), then show it right away
      let host = '';
      try { host = new URL(info.pageUrl || tab.url).host; } catch { /* ignore */ }
      const { launcherHidden } = await api.storage.local.get('launcherHidden');
      await api.storage.local.set({ launcherOff: false, launcherHidden: (launcherHidden || []).filter((h) => h !== host) });
      return api.scripting.executeScript({ target: { tabId: tab.id }, files: ['web/launcher.js'] }).catch(() => {});
    }
    if (info.menuItemId !== 'mtr-open-site') return;
    const site = info.linkUrl || info.pageUrl;
    if (!/^https?:/.test(site || '')) return;
    if (api.storage.session) await api.storage.session.set({ openSite: site });
    await openRecorder();
  });
}
