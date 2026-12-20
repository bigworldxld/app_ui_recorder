(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // shared/source.js
  var require_source = __commonJS({
    "shared/source.js"(exports, module) {
      "use strict";
      var ENT = { "&quot;": '"', "&apos;": "'", "&lt;": "<", "&gt;": ">", "&amp;": "&" };
      function decode(s) {
        return s.replace(/&#(x[0-9a-fA-F]+|\d+);/g, (_, n) => String.fromCodePoint(n[0] === "x" ? parseInt(n.slice(1), 16) : parseInt(n, 10))).replace(/&(quot|apos|lt|gt|amp);/g, (m) => ENT[m]);
      }
      function parseXml(xml) {
        const root = { tag: "#root", attrs: {}, children: [], parent: null };
        let cur = root;
        const tagRe = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[\w:.-]+\s*=\s*"[^"]*")*)\s*(\/?)>/g;
        const attrRe = /([\w:.-]+)\s*=\s*"([^"]*)"/g;
        let m;
        while (m = tagRe.exec(xml)) {
          const [, closing, tag, attrStr, selfClose] = m;
          if (closing) {
            if (cur.parent) cur = cur.parent;
            continue;
          }
          const attrs = {};
          let a;
          attrRe.lastIndex = 0;
          while (a = attrRe.exec(attrStr)) attrs[a[1]] = decode(a[2]);
          const node = { tag, attrs, children: [], parent: cur };
          cur.children.push(node);
          if (!selfClose) cur = node;
        }
        return root;
      }
      function walk(root) {
        const out = [];
        (function rec(n) {
          for (const c of n.children) {
            out.push(c);
            rec(c);
          }
        })(root);
        return out;
      }
      function detectPlatform(root) {
        const first = root.children[0];
        if (!first) return "android";
        if (first.tag === "hierarchy") return "android";
        if (first.tag === "AppiumAUT" || first.tag.startsWith("XCUIElementType")) return "ios";
        return "android";
      }
      function boundsOf(n) {
        const b = n.attrs.bounds;
        if (b) {
          const m = b.match(/\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/);
          if (m) return { x: +m[1], y: +m[2], w: m[3] - m[1], h: m[4] - m[2] };
        }
        if (n.attrs.x !== void 0 && n.attrs.width !== void 0) {
          return { x: +n.attrs.x, y: +n.attrs.y, w: +n.attrs.width, h: +n.attrs.height };
        }
        return null;
      }
      function informative(n, platform) {
        const a = n.attrs;
        if (platform === "ios") return !!(a.name || a.label || a.accessible === "true");
        return !!(a["content-desc"] || a["resource-id"] || a.text || a.clickable === "true");
      }
      function absoluteXpath(n, platform) {
        const parts = [];
        let cur = n;
        while (cur && cur.parent) {
          if (platform === "ios" && cur.tag === "AppiumAUT") break;
          const sibs = cur.parent.children.filter((s) => s.tag === cur.tag);
          parts.unshift(sibs.length > 1 ? `${cur.tag}[${sibs.indexOf(cur) + 1}]` : cur.tag);
          cur = cur.parent;
        }
        return (platform === "ios" ? "//" : "/") + parts.join("/");
      }
      function xq(v) {
        if (!v.includes('"')) return `"${v}"`;
        if (!v.includes("'")) return `'${v}'`;
        return null;
      }
      var jq = (v) => v.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      function isAncestor(a, n) {
        for (let p = n.parent; p; p = p.parent) if (p === a) return true;
        return false;
      }
      var textOf = (n, platform) => ((platform === "ios" ? n.attrs.label : n.attrs.text) || "").trim();
      function nearbyLabel(node, nodes, platform) {
        const b = boundsOf(node);
        if (!b) return null;
        let best = null, bestD = Infinity;
        for (const n of nodes) {
          if (n === node || n.children.length || isAncestor(n, node) || isAncestor(node, n)) continue;
          const t = textOf(n, platform);
          if (!t || t.length > 60) continue;
          const nb = boundsOf(n);
          if (!nb || nb.w <= 0) continue;
          const overlapX = Math.min(nb.x + nb.w, b.x + b.w) - Math.max(nb.x, b.x) > 0;
          const gapAbove = b.y - (nb.y + nb.h);
          const above = overlapX && gapAbove >= -8 && gapAbove < Math.max(48, b.h * 0.6) && nb.y < b.y;
          const gapLeft = b.x - (nb.x + nb.w);
          const left = gapLeft >= -4 && gapLeft < 300 && Math.abs(nb.y + nb.h / 2 - (b.y + b.h / 2)) < b.h / 2;
          if (!above && !left) continue;
          const d = above ? gapAbove : gapLeft;
          if (d < bestD) {
            bestD = d;
            best = n;
          }
        }
        return best;
      }
      function buildLocators(node, nodes, platform) {
        const a = node.attrs;
        const cands = [];
        const count = (pred) => nodes.reduce((c, n) => c + (pred(n) ? 1 : 0), 0);
        const add = (strategy, value, unique) => {
          if (!cands.some((c) => c.strategy === strategy && c.value === value)) cands.push({ strategy, value, unique });
        };
        const order = nodes.indexOf(node);
        if (platform === "android") {
          const desc = a["content-desc"], rid = a["resource-id"], text = a.text;
          if (desc) add("accessibility id", desc, count((n) => n.attrs["content-desc"] === desc) === 1);
          if (rid) add("id", rid, count((n) => n.attrs["resource-id"] === rid) === 1);
          if (text) {
            add("-android uiautomator", `new UiSelector().text("${jq(text)}")`, count((n) => n.attrs.text === text) === 1);
            const v = xq(text);
            if (v) add("xpath", `//${node.tag}[@text=${v}]`, count((n) => n.tag === node.tag && n.attrs.text === text) === 1);
          }
          if (a.hint) {
            const v = xq(a.hint);
            if (v) add("xpath", `//${node.tag}[@hint=${v}]`, count((n) => n.tag === node.tag && n.attrs.hint === a.hint) === 1);
          }
        } else {
          const name = a.name, label = a.label;
          if (name) add("accessibility id", name, count((n) => n.attrs.name === name) === 1);
          if (label && label !== name) add("-ios predicate string", `label == "${jq(label)}"`, count((n) => n.attrs.label === label) === 1);
          if (label) {
            const v = xq(label);
            if (v) add("xpath", `//${node.tag}[@label=${v}]`, count((n) => n.tag === node.tag && n.attrs.label === label) === 1);
          }
          if (a.placeholderValue) {
            const v = xq(a.placeholderValue);
            if (v) add("-ios predicate string", `placeholderValue == "${jq(a.placeholderValue)}"`, count((n) => n.attrs.placeholderValue === a.placeholderValue) === 1);
          }
        }
        const lab = nearbyLabel(node, nodes, platform);
        if (lab) {
          const t = textOf(lab, platform), v = xq(t), attr = platform === "ios" ? "label" : "text";
          const li = nodes.indexOf(lab);
          if (v && li < order) {
            const following = nodes.slice(li + 1).filter((n) => n.tag === node.tag && !isAncestor(lab, n));
            const k = following.indexOf(node) + 1;
            if (k >= 1 && k <= 3) add("xpath", `//*[@${attr}=${v}]/following::${node.tag}[${k}]`, count((n) => textOf(n, platform) === t) === 1);
          }
        }
        for (let p = node.parent, depth = 0; p && p.parent && depth < 8; p = p.parent, depth++) {
          const key = platform === "ios" ? "name" : "resource-id";
          const val = p.attrs[key] || (platform === "android" ? p.attrs["content-desc"] : "");
          if (!val) continue;
          const attr = p.attrs[key] ? key : "content-desc";
          if (count((n) => n.attrs[attr] === val) !== 1) continue;
          const v = xq(val);
          if (!v) break;
          const desc = [];
          (function rec(x) {
            for (const c of x.children) {
              if (c.tag === node.tag) desc.push(c);
              rec(c);
            }
          })(p);
          const k = desc.indexOf(node) + 1;
          if (k >= 1) add("xpath", `(//*[@${attr}=${v}]//${node.tag})[${k}]`, true);
          break;
        }
        if (platform === "android") {
          const same = nodes.filter((n) => n.tag === node.tag);
          add("-android uiautomator", `new UiSelector().className("${node.tag}").instance(${same.indexOf(node)})`, true);
        }
        add("xpath", absoluteXpath(node, platform), true);
        const primary = cands.find((c) => c.unique) || cands[cands.length - 1];
        return { primary, alternatives: cands };
      }
      function describe(node, platform, nodes) {
        const a = node.attrs;
        const b = boundsOf(node);
        const el = platform === "ios" ? { class: node.tag, name: a.name || "", label: a.label || "", value: a.value || "", bounds: b } : { class: node.tag, text: a.text || "", desc: a["content-desc"] || "", resourceId: a["resource-id"] || "", bounds: b };
        if (a.hint) el.hint = a.hint;
        if (a.placeholderValue) el.hint = a.placeholderValue;
        if (nodes && !el.text && !el.desc && !el.label && !el.name && !el.hint) {
          const lab = nearbyLabel(node, nodes, platform);
          if (lab) el.nearLabel = textOf(lab, platform);
        }
        return el;
      }
      function displayName(el) {
        const n = el.text || el.label || el.desc || el.name || el.hint || el.nearLabel || (el.resourceId ? el.resourceId.split("/").pop() : "") || el.value;
        const kind = el.class.split(".").pop().replace("XCUIElementType", "");
        return n ? `"${n.length > 40 ? n.slice(0, 40) + "\u2026" : n}" ${kind}` : kind;
      }
      var cache = { xml: null };
      function parsed(xml) {
        if (cache.xml !== xml) {
          const root = parseXml(xml);
          cache = { xml, nodes: walk(root), platform: detectPlatform(root) };
        }
        return cache;
      }
      function analyze2(xml, x, y) {
        const { nodes, platform } = parsed(xml);
        const hits = [];
        for (const n of nodes) {
          const b = boundsOf(n);
          if (!b || b.w <= 0 || b.h <= 0) continue;
          if (n.attrs.visible === "false" || n.attrs.displayed === "false") continue;
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) hits.push({ n, area: b.w * b.h });
        }
        if (!hits.length) return { platform, element: null };
        hits.sort((p, q) => p.area - q.area);
        const pick = (hits.find((h) => informative(h.n, platform)) || hits[0]).n;
        const element = describe(pick, platform, nodes);
        const { primary, alternatives } = buildLocators(pick, nodes, platform);
        return { platform, element, locator: primary, alternatives, name: displayName(element), index: nodes.indexOf(pick), raw: { tag: pick.tag, attrs: { ...pick.attrs } } };
      }
      function nodeInfo2(xml, index) {
        const { nodes, platform } = parsed(xml);
        const node = nodes[index];
        if (!node) return { platform, element: null };
        const element = describe(node, platform, nodes);
        const { primary, alternatives } = buildLocators(node, nodes, platform);
        return { platform, element, locator: primary, alternatives, name: displayName(element), index, raw: { tag: node.tag, attrs: { ...node.attrs } } };
      }
      var treeCache = { xml: null, max: 0, rows: null };
      function treeRows2(xml, max = 2500) {
        if (treeCache.xml !== xml || treeCache.max < max) Object.assign(treeCache, { xml, max: Math.max(max, 2500), rows: buildTreeRows(xml, Math.max(max, 2500)) });
        return max >= treeCache.rows.length ? treeCache.rows : treeCache.rows.slice(0, max);
      }
      function buildTreeRows(xml, max) {
        const { nodes, platform } = parsed(xml);
        return nodes.slice(0, max).map((n, index) => {
          let depth = 0;
          for (let p = n.parent; p && p.parent; p = p.parent) depth++;
          const a = n.attrs;
          const type = n.tag.split(".").pop().replace("XCUIElementType", "");
          const text = platform === "ios" ? a.label || a.value || "" : a.text || "";
          const id = platform === "ios" ? a.name || "" : (a["resource-id"] || "").split("/").pop();
          const desc = platform === "ios" ? "" : a["content-desc"] || "";
          const keys = (platform === "ios" ? ["name", "label", "value"] : ["resource-id", "text", "content-desc"]).filter((k) => a[k]).map((k) => [k, a[k]]);
          return { index, depth, tag: n.tag, keys, type, text, id, desc, bounds: boundsOf(n), search: `${n.tag} ${text} ${a["resource-id"] || a.name || ""} ${desc} ${a.hint || ""}`.toLowerCase() };
        });
      }
      function listElements(xml, max = 150) {
        const { nodes, platform } = parsed(xml);
        const out = [];
        nodes.forEach((n, i) => {
          const b = boundsOf(n);
          if (!b || b.w <= 2 || b.h <= 2 || n.attrs.visible === "false" || n.attrs.displayed === "false") return;
          const a = n.attrs;
          const clickable = a.clickable === "true" || a.focusable === "true" || platform === "ios" && /Button|Cell|TextField|SecureTextField|Switch|Link|Tab/.test(n.tag);
          const label = platform === "ios" ? a.label || a.name || a.value || "" : a.text || a["content-desc"] || "";
          const rid = platform === "ios" ? a.name && a.name !== label ? a.name : "" : (a["resource-id"] || "").split("/").pop();
          if (!clickable && !label && !rid) return;
          out.push({
            ref: `e${out.length + 1}`,
            index: i,
            type: n.tag.split(".").pop().replace("XCUIElementType", ""),
            text: label.slice(0, 80),
            id: rid,
            clickable,
            editable: /EditText|TextField|SecureTextField|XCUIElementTypeTextView|AutoCompleteTextView/.test(n.tag),
            checked: a.checked === "true" || a.value === "1" ? true : void 0,
            password: a.password === "true" || /Secure/.test(n.tag) || void 0,
            bounds: b
          });
        });
        return out.slice(0, max);
      }
      function refInfo2(xml, ref) {
        const { nodes, platform } = parsed(xml);
        const el = listElements(xml, 1e4).find((e) => e.ref === ref);
        if (!el) return null;
        const node = nodes[el.index];
        const element = describe(node, platform, nodes);
        const { primary, alternatives } = buildLocators(node, nodes, platform);
        return { platform, element, locator: primary, alternatives, name: displayName(element), index: el.index, raw: { tag: node.tag, attrs: { ...node.attrs } } };
      }
      function elementsText(list) {
        return list.map((e) => `${e.ref} ${e.type}${e.text ? ` "${e.text}"` : ""}${e.id ? ` id=${e.id}` : ""}${e.clickable ? " [tap]" : ""}${e.editable ? " [input]" : ""}${e.password ? " [password]" : ""}${e.checked ? " [checked]" : ""} @(${e.bounds.x},${e.bounds.y} ${e.bounds.w}x${e.bounds.h})`).join("\n");
      }
      module.exports = { parseXml, walk, analyze: analyze2, boundsOf, detectPlatform, buildLocators, describe, displayName, parsed, listElements, refInfo: refInfo2, elementsText, nodeInfo: nodeInfo2, treeRows: treeRows2 };
    }
  });

  // shared/generators.js
  var require_generators = __commonJS({
    "shared/generators.js"(exports, module) {
      "use strict";
      var q = (s) => JSON.stringify(String(s));
      function center(step) {
        const b = step.element && step.element.bounds;
        if (b) return { x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) };
        return { x: step.x, y: step.y };
      }
      function pyLiteral(v, ind = "") {
        if (v === null || v === void 0) return "None";
        if (v === true) return "True";
        if (v === false) return "False";
        if (typeof v === "number") return String(v);
        if (typeof v === "string") return q(v);
        if (Array.isArray(v)) return `[${v.map((x) => pyLiteral(x, ind)).join(", ")}]`;
        const inner = ind + "    ";
        const body = Object.entries(v).map(([k, x]) => `${inner}${q(k)}: ${pyLiteral(x, inner)},`).join("\n");
        return `{
${body}
${ind}}`;
      }
      var appKey = (ctx) => ctx.platform === "ios" ? "bundleId" : "appId";
      function scriptCaps(caps) {
        const c = { ...caps };
        delete c["appium:newCommandTimeout"];
        return c;
      }
      function wdioSel(loc) {
        if (loc.strategy === "accessibility id") return q(`~${loc.value}`);
        return q(`${loc.strategy}:${loc.value}`);
      }
      function wdioStep(s, ctx) {
        const L = s.locator;
        const p = center(s);
        switch (s.action) {
          case "launch":
            return [
              `await driver.execute('mobile: terminateApp', { ${appKey(ctx)}: ${q(s.appId)} }).catch(() => {});`,
              `await driver.execute('mobile: activateApp', { ${appKey(ctx)}: ${q(s.appId)} });`
            ];
          case "tap":
            return [L ? `await (await find(${wdioSel(L)})).click();` : `await tapAt(${p.x}, ${p.y});`];
          case "type":
            return [`await (await find(${wdioSel(L)})).setValue(${q(s.text)});`];
          case "assertVisible":
            return [`await find(${wdioSel(L)});`];
          case "assertText":
            return [
              `assert.ok((await (await find(${wdioSel(L)})).getText()).includes(${q(s.text)}),`,
              `  ${q(`Expected text "${s.text}"`)});`
            ];
          case "swipe":
            return [`await swipe(${q(s.direction)});`];
          case "back":
            return ["await driver.back();"];
          case "wait":
            return [`await driver.pause(${s.ms});`];
          default:
            return [`// unsupported step: ${s.action}`];
        }
      }
      function wdio(steps, ctx) {
        const u = new URL(ctx.appiumUrl);
        const body = steps.map((s, i) => [`    // ${i + 1}. ${s.label}`, ...wdioStep(s, ctx).map((l) => "    " + l)].join("\n")).join("\n\n");
        return `// ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
// Run:  npm i -D webdriverio mocha  &&  npx mocha --timeout 180000 ${slug2(ctx.testName)}.spec.js
const { remote } = require('webdriverio');
const assert = require('assert');

const CAPABILITIES = ${JSON.stringify(scriptCaps(ctx.caps), null, 2).replace(/\n/g, "\n")};

describe(${q(ctx.testName)}, function () {
  this.timeout(180000);
  let driver;

  before(async () => {
    driver = await remote({
      protocol: ${q(u.protocol.replace(":", ""))},
      hostname: ${q(u.hostname)},
      port: ${Number(u.port) || 4723},
      path: ${q(u.pathname || "/")},
      logLevel: 'warn',
      capabilities: CAPABILITIES,
    });
  });

  after(async () => { if (driver) await driver.deleteSession(); });

  async function find(selector, timeout = 15000) {
    const el = await driver.$(selector);
    await el.waitForDisplayed({ timeout });
    return el;
  }

  async function tapAt(x, y) {
    await driver.performActions([{ type: 'pointer', id: 'finger1', parameters: { pointerType: 'touch' },
      actions: [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }]);
    await driver.releaseActions();
  }

  async function swipe(direction) {
    const { width, height } = await driver.getWindowRect();
    const cx = width / 2, cy = height / 2, dx = width * 0.3, dy = height * 0.25;
    const m = { up: [cx, cy + dy, cx, cy - dy], down: [cx, cy - dy, cx, cy + dy],
      left: [cx + dx, cy, cx - dx, cy], right: [cx - dx, cy, cx + dx, cy] };
    const [x1, y1, x2, y2] = m[direction].map(Math.round);
    await driver.performActions([{ type: 'pointer', id: 'finger1', parameters: { pointerType: 'touch' },
      actions: [{ type: 'pointerMove', duration: 0, x: x1, y: y1 }, { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 100 }, { type: 'pointerMove', duration: 450, x: x2, y: y2 },
        { type: 'pointerUp', button: 0 }] }]);
    await driver.releaseActions();
  }

  it(${q(ctx.testName)}, async () => {
${body}
  });
});
`;
      }
      var PY_BY = {
        "accessibility id": "AppiumBy.ACCESSIBILITY_ID",
        id: "AppiumBy.ID",
        xpath: "AppiumBy.XPATH",
        "-android uiautomator": "AppiumBy.ANDROID_UIAUTOMATOR",
        "-ios predicate string": "AppiumBy.IOS_PREDICATE"
      };
      function pyStep(s, ctx) {
        const L = s.locator;
        const f = L ? `find(driver, ${PY_BY[L.strategy]}, ${q(L.value)})` : "";
        const p = center(s);
        switch (s.action) {
          case "launch":
            return [`restart_app(driver, ${q(s.appId)})`];
          case "tap":
            return [L ? `${f}.click()` : `drag(driver, ${p.x}, ${p.y}, ${p.x}, ${p.y}, 80)`];
          case "type":
            return [`el = ${f}`, "el.clear()", `el.send_keys(${q(s.text)})`];
          case "assertVisible":
            return [`assert ${f}.is_displayed()`];
          case "assertText":
            return [`assert ${q(s.text)} in ${f}.text`];
          case "swipe":
            return [`swipe(driver, ${q(s.direction)})`];
          case "back":
            return ["driver.back()"];
          case "wait":
            return [`time.sleep(${s.ms / 1e3})`];
          default:
            return [`# unsupported step: ${s.action}`];
        }
      }
      function pytest(steps, ctx) {
        const body = steps.map((s, i) => [`    # ${i + 1}. ${s.label}`, ...pyStep(s, ctx).map((l) => "    " + l)].join("\n")).join("\n\n");
        return `# ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
# Run:  pip install Appium-Python-Client pytest  &&  python3 -m pytest -s test_${slug2(ctx.testName)}.py
import time

import pytest
from appium import webdriver
from appium.options.common.base import AppiumOptions
from appium.webdriver.common.appiumby import AppiumBy
from selenium.webdriver.common.actions import interaction
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

APPIUM_URL = ${q(ctx.appiumUrl)}
CAPABILITIES = ${pyLiteral(scriptCaps(ctx.caps))}


@pytest.fixture
def driver():
    options = AppiumOptions()
    options.load_capabilities(CAPABILITIES)
    drv = webdriver.Remote(APPIUM_URL, options=options)
    yield drv
    drv.quit()


def find(driver, by, value, timeout=15):
    return WebDriverWait(driver, timeout).until(EC.visibility_of_element_located((by, value)))


def drag(driver, x1, y1, x2, y2, ms=450):
    finger = PointerInput(interaction.POINTER_TOUCH, "finger1")
    actions = ActionBuilder(driver, mouse=finger, duration=ms)
    actions.pointer_action.move_to_location(int(x1), int(y1))
    actions.pointer_action.pointer_down()
    actions.pointer_action.pause(0.1)
    actions.pointer_action.move_to_location(int(x2), int(y2))
    actions.pointer_action.release()
    actions.perform()


def restart_app(driver, app_id):
    try:
        driver.execute_script("mobile: terminateApp", {"${appKey(ctx)}": app_id})
    except Exception:
        pass
    driver.execute_script("mobile: activateApp", {"${appKey(ctx)}": app_id})
    time.sleep(1)


def swipe(driver, direction):
    size = driver.get_window_size()
    w, h = size["width"], size["height"]
    cx, cy, dx, dy = w / 2, h / 2, w * 0.3, h * 0.25
    points = {
        "up": (cx, cy + dy, cx, cy - dy), "down": (cx, cy - dy, cx, cy + dy),
        "left": (cx + dx, cy, cx - dx, cy), "right": (cx - dx, cy, cx + dx, cy),
    }[direction]
    drag(driver, *points)


def test_${slug2(ctx.testName)}(driver):
${body || "    pass"}
`;
      }
      function javaBy(L) {
        switch (L.strategy) {
          case "accessibility id":
            return `AppiumBy.accessibilityId(${q(L.value)})`;
          case "id":
            return `By.id(${q(L.value)})`;
          case "-android uiautomator":
            return `AppiumBy.androidUIAutomator(${q(L.value)})`;
          case "-ios predicate string":
            return `AppiumBy.iOSNsPredicateString(${q(L.value)})`;
          default:
            return `By.xpath(${q(L.value)})`;
        }
      }
      function javaStep(s, ctx) {
        const L = s.locator;
        const f = L ? `find(${javaBy(L)})` : "";
        const p = center(s);
        switch (s.action) {
          case "launch":
            return [`restartApp(${q(s.appId)});`];
          case "tap":
            return [L ? `${f}.click();` : `tapAt(${p.x}, ${p.y});`];
          case "type":
            return [`WebElement el${s.id} = ${f};`, `el${s.id}.clear();`, `el${s.id}.sendKeys(${q(s.text)});`];
          case "assertVisible":
            return [`Assert.assertTrue(${f}.isDisplayed());`];
          case "assertText":
            return [`Assert.assertTrue(${f}.getText().contains(${q(s.text)}));`];
          case "swipe":
            return [`swipe(${q(s.direction)});`];
          case "back":
            return ["driver.navigate().back();"];
          case "wait":
            return [`Thread.sleep(${s.ms});`];
          default:
            return [`// unsupported step: ${s.action}`];
        }
      }
      function java(steps, ctx) {
        const cls = className2(ctx.testName);
        const caps = Object.entries(scriptCaps(ctx.caps)).map(([k, v]) => `        caps.setCapability(${q(k)}, ${typeof v === "string" ? q(v) : JSON.stringify(v)});`).join("\n");
        const body = steps.map((s, i) => [`        // ${i + 1}. ${s.label}`, ...javaStep(s, ctx).map((l) => "        " + l)].join("\n")).join("\n\n");
        return `// ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
import io.appium.java_client.AppiumBy;
import io.appium.java_client.AppiumDriver;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.MutableCapabilities;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.interactions.PointerInput;
import org.openqa.selenium.interactions.Sequence;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.testng.Assert;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.Test;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;

public class ${cls} {
    private AppiumDriver driver;
    private WebDriverWait wait;

    @BeforeMethod
    public void setUp() throws Exception {
        MutableCapabilities caps = new MutableCapabilities();
${caps}
        driver = new AppiumDriver(new URI(${q(ctx.appiumUrl)}).toURL(), caps);
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
    }

    @AfterMethod(alwaysRun = true)
    public void tearDown() {
        if (driver != null) driver.quit();
    }

    private WebElement find(By by) {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(by));
    }

    private void drag(int x1, int y1, int x2, int y2, int ms) {
        PointerInput finger = new PointerInput(PointerInput.Kind.TOUCH, "finger1");
        Sequence seq = new Sequence(finger, 1)
            .addAction(finger.createPointerMove(Duration.ZERO, PointerInput.Origin.viewport(), x1, y1))
            .addAction(finger.createPointerDown(PointerInput.MouseButton.LEFT.asArg()))
            .addAction(finger.createPointerMove(Duration.ofMillis(ms), PointerInput.Origin.viewport(), x2, y2))
            .addAction(finger.createPointerUp(PointerInput.MouseButton.LEFT.asArg()));
        driver.perform(List.of(seq));
    }

    private void tapAt(int x, int y) { drag(x, y, x, y, 80); }

    private void restartApp(String appId) throws InterruptedException {
        try { driver.executeScript("mobile: terminateApp", Map.of("${appKey(ctx)}", appId)); } catch (Exception ignored) { }
        driver.executeScript("mobile: activateApp", Map.of("${appKey(ctx)}", appId));
        Thread.sleep(1000);
    }

    private void swipe(String direction) {
        Dimension s = driver.manage().window().getSize();
        int cx = s.width / 2, cy = s.height / 2, dx = (int) (s.width * 0.3), dy = (int) (s.height * 0.25);
        switch (direction) {
            case "up": drag(cx, cy + dy, cx, cy - dy, 450); break;
            case "down": drag(cx, cy - dy, cx, cy + dy, 450); break;
            case "left": drag(cx + dx, cy, cx - dx, cy, 450); break;
            default: drag(cx - dx, cy, cx + dx, cy, 450);
        }
    }

    @Test
    public void ${camel(ctx.testName)}() throws Exception {
${body}
    }
}
`;
      }
      function pom() {
        return `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.aiqeacademy</groupId>
  <artifactId>mobile-stud-tests</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.source>17</maven.compiler.source>
    <maven.compiler.target>17</maven.compiler.target>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>
  <dependencies>
    <dependency>
      <groupId>io.appium</groupId>
      <artifactId>java-client</artifactId>
      <version>9.3.0</version>
    </dependency>
    <dependency>
      <groupId>org.testng</groupId>
      <artifactId>testng</artifactId>
      <version>7.10.2</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-surefire-plugin</artifactId>
        <version>3.2.5</version>
      </plugin>
    </plugins>
  </build>
</project>
`;
      }
      var reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      function maestroTarget(s, ctx) {
        const L = s.locator || {};
        const el = s.element || {};
        if (L.strategy === "id") return { id: L.value };
        if (L.strategy === "accessibility id") {
          return ctx.platform === "ios" ? { id: L.value } : { text: reEsc(el.text || L.value) };
        }
        const t = el.text || el.label || el.desc;
        if (t && L.strategy !== "xpath") return { text: reEsc(t) };
        if (t && L.value && !L.value.startsWith("/hierarchy") && !L.value.startsWith("//XCUIElementTypeApplication")) {
          return { text: reEsc(t) };
        }
        const p = center(s);
        const w = ctx.screen && ctx.screen.width || 1, h = ctx.screen && ctx.screen.height || 1;
        return { point: `${Math.round(p.x / w * 100)}%,${Math.round(p.y / h * 100)}%` };
      }
      function yamlSel(t, ind) {
        if (t.point) return [`${ind}point: ${q(t.point)}`];
        if (t.id) return [`${ind}id: ${q(t.id)}`];
        return [`${ind}text: ${q(t.text)}`];
      }
      function maestro(steps, ctx) {
        const appId = ctx.caps["appium:appPackage"] || ctx.caps["appium:bundleId"] || "com.example.app";
        const out = [];
        for (const [i, s] of steps.entries()) {
          out.push(`# ${i + 1}. ${s.label}`);
          const t = (s.locator || s.element) && s.action !== "launch" ? maestroTarget(s, ctx) : null;
          switch (s.action) {
            case "launch":
              out.push("- launchApp:", `    appId: ${q(s.appId)}`, "    stopApp: true");
              break;
            case "tap":
              if (!t) {
                out.push("- tapOn:", ...yamlSel(maestroTarget(s, ctx), "    "));
                break;
              }
              out.push("- tapOn:", ...yamlSel(t, "    "));
              break;
            case "type":
              out.push("- tapOn:", ...yamlSel(t, "    "), "- eraseText", `- inputText: ${q(s.text)}`);
              break;
            case "assertVisible":
              out.push("- assertVisible:", ...yamlSel(t, "    "));
              break;
            case "assertText":
              out.push("- assertVisible:", `    text: ${q(".*" + reEsc(s.text) + ".*")}`);
              break;
            case "swipe":
              out.push("- swipe:", `    direction: ${s.direction.toUpperCase()}`);
              break;
            case "back":
              out.push("- back");
              break;
            case "wait":
              out.push("- waitForAnimationToEnd:", `    timeout: ${s.ms}`);
              break;
            default:
              out.push(`# unsupported step: ${s.action}`);
          }
        }
        return `# ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
# Run:  maestro test ${slug2(ctx.testName)}.yaml
appId: ${appId}
---
${steps.some((s) => s.action === "launch") ? "" : "- launchApp\n"}${out.join("\n")}
`;
      }
      function slug2(s) {
        return String(s || "recorded_flow").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "recorded_flow";
      }
      function words(s) {
        return String(s || "recorded flow").replace(/[^A-Za-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
      }
      function className2(s) {
        const w = words(s).map((x) => x[0].toUpperCase() + x.slice(1));
        let n = w.join("") || "RecordedFlow";
        if (/^\d/.test(n)) n = "T" + n;
        return n.endsWith("Test") ? n : n + "Test";
      }
      function camel(s) {
        const w = words(s);
        let n = w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1) : x.toLowerCase()).join("") || "recordedFlow";
        if (/^\d/.test(n)) n = "t" + n;
        return n;
      }
      function snippet2(framework, loc, el = {}, platform = "android") {
        switch (framework) {
          case "wdio":
            return `await $(${wdioSel(loc)})`;
          case "pytest":
            return `driver.find_element(${PY_BY[loc.strategy]}, ${q(loc.value)})`;
          case "java":
            return `driver.findElement(${javaBy(loc)})`;
          case "maestro": {
            const t = maestroTarget({ locator: loc, element: el }, { platform, screen: {} });
            if (t.point) return "# needs a stable attribute \u2014 use a coordinate or add an accessibility id";
            return t.id ? `- tapOn:
    id: ${q(t.id)}` : `- tapOn: ${q(t.text)}`;
          }
          case "playwright":
            return `${pwLoc({ locator: loc, element: el, css: el && el.css }) || "page.locator(\u2026)"}`;
          case "uiautomator2":
            if (!loc) return "d(\u2026)";
            return u2Find(loc) || `d(resourceId=${q(loc.value)})`;
          default:
            return `${loc.strategy}: ${loc.value}`;
        }
      }
      var cssQ = (v) => String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      function pwLoc(s) {
        if (s.css) return `page.locator(${q(s.css)})`;
        const L = s.locator;
        if (!L) return null;
        switch (L.strategy) {
          case "id":
            return `page.locator(${q(`[data-testid="${cssQ(L.value)}"], [id="${cssQ(L.value)}"]`)}).first()`;
          case "accessibility id":
            return `page.getByLabel(${q(L.value)}).first()`;
          case "class name":
            return `page.locator(${q(L.value)}).first()`;
          default: {
            const t = String(L.value).match(/text\("((?:[^"\\]|\\.)*)"\)/);
            if (t) return `page.getByText(${q(t[1].replace(/\\(.)/g, "$1"))}, { exact: true }).first()`;
            return s.element && s.element.text ? `page.getByText(${q(s.element.text)}, { exact: true }).first()` : null;
          }
        }
      }
      function pwStep(s, ctx) {
        const loc = pwLoc(s), p = center(s);
        switch (s.action) {
          case "launch":
            return [`await page.goto(${q(s.appId && /^https?:/.test(s.appId) ? s.appId : ctx.web.url)});`];
          case "tap":
            return [loc ? `await ${loc}.tap();` : `await page.touchscreen.tap(${p.x}, ${p.y});`];
          case "type":
            return [`await ${loc}.fill(${q(s.text)});`];
          case "assertVisible":
            return [`await expect(${loc}).toBeVisible();`];
          case "assertText":
            return [`await expect(${loc}).toContainText(${q(s.text)});`];
          case "swipe":
            return [`await page.mouse.wheel(0, ${s.direction === "up" ? 600 : s.direction === "down" ? -600 : 0});`];
          case "back":
            return ["await page.goBack();"];
          case "wait":
            return [`await page.waitForTimeout(${s.ms});`];
          default:
            return [`// unsupported step: ${s.action}`];
        }
      }
      function playwright(steps, ctx) {
        const web = ctx.caps && ctx.caps["mtr:web"] || ctx.web || { url: "about:blank", viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "" };
        ctx = { ...ctx, web };
        const body = steps.map((s, i) => [`  // ${i + 1}. ${s.label}`, ...pwStep(s, ctx).map((l) => "  " + l)].join("\n")).join("\n\n");
        return `// ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
// Website test on ${web.device || "a phone"} (${web.viewport.width}\xD7${web.viewport.height}, @${web.deviceScaleFactor}x).
// Run:  npm i -D @playwright/test  &&  npx playwright install ${web.ios ? "webkit" : "chromium"}  &&  npx playwright test ${slug2(ctx.testName)}.spec.js
const { test, expect } = require('@playwright/test');

test.use({
  browserName: ${q(web.ios ? "webkit" : "chromium")},
  viewport: ${JSON.stringify(web.viewport)},
  deviceScaleFactor: ${web.deviceScaleFactor},
  isMobile: ${web.ios ? "false" : String(!!web.isMobile)},
  hasTouch: true,
  userAgent: ${q(web.userAgent)},
});

test(${q(ctx.testName)}, async ({ page }) => {
${body}
});
`;
      }
      // ---- Python + uiautomator2 (Android only) ------------------------------
      var U2_KW = { id: "resourceId", "accessibility id": "description", "class name": "className" };
      function u2Args(uiSelector) {
        const out = [];
        const re = /\.(text|textContains|resourceId|description|descriptionContains|className)\("((?:[^"\\]|\\.)*)"\)/g;
        let m;
        while ((m = re.exec(String(uiSelector || "")))) {
          const v = m[2].replace(/\\(.)/g, "$1");
          if (m[1] === "textContains") out.push(`textContains=${q(v)}`);
          else if (m[1] === "descriptionContains") out.push(`descriptionContains=${q(v)}`);
          else out.push(`${m[1]}=${q(v)}`);
        }
        return out.join(", ") || 'className="android.view.View"';
      }
      function u2Find(loc) {
        if (!loc) return null;
        if (loc.strategy === "xpath") return `d.xpath(${q(loc.value)})`;
        if (loc.strategy === "-android uiautomator") {
          const i = (String(loc.value).match(/\.instance\((\d+)\)/) || [])[1];
          return `d(${u2Args(loc.value)})${i != null ? `[${i}]` : ""}`;
        }
        if (loc.strategy === "-ios predicate string") return null;
        return `d(${U2_KW[loc.strategy] || "resourceId"}=${q(loc.value)})`;
      }
      function u2Step(s, ctx) {
        const sel = u2Find(s.locator);
        const p = center(s);
        switch (s.action) {
          case "launch":
            return [`start_app(d, ${q(s.appId || ctx.appId || "")})`];
          case "tap":
            return [sel ? `${sel}.click()` : `d.click(${p.x}, ${p.y})`];
          case "type":
            return [sel ? `${sel}.set_text(${q(s.text)})` : `# no locator for this input \u2014 set the target by hand`];
          case "assertVisible":
            return [sel ? `assert ${sel}.exists(timeout=WAIT), ${q(s.label)}` : `# no locator for this check \u2014 add the assertion by hand`];
          case "assertText":
            return [sel ? `assert ${q(s.text)} in ${sel}.get_text(), ${q(s.label)}` : `# no locator for this check \u2014 add the assertion by hand`];
          case "swipe":
            return [`d.swipe_ext(${q(s.direction || "up")}, scale=0.8)`];
          case "back":
            return ['d.press("back")'];
          case "wait":
            return [`time.sleep(${s.ms / 1e3})`];
          default:
            return [`# unsupported step: ${s.action}`];
        }
      }
      function uiautomator2(steps, ctx) {
        const launch = steps.find((s) => s.action === "launch" && s.appId);
        const appId = (launch && launch.appId) || ctx.appId || (ctx.caps && ctx.caps["appium:appPackage"]) || "";
        const serial = (ctx.caps && (ctx.caps["appium:udid"] || ctx.caps["appium:deviceName"])) || "";
        const body = steps.map((s, i) => [`    # ${i + 1}. ${s.label}`, ...u2Step(s, ctx).map((l) => "    " + l)].join("\n")).join("\n\n");
        return `# ${ctx.testName} \u2014 generated by APP UI Recorder for Android and iOS by bigworldxld
# Run:  python3 -m pip install uiautomator2
#       python3 -m uiautomator2 init        # first run: install the ATX agent on the phone
#       python3 ${slug2(ctx.testName)}.py
import time

import uiautomator2 as u2

SERIAL = ${q(serial)}      # empty string connects to the only device
APP_ID = ${q(appId)}
WAIT = 10.0                # seconds to wait for an element


def start_app(d, app_id):
    d.app_start(app_id, stop=True)      # cold start: stop, then start
    time.sleep(1)


def main():
    d = u2.connect(SERIAL or None)
    d.settings["wait_timeout"] = WAIT

${body}

    print("PASSED \u2014 ${ctx.testName}")


if __name__ == "__main__":
    main()
`;
      }
      function hdcStep(s) {
        const p = center(s);
        switch (s.action) {
          case "launch":
            return [`hdc shell aa start -b "${s.appId || ""}"`];
          case "tap":
            return [`hdc shell uitest uiInput click ${p.x} ${p.y}`];
          case "type":
            return [`hdc shell uitest uiInput inputText "${(s.text || "").replace(/"/g, '\\"')}"`];
          case "swipe": {
            const dir = s.direction || "up";
            const m = { up: "500 1500 500 500", down: "500 500 500 1500", left: "900 1000 200 1000", right: "200 1000 900 1000" };
            return [`hdc shell uitest uiInput swipe ${m[dir] || m.up} 600`];
          }
          case "back":
            return [`hdc shell uitest uiInput keyEvent BACK`];
          case "wait":
            return [`sleep ${(s.ms / 1e3).toFixed(1)}`];
          case "assertVisible":
            return [`# assert element visible: ${s.label}`];
          case "assertText":
            return [`# assert text "${s.text}" present: ${s.label}`];
          default:
            return [`# unsupported step: ${s.action}`];
        }
      }
      function hdc_shell(steps, ctx) {
        const body = steps.map((s, i) => `# ${i + 1}. ${s.label}\n${hdcStep(s).map((l) => l).join("\n")}`).join("\n\n");
        return `#!/usr/bin/env bash
# ${ctx.testName} — generated by APP UI Recorder for Android and iOS by bigworldxld
# HarmonyOS / OpenHarmony — requires hdc (Huawei Device Connector) on PATH
# Run:  bash ${slug2(ctx.testName)}.sh

set -e

${body}

echo "PASSED — ${ctx.testName}"
`;
      }
      function hdc_python(steps, ctx) {
        const body = steps.map((s, i) => {
          const lines = hdcStep(s).map((l) => {
            if (l.startsWith("#")) return "    " + l;
            // strip "hdc " prefix and call hdc() helper
            return `    hdc("${l.replace(/^hdc /, "").replace(/"/g, '\\"')}")`;
          });
          return `    # ${i + 1}. ${s.label}\n${lines.join("\n")}`;
        }).join("\n\n");
        return `# ${ctx.testName} — generated by APP UI Recorder for Android and iOS by bigworldxld
# HarmonyOS / OpenHarmony — requires hdc (Huawei Device Connector) on PATH
# Run:  python3 ${slug2(ctx.testName)}.py
import subprocess
import time


def hdc(cmd: str) -> str:
    """Run an hdc shell/subcommand and return stdout."""
    parts = cmd.split(" ", 1)
    full = ["hdc"] + parts
    r = subprocess.run(full, capture_output=True, text=True, timeout=60)
    if r.returncode != 0:
        raise RuntimeError(f"hdc failed: {r.stderr or r.stdout}")
    return r.stdout


def main():
${body}

    print("PASSED — ${ctx.testName}")


if __name__ == "__main__":
    main()
`;
      }
      module.exports = {
        generators: { wdio, pytest, java, maestro, playwright, uiautomator2, hdc_shell, hdc_python },
        pom,
        slug: slug2,
        className: className2,
        snippet: snippet2
      };
    }
  });

  // shared/ai.js
  var require_ai = __commonJS({
    "shared/ai.js"(exports, module) {
      "use strict";
      var SYSTEM = `You are a senior mobile test automation architect.
Convert a recorded sequence of mobile UI steps into a clean, runnable automated test in the requested framework.
Rules:
- Use the recorded locators. "locator" is the preferred one; "alternatives" are fallbacks.
  If the framework cannot use a locator type (e.g. Espresso/XCUITest cannot use Appium XPath),
  map to the closest native equivalent using the element details (resource id, content description, text, accessibility identifier, label).
- Use explicit waits for elements. Do not add sleeps except for recorded "wait" steps.
- Include setup and teardown. For Appium-based frameworks use the given Appium URL and capabilities.
- Swipe directions describe finger movement ("up" = finger moves up, content scrolls down).
- Add one short comment per step that matches the step label.
- Follow the framework's current idioms and naming conventions.
- Output ONLY one fenced code block containing the complete file. No explanation before or after.`;
      function buildPrompt({ framework, frameworkName, customFramework, pageObjects, notes, ctx, steps, baseline }) {
        const target = framework === "custom" ? customFramework : frameworkName;
        const parts = [
          `Target framework: ${target}`,
          `Platform: ${ctx.platform}`,
          `Test name: ${ctx.testName}`,
          `Appium URL: ${ctx.appiumUrl}`,
          `Capabilities:
${JSON.stringify(ctx.caps, null, 2)}`,
          `Screen size (device coordinates): ${JSON.stringify(ctx.screen)}`,
          `Recorded steps:
${JSON.stringify(steps.map(clean), null, 2)}`
        ];
        if (pageObjects) parts.push("Structure the code with the Page Object Model: one page/screen object holding locators and actions, plus the test. Put everything in a single file.");
        if (notes) parts.push(`Extra instructions from the user: ${notes}`);
        if (baseline) parts.push(`A working baseline generated from a template is below. Keep its behaviour, improve readability and robustness:
\`\`\`
${baseline}
\`\`\``);
        return parts.join("\n\n");
      }
      function clean(s) {
        const { id, label, action, locator, alternatives, element, text, direction, ms, x, y } = s;
        return { id, label, action, locator, alternatives, element, text, direction, ms, point: x != null ? { x, y } : void 0 };
      }
      function extractCode(txt) {
        const m = String(txt).match(/```[\w+#.-]*\s*\n([\s\S]*?)```/);
        return (m ? m[1] : txt).trim() + "\n";
      }
      var env = (k) => typeof process !== "undefined" && process.env ? process.env[k] : void 0;
      async function post(url, headers, body) {
        const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
        const txt = await res.text();
        if (!res.ok) throw new Error(`AI provider error ${res.status}: ${txt.slice(0, 400)}`);
        return JSON.parse(txt);
      }
      async function complete(settings, system, user) {
        const provider = settings.provider || "anthropic";
        if (provider === "anthropic") {
          const key = settings.apiKey || env("ANTHROPIC_API_KEY");
          if (!key) throw new Error("No Anthropic API key. Add one in Settings (or set ANTHROPIC_API_KEY for the helper).");
          const data = await post(
            "https://api.anthropic.com/v1/messages",
            { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
            { model: settings.model || "claude-sonnet-5-5", max_tokens: 8e3, system, messages: [{ role: "user", content: user }] }
          );
          return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
        }
        if (provider === "openai") {
          const key = settings.apiKey || env("OPENAI_API_KEY") || "";
          const base = (settings.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
          if (!settings.model) throw new Error("Set a model name in Settings for the OpenAI-compatible provider.");
          const data = await post(
            `${base}/chat/completions`,
            key ? { authorization: `Bearer ${key}` } : {},
            { model: settings.model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }
          );
          return data.choices[0].message.content;
        }
        if (provider === "ollama") {
          const base = (settings.baseUrl || "http://127.0.0.1:11434").replace(/\/+$/, "");
          const data = await post(
            `${base}/api/chat`,
            {},
            {
              model: settings.model || "qwen2.5-coder:7b",
              stream: false,
              messages: [{ role: "system", content: system }, { role: "user", content: user }]
            }
          );
          return data.message.content;
        }
        throw new Error(`Unknown AI provider: ${provider}`);
      }
      async function chat(settings = {}, { system, text, image, maxTokens = 4e3 }) {
        const provider = settings.provider || "anthropic";
        if (provider === "anthropic") {
          const key = settings.apiKey || env("ANTHROPIC_API_KEY");
          if (!key) throw new Error("No Anthropic API key. Add one in Settings (or set ANTHROPIC_API_KEY for the helper).");
          const content = [];
          if (image) content.push({ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } });
          content.push({ type: "text", text });
          const data = await post(
            "https://api.anthropic.com/v1/messages",
            { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
            { model: settings.model || "claude-sonnet-5-5", max_tokens: maxTokens, system, messages: [{ role: "user", content }] }
          );
          return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
        }
        if (provider === "openai") {
          const key = settings.apiKey || env("OPENAI_API_KEY") || "";
          const base = (settings.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
          if (!settings.model) throw new Error("Set a model name in Settings for the OpenAI-compatible provider.");
          const content = [{ type: "text", text }];
          if (image) content.unshift({ type: "image_url", image_url: { url: `data:${image.mediaType};base64,${image.data}` } });
          const data = await post(
            `${base}/chat/completions`,
            key ? { authorization: `Bearer ${key}` } : {},
            { model: settings.model, max_tokens: maxTokens, messages: [{ role: "system", content: system }, { role: "user", content }] }
          );
          return data.choices[0].message.content;
        }
        if (provider === "ollama") {
          const base = (settings.baseUrl || "http://127.0.0.1:11434").replace(/\/+$/, "");
          const msg2 = { role: "user", content: text };
          if (image && /llava|vl|vision|gemma3|llama3\.2-vision|minicpm/i.test(settings.model || "")) msg2.images = [image.data];
          const data = await post(`${base}/api/chat`, {}, {
            model: settings.model || "qwen2.5-coder:7b",
            stream: false,
            format: "json",
            messages: [{ role: "system", content: system }, msg2]
          });
          return data.message.content;
        }
        throw new Error(`Unknown AI provider: ${provider}`);
      }
      function parseJson(txt) {
        const s = String(txt);
        const fence = s.match(/```(?:json)?\s*\n([\s\S]*?)```/);
        const body = fence ? fence[1] : s;
        const start = body.indexOf("{");
        if (start < 0) throw new Error("The AI reply had no JSON.");
        let depth = 0, inStr = false, esc3 = false;
        for (let i = start; i < body.length; i++) {
          const c = body[i];
          if (inStr) {
            if (esc3) esc3 = false;
            else if (c === "\\") esc3 = true;
            else if (c === '"') inStr = false;
            continue;
          }
          if (c === '"') inStr = true;
          else if (c === "{") depth++;
          else if (c === "}" && --depth === 0) return JSON.parse(body.slice(start, i + 1));
        }
        throw new Error("The AI reply had incomplete JSON.");
      }
      async function generateWithAI2(opts, settings) {
        const raw = await complete(settings || {}, SYSTEM, buildPrompt(opts));
        return extractCode(raw);
      }
      module.exports = { generateWithAI: generateWithAI2, buildPrompt, extractCode, chat, parseJson };
    }
  });

  // shared/frameworks.js
  var require_frameworks = __commonJS({
    "shared/frameworks.js"(exports, module) {
      "use strict";
      module.exports = {
        wdio: {
          name: "WebdriverIO + Mocha (JavaScript)",
          lang: "javascript",
          ext: ".spec.js",
          template: true,
          dir: "wdio",
          run: "npx mocha --timeout 180000 {file}"
        },
        pytest: {
          name: "Appium Python + pytest",
          lang: "python",
          ext: ".py",
          prefix: "test_",
          template: true,
          dir: "python",
          run: "python3 -m pytest -s -q {file}"
        },
        java: {
          name: "Appium Java + TestNG",
          lang: "java",
          ext: ".java",
          template: true,
          dir: "java",
          srcDir: "src/test/java",
          run: "mvn -q test -Dtest={class}"
        },
        maestro: {
          name: "Maestro (YAML)",
          lang: "yaml",
          ext: ".yaml",
          template: true,
          dir: "maestro",
          run: "maestro test {file}"
        },
        playwright: {
          name: "Playwright (websites on a phone)",
          lang: "javascript",
          ext: ".spec.js",
          web: true,
          template: true,
          dir: "playwright",
          run: "npx playwright test {file}"
        },
        uiautomator2: {
          name: "Python + uiautomator2 (Android)",
          lang: "python",
          ext: ".py",
          template: true,
          dir: "uiautomator2",
          run: "python3 {file}"
        },
        robot: {
          name: "Robot Framework + AppiumLibrary",
          lang: "robot",
          ext: ".robot",
          dir: "robot",
          run: "robot --outputdir results {file}"
        },
        espresso: { name: "Espresso (Kotlin, Android)", lang: "kotlin", ext: ".kt", dir: "espresso" },
        xcuitest: { name: "XCUITest (Swift, iOS)", lang: "swift", ext: ".swift", dir: "xcuitest" },
        detox: { name: "Detox (React Native)", lang: "javascript", ext: ".e2e.js", dir: "detox" },
        flutter: { name: "Flutter integration_test (Dart)", lang: "dart", ext: "_test.dart", dir: "flutter" },
        hdc_shell: {
          name: "HarmonyOS hdc (shell script)",
          lang: "bash",
          ext: ".sh",
          dir: "hdc",
          run: "bash {file}"
        },
        hdc_python: {
          name: "HarmonyOS hdc (Python)",
          lang: "python",
          ext: ".py",
          dir: "hdc",
          run: "python3 {file}"
        },
        custom: { name: "Other framework (describe it)", lang: "", ext: ".txt", dir: "custom" }
      };
    }
  });

  // shared/apk-label.js
  var require_apk_label = __commonJS({
    "shared/apk-label.js"(exports, module) {
      "use strict";
      var u162 = (b, o) => b[o] | b[o + 1] << 8;
      var u322 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
      async function inflateRaw(data) {
        const ds = new DecompressionStream("deflate-raw");
        const out = new Response(new Blob([data]).stream().pipeThrough(ds));
        return new Uint8Array(await out.arrayBuffer());
      }
      async function zipDirectory(read, fileSize) {
        const tailLen = Math.min(fileSize, 65557);
        const tail = await read(fileSize - tailLen, tailLen);
        let eocd = -1;
        for (let i = tail.length - 22; i >= 0; i--) if (u322(tail, i) === 101010256) {
          eocd = i;
          break;
        }
        if (eocd < 0) throw new Error("Not a ZIP/APK");
        const cdSize = u322(tail, eocd + 12), cdOffset = u322(tail, eocd + 16);
        const cd = await read(cdOffset, cdSize);
        const entries = {};
        for (let p = 0; p + 46 <= cd.length && u322(cd, p) === 33639248; ) {
          const method = u162(cd, p + 10), compSize = u322(cd, p + 20), size = u322(cd, p + 24);
          const nameLen = u162(cd, p + 28), extraLen = u162(cd, p + 30), commentLen = u162(cd, p + 32);
          const localOffset = u322(cd, p + 42);
          const name = new TextDecoder().decode(cd.subarray(p + 46, p + 46 + nameLen));
          entries[name] = { method, compSize, size, localOffset };
          p += 46 + nameLen + extraLen + commentLen;
        }
        return entries;
      }
      async function readEntry(read, e) {
        const lh = await read(e.localOffset, 30);
        const start = e.localOffset + 30 + u162(lh, 26) + u162(lh, 28);
        const data = await read(start, e.compSize);
        return e.method === 0 ? data : inflateRaw(data);
      }
      function stringPool(b, off) {
        const headerSize = u162(b, off + 2);
        const count = u322(b, off + 8), flags = u322(b, off + 16), stringsStart = u322(b, off + 20);
        const utf8 = (flags & 256) !== 0;
        const out = new Array(count);
        const dec8 = new TextDecoder("utf-8"), dec16 = new TextDecoder("utf-16le");
        for (let i = 0; i < count; i++) {
          let p = off + stringsStart + u322(b, off + headerSize + i * 4);
          if (utf8) {
            p += b[p] & 128 ? 2 : 1;
            let n = b[p];
            if (n & 128) {
              n = (n & 127) << 8 | b[p + 1];
              p += 2;
            } else p += 1;
            out[i] = dec8.decode(b.subarray(p, p + n));
          } else {
            let n = u162(b, p);
            if (n & 32768) {
              n = (n & 32767) << 16 | u162(b, p + 2);
              p += 4;
            } else p += 2;
            out[i] = dec16.decode(b.subarray(p, p + n * 2));
          }
        }
        return out;
      }
      var LABEL_ATTR = 16842753;
      function manifestLabel(b) {
        let strings = [], resIds = [];
        let p = u162(b, 2);
        let found = null, activityLabel = null;
        while (p + 8 <= b.length) {
          const type = u162(b, p), size = u322(b, p + 4);
          if (!size) break;
          if (type === 1) strings = stringPool(b, p);
          else if (type === 384) {
            resIds = [];
            for (let q = p + 8; q < p + size; q += 4) resIds.push(u322(b, q));
          } else if (type === 258) {
            const tag = strings[u322(b, p + 20)];
            if (tag === "application" || tag === "activity" && !activityLabel) {
              const attrStart = u162(b, p + 24), attrSize = u162(b, p + 26), attrCount = u162(b, p + 28);
              for (let i = 0; i < attrCount; i++) {
                const a = p + 16 + attrStart + i * attrSize;
                const nameIdx = u322(b, a + 4);
                if (resIds[nameIdx] !== LABEL_ATTR && strings[nameIdx] !== "label") continue;
                const raw = u322(b, a + 8), dataType = b[a + 15], data = u322(b, a + 16);
                const v = dataType === 3 ? { string: strings[raw !== 4294967295 ? raw : data] } : dataType === 1 ? { ref: data } : null;
                if (tag === "application") found = v;
                else activityLabel = v;
              }
              if (tag === "application" && found) return found;
            }
          }
          p += size;
        }
        return found || activityLabel;
      }
      function arscString(b, resId) {
        const pkgId = resId >>> 24, typeId = resId >>> 16 & 255, entryId = resId & 65535;
        let globalStrings = null, best = null, bestRank = 9;
        let p = u162(b, 2);
        while (p + 8 <= b.length) {
          const type = u162(b, p), size = u322(b, p + 4);
          if (!size) break;
          if (type === 1 && !globalStrings) globalStrings = stringPool(b, p);
          else if (type === 512 && u322(b, p + 8) === pkgId) {
            let q = p + u162(b, p + 2);
            const end = p + size;
            while (q + 8 <= end) {
              const t = u162(b, q), sz = u322(b, q + 4);
              if (!sz) break;
              if (t === 513 && b[q + 8] === typeId) {
                const hdr = u162(b, q + 2), flags = b[q + 9], count = u322(b, q + 12), entriesStart = u322(b, q + 16);
                const cfg = q + 20;
                const lang = String.fromCharCode(b[cfg + 8] || 0, b[cfg + 9] || 0).replace(/\0/g, "");
                const rank = !lang ? 0 : lang === "en" ? 1 : 5;
                if (entryId < count && rank < bestRank) {
                  let entryOff;
                  if (flags & 1) {
                    for (let i = 0; i < count; i++) if (u162(b, q + hdr + i * 4) === entryId) {
                      entryOff = u162(b, q + hdr + i * 4 + 2) * 4;
                      break;
                    }
                  } else {
                    const o = u322(b, q + hdr + entryId * 4);
                    entryOff = o === 4294967295 ? void 0 : flags & 2 ? u162(b, q + hdr + entryId * 2) * 4 : o;
                  }
                  if (entryOff !== void 0) {
                    const e = q + entriesStart + entryOff;
                    const eflags = u162(b, e + 2);
                    if (!(eflags & 1)) {
                      const v = e + u162(b, e);
                      const dataType = b[v + 3], data = u322(b, v + 4);
                      if (dataType === 3 && globalStrings) {
                        best = globalStrings[data];
                        bestRank = rank;
                      } else if (dataType === 1) {
                        best = { ref: data };
                        bestRank = rank;
                      }
                    }
                  }
                }
              }
              q += sz;
            }
          }
          p += size;
        }
        return best;
      }
      function manifestPackage(b) {
        let strings = [];
        let p = u162(b, 2);
        while (p + 8 <= b.length) {
          const type = u162(b, p), size = u322(b, p + 4);
          if (!size) break;
          if (type === 1) strings = stringPool(b, p);
          else if (type === 258 && strings[u322(b, p + 20)] === "manifest") {
            const attrStart = u162(b, p + 24), attrSize = u162(b, p + 26), attrCount = u162(b, p + 28);
            for (let i = 0; i < attrCount; i++) {
              const a = p + 16 + attrStart + i * attrSize;
              if (strings[u322(b, a + 4)] === "package") {
                const raw = u322(b, a + 8);
                return raw !== 4294967295 ? strings[raw] : null;
              }
            }
            return null;
          }
          p += size;
        }
        return null;
      }
      async function apkInfo2(read, fileSize) {
        const entries = await zipDirectory(read, fileSize);
        if (!entries["AndroidManifest.xml"]) throw new Error("This isn\u2019t an Android app (no AndroidManifest.xml). Pick an .apk file.");
        const pkg = manifestPackage(await readEntry(read, entries["AndroidManifest.xml"]));
        const label = await apkLabel2(read, fileSize).catch(() => null);
        return { pkg, label };
      }
      async function apkLabel2(read, fileSize) {
        const entries = await zipDirectory(read, fileSize);
        if (!entries["AndroidManifest.xml"]) return null;
        const label = manifestLabel(await readEntry(read, entries["AndroidManifest.xml"]));
        if (!label) return null;
        if (label.string) return label.string;
        if (!entries["resources.arsc"]) return null;
        const arsc = await readEntry(read, entries["resources.arsc"]);
        let v = arscString(arsc, label.ref);
        if (v && typeof v === "object") v = arscString(arsc, v.ref);
        return typeof v === "string" ? v : null;
      }
      function guessName2(pkg) {
        const skip = /* @__PURE__ */ new Set(["com", "org", "net", "io", "android", "app", "apps", "mobile", "google", "www", "prod", "release", "client"]);
        const parts = pkg.split(".").filter((s) => !skip.has(s.toLowerCase()) && !/^\d/.test(s));
        const w = parts[0] || pkg.split(".").pop();
        return w.charAt(0).toUpperCase() + w.slice(1);
      }
      module.exports = { apkLabel: apkLabel2, apkInfo: apkInfo2, guessName: guessName2, zipDirectory, manifestLabel, manifestPackage, arscString };
    }
  });

  // node_modules/yuv-buffer/yuv-buffer.js
  var require_yuv_buffer = __commonJS({
    "node_modules/yuv-buffer/yuv-buffer.js"(exports, module) {
      var YUVBuffer = {
        /**
         * Validate a plane dimension
         * @param {number} dim - vertical or horizontal dimension
         * @throws exception on zero, negative, or non-integer value
         */
        validateDimension: function(dim) {
          if (dim <= 0 || dim !== (dim | 0)) {
            throw "YUV plane dimensions must be a positive integer";
          }
        },
        /**
         * Validate a plane offset
         * @param {number} dim - vertical or horizontal dimension
         * @throws exception on negative or non-integer value
         */
        validateOffset: function(dim) {
          if (dim < 0 || dim !== (dim | 0)) {
            throw "YUV plane offsets must be a non-negative integer";
          }
        },
        /**
         * Validate and fill out a YUVFormat object structure.
         *
         * At least width and height fields are required; other fields will be
         * derived if left missing or empty:
         * - chromaWidth and chromaHeight will be copied from width and height as for a 4:4:4 layout
         * - cropLeft and cropTop will be 0
         * - cropWidth and cropHeight will be set to whatever of the frame is visible after cropTop and cropLeft are applied
         * - displayWidth and displayHeight will be set to cropWidth and cropHeight.
         *
         * @param {YUVFormat} fields - input fields, must include width and height.
         * @returns {YUVFormat} - validated structure, with all derivable fields filled out.
         * @throws exception on invalid fields or missing width/height
         */
        format: function(fields) {
          var width = fields.width, height = fields.height, chromaWidth = fields.chromaWidth || width, chromaHeight = fields.chromaHeight || height, cropLeft = fields.cropLeft || 0, cropTop = fields.cropTop || 0, cropWidth = fields.cropWidth || width - cropLeft, cropHeight = fields.cropHeight || height - cropTop, displayWidth = fields.displayWidth || cropWidth, displayHeight = fields.displayHeight || cropHeight;
          this.validateDimension(width);
          this.validateDimension(height);
          this.validateDimension(chromaWidth);
          this.validateDimension(chromaHeight);
          this.validateOffset(cropLeft);
          this.validateOffset(cropTop);
          this.validateDimension(cropWidth);
          this.validateDimension(cropHeight);
          this.validateDimension(displayWidth);
          this.validateDimension(displayHeight);
          return {
            width,
            height,
            chromaWidth,
            chromaHeight,
            cropLeft,
            cropTop,
            cropWidth,
            cropHeight,
            displayWidth,
            displayHeight
          };
        },
        /**
         * Pick a suitable stride for a custom-allocated thingy
         * @param {number} width - width in bytes
         * @returns {number} - new width in bytes at least as large
         * @throws exception on invalid input width
         */
        suitableStride: function(width) {
          YUVBuffer.validateDimension(width);
          var alignment = 4, remainder = width % alignment;
          if (remainder == 0) {
            return width;
          } else {
            return width + (alignment - remainder);
          }
        },
        /**
         * Allocate or extract a YUVPlane object from given dimensions/source.
         * @param {number} width - width in pixels
         * @param {number} height - height in pixels
         * @param {Uint8Array} source - input byte array; optional (will create empty buffer if missing)
         * @param {number} stride - row length in bytes; optional (will create a default if missing)
         * @param {number} offset - offset into source array to extract; optional (will start at 0 if missing)
         * @returns {YUVPlane} - freshly allocated planar buffer
         */
        allocPlane: function(width, height, source, stride, offset) {
          var size, bytes;
          this.validateDimension(width);
          this.validateDimension(height);
          offset = offset || 0;
          stride = stride || this.suitableStride(width);
          this.validateDimension(stride);
          if (stride < width) {
            throw "Invalid input stride for YUV plane; must be larger than width";
          }
          size = stride * height;
          if (source) {
            if (source.length - offset < size) {
              throw "Invalid input buffer for YUV plane; must be large enough for stride times height";
            }
            bytes = source.slice(offset, offset + size);
          } else {
            bytes = new Uint8Array(size);
            stride = stride || this.suitableStride(width);
          }
          return {
            bytes,
            stride
          };
        },
        /**
         * Allocate a new YUVPlane object big enough for a luma plane in the given format
         * @param {YUVFormat} format - target frame format
         * @param {Uint8Array} source - input byte array; optional (will create empty buffer if missing)
         * @param {number} stride - row length in bytes; optional (will create a default if missing)
         * @param {number} offset - offset into source array to extract; optional (will start at 0 if missing)
         * @returns {YUVPlane} - freshly allocated planar buffer
         */
        lumaPlane: function(format, source, stride, offset) {
          return this.allocPlane(format.width, format.height, source, stride, offset);
        },
        /**
         * Allocate a new YUVPlane object big enough for a chroma plane in the given format,
         * optionally copying data from an existing buffer.
         *
         * @param {YUVFormat} format - target frame format
         * @param {Uint8Array} source - input byte array; optional (will create empty buffer if missing)
         * @param {number} stride - row length in bytes; optional (will create a default if missing)
         * @param {number} offset - offset into source array to extract; optional (will start at 0 if missing)
         * @returns {YUVPlane} - freshly allocated planar buffer
         */
        chromaPlane: function(format, source, stride, offset) {
          return this.allocPlane(format.chromaWidth, format.chromaHeight, source, stride, offset);
        },
        /**
         * Allocate a new YUVFrame object big enough for the given format
         * @param {YUVFormat} format - target frame format
         * @param {YUVPlane} y - optional Y plane; if missing, fresh one will be allocated
         * @param {YUVPlane} u - optional U plane; if missing, fresh one will be allocated
         * @param {YUVPlane} v - optional V plane; if missing, fresh one will be allocated
         * @returns {YUVFrame} - freshly allocated frame buffer
         */
        frame: function(format, y, u, v) {
          y = y || this.lumaPlane(format);
          u = u || this.chromaPlane(format);
          v = v || this.chromaPlane(format);
          return {
            format,
            y,
            u,
            v
          };
        },
        /**
         * Duplicate a plane using new buffer memory.
         * @param {YUVPlane} plane - input plane to copy
         * @returns {YUVPlane} - freshly allocated and filled planar buffer
         */
        copyPlane: function(plane) {
          return {
            bytes: plane.bytes.slice(),
            stride: plane.stride
          };
        },
        /**
         * Duplicate a frame using new buffer memory.
         * @param {YUVFrame} frame - input frame to copyFrame
         * @returns {YUVFrame} - freshly allocated and filled frame buffer
         */
        copyFrame: function(frame) {
          return {
            format: frame.format,
            y: this.copyPlane(frame.y),
            u: this.copyPlane(frame.u),
            v: this.copyPlane(frame.v)
          };
        },
        /**
         * List the backing buffers for the frame's planes for transfer between
         * threads via Worker.postMessage.
         * @param {YUVFrame} frame - input frame
         * @returns {Array} - list of transferable objects
         */
        transferables: function(frame) {
          return [frame.y.bytes.buffer, frame.u.bytes.buffer, frame.v.bytes.buffer];
        }
      };
      module.exports = YUVBuffer;
    }
  });

  // node_modules/yuv-canvas/src/FrameSink.js
  var require_FrameSink = __commonJS({
    "node_modules/yuv-canvas/src/FrameSink.js"(exports, module) {
      (function() {
        "use strict";
        function FrameSink(canvas, options) {
          throw new Error("abstract");
        }
        FrameSink.prototype.drawFrame = function(buffer2) {
          throw new Error("abstract");
        };
        FrameSink.prototype.clear = function() {
          throw new Error("abstract");
        };
        module.exports = FrameSink;
      })();
    }
  });

  // node_modules/yuv-canvas/src/depower.js
  var require_depower = __commonJS({
    "node_modules/yuv-canvas/src/depower.js"(exports, module) {
      (function() {
        "use strict";
        function depower(ratio) {
          var shiftCount = 0, n = ratio >> 1;
          while (n != 0) {
            n = n >> 1;
            shiftCount++;
          }
          if (ratio !== 1 << shiftCount) {
            throw "chroma plane dimensions must be power of 2 ratio to luma plane dimensions; got " + ratio;
          }
          return shiftCount;
        }
        module.exports = depower;
      })();
    }
  });

  // node_modules/yuv-canvas/src/YCbCr.js
  var require_YCbCr = __commonJS({
    "node_modules/yuv-canvas/src/YCbCr.js"(exports, module) {
      (function() {
        "use strict";
        var depower = require_depower();
        function convertYCbCr(buffer2, output) {
          var width = buffer2.format.width | 0, height = buffer2.format.height | 0, hdec = depower(buffer2.format.width / buffer2.format.chromaWidth) | 0, vdec = depower(buffer2.format.height / buffer2.format.chromaHeight) | 0, bytesY = buffer2.y.bytes, bytesCb = buffer2.u.bytes, bytesCr = buffer2.v.bytes, strideY = buffer2.y.stride | 0, strideCb = buffer2.u.stride | 0, strideCr = buffer2.v.stride | 0, outStride = width << 2, YPtr = 0, Y0Ptr = 0, Y1Ptr = 0, CbPtr = 0, CrPtr = 0, outPtr = 0, outPtr0 = 0, outPtr1 = 0, colorCb = 0, colorCr = 0, multY = 0, multCrR = 0, multCbCrG = 0, multCbB = 0, x = 0, y = 0, xdec = 0, ydec = 0;
          if (hdec == 1 && vdec == 1) {
            outPtr0 = 0;
            outPtr1 = outStride;
            ydec = 0;
            for (y = 0; y < height; y += 2) {
              Y0Ptr = y * strideY | 0;
              Y1Ptr = Y0Ptr + strideY | 0;
              CbPtr = ydec * strideCb | 0;
              CrPtr = ydec * strideCr | 0;
              for (x = 0; x < width; x += 2) {
                colorCb = bytesCb[CbPtr++] | 0;
                colorCr = bytesCr[CrPtr++] | 0;
                multCrR = (409 * colorCr | 0) - 57088 | 0;
                multCbCrG = (100 * colorCb | 0) + (208 * colorCr | 0) - 34816 | 0;
                multCbB = (516 * colorCb | 0) - 70912 | 0;
                multY = 298 * bytesY[Y0Ptr++] | 0;
                output[outPtr0] = multY + multCrR >> 8;
                output[outPtr0 + 1] = multY - multCbCrG >> 8;
                output[outPtr0 + 2] = multY + multCbB >> 8;
                outPtr0 += 4;
                multY = 298 * bytesY[Y0Ptr++] | 0;
                output[outPtr0] = multY + multCrR >> 8;
                output[outPtr0 + 1] = multY - multCbCrG >> 8;
                output[outPtr0 + 2] = multY + multCbB >> 8;
                outPtr0 += 4;
                multY = 298 * bytesY[Y1Ptr++] | 0;
                output[outPtr1] = multY + multCrR >> 8;
                output[outPtr1 + 1] = multY - multCbCrG >> 8;
                output[outPtr1 + 2] = multY + multCbB >> 8;
                outPtr1 += 4;
                multY = 298 * bytesY[Y1Ptr++] | 0;
                output[outPtr1] = multY + multCrR >> 8;
                output[outPtr1 + 1] = multY - multCbCrG >> 8;
                output[outPtr1 + 2] = multY + multCbB >> 8;
                outPtr1 += 4;
              }
              outPtr0 += outStride;
              outPtr1 += outStride;
              ydec++;
            }
          } else {
            outPtr = 0;
            for (y = 0; y < height; y++) {
              xdec = 0;
              ydec = y >> vdec;
              YPtr = y * strideY | 0;
              CbPtr = ydec * strideCb | 0;
              CrPtr = ydec * strideCr | 0;
              for (x = 0; x < width; x++) {
                xdec = x >> hdec;
                colorCb = bytesCb[CbPtr + xdec] | 0;
                colorCr = bytesCr[CrPtr + xdec] | 0;
                multCrR = (409 * colorCr | 0) - 57088 | 0;
                multCbCrG = (100 * colorCb | 0) + (208 * colorCr | 0) - 34816 | 0;
                multCbB = (516 * colorCb | 0) - 70912 | 0;
                multY = 298 * bytesY[YPtr++] | 0;
                output[outPtr] = multY + multCrR >> 8;
                output[outPtr + 1] = multY - multCbCrG >> 8;
                output[outPtr + 2] = multY + multCbB >> 8;
                outPtr += 4;
              }
            }
          }
        }
        module.exports = {
          convertYCbCr
        };
      })();
    }
  });

  // node_modules/yuv-canvas/src/SoftwareFrameSink.js
  var require_SoftwareFrameSink = __commonJS({
    "node_modules/yuv-canvas/src/SoftwareFrameSink.js"(exports, module) {
      (function() {
        "use strict";
        var FrameSink = require_FrameSink(), YCbCr = require_YCbCr();
        function SoftwareFrameSink(canvas) {
          var self = this, ctx = canvas.getContext("2d"), imageData = null, resampleCanvas = null, resampleContext = null;
          function initImageData(width, height) {
            imageData = ctx.createImageData(width, height);
            var data = imageData.data, pixelCount = width * height * 4;
            for (var i = 0; i < pixelCount; i += 4) {
              data[i + 3] = 255;
            }
          }
          function initResampleCanvas(cropWidth, cropHeight) {
            resampleCanvas = document.createElement("canvas");
            resampleCanvas.width = cropWidth;
            resampleCanvas.height = cropHeight;
            resampleContext = resampleCanvas.getContext("2d");
          }
          self.drawFrame = function drawFrame(buffer2) {
            var format = buffer2.format;
            if (canvas.width !== format.displayWidth || canvas.height !== format.displayHeight) {
              canvas.width = format.displayWidth;
              canvas.height = format.displayHeight;
            }
            if (imageData === null || imageData.width != format.width || imageData.height != format.height) {
              initImageData(format.width, format.height);
            }
            YCbCr.convertYCbCr(buffer2, imageData.data);
            var resample = format.cropWidth != format.displayWidth || format.cropHeight != format.displayHeight;
            var drawContext;
            if (resample) {
              if (!resampleCanvas) {
                initResampleCanvas(format.cropWidth, format.cropHeight);
              }
              drawContext = resampleContext;
            } else {
              drawContext = ctx;
            }
            drawContext.putImageData(
              imageData,
              -format.cropLeft,
              -format.cropTop,
              // must offset the offset
              format.cropLeft,
              format.cropTop,
              format.cropWidth,
              format.cropHeight
            );
            if (resample) {
              ctx.drawImage(resampleCanvas, 0, 0, format.displayWidth, format.displayHeight);
            }
          };
          self.clear = function() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
          };
          return self;
        }
        SoftwareFrameSink.prototype = Object.create(FrameSink.prototype);
        module.exports = SoftwareFrameSink;
      })();
    }
  });

  // node_modules/yuv-canvas/build/shaders.js
  var require_shaders = __commonJS({
    "node_modules/yuv-canvas/build/shaders.js"(exports, module) {
      module.exports = {
        vertex: "precision mediump float;\n\nattribute vec2 aPosition;\nattribute vec2 aLumaPosition;\nattribute vec2 aChromaPosition;\nvarying vec2 vLumaPosition;\nvarying vec2 vChromaPosition;\nvoid main() {\n    gl_Position = vec4(aPosition, 0, 1);\n    vLumaPosition = aLumaPosition;\n    vChromaPosition = aChromaPosition;\n}\n",
        fragment: "// inspired by https://github.com/mbebenita/Broadway/blob/master/Player/canvas.js\n\nprecision mediump float;\n\nuniform sampler2D uTextureY;\nuniform sampler2D uTextureCb;\nuniform sampler2D uTextureCr;\nvarying vec2 vLumaPosition;\nvarying vec2 vChromaPosition;\nvoid main() {\n   // Y, Cb, and Cr planes are uploaded as ALPHA textures.\n   float fY = texture2D(uTextureY, vLumaPosition).w;\n   float fCb = texture2D(uTextureCb, vChromaPosition).w;\n   float fCr = texture2D(uTextureCr, vChromaPosition).w;\n\n   // Premultipy the Y...\n   float fYmul = fY * 1.1643828125;\n\n   // And convert that to RGB!\n   gl_FragColor = vec4(\n     fYmul + 1.59602734375 * fCr - 0.87078515625,\n     fYmul - 0.39176171875 * fCb - 0.81296875 * fCr + 0.52959375,\n     fYmul + 2.017234375   * fCb - 1.081390625,\n     1\n   );\n}\n",
        vertexStripe: "precision mediump float;\n\nattribute vec2 aPosition;\nattribute vec2 aTexturePosition;\nvarying vec2 vTexturePosition;\n\nvoid main() {\n    gl_Position = vec4(aPosition, 0, 1);\n    vTexturePosition = aTexturePosition;\n}\n",
        fragmentStripe: "// extra 'stripe' texture fiddling to work around IE 11's poor performance on gl.LUMINANCE and gl.ALPHA textures\n\nprecision mediump float;\n\nuniform sampler2D uStripe;\nuniform sampler2D uTexture;\nvarying vec2 vTexturePosition;\nvoid main() {\n   // Y, Cb, and Cr planes are mapped into a pseudo-RGBA texture\n   // so we can upload them without expanding the bytes on IE 11\n   // which doesn't allow LUMINANCE or ALPHA textures\n   // The stripe textures mark which channel to keep for each pixel.\n   // Each texture extraction will contain the relevant value in one\n   // channel only.\n\n   float fLuminance = dot(\n      texture2D(uStripe, vTexturePosition),\n      texture2D(uTexture, vTexturePosition)\n   );\n\n   gl_FragColor = vec4(0, 0, 0, fLuminance);\n}\n"
      };
    }
  });

  // node_modules/yuv-canvas/src/WebGLFrameSink.js
  var require_WebGLFrameSink = __commonJS({
    "node_modules/yuv-canvas/src/WebGLFrameSink.js"(exports, module) {
      (function() {
        "use strict";
        var FrameSink = require_FrameSink(), shaders = require_shaders();
        function WebGLFrameSink(canvas) {
          var self = this, gl = WebGLFrameSink.contextForCanvas(canvas), debug = false;
          if (gl === null) {
            throw new Error("WebGL unavailable");
          }
          function checkError() {
            if (debug) {
              err = gl.getError();
              if (err !== 0) {
                throw new Error("GL error " + err);
              }
            }
          }
          function compileShader(type, source) {
            var shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
              var err2 = gl.getShaderInfoLog(shader);
              gl.deleteShader(shader);
              throw new Error("GL shader compilation for " + type + " failed: " + err2);
            }
            return shader;
          }
          var program, unpackProgram, err;
          var rectangle = new Float32Array([
            // First triangle (top left, clockwise)
            -1,
            -1,
            1,
            -1,
            -1,
            1,
            // Second triangle (bottom right, clockwise)
            -1,
            1,
            1,
            -1,
            1,
            1
          ]);
          var textures = {};
          var framebuffers = {};
          var stripes = {};
          var buf, positionLocation, unpackPositionLocation;
          var unpackTexturePositionBuffer, unpackTexturePositionLocation;
          var stripeLocation, unpackTextureLocation;
          var lumaPositionBuffer, lumaPositionLocation;
          var chromaPositionBuffer, chromaPositionLocation;
          function createOrReuseTexture(name, formatUpdate) {
            if (!textures[name] || formatUpdate) {
              textures[name] = gl.createTexture();
            }
            return textures[name];
          }
          function uploadTexture(name, formatUpdate, width, height, data) {
            var create = !textures[name] || formatUpdate;
            var texture = createOrReuseTexture(name, formatUpdate);
            gl.activeTexture(gl.TEXTURE0);
            if (WebGLFrameSink.stripe) {
              var uploadTemp = !textures[name + "_temp"] || formatUpdate;
              var tempTexture = createOrReuseTexture(name + "_temp", formatUpdate);
              gl.bindTexture(gl.TEXTURE_2D, tempTexture);
              if (uploadTemp) {
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
                gl.texImage2D(
                  gl.TEXTURE_2D,
                  0,
                  // mip level
                  gl.RGBA,
                  // internal format
                  width / 4,
                  height,
                  0,
                  // border
                  gl.RGBA,
                  // format
                  gl.UNSIGNED_BYTE,
                  // type
                  data
                  // data!
                );
              } else {
                gl.texSubImage2D(
                  gl.TEXTURE_2D,
                  0,
                  // mip level
                  0,
                  // x offset
                  0,
                  // y offset
                  width / 4,
                  height,
                  gl.RGBA,
                  // format
                  gl.UNSIGNED_BYTE,
                  // type
                  data
                  // data!
                );
              }
              var stripeTexture = textures[name + "_stripe"];
              var uploadStripe = !stripeTexture || formatUpdate;
              if (uploadStripe) {
                stripeTexture = createOrReuseTexture(name + "_stripe", formatUpdate);
              }
              gl.bindTexture(gl.TEXTURE_2D, stripeTexture);
              if (uploadStripe) {
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
                gl.texImage2D(
                  gl.TEXTURE_2D,
                  0,
                  // mip level
                  gl.RGBA,
                  // internal format
                  width,
                  1,
                  0,
                  // border
                  gl.RGBA,
                  // format
                  gl.UNSIGNED_BYTE,
                  //type
                  buildStripe(width, 1)
                  // data!
                );
              }
            } else {
              gl.bindTexture(gl.TEXTURE_2D, texture);
              if (create) {
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texImage2D(
                  gl.TEXTURE_2D,
                  0,
                  // mip level
                  gl.ALPHA,
                  // internal format
                  width,
                  height,
                  0,
                  // border
                  gl.ALPHA,
                  // format
                  gl.UNSIGNED_BYTE,
                  //type
                  data
                  // data!
                );
              } else {
                gl.texSubImage2D(
                  gl.TEXTURE_2D,
                  0,
                  // mip level
                  0,
                  // x
                  0,
                  // y
                  width,
                  height,
                  gl.ALPHA,
                  // internal format
                  gl.UNSIGNED_BYTE,
                  //type
                  data
                  // data!
                );
              }
            }
          }
          function unpackTexture(name, formatUpdate, width, height) {
            var texture = textures[name];
            gl.useProgram(unpackProgram);
            var fb = framebuffers[name];
            if (!fb || formatUpdate) {
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, texture);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
              gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                // mip level
                gl.RGBA,
                // internal format
                width,
                height,
                0,
                // border
                gl.RGBA,
                // format
                gl.UNSIGNED_BYTE,
                //type
                null
                // data!
              );
              fb = framebuffers[name] = gl.createFramebuffer();
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
            var tempTexture = textures[name + "_temp"];
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, tempTexture);
            gl.uniform1i(unpackTextureLocation, 1);
            var stripeTexture = textures[name + "_stripe"];
            gl.activeTexture(gl.TEXTURE2);
            gl.bindTexture(gl.TEXTURE_2D, stripeTexture);
            gl.uniform1i(stripeLocation, 2);
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.enableVertexAttribArray(positionLocation);
            gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, unpackTexturePositionBuffer);
            gl.enableVertexAttribArray(unpackTexturePositionLocation);
            gl.vertexAttribPointer(unpackTexturePositionLocation, 2, gl.FLOAT, false, 0, 0);
            gl.viewport(0, 0, width, height);
            gl.drawArrays(gl.TRIANGLES, 0, rectangle.length / 2);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          }
          function attachTexture(name, register, index) {
            gl.activeTexture(register);
            gl.bindTexture(gl.TEXTURE_2D, textures[name]);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.uniform1i(gl.getUniformLocation(program, name), index);
          }
          function buildStripe(width) {
            if (stripes[width]) {
              return stripes[width];
            }
            var len = width, out = new Uint32Array(len);
            for (var i = 0; i < len; i += 4) {
              out[i] = 255;
              out[i + 1] = 65280;
              out[i + 2] = 16711680;
              out[i + 3] = 4278190080;
            }
            return stripes[width] = new Uint8Array(out.buffer);
          }
          function initProgram(vertexShaderSource, fragmentShaderSource) {
            var vertexShader = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
            var fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
            var program2 = gl.createProgram();
            gl.attachShader(program2, vertexShader);
            gl.attachShader(program2, fragmentShader);
            gl.linkProgram(program2);
            if (!gl.getProgramParameter(program2, gl.LINK_STATUS)) {
              var err2 = gl.getProgramInfoLog(program2);
              gl.deleteProgram(program2);
              throw new Error("GL program linking failed: " + err2);
            }
            return program2;
          }
          function init() {
            if (WebGLFrameSink.stripe) {
              unpackProgram = initProgram(shaders.vertexStripe, shaders.fragmentStripe);
              unpackPositionLocation = gl.getAttribLocation(unpackProgram, "aPosition");
              unpackTexturePositionBuffer = gl.createBuffer();
              var textureRectangle = new Float32Array([
                0,
                0,
                1,
                0,
                0,
                1,
                0,
                1,
                1,
                0,
                1,
                1
              ]);
              gl.bindBuffer(gl.ARRAY_BUFFER, unpackTexturePositionBuffer);
              gl.bufferData(gl.ARRAY_BUFFER, textureRectangle, gl.STATIC_DRAW);
              unpackTexturePositionLocation = gl.getAttribLocation(unpackProgram, "aTexturePosition");
              stripeLocation = gl.getUniformLocation(unpackProgram, "uStripe");
              unpackTextureLocation = gl.getUniformLocation(unpackProgram, "uTexture");
            }
            program = initProgram(shaders.vertex, shaders.fragment);
            buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, rectangle, gl.STATIC_DRAW);
            positionLocation = gl.getAttribLocation(program, "aPosition");
            lumaPositionBuffer = gl.createBuffer();
            lumaPositionLocation = gl.getAttribLocation(program, "aLumaPosition");
            chromaPositionBuffer = gl.createBuffer();
            chromaPositionLocation = gl.getAttribLocation(program, "aChromaPosition");
          }
          self.drawFrame = function(buffer2) {
            var format = buffer2.format;
            var formatUpdate = !program || canvas.width !== format.displayWidth || canvas.height !== format.displayHeight;
            if (formatUpdate) {
              canvas.width = format.displayWidth;
              canvas.height = format.displayHeight;
              self.clear();
            }
            if (!program) {
              init();
            }
            if (formatUpdate) {
              var setupTexturePosition = function(buffer3, location2, texWidth) {
                var textureX0 = format.cropLeft / texWidth;
                var textureX1 = (format.cropLeft + format.cropWidth) / texWidth;
                var textureY0 = (format.cropTop + format.cropHeight) / format.height;
                var textureY1 = format.cropTop / format.height;
                var textureRectangle = new Float32Array([
                  textureX0,
                  textureY0,
                  textureX1,
                  textureY0,
                  textureX0,
                  textureY1,
                  textureX0,
                  textureY1,
                  textureX1,
                  textureY0,
                  textureX1,
                  textureY1
                ]);
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer3);
                gl.bufferData(gl.ARRAY_BUFFER, textureRectangle, gl.STATIC_DRAW);
              };
              setupTexturePosition(
                lumaPositionBuffer,
                lumaPositionLocation,
                buffer2.y.stride
              );
              setupTexturePosition(
                chromaPositionBuffer,
                chromaPositionLocation,
                buffer2.u.stride * format.width / format.chromaWidth
              );
            }
            uploadTexture("uTextureY", formatUpdate, buffer2.y.stride, format.height, buffer2.y.bytes);
            uploadTexture("uTextureCb", formatUpdate, buffer2.u.stride, format.chromaHeight, buffer2.u.bytes);
            uploadTexture("uTextureCr", formatUpdate, buffer2.v.stride, format.chromaHeight, buffer2.v.bytes);
            if (WebGLFrameSink.stripe) {
              unpackTexture("uTextureY", formatUpdate, buffer2.y.stride, format.height);
              unpackTexture("uTextureCb", formatUpdate, buffer2.u.stride, format.chromaHeight);
              unpackTexture("uTextureCr", formatUpdate, buffer2.v.stride, format.chromaHeight);
            }
            gl.useProgram(program);
            gl.viewport(0, 0, canvas.width, canvas.height);
            attachTexture("uTextureY", gl.TEXTURE0, 0);
            attachTexture("uTextureCb", gl.TEXTURE1, 1);
            attachTexture("uTextureCr", gl.TEXTURE2, 2);
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.enableVertexAttribArray(positionLocation);
            gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, lumaPositionBuffer);
            gl.enableVertexAttribArray(lumaPositionLocation);
            gl.vertexAttribPointer(lumaPositionLocation, 2, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, chromaPositionBuffer);
            gl.enableVertexAttribArray(chromaPositionLocation);
            gl.vertexAttribPointer(chromaPositionLocation, 2, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.TRIANGLES, 0, rectangle.length / 2);
          };
          self.clear = function() {
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
          };
          self.clear();
          return self;
        }
        WebGLFrameSink.stripe = false;
        WebGLFrameSink.contextForCanvas = function(canvas) {
          var options = {
            // Don't trigger discrete GPU in multi-GPU systems
            preferLowPowerToHighPerformance: true,
            powerPreference: "low-power",
            // Don't try to use software GL rendering!
            failIfMajorPerformanceCaveat: true,
            // In case we need to capture the resulting output.
            preserveDrawingBuffer: true
          };
          return canvas.getContext("webgl", options) || canvas.getContext("experimental-webgl", options);
        };
        WebGLFrameSink.isAvailable = function() {
          var canvas = document.createElement("canvas"), gl;
          canvas.width = 1;
          canvas.height = 1;
          try {
            gl = WebGLFrameSink.contextForCanvas(canvas);
          } catch (e) {
            return false;
          }
          if (gl) {
            var register = gl.TEXTURE0, width = 4, height = 4, texture = gl.createTexture(), data = new Uint8Array(width * height), texWidth = WebGLFrameSink.stripe ? width / 4 : width, format = WebGLFrameSink.stripe ? gl.RGBA : gl.ALPHA, filter = WebGLFrameSink.stripe ? gl.NEAREST : gl.LINEAR;
            gl.activeTexture(register);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              // mip level
              format,
              // internal format
              texWidth,
              height,
              0,
              // border
              format,
              // format
              gl.UNSIGNED_BYTE,
              //type
              data
              // data!
            );
            var err = gl.getError();
            if (err) {
              return false;
            } else {
              return true;
            }
          } else {
            return false;
          }
        };
        WebGLFrameSink.prototype = Object.create(FrameSink.prototype);
        module.exports = WebGLFrameSink;
      })();
    }
  });

  // node_modules/yuv-canvas/src/yuv-canvas.js
  var require_yuv_canvas = __commonJS({
    "node_modules/yuv-canvas/src/yuv-canvas.js"(exports, module) {
      (function() {
        "use strict";
        var FrameSink = require_FrameSink(), SoftwareFrameSink = require_SoftwareFrameSink(), WebGLFrameSink = require_WebGLFrameSink();
        var YUVCanvas = {
          FrameSink,
          SoftwareFrameSink,
          WebGLFrameSink,
          /**
           * Attach a suitable FrameSink instance to an HTML5 canvas element.
           *
           * This will take over the drawing context of the canvas and may turn
           * it into a WebGL 3d canvas if possible. Do not attempt to use the
           * drawing context directly after this.
           *
           * @param {HTMLCanvasElement} canvas - HTML canvas element to attach to
           * @param {YUVCanvasOptions} options - map of options
           * @returns {FrameSink} - instance of suitable subclass.
           */
          attach: function(canvas, options) {
            options = options || {};
            var webGL = "webGL" in options ? options.webGL : WebGLFrameSink.isAvailable();
            if (webGL) {
              return new WebGLFrameSink(canvas, options);
            } else {
              return new SoftwareFrameSink(canvas, options);
            }
          }
        };
        module.exports = YUVCanvas;
      })();
    }
  });

  // shared/heal.js
  var require_heal = __commonJS({
    "shared/heal.js"(exports, module) {
      "use strict";
      var { parsed, buildLocators, describe, boundsOf } = require_source();
      var sleep4 = (ms) => new Promise((r) => setTimeout(r, ms));
      var key = (l) => `${l.strategy}\0${l.value}`;
      var isAbsXpath = (l) => l.strategy === "xpath" && /^\/(hierarchy|\/XCUIElementTypeApplication)\//.test(l.value);
      var SAFE_ALERT = /allow|permit|access|notification|location|while using|only this time|ok$/i;
      function sameish(a, b) {
        if (!a || !b) return 0;
        if (a === b) return 2;
        const x = a.toLowerCase(), y = b.toLowerCase();
        return x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x)) ? 1 : 0;
      }
      function findSimilar(xml, el) {
        if (!el) return null;
        const { nodes, platform } = parsed(xml);
        const root = nodes.map(boundsOf).find(Boolean) || { w: 1e3, h: 2e3 };
        const diag = Math.hypot(root.w, root.h) || 1;
        const rb = el.bounds;
        let best = null;
        for (const n of nodes) {
          const b = boundsOf(n);
          if (!b || b.w <= 0 || b.h <= 0 || n.attrs.visible === "false" || n.attrs.displayed === "false") continue;
          const d = describe(n, platform, nodes);
          let score = 0, identity = 0;
          if (d.class === el.class) score += 3;
          const pairs = platform === "ios" ? [[d.name, el.name], [d.label, el.label], [d.value, el.value]] : [[d.resourceId, el.resourceId], [d.desc, el.desc], [d.text, el.text], [d.hint, el.hint], [d.nearLabel, el.nearLabel]];
          for (const [now, then] of pairs) {
            const s = sameish(now, then);
            if (s) {
              identity++;
              score += s === 2 ? 5 : 2;
            }
          }
          if (rb) {
            const dist = Math.hypot(b.x + b.w / 2 - (rb.x + rb.w / 2), b.y + b.h / 2 - (rb.y + rb.h / 2)) / diag;
            score += dist < 0.1 ? 2 : dist < 0.25 ? 1 : 0;
          }
          if (identity && score >= 6 && (!best || score > best.score)) best = { node: n, score };
        }
        if (!best) return null;
        const { primary } = buildLocators(best.node, nodes, platform);
        return { locator: { strategy: primary.strategy, value: primary.value }, element: describe(best.node, platform, nodes), score: best.score };
      }
      async function tryFind(d, loc, ms) {
        try {
          return await d.waitFor(loc, ms) || true;
        } catch {
          return null;
        }
      }
      async function resolveLocator(d, step, log2 = () => {
      }, opts = {}) {
        const primary = step.locator;
        const cands = [];
        const seen = /* @__PURE__ */ new Set();
        for (const l of [primary, ...(step.alternatives || []).filter((a) => a.unique !== false)]) {
          if (l && !seen.has(key(l))) {
            seen.add(key(l));
            cands.push({ strategy: l.strategy, value: l.value });
          }
        }
        let el = await tryFind(d, cands[0], opts.timeout || 8e3);
        if (el) return { locator: cands[0], healed: false, el };
        for (const l of cands.slice(1)) {
          if (el = await tryFind(d, l, 1500)) {
            log2(`   \u21BB healed: "${primary.value}" not found, used recorded alternative ${l.strategy} = ${l.value}`);
            return { locator: l, healed: true, how: "alternative", el };
          }
        }
        const similar = async () => {
          const m2 = findSimilar(await d.source(), step.element);
          if (m2 && await tryFind(d, m2.locator, 1500)) return m2;
          return null;
        };
        let m = await similar().catch(() => null);
        if (m) {
          log2(`   \u21BB healed: element changed, matched a similar one \u2192 ${m.locator.strategy} = ${m.locator.value}`);
          return { locator: m.locator, healed: true, how: "similar" };
        }
        const stable = cands.filter((l) => !isAbsXpath(l));
        if (d.scrollTo) {
          for (const l of stable) {
            if (await d.scrollTo(l).catch(() => false)) {
              log2(`   \u21BB healed: scrolled to find ${l.strategy} = ${l.value}`);
              return { locator: l, healed: l !== cands[0], how: "scrolled" };
            }
          }
        } else if (d.swipe) {
          for (let i = 0; i < 3; i++) {
            await d.swipe("up");
            await sleep4(500);
            for (const l of stable) {
              if (await tryFind(d, l, 800)) {
                log2(`   \u21BB healed: scrolled to find ${l.strategy} = ${l.value}`);
                return { locator: l, healed: l !== cands[0], how: "scrolled" };
              }
            }
            m = await similar().catch(() => null);
            if (m) {
              log2(`   \u21BB healed: scrolled and matched a similar element \u2192 ${m.locator.strategy} = ${m.locator.value}`);
              return { locator: m.locator, healed: true, how: "similar" };
            }
          }
        }
        if (!opts.afterAlert && d.alertText) {
          const t = await d.alertText().catch(() => null);
          if (t) {
            if (SAFE_ALERT.test(t)) {
              log2(`   \u26A0 a system dialog was in the way ("${t.slice(0, 60)}"), accepted it`);
              await d.acceptAlert();
              await sleep4(600);
              return resolveLocator(d, step, log2, { ...opts, afterAlert: true, timeout: 4e3 });
            }
            throw new Error(`A dialog is covering the screen: "${t.slice(0, 80)}". Record a step for it, then replay.`);
          }
        }
        throw new Error(`Element not found: ${primary.strategy} = ${primary.value} (tried ${cands.length} locator(s), similar-element match and scrolling)`);
      }
      var TRANSIENT = /stale|socket hang up|ECONNRESET|timed? ?out|not interactable|try again/i;
      var noReuse = false;
      var found = (r) => !noReuse && r && r.el && r.el !== true ? r.el : void 0;
      async function runStepResilient2(d, s, log2 = () => {
      }) {
        noReuse = false;
        const attempt = async () => {
          switch (s.action) {
            case "tap": {
              if (!s.locator) {
                await d.tap(s.x, s.y);
                return { healed: false };
              }
              const r = await resolveLocator(d, s, log2);
              await d.clickEl(r.locator, found(r));
              return r;
            }
            case "type": {
              const r = await resolveLocator(d, s, log2);
              await d.typeEl(r.locator, s.text, found(r));
              return r;
            }
            case "assertVisible":
              return resolveLocator(d, s, log2);
            case "assertText": {
              const r = await resolveLocator(d, s, log2);
              let t = await d.textOf(r.locator, found(r));
              if (!String(t).includes(s.text)) {
                await sleep4(1200);
                t = await d.textOf(r.locator);
              }
              if (!String(t).includes(s.text)) throw new Error(`Expected text "${s.text}" but found "${t}"`);
              return r;
            }
            case "launch":
              await d.launch(s.appId);
              if (!d.launchWaits) await sleep4(1200);
              return { healed: false };
            case "swipe":
              await d.swipe(s.direction);
              return { healed: false };
            case "back":
              await d.back();
              return { healed: false };
            case "wait":
              await sleep4(s.ms);
              return { healed: false };
            default:
              throw new Error(`Unsupported step: ${s.action}`);
          }
        };
        try {
          return await attempt();
        } catch (e) {
          if (!TRANSIENT.test(e.message)) throw e;
          noReuse = true;
          log2(`   \u2026 transient error (${e.message.slice(0, 60)}), retrying`);
          await sleep4(800);
          return attempt();
        }
      }
      module.exports = { runStepResilient: runStepResilient2, resolveLocator, findSimilar };
    }
  });

  // shared/agent.js
  var require_agent = __commonJS({
    "shared/agent.js"(exports, module) {
      "use strict";
      var { chat, parseJson } = require_ai();
      var { listElements, elementsText } = require_source();
      var SAFETY = `Safety rules (always apply):
- This may be a real phone with real accounts. Never make purchases or payments, delete data, send messages/emails/posts, change passwords or account settings, grant admin rights, or contact anyone \u2014 unless the goal explicitly asks for exactly that.
- Never type real personal data. Use obviously fake test data (e.g. test.user@example.com, "Test User", 4111 1111 1111 1111 only on payment test screens the goal asks for).
- If the next step would be risky or the screen is unexpected, stop with action "fail" and explain.`;
      function screenBlock(xml, extra = "") {
        const els = listElements(xml);
        return `${extra}Elements on screen (ref type "text" id=\u2026 [tap] [input] @(x,y w x h)):
${elementsText(els) || "(none found)"}`;
      }
      var SUGGEST_SYSTEM = `You are a senior mobile QA engineer. You look at one app screen (screenshot + element list) and design test cases for it.
Return ONLY JSON:
{"screen": "<short name of this screen>",
 "testCases": [{"title": "...", "type": "positive|negative|edge|accessibility|ui",
   "priority": "high|medium|low", "preconditions": "...",
   "steps": [{"action": "<what the tester does, naming on-screen elements>", "expected": "<observable result>"}],
   "automatable": true}]}
Write 3\u20136 focused, realistic test cases that start from THIS screen. Use the element names you see. Prefer flows the screen clearly supports.
If the user gives a focus, follow it.`;
      async function suggestTestCases2(settings, { xml, image, focus, app }) {
        const text = [
          app ? `App: ${app}` : "",
          focus ? `Focus from the user: ${focus}` : "Focus: the most valuable tests for this screen.",
          screenBlock(xml)
        ].filter(Boolean).join("\n\n");
        return parseJson(await chat(settings, { system: SUGGEST_SYSTEM, text, image, maxTokens: 3e3 }));
      }
      var AGENT_SYSTEM = `You are a mobile test automation agent. You drive a phone one action at a time to carry out a test goal, and every action you take is recorded as a test step.
Each turn you get the goal, the steps done so far, and the current screen (screenshot + element list with refs like e12).
Reply with ONLY one JSON object:
{"thought": "<one short sentence>",
 "action": "tap" | "type" | "swipe" | "back" | "wait" | "assertVisible" | "assertText" | "done" | "fail",
 "ref": "<element ref, for tap/type/assertVisible/assertText>",
 "text": "<text to type, or expected text for assertText>",
 "direction": "up|down|left|right (swipe: finger direction; 'up' scrolls content down)",
 "ms": <wait milliseconds>,
 "reason": "<for fail: why>",
 "testCase": <for done only, see below>}
Rules:
- Only use refs from the current element list. For "type", pick the input field itself; it is cleared first.
- Add assertions (assertVisible / assertText) for the expected results the goal implies \u2014 a test without checks is not a test. Assert on elements that prove the outcome (a welcome title, an error message).
- Don't repeat an action that didn't change the screen; try another way, or "fail".
- Finish with "done" once the goal is carried out and checked. With "done", include
  "testCase": {"title": "...", "objective": "...", "preconditions": "...", "testData": "...", "steps": [{"action": "...", "expected": "..."}]}
  describing the flow you performed, written for a human tester.
${SAFETY}`;
      function historyText(history) {
        if (!history.length) return "(none yet)";
        return history.map((h, i) => `${i + 1}. ${h.label}${h.result ? ` \u2192 ${h.result}` : ""}`).join("\n");
      }
      async function nextAction2(settings, { goal, history, xml, image, app }) {
        const text = [
          `Goal: ${goal}`,
          app ? `App: ${app}` : "",
          `Steps so far:
${historyText(history)}`,
          screenBlock(xml),
          "What is the next action?"
        ].filter(Boolean).join("\n\n");
        const a = parseJson(await chat(settings, { system: AGENT_SYSTEM, text, image, maxTokens: 1500 }));
        if (!a.action) throw new Error("The AI did not choose an action.");
        return a;
      }
      var WRITE_SYSTEM = `You are a senior QA engineer. Turn a recorded mobile test flow into a clear, formal test case a human tester can follow.
Return ONLY JSON: {"title": "...", "objective": "...", "preconditions": "...", "testData": "...",
"steps": [{"action": "...", "expected": "..."}], "postconditions": "...", "tags": ["..."]}
Merge low-level steps into meaningful tester actions where natural (e.g. typing username and password = "Enter valid credentials").
Every step needs an observable expected result. Recorded "Verify \u2026" steps are expected results of the step before them.`;
      async function writeTestCase2(settings, { steps, name, app, image, xml }) {
        const text = [
          name ? `Recorded test name: ${name}` : "",
          app ? `App: ${app}` : "",
          `Recorded steps:
${steps.map((s, i) => `${i + 1}. ${s.label}`).join("\n")}`,
          xml ? screenBlock(xml, "Final screen. ") : ""
        ].filter(Boolean).join("\n\n");
        return parseJson(await chat(settings, { system: WRITE_SYSTEM, text, image, maxTokens: 2500 }));
      }
      function templateTestCase2(steps, name, app) {
        const out = [];
        for (const s of steps) {
          if (/^assert/.test(s.action) && out.length) {
            const prev = out[out.length - 1];
            prev.expected = prev.expected === "Action completes" ? s.label.replace(/^Verify /, "") : `${prev.expected}; ${s.label.replace(/^Verify /, "")}`;
            continue;
          }
          if (s.action === "wait") continue;
          out.push({ action: s.label, expected: /^assert/.test(s.action) ? s.label.replace(/^Verify /, "") : "Action completes" });
        }
        return {
          title: name || "Recorded flow",
          objective: `Verify the "${name || "recorded"}" flow works end to end.`,
          preconditions: app ? `App ${app} is installed and open on its start screen.` : "App is open on its start screen.",
          testData: steps.filter((s) => s.action === "type").map((s) => `"${s.text}"`).join(", ") || "\u2014",
          steps: out,
          postconditions: "",
          tags: ["mobile", "recorded"]
        };
      }
      function toMarkdown2(tc) {
        const row = (s, i) => `| ${i + 1} | ${String(s.action || "").replace(/\|/g, "\\|")} | ${String(s.expected || "").replace(/\|/g, "\\|")} |`;
        return [
          `# ${tc.title}`,
          "",
          tc.objective ? `**Objective:** ${tc.objective}` : "",
          tc.preconditions ? `**Preconditions:** ${tc.preconditions}` : "",
          tc.testData ? `**Test data:** ${tc.testData}` : "",
          "",
          "| # | Action | Expected result |",
          "|---|---|---|",
          ...(tc.steps || []).map(row),
          "",
          tc.postconditions ? `**Postconditions:** ${tc.postconditions}` : "",
          tc.tags && tc.tags.length ? `**Tags:** ${tc.tags.join(", ")}` : ""
        ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n") + "\n";
      }
      function toCSV2(tc) {
        const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
        const rows = [["Title", "Objective", "Preconditions", "Test Data", "Step #", "Action", "Expected Result"].map(q).join(",")];
        (tc.steps || []).forEach((s, i) => rows.push([i ? "" : tc.title, i ? "" : tc.objective, i ? "" : tc.preconditions, i ? "" : tc.testData, i + 1, s.action, s.expected].map(q).join(",")));
        return rows.join("\n") + "\n";
      }
      module.exports = { suggestTestCases: suggestTestCases2, nextAction: nextAction2, writeTestCase: writeTestCase2, templateTestCase: templateTestCase2, toMarkdown: toMarkdown2, toCSV: toCSV2, SAFETY };
    }
  });

  // shared/devices.js
  var require_devices = __commonJS({
    "shared/devices.js"(exports, module) {
      "use strict";
      var D = (brand, name, dp, dpr, extra = {}) => ({ brand, name, dp, dpr, form: "phone", ...extra });
      var DEVICES2 = [
        // ---------------------------------------------------------------- Apple iPhone
        D("Apple", "iPhone 17 Pro Max", [440, 956], 3, { inches: 6.9, year: 2025, cutout: "island", sim: "iPhone 17 Pro Max" }),
        D("Apple", "iPhone 17 Pro", [402, 874], 3, { inches: 6.3, year: 2025, cutout: "island", sim: "iPhone 17 Pro" }),
        D("Apple", "iPhone Air", [420, 912], 3, { inches: 6.5, year: 2025, cutout: "island", sim: "iPhone Air" }),
        D("Apple", "iPhone 17", [402, 874], 3, { inches: 6.3, year: 2025, cutout: "island", sim: "iPhone 17" }),
        D("Apple", "iPhone 16e", [390, 844], 3, { inches: 6.1, year: 2025, cutout: "notch", sim: "iPhone 16e" }),
        D("Apple", "iPhone 16 Pro Max", [440, 956], 3, { inches: 6.9, year: 2024, cutout: "island", sim: "iPhone 16 Pro Max" }),
        D("Apple", "iPhone 16 Pro", [402, 874], 3, { inches: 6.3, year: 2024, cutout: "island", sim: "iPhone 16 Pro" }),
        D("Apple", "iPhone 16 Plus", [430, 932], 3, { inches: 6.7, year: 2024, cutout: "island", sim: "iPhone 16 Plus" }),
        D("Apple", "iPhone 16", [393, 852], 3, { inches: 6.1, year: 2024, cutout: "island", sim: "iPhone 16" }),
        D("Apple", "iPhone 15 Pro Max", [430, 932], 3, { inches: 6.7, year: 2023, cutout: "island", sim: "iPhone 15 Pro Max" }),
        D("Apple", "iPhone 15 Pro", [393, 852], 3, { inches: 6.1, year: 2023, cutout: "island", sim: "iPhone 15 Pro" }),
        D("Apple", "iPhone 15 Plus", [430, 932], 3, { inches: 6.7, year: 2023, cutout: "island", sim: "iPhone 15 Plus" }),
        D("Apple", "iPhone 15", [393, 852], 3, { inches: 6.1, year: 2023, cutout: "island", sim: "iPhone 15" }),
        D("Apple", "iPhone 14 Pro Max", [430, 932], 3, { inches: 6.7, year: 2022, cutout: "island", sim: "iPhone 14 Pro Max" }),
        D("Apple", "iPhone 14 Pro", [393, 852], 3, { inches: 6.1, year: 2022, cutout: "island", sim: "iPhone 14 Pro" }),
        D("Apple", "iPhone 14 Plus", [428, 926], 3, { inches: 6.7, year: 2022, cutout: "notch", sim: "iPhone 14 Plus" }),
        D("Apple", "iPhone 14", [390, 844], 3, { inches: 6.1, year: 2022, cutout: "notch", sim: "iPhone 14" }),
        D("Apple", "iPhone 13 Pro Max", [428, 926], 3, { inches: 6.7, year: 2021, cutout: "notch", sim: "iPhone 13 Pro Max" }),
        D("Apple", "iPhone 13", [390, 844], 3, { inches: 6.1, year: 2021, cutout: "notch", sim: "iPhone 13" }),
        D("Apple", "iPhone 13 mini", [375, 812], 3, { inches: 5.4, year: 2021, cutout: "notch", sim: "iPhone 13 mini" }),
        D("Apple", "iPhone 12", [390, 844], 3, { inches: 6.1, year: 2020, cutout: "notch", sim: "iPhone 12" }),
        D("Apple", "iPhone 11", [414, 896], 2, { inches: 6.1, year: 2019, cutout: "notch", sim: "iPhone 11" }),
        D("Apple", "iPhone SE (3rd gen)", [375, 667], 2, { inches: 4.7, year: 2022, cutout: "none", home: true, sim: "iPhone SE (3rd generation)" }),
        // ---------------------------------------------------------------- Google Pixel
        D("Google", "Pixel 10 Pro XL", [448, 997], 3, { inches: 6.8, year: 2025, cutout: "punch" }),
        D("Google", "Pixel 10 Pro", [427, 952], 3, { inches: 6.3, year: 2025, cutout: "punch" }),
        D("Google", "Pixel 10", [412, 923], 2.625, { inches: 6.3, year: 2025, cutout: "punch" }),
        D("Google", "Pixel 10 Pro Fold", [412, 923], 2.625, {
          inches: 6.4,
          year: 2025,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [791, 820], dpr: 2.625 }]
        }),
        D("Google", "Pixel 9 Pro XL", [448, 997], 3, { inches: 6.8, year: 2024, cutout: "punch" }),
        D("Google", "Pixel 9 Pro", [427, 952], 3, { inches: 6.3, year: 2024, cutout: "punch" }),
        D("Google", "Pixel 9", [412, 923], 2.625, { inches: 6.3, year: 2024, cutout: "punch" }),
        D("Google", "Pixel 9a", [412, 923], 2.625, { inches: 6.3, year: 2025, cutout: "punch" }),
        D("Google", "Pixel 9 Pro Fold", [412, 923], 2.625, {
          inches: 6.3,
          year: 2024,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [791, 820], dpr: 2.625 }]
        }),
        D("Google", "Pixel 8 Pro", [448, 997], 3, { inches: 6.7, year: 2023, cutout: "punch" }),
        D("Google", "Pixel 8", [412, 915], 2.625, { inches: 6.2, year: 2023, cutout: "punch" }),
        D("Google", "Pixel 8a", [412, 915], 2.625, { inches: 6.1, year: 2024, cutout: "punch" }),
        D("Google", "Pixel 7a", [412, 915], 2.625, { inches: 6.1, year: 2023, cutout: "punch" }),
        D("Google", "Pixel Fold", [412, 797], 2.625, {
          inches: 5.8,
          year: 2023,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [701, 841], dpr: 2.625 }]
        }),
        // ---------------------------------------------------------------- Samsung Galaxy
        D("Samsung", "Galaxy S25 Ultra", [384, 832], 2.8125, { inches: 6.9, year: 2025, cutout: "punch" }),
        D("Samsung", "Galaxy S25+", [384, 832], 2.8125, { inches: 6.7, year: 2025, cutout: "punch" }),
        D("Samsung", "Galaxy S25", [384, 832], 2.8125, { inches: 6.2, year: 2025, cutout: "punch" }),
        D("Samsung", "Galaxy S24 Ultra", [384, 832], 2.8125, { inches: 6.8, year: 2024, cutout: "punch" }),
        D("Samsung", "Galaxy S24", [384, 832], 2.8125, { inches: 6.2, year: 2024, cutout: "punch" }),
        D("Samsung", "Galaxy S24 FE", [384, 854], 2.8125, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Samsung", "Galaxy S23", [360, 780], 3, { inches: 6.1, year: 2023, cutout: "punch" }),
        D("Samsung", "Galaxy S22", [360, 780], 3, { inches: 6.1, year: 2022, cutout: "punch" }),
        D("Samsung", "Galaxy S21", [384, 854], 2.8125, { inches: 6.2, year: 2021, cutout: "punch" }),
        D("Samsung", "Galaxy A56", [384, 854], 2.8125, { inches: 6.7, year: 2025, cutout: "punch" }),
        D("Samsung", "Galaxy A55", [384, 854], 2.8125, { inches: 6.6, year: 2024, cutout: "punch" }),
        D("Samsung", "Galaxy A35", [384, 854], 2.8125, { inches: 6.6, year: 2024, cutout: "punch" }),
        D("Samsung", "Galaxy A16", [384, 854], 2.8125, { inches: 6.7, year: 2024, cutout: "notch" }),
        D("Samsung", "Galaxy A15", [384, 854], 2.8125, { inches: 6.5, year: 2023, cutout: "notch" }),
        D("Samsung", "Galaxy Z Fold7", [384, 948], 2.8125, {
          inches: 6.5,
          year: 2025,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [768, 860], dpr: 2.8125 }]
        }),
        D("Samsung", "Galaxy Z Fold6", [344, 845], 2.8125, {
          inches: 6.3,
          year: 2024,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [660, 768], dpr: 2.8125 }]
        }),
        D("Samsung", "Galaxy Z Fold5", [344, 882], 2.625, {
          inches: 6.2,
          year: 2023,
          cutout: "punch",
          form: "foldable",
          modes: [{ id: "inner", label: "Unfolded (inner)", dp: [690, 829], dpr: 2.625 }]
        }),
        D("Samsung", "Galaxy Z Flip7", [412, 1006], 2.625, { inches: 6.9, year: 2025, cutout: "punch", form: "foldable" }),
        D("Samsung", "Galaxy Z Flip6", [412, 1006], 2.625, { inches: 6.7, year: 2024, cutout: "punch", form: "foldable" }),
        // ---------------------------------------------------------------- Microsoft Surface Duo (dual screen)
        D("Microsoft", "Surface Duo 2", [538, 757], 2.5, {
          inches: 5.8,
          year: 2021,
          cutout: "none",
          form: "dual",
          modes: [{ id: "spanned", label: "Spanned across both screens", dp: [1102, 757], dpr: 2.5, hinge: 26 }]
        }),
        D("Microsoft", "Surface Duo", [540, 720], 2.5, {
          inches: 5.6,
          year: 2020,
          cutout: "none",
          form: "dual",
          modes: [{ id: "spanned", label: "Spanned across both screens", dp: [1114, 720], dpr: 2.5, hinge: 34 }]
        }),
        // ---------------------------------------------------------------- other Android brands
        D("OnePlus", "OnePlus 13", [412, 915], 3.5, { inches: 6.8, year: 2025, cutout: "punch" }),
        D("OnePlus", "OnePlus 12", [412, 905], 3.5, { inches: 6.8, year: 2024, cutout: "punch" }),
        D("OnePlus", "OnePlus Nord 4", [413, 924], 3, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Xiaomi", "Xiaomi 15", [400, 890], 3, { inches: 6.4, year: 2025, cutout: "punch" }),
        D("Xiaomi", "Xiaomi 14", [400, 890], 3, { inches: 6.4, year: 2024, cutout: "punch" }),
        D("Xiaomi", "Redmi Note 14 Pro", [400, 889], 3.05, { inches: 6.7, year: 2025, cutout: "punch" }),
        D("Xiaomi", "Redmi Note 13", [393, 873], 2.75, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Motorola", "Moto Edge 50 Pro", [412, 916], 2.96, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Motorola", "Moto G Power (2025)", [412, 915], 2.625, { inches: 6.8, year: 2025, cutout: "punch" }),
        D("Motorola", "Moto G24", [360, 800], 2, { inches: 6.6, year: 2024, cutout: "punch" }),
        D("Nothing", "Nothing Phone (3a)", [412, 917], 2.625, { inches: 6.8, year: 2025, cutout: "punch" }),
        D("Sony", "Xperia 1 VI", [384, 832], 2.8125, { inches: 6.5, year: 2024, cutout: "none" }),
        D("Oppo", "Oppo Reno12", [412, 915], 2.625, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Vivo", "vivo V40", [412, 915], 2.625, { inches: 6.8, year: 2024, cutout: "punch" }),
        D("Realme", "realme 13 Pro", [412, 915], 2.625, { inches: 6.7, year: 2024, cutout: "punch" }),
        D("Huawei", "Huawei P60 Pro", [412, 915], 3, { inches: 6.7, year: 2023, cutout: "punch" }),
        // ---------------------------------------------------------------- tablets
        D("Apple", 'iPad Pro 13" (M4)', [1032, 1376], 2, { inches: 13, year: 2024, form: "tablet", cutout: "none", sim: "iPad Pro 13-inch (M4)" }),
        D("Apple", 'iPad Pro 11" (M4)', [834, 1210], 2, { inches: 11, year: 2024, form: "tablet", cutout: "none", sim: "iPad Pro 11-inch (M4)" }),
        D("Apple", 'iPad Air 11" (M2)', [820, 1180], 2, { inches: 11, year: 2024, form: "tablet", cutout: "none", sim: "iPad Air 11-inch (M2)" }),
        D("Apple", "iPad (10th gen)", [820, 1180], 2, { inches: 10.9, year: 2022, form: "tablet", cutout: "none", sim: "iPad (10th generation)" }),
        D("Apple", "iPad mini (A17 Pro)", [744, 1133], 2, { inches: 8.3, year: 2024, form: "tablet", cutout: "none", sim: "iPad mini (A17 Pro)" }),
        D("Samsung", "Galaxy Tab S10+", [800, 1280], 2, { inches: 12.4, year: 2024, form: "tablet", cutout: "none" }),
        D("Samsung", "Galaxy Tab S9", [800, 1280], 2, { inches: 11, year: 2023, form: "tablet", cutout: "none" }),
        D("Samsung", "Galaxy Tab A9+", [600, 960], 2, { inches: 11, year: 2023, form: "tablet", cutout: "none" }),
        D("Google", "Pixel Tablet", [800, 1280], 2, { inches: 10.95, year: 2023, form: "tablet", cutout: "none" }),
        // ---------------------------------------------------------------- generic sizes (for quick checks)
        D("Generic", "Small Android (360\xD7640)", [360, 640], 2, { year: null, cutout: "none", generic: true }),
        D("Generic", "Compact Android (360\xD7800)", [360, 800], 3, { year: null, cutout: "punch", generic: true }),
        D("Generic", "Large Android (412\xD7915)", [412, 915], 2.625, { year: null, cutout: "punch", generic: true })
      ];
      var PX = {
        "google-pixel-10-pro-xl": [1344, 2992],
        "google-pixel-10-pro": [1280, 2856],
        "google-pixel-10": [1080, 2424],
        "google-pixel-10-pro-fold": [1080, 2424, { inner: [2076, 2152] }],
        "google-pixel-9-pro-xl": [1344, 2992],
        "google-pixel-9-pro": [1280, 2856],
        "google-pixel-9": [1080, 2424],
        "google-pixel-9a": [1080, 2424],
        "google-pixel-9-pro-fold": [1080, 2424, { inner: [2076, 2152] }],
        "google-pixel-8-pro": [1344, 2992],
        "google-pixel-8": [1080, 2400],
        "google-pixel-8a": [1080, 2400],
        "google-pixel-7a": [1080, 2400],
        "google-pixel-fold": [1080, 2092, { inner: [1840, 2208] }],
        "samsung-galaxy-s25-ultra": [1080, 2340],
        "samsung-galaxy-s25": [1080, 2340],
        "samsung-galaxy-s25-plus": [1080, 2340],
        "samsung-galaxy-s24-ultra": [1080, 2340],
        "samsung-galaxy-s24": [1080, 2340],
        "samsung-galaxy-s24-fe": [1080, 2340],
        "samsung-galaxy-s23": [1080, 2340],
        "samsung-galaxy-s22": [1080, 2340],
        "samsung-galaxy-s21": [1080, 2400],
        "samsung-galaxy-a56": [1080, 2340],
        "samsung-galaxy-a55": [1080, 2340],
        "samsung-galaxy-a35": [1080, 2340],
        "samsung-galaxy-a16": [1080, 2340],
        "samsung-galaxy-a15": [1080, 2340],
        "samsung-galaxy-z-fold7": [1080, 2520, { inner: [1968, 2184] }],
        "samsung-galaxy-z-fold6": [968, 2376, { inner: [1856, 2160] }],
        "samsung-galaxy-z-fold5": [904, 2316, { inner: [1812, 2176] }],
        "samsung-galaxy-z-flip7": [1080, 2520],
        "samsung-galaxy-z-flip6": [1080, 2640],
        "microsoft-surface-duo-2": [1344, 1892, { spanned: [2754, 1892] }],
        "microsoft-surface-duo": [1350, 1800, { spanned: [2784, 1800] }],
        "oneplus-oneplus-13": [1440, 3168],
        "oneplus-oneplus-12": [1440, 3168],
        "oneplus-oneplus-nord-4": [1240, 2772],
        "xiaomi-xiaomi-15": [1200, 2670],
        "xiaomi-xiaomi-14": [1200, 2670],
        "xiaomi-redmi-note-14-pro": [1220, 2712],
        "xiaomi-redmi-note-13": [1080, 2400],
        "motorola-moto-edge-50-pro": [1220, 2712],
        "motorola-moto-g-power-2025": [1080, 2388],
        "motorola-moto-g24": [720, 1612],
        "nothing-nothing-phone-3a": [1080, 2392],
        "sony-xperia-1-vi": [1080, 2340],
        "oppo-oppo-reno12": [1080, 2412],
        "vivo-vivo-v40": [1260, 2800],
        "realme-realme-13-pro": [1080, 2412],
        "huawei-huawei-p60-pro": [1220, 2700],
        "samsung-galaxy-tab-s10-plus": [1752, 2800],
        "samsung-galaxy-tab-s9": [1600, 2560],
        "samsung-galaxy-tab-a9-plus": [1200, 1920],
        "google-pixel-tablet": [1600, 2560]
      };
      var DPR = { "xiaomi-redmi-note-14-pro": 3, "motorola-moto-edge-50-pro": 3, "vivo-vivo-v40": 3, "huawei-huawei-p60-pro": 3, "samsung-galaxy-tab-s10-plus": 2.1875 };
      for (const d of DEVICES2) {
        d.platform = d.brand === "Apple" ? "ios" : "android";
        d.id = (d.brand + "-" + d.name).toLowerCase().replace(/["()]/g, "").replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (DPR[d.id]) d.dpr = DPR[d.id];
        const p = PX[d.id];
        if (p) {
          d.px = [p[0], p[1]];
          d.dp = [Math.round(p[0] / d.dpr), Math.round(p[1] / d.dpr)];
          for (const m of d.modes || []) {
            const mp = p[2] && p[2][m.id];
            if (mp) {
              m.px = mp;
              m.dp = [Math.round(mp[0] / m.dpr), Math.round(mp[1] / m.dpr)];
              if (m.hinge && m.id === "spanned") m.hingePx = mp[0] - 2 * p[0];
            }
          }
        }
      }
      function screenOf3(device, modeId = "main") {
        const m = modeId && modeId !== "main" && (device.modes || []).find((x) => x.id === modeId) || { dp: device.dp, dpr: device.dpr, px: device.px };
        const width = m.px ? m.px[0] : Math.round(m.dp[0] * m.dpr), height = m.px ? m.px[1] : Math.round(m.dp[1] * m.dpr);
        const hinge = m.hingePx != null ? m.hingePx : m.hinge ? Math.round(m.hinge * m.dpr) : 0;
        return { width, height, density: Math.round(160 * m.dpr), dp: m.dp, dpr: m.dpr, hinge, mode: modeId || "main", label: m.label || "Default screen" };
      }
      function describeScreen3(device, modeId) {
        const s = screenOf3(device, modeId);
        return `${s.width}\xD7${s.height} px \xB7 ${s.dp[0]}\xD7${s.dp[1]} ${device.platform === "ios" ? "pt" : "dp"} \xB7 @${+s.dpr.toFixed(3)}x${device.inches ? ` \xB7 ${device.inches}\u2033` : ""}`;
      }
      function findDevice3(id) {
        return DEVICES2.find((d) => d.id === id) || null;
      }
      var QUICK_SET = ["google-pixel-9", "samsung-galaxy-s24", "samsung-galaxy-a15", "samsung-galaxy-z-fold6", "microsoft-surface-duo-2", "generic-small-android-360-640"];
      module.exports = { DEVICES: DEVICES2, screenOf: screenOf3, describeScreen: describeScreen3, findDevice: findDevice3, QUICK_SET };
    }
  });

  // shared/layout-check.js
  var require_layout_check = __commonJS({
    "shared/layout-check.js"(exports, module) {
      "use strict";
      var ATTR = /([\w:-]+)="([^"]*)"/g;
      var unesc = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#10;/g, " ").replace(/&amp;/g, "&");
      function parseNodes(xml) {
        const out = [];
        const re = /<([A-Za-z][\w.$]*)(\s[^>]*?)?\/?>/g;
        let m;
        while (m = re.exec(xml)) {
          if (m[1] === "hierarchy" || m[1] === "AppiumAUT" || m[1] === "xml") continue;
          const a = {};
          let am;
          ATTR.lastIndex = 0;
          while (am = ATTR.exec(m[2] || "")) a[am[1]] = unesc(am[2]);
          let b = null;
          const bm = a.bounds && a.bounds.match(/\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/);
          if (bm) b = { x: +bm[1], y: +bm[2], w: +bm[3] - +bm[1], h: +bm[4] - +bm[2] };
          else if (a.width != null && a.x != null) b = { x: +a.x, y: +a.y, w: +a.width, h: +a.height };
          if (!b || !(b.w > 0 && b.h > 0)) continue;
          const ios = /^XCUIElementType/.test(m[1]);
          if (ios && a.visible === "false") continue;
          if (!ios && a.displayed === "false") continue;
          const type = ios ? m[1].replace("XCUIElementType", "") : (a.class || m[1]).split(".").pop();
          const text = (ios ? a.label || a.value || a.name : a.text || a["content-desc"]) || "";
          const clickable = ios ? /^(Button|Link|Cell|Switch|TextField|SecureTextField|SearchField|Slider|Stepper|SegmentedControl|Tab)$/.test(type) && a.enabled !== "false" : a.clickable === "true" || a["long-clickable"] === "true" || a.checkable === "true";
          out.push({ type, text: text.trim(), id: a["resource-id"] || a.name || "", clickable, b, ios });
        }
        return out;
      }
      var area2 = (b) => b.w * b.h;
      var contains = (a, b) => a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;
      function inter(a, b) {
        const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        return w > 0 && h > 0 ? w * h : 0;
      }
      var label = (n) => n.text ? `\u201C${n.text.length > 40 ? n.text.slice(0, 39) + "\u2026" : n.text}\u201D` : n.id ? n.id.split("/").pop() : n.type;
      function checkLayout2(xml, screen) {
        const { width: W2, height: H2, platform = "android", hinge = 0 } = screen;
        const nodes = parseNodes(xml || "");
        const ios = platform === "ios" || nodes.some((n) => n.ios);
        const perDp = ios ? 1 : (screen.density || 160) / 160;
        const minTarget = ios || platform === "web" ? 44 : 48;
        const issues = [];
        const add = (kind, level, text, b) => issues.push({ kind, level, text, bounds: b });
        const meaningful = nodes.filter((n) => n.text || n.clickable);
        if (!meaningful.length) add("empty", "error", "Nothing readable on the screen \u2014 the app may still be loading, or it shows only images without labels.", null);
        for (const n of meaningful) {
          const b = n.b;
          if (b.x < -1 || b.y < -1 || b.x + b.w > W2 + 1 || b.y + b.h > H2 + 1) {
            add("offscreen", "error", `${label(n)} goes past the edge of the screen.`, b);
            continue;
          }
          if (n.text && /(…|\.\.\.)$/.test(n.text) && !/^(…|\.\.\.)$/.test(n.text)) add("truncated", "warn", `${label(n)} is cut off (ends with \u201C\u2026\u201D).`, b);
          if (n.text && !n.clickable && b.w < W2 * 0.96 && (b.x <= 0 || b.x + b.w >= W2)) add("edge", "warn", `${label(n)} touches the side of the screen and may be clipped.`, b);
          if (hinge > 0) {
            const hx = (W2 - hinge) / 2, hb = { x: hx, y: 0, w: hinge, h: H2 };
            if (inter(b, hb) > 0 && area2(b) < 0.5 * W2 * H2) add("hinge", "error", `${label(n)} crosses the hinge \u2014 part of it is hidden on a dual-screen phone.`, b);
          }
        }
        const taps = nodes.filter((n) => n.clickable);
        for (const n of taps) {
          const wDp = n.b.w / perDp, hDp = n.b.h / perDp;
          if (wDp < minTarget - 0.5 || hDp < minTarget - 0.5) {
            add("small", "warn", `${label(n)} is a small tap target (${Math.round(wDp)}\xD7${Math.round(hDp)} ${ios ? "pt" : platform === "web" ? "px" : "dp"}, aim for ${minTarget}\xD7${minTarget}).`, n.b);
          }
        }
        const list = taps.slice(0, 300);
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i].b, c = list[j].b;
            if (contains(a, c) || contains(c, a)) continue;
            const ov = inter(a, c);
            if (ov > 0.25 * Math.min(area2(a), area2(c))) add("overlap", "warn", `${label(list[i])} and ${label(list[j])} overlap \u2014 a tap may hit the wrong one.`, a);
          }
        }
        const seen = {};
        return issues.filter((x) => (seen[x.kind] = (seen[x.kind] || 0) + 1) <= 6);
      }
      function layoutSpace2(xml) {
        const root = parseNodes(xml || "").find((n) => n.b.x === 0 && n.b.y === 0 && n.b.w > 100 && n.b.h > 100);
        return root ? { width: root.b.w, height: root.b.h } : null;
      }
      module.exports = { checkLayout: checkLayout2, layoutSpace: layoutSpace2, parseNodes };
    }
  });

  // extension/src/recorder.js
  var import_source = __toESM(require_source());
  var import_generators = __toESM(require_generators());
  var import_ai = __toESM(require_ai());
  var import_frameworks = __toESM(require_frameworks());

  // extension/src/drivers/display.js
  var PKG = /^[A-Za-z][\w.]*$/;
  function parseWm(out) {
    const ps = out.match(/Physical size:\s*(\d+)x(\d+)/), os = out.match(/Override size:\s*(\d+)x(\d+)/);
    const pd = out.match(/Physical density:\s*(\d+)/), od = out.match(/Override density:\s*(\d+)/);
    const physical = { width: ps ? +ps[1] : 0, height: ps ? +ps[2] : 0, density: pd ? +pd[1] : 0 };
    const override = os || od ? { width: os ? +os[1] : physical.width, height: os ? +os[2] : physical.height, density: od ? +od[1] : physical.density } : null;
    return { physical, override, current: override || physical, sizeOverridden: !!os, densityOverridden: !!od };
  }
  function wmSetCmd({ width, height, density }) {
    const w = Math.round(+width), h = Math.round(+height), d = Math.round(+density);
    if (!(w >= 200 && w <= 8e3 && h >= 200 && h <= 8e3)) throw new Error("Screen size must be between 200 and 8000 pixels.");
    if (!(d >= 72 && d <= 1e3)) throw new Error("Density must be between 72 and 1000 dpi.");
    return `wm size ${w}x${h}; wm density ${d}`;
  }
  function wmRestoreCmd(prev) {
    const size = prev && prev.sizeOverridden ? `wm size ${prev.override.width}x${prev.override.height}` : "wm size reset";
    const dens = prev && prev.densityOverridden ? `wm density ${prev.override.density}` : "wm density reset";
    return `${size}; ${dens}`;
  }
  function coldLaunchCmd(pkg) {
    if (!PKG.test(pkg)) throw new Error("Invalid package name");
    return `A=$(cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ${pkg} | tail -n 1); case "$A" in */*) am start -W -S -n "$A" ;; *) echo "NOLAUNCHER" ;; esac`;
  }
  function parseColdLaunch(out) {
    if (/NOLAUNCHER/.test(out)) throw new Error("This app has no launcher screen to start.");
    const t = out.match(/TotalTime:\s*(\d+)/) || out.match(/WaitTime:\s*(\d+)/);
    const a = out.match(/Activity:\s*(\S+)/);
    if (!t) throw new Error((out.match(/Error[^\n]*/) || ["The app did not report a launch time."])[0]);
    return { ms: +t[1], activity: a ? a[1] : "" };
  }

  // node_modules/@yume-chan/async/esm/promise-resolver.js
  var PromiseResolver = class {
    #promise;
    get promise() {
      return this.#promise;
    }
    #resolve;
    #reject;
    #state = "running";
    get state() {
      return this.#state;
    }
    constructor() {
      this.#promise = new Promise((resolve, reject) => {
        this.#resolve = resolve;
        this.#reject = reject;
      });
    }
    resolve = (value) => {
      this.#resolve(value);
      this.#state = "resolved";
    };
    reject = (reason) => {
      this.#reject(reason);
      this.#state = "rejected";
    };
  };

  // node_modules/@yume-chan/async/esm/async-operation-manager.js
  var AsyncOperationManager = class {
    nextId;
    pendingResolvers = /* @__PURE__ */ new Map();
    constructor(startId = 0) {
      this.nextId = startId;
    }
    add() {
      const id = this.nextId++;
      const resolver = new PromiseResolver();
      this.pendingResolvers.set(id, resolver);
      return [id, resolver.promise];
    }
    getResolver(id) {
      if (!this.pendingResolvers.has(id)) {
        return null;
      }
      const resolver = this.pendingResolvers.get(id);
      this.pendingResolvers.delete(id);
      return resolver;
    }
    resolve(id, result) {
      const resolver = this.getResolver(id);
      if (resolver !== null) {
        resolver.resolve(result);
        return true;
      }
      return false;
    }
    reject(id, reason) {
      const resolver = this.getResolver(id);
      if (resolver !== null) {
        resolver.reject(reason);
        return true;
      }
      return false;
    }
  };

  // node_modules/@yume-chan/async/esm/delay.js
  function delay(time) {
    return new Promise((resolve) => {
      globalThis.setTimeout(() => resolve(), time);
    });
  }

  // node_modules/@yume-chan/async/esm/maybe-promise.js
  function isPromiseLike(value) {
    return typeof value === "object" && value !== null && "then" in value;
  }

  // node_modules/@yume-chan/struct/esm/bipedal.js
  function advance(iterator, next) {
    while (true) {
      const { done, value } = iterator.next(next);
      if (done) {
        return value;
      }
      if (isPromiseLike(value)) {
        return value.then((value2) => advance(iterator, { resolved: value2 }), (error) => advance(iterator, { error }));
      }
      next = value;
    }
  }
  // @__NO_SIDE_EFFECTS__
  function bipedal(fn, bindThis) {
    function result(...args) {
      const iterator = fn.call(this, function* (value) {
        if (isPromiseLike(value)) {
          const result2 = yield value;
          if ("resolved" in result2) {
            return result2.resolved;
          } else {
            throw result2.error;
          }
        }
        return value;
      }, ...args);
      return advance(iterator, void 0);
    }
    if (bindThis) {
      return result.bind(bindThis);
    } else {
      return result;
    }
  }

  // node_modules/@yume-chan/struct/esm/field/serialize.js
  function defaultFieldSerializer(serializer) {
    return (source, context) => {
      if ("buffer" in context) {
        const buffer2 = serializer(source, context);
        context.buffer.set(buffer2, context.index);
        return buffer2.length;
      } else {
        return serializer(source, context);
      }
    };
  }
  function byobFieldSerializer(size, serializer) {
    return (source, context) => {
      if ("buffer" in context) {
        context.index ??= 0;
        serializer(source, context);
        return size;
      } else {
        const buffer2 = new Uint8Array(size);
        serializer(source, {
          buffer: buffer2,
          index: 0,
          littleEndian: context.littleEndian
        });
        return buffer2;
      }
    };
  }

  // node_modules/@yume-chan/struct/esm/field/factory.js
  // @__NO_SIDE_EFFECTS__
  function _field(size, type, serialize3, deserialize, options) {
    const field2 = {
      size,
      type,
      serialize: type === "default" ? defaultFieldSerializer(serialize3) : byobFieldSerializer(size, serialize3),
      deserialize: bipedal(deserialize),
      omitInit: options?.omitInit
    };
    if (options?.init) {
      field2.init = options.init;
    }
    return field2;
  }
  var field = _field;

  // node_modules/@yume-chan/struct/esm/buffer.js
  var EmptyUint8Array = new Uint8Array(0);
  function copyMaybeDifferentLength(dest, source, index, length) {
    if (source.length < length) {
      dest.set(source, index);
      dest.fill(0, index + source.length, index + length);
    } else if (source.length === length) {
      dest.set(source, index);
    } else {
      dest.set(source.subarray(0, length), index);
    }
  }
  // @__NO_SIDE_EFFECTS__
  function buffer(lengthOrField, converter) {
    if (typeof lengthOrField === "number") {
      let serialize3;
      let deserialize2;
      let init2;
      if (lengthOrField === 0) {
        serialize3 = () => {
        };
        if (converter) {
          deserialize2 = function* () {
            return converter.convert(EmptyUint8Array);
          };
        } else {
          deserialize2 = function* () {
            return EmptyUint8Array;
          };
        }
      } else {
        serialize3 = (value, { buffer: buffer2, index }) => copyMaybeDifferentLength(buffer2, value, index, lengthOrField);
        if (converter) {
          deserialize2 = function* (then, reader) {
            const array = reader.readExactly(lengthOrField);
            return converter.convert(yield* then(array));
          };
          init2 = (value) => converter.back(value);
        } else {
          deserialize2 = function* (_then, reader) {
            const array = reader.readExactly(lengthOrField);
            return array;
          };
        }
      }
      return field(lengthOrField, "byob", serialize3, deserialize2, { init: init2 });
    }
    if ((typeof lengthOrField === "object" || typeof lengthOrField === "function") && "serialize" in lengthOrField) {
      let deserialize2;
      let init2;
      if (converter) {
        deserialize2 = function* (then, reader, context) {
          const length = yield* then(lengthOrField.deserialize(reader, context));
          const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
          return converter.convert(yield* then(array));
        };
        init2 = (value) => converter.back(value);
      } else {
        deserialize2 = function* (then, reader, context) {
          const length = yield* then(lengthOrField.deserialize(reader, context));
          const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
          return array;
        };
      }
      return field(lengthOrField.size, "default", (value, { littleEndian }) => {
        if (lengthOrField.type === "default") {
          const lengthBuffer = lengthOrField.serialize(value.length, {
            littleEndian
          });
          if (value.length === 0) {
            return lengthBuffer;
          }
          const result = new Uint8Array(lengthBuffer.length + value.length);
          result.set(lengthBuffer, 0);
          result.set(value, lengthBuffer.length);
          return result;
        } else {
          const result = new Uint8Array(lengthOrField.size + value.length);
          lengthOrField.serialize(value.length, {
            buffer: result,
            index: 0,
            littleEndian
          });
          result.set(value, lengthOrField.size);
          return result;
        }
      }, deserialize2, { init: init2 });
    }
    if (typeof lengthOrField === "string") {
      let deserialize2;
      let init2;
      if (converter) {
        deserialize2 = function* (then, reader, { dependencies }) {
          const length = dependencies[lengthOrField];
          const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
          return converter.convert(yield* then(array));
        };
        init2 = (value, dependencies) => {
          const array = converter.back(value);
          dependencies[lengthOrField] = array.length;
          return array;
        };
      } else {
        deserialize2 = function* (_then, reader, { dependencies }) {
          const length = dependencies[lengthOrField];
          const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
          return array;
        };
        init2 = (value, dependencies) => {
          const array = value;
          dependencies[lengthOrField] = array.length;
          return array;
        };
      }
      return field(0, "default", (source) => source, deserialize2, { init: init2 });
    }
    let deserialize;
    let init;
    if (converter) {
      deserialize = function* (then, reader, { dependencies }) {
        const rawLength = dependencies[lengthOrField.field];
        const length = lengthOrField.convert(rawLength);
        const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
        return converter.convert(yield* then(array));
      };
      init = (value, dependencies) => {
        const array = converter.back(value);
        dependencies[lengthOrField.field] = lengthOrField.back(array.length);
        return array;
      };
    } else {
      deserialize = function* (_then, reader, { dependencies }) {
        const rawLength = dependencies[lengthOrField.field];
        const length = lengthOrField.convert(rawLength);
        const array = length !== 0 ? reader.readExactly(length) : EmptyUint8Array;
        return array;
      };
      init = (value, dependencies) => {
        const array = value;
        dependencies[lengthOrField.field] = lengthOrField.back(array.length);
        return array;
      };
    }
    return field(0, "default", (source) => source, deserialize, { init });
  }

  // node_modules/@yume-chan/struct/esm/readable.js
  var ExactReadableEndedError = class extends Error {
    constructor() {
      super("ExactReadable ended");
    }
  };
  var Uint8ArrayExactReadable = class {
    #data;
    #position;
    get position() {
      return this.#position;
    }
    constructor(data) {
      this.#data = data;
      this.#position = 0;
    }
    readExactly(length) {
      if (this.#position + length > this.#data.length) {
        throw new ExactReadableEndedError();
      }
      const result = this.#data.subarray(this.#position, this.#position + length);
      this.#position += length;
      return result;
    }
  };

  // node_modules/@yume-chan/struct/esm/struct.js
  var StructDeserializeError = class extends Error {
    constructor(message) {
      super(message);
    }
  };
  var StructNotEnoughDataError = class extends StructDeserializeError {
    constructor() {
      super("The underlying readable was ended before the struct was fully deserialized");
    }
  };
  var StructEmptyError = class extends StructDeserializeError {
    constructor() {
      super("The underlying readable doesn't contain any more struct");
    }
  };
  // @__NO_SIDE_EFFECTS__
  function struct(fields, options) {
    const fieldList = Object.entries(fields);
    let size = 0;
    let byob = true;
    for (const [, field2] of fieldList) {
      size += field2.size;
      if (byob && field2.type !== "byob") {
        byob = false;
      }
    }
    const littleEndian = options.littleEndian;
    const extra = options.extra ? Object.getOwnPropertyDescriptors(options.extra) : void 0;
    return {
      littleEndian,
      fields,
      extra: options.extra,
      type: byob ? "byob" : "default",
      size,
      serialize(source, bufferOrContext) {
        const temp = { ...source };
        for (const [key, field2] of fieldList) {
          if (key in temp && "init" in field2) {
            const result = field2.init?.(temp[key], temp);
            temp[key] = result;
          }
        }
        const sizes = new Array(fieldList.length);
        const buffers = new Array(fieldList.length);
        {
          const context2 = { littleEndian };
          for (const [index2, [key, field2]] of fieldList.entries()) {
            if (field2.type === "byob") {
              sizes[index2] = field2.size;
            } else {
              buffers[index2] = field2.serialize(temp[key], context2);
              sizes[index2] = buffers[index2].length;
            }
          }
        }
        const size2 = sizes.reduce((sum, size3) => sum + size3, 0);
        let externalBuffer;
        let buffer2;
        let index;
        if (bufferOrContext instanceof Uint8Array) {
          if (bufferOrContext.length < size2) {
            throw new Error("Buffer too small");
          }
          externalBuffer = true;
          buffer2 = bufferOrContext;
          index = 0;
        } else if (typeof bufferOrContext === "object" && "buffer" in bufferOrContext) {
          externalBuffer = true;
          buffer2 = bufferOrContext.buffer;
          index = bufferOrContext.index ?? 0;
          if (buffer2.length - index < size2) {
            throw new Error("Buffer too small");
          }
        } else {
          externalBuffer = false;
          buffer2 = new Uint8Array(size2);
          index = 0;
        }
        const context = {
          buffer: buffer2,
          index,
          littleEndian
        };
        for (const [index2, [key, field2]] of fieldList.entries()) {
          if (buffers[index2]) {
            buffer2.set(buffers[index2], context.index);
          } else {
            field2.serialize(temp[key], context);
          }
          context.index += sizes[index2];
        }
        if (externalBuffer) {
          return size2;
        } else {
          return buffer2;
        }
      },
      deserialize: bipedal(function* (then, reader) {
        const startPosition = reader.position;
        const result = {};
        const context = {
          dependencies: result,
          littleEndian
        };
        try {
          for (const [key, field2] of fieldList) {
            result[key] = yield* then(field2.deserialize(reader, context));
          }
        } catch (e) {
          if (!(e instanceof ExactReadableEndedError)) {
            throw e;
          }
          if (reader.position === startPosition) {
            throw new StructEmptyError();
          } else {
            throw new StructNotEnoughDataError();
          }
        }
        if (extra) {
          Object.defineProperties(result, extra);
        }
        if (options.postDeserialize) {
          return options.postDeserialize.call(result, result);
        } else {
          return result;
        }
      })
    };
  }

  // node_modules/@yume-chan/struct/esm/extend.js
  // @__NO_SIDE_EFFECTS__
  function extend(base, fields, options) {
    return struct(Object.assign({}, base.fields, fields), {
      littleEndian: options?.littleEndian ?? base.littleEndian,
      extra: base.extra,
      postDeserialize: options?.postDeserialize
    });
  }

  // node_modules/@yume-chan/no-data-view/esm/int16.js
  // @__NO_SIDE_EFFECTS__
  function getInt16(buffer2, offset, littleEndian) {
    return littleEndian ? (buffer2[offset] | buffer2[offset + 1] << 8) << 16 >> 16 : (buffer2[offset] << 8 | buffer2[offset + 1]) << 16 >> 16;
  }
  function setInt16(buffer2, offset, value, littleEndian) {
    if (littleEndian) {
      buffer2[offset] = value;
      buffer2[offset + 1] = value >> 8;
    } else {
      buffer2[offset] = value >> 8;
      buffer2[offset + 1] = value;
    }
  }

  // node_modules/@yume-chan/no-data-view/esm/int32.js
  // @__NO_SIDE_EFFECTS__
  function getInt32(buffer2, offset, littleEndian) {
    return littleEndian ? buffer2[offset] | buffer2[offset + 1] << 8 | buffer2[offset + 2] << 16 | buffer2[offset + 3] << 24 : buffer2[offset] << 24 | buffer2[offset + 1] << 16 | buffer2[offset + 2] << 8 | buffer2[offset + 3];
  }
  function setInt32(buffer2, offset, value, littleEndian) {
    if (littleEndian) {
      buffer2[offset] = value;
      buffer2[offset + 1] = value >> 8;
      buffer2[offset + 2] = value >> 16;
      buffer2[offset + 3] = value >> 24;
    } else {
      buffer2[offset] = value >> 24;
      buffer2[offset + 1] = value >> 16;
      buffer2[offset + 2] = value >> 8;
      buffer2[offset + 3] = value;
    }
  }

  // node_modules/@yume-chan/no-data-view/esm/int64.js
  function setInt64LittleEndian(buffer2, offset, value) {
    buffer2[offset] = Number(value & 0xffn);
    buffer2[offset + 1] = Number(value >> 8n & 0xffn);
    buffer2[offset + 2] = Number(value >> 16n & 0xffn);
    buffer2[offset + 3] = Number(value >> 24n & 0xffn);
    buffer2[offset + 4] = Number(value >> 32n & 0xffn);
    buffer2[offset + 5] = Number(value >> 40n & 0xffn);
    buffer2[offset + 6] = Number(value >> 48n & 0xffn);
    buffer2[offset + 7] = Number(value >> 56n & 0xffn);
  }
  function setInt64BigEndian(buffer2, offset, value) {
    buffer2[offset] = Number(value >> 56n & 0xffn);
    buffer2[offset + 1] = Number(value >> 48n & 0xffn);
    buffer2[offset + 2] = Number(value >> 40n & 0xffn);
    buffer2[offset + 3] = Number(value >> 32n & 0xffn);
    buffer2[offset + 4] = Number(value >> 24n & 0xffn);
    buffer2[offset + 5] = Number(value >> 16n & 0xffn);
    buffer2[offset + 6] = Number(value >> 8n & 0xffn);
    buffer2[offset + 7] = Number(value & 0xffn);
  }

  // node_modules/@yume-chan/no-data-view/esm/uint16.js
  // @__NO_SIDE_EFFECTS__
  function getUint16BigEndian(buffer2, offset) {
    return buffer2[offset] << 8 | buffer2[offset + 1];
  }
  // @__NO_SIDE_EFFECTS__
  function getUint16(buffer2, offset, littleEndian) {
    return littleEndian ? buffer2[offset] | buffer2[offset + 1] << 8 : buffer2[offset + 1] | buffer2[offset] << 8;
  }
  function setUint16(buffer2, offset, value, littleEndian) {
    if (littleEndian) {
      buffer2[offset] = value;
      buffer2[offset + 1] = value >> 8;
    } else {
      buffer2[offset] = value >> 8;
      buffer2[offset + 1] = value;
    }
  }

  // node_modules/@yume-chan/no-data-view/esm/uint32.js
  // @__NO_SIDE_EFFECTS__
  function getUint32LittleEndian(buffer2, offset) {
    return (buffer2[offset] | buffer2[offset + 1] << 8 | buffer2[offset + 2] << 16 | buffer2[offset + 3] << 24) >>> 0;
  }
  // @__NO_SIDE_EFFECTS__
  function getUint32BigEndian(buffer2, offset) {
    return (buffer2[offset] << 24 | buffer2[offset + 1] << 16 | buffer2[offset + 2] << 8 | buffer2[offset + 3]) >>> 0;
  }
  // @__NO_SIDE_EFFECTS__
  function getUint32(buffer2, offset, littleEndian) {
    return littleEndian ? (buffer2[offset] | buffer2[offset + 1] << 8 | buffer2[offset + 2] << 16 | buffer2[offset + 3] << 24) >>> 0 : (buffer2[offset] << 24 | buffer2[offset + 1] << 16 | buffer2[offset + 2] << 8 | buffer2[offset + 3]) >>> 0;
  }
  function setUint32LittleEndian(buffer2, offset, value) {
    buffer2[offset] = value;
    buffer2[offset + 1] = value >> 8;
    buffer2[offset + 2] = value >> 16;
    buffer2[offset + 3] = value >> 24;
  }
  function setUint32(buffer2, offset, value, littleEndian) {
    if (littleEndian) {
      buffer2[offset] = value;
      buffer2[offset + 1] = value >> 8;
      buffer2[offset + 2] = value >> 16;
      buffer2[offset + 3] = value >> 24;
    } else {
      buffer2[offset] = value >> 24;
      buffer2[offset + 1] = value >> 16;
      buffer2[offset + 2] = value >> 8;
      buffer2[offset + 3] = value;
    }
  }

  // node_modules/@yume-chan/no-data-view/esm/uint64.js
  function getUint64BigEndian(buffer2, offset) {
    return BigInt(buffer2[offset]) << 56n | BigInt(buffer2[offset + 1]) << 48n | BigInt(buffer2[offset + 2]) << 40n | BigInt(buffer2[offset + 3]) << 32n | BigInt(buffer2[offset + 4]) << 24n | BigInt(buffer2[offset + 5]) << 16n | BigInt(buffer2[offset + 6]) << 8n | BigInt(buffer2[offset + 7]);
  }
  function getUint64(buffer2, offset, littleEndian) {
    return littleEndian ? BigInt(buffer2[offset]) | BigInt(buffer2[offset + 1]) << 8n | BigInt(buffer2[offset + 2]) << 16n | BigInt(buffer2[offset + 3]) << 24n | BigInt(buffer2[offset + 4]) << 32n | BigInt(buffer2[offset + 5]) << 40n | BigInt(buffer2[offset + 6]) << 48n | BigInt(buffer2[offset + 7]) << 56n : BigInt(buffer2[offset]) << 56n | BigInt(buffer2[offset + 1]) << 48n | BigInt(buffer2[offset + 2]) << 40n | BigInt(buffer2[offset + 3]) << 32n | BigInt(buffer2[offset + 4]) << 24n | BigInt(buffer2[offset + 5]) << 16n | BigInt(buffer2[offset + 6]) << 8n | BigInt(buffer2[offset + 7]);
  }
  function setUint64(buffer2, offset, value, littleEndian) {
    if (littleEndian) {
      buffer2[offset] = Number(value & 0xffn);
      buffer2[offset + 1] = Number(value >> 8n & 0xffn);
      buffer2[offset + 2] = Number(value >> 16n & 0xffn);
      buffer2[offset + 3] = Number(value >> 24n & 0xffn);
      buffer2[offset + 4] = Number(value >> 32n & 0xffn);
      buffer2[offset + 5] = Number(value >> 40n & 0xffn);
      buffer2[offset + 6] = Number(value >> 48n & 0xffn);
      buffer2[offset + 7] = Number(value >> 56n & 0xffn);
    } else {
      buffer2[offset] = Number(value >> 56n & 0xffn);
      buffer2[offset + 1] = Number(value >> 48n & 0xffn);
      buffer2[offset + 2] = Number(value >> 40n & 0xffn);
      buffer2[offset + 3] = Number(value >> 32n & 0xffn);
      buffer2[offset + 4] = Number(value >> 24n & 0xffn);
      buffer2[offset + 5] = Number(value >> 16n & 0xffn);
      buffer2[offset + 6] = Number(value >> 8n & 0xffn);
      buffer2[offset + 7] = Number(value & 0xffn);
    }
  }

  // node_modules/@yume-chan/struct/esm/number.js
  // @__NO_SIDE_EFFECTS__
  function number(size, serialize3, deserialize) {
    const fn = (() => fn);
    Object.assign(fn, field(size, "byob", serialize3, deserialize));
    return fn;
  }
  var u8 = /* @__PURE__ */ number(1, (value, { buffer: buffer2, index }) => {
    buffer2[index] = value;
  }, function* (then, reader) {
    const data = yield* then(reader.readExactly(1));
    return data[0];
  });
  var u16 = /* @__PURE__ */ number(2, (value, { buffer: buffer2, index, littleEndian }) => {
    setUint16(buffer2, index, value, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(2));
    return getUint16(data, 0, littleEndian);
  });
  var u32 = /* @__PURE__ */ number(4, (value, { buffer: buffer2, index, littleEndian }) => {
    setUint32(buffer2, index, value, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(4));
    return getUint32(data, 0, littleEndian);
  });
  var s32 = /* @__PURE__ */ number(4, (value, { buffer: buffer2, index, littleEndian }) => {
    setInt32(buffer2, index, value, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(4));
    return getInt32(data, 0, littleEndian);
  });
  var u64 = /* @__PURE__ */ number(8, (value, { buffer: buffer2, index, littleEndian }) => {
    setUint64(buffer2, index, value, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(8));
    return getUint64(data, 0, littleEndian);
  });

  // node_modules/@yume-chan/struct/esm/utils.js
  var { TextEncoder, TextDecoder: TextDecoder2 } = globalThis;
  var SharedEncoder = /* @__PURE__ */ new TextEncoder();
  var SharedDecoder = /* @__PURE__ */ new TextDecoder2();
  // @__NO_SIDE_EFFECTS__
  function encodeUtf8(input) {
    return SharedEncoder.encode(input);
  }
  // @__NO_SIDE_EFFECTS__
  function decodeUtf8(buffer2) {
    return SharedDecoder.decode(buffer2);
  }

  // node_modules/@yume-chan/struct/esm/string.js
  var string = (/* @__NO_SIDE_EFFECTS__ */ (lengthOrField) => {
    const field2 = buffer(lengthOrField, {
      convert: decodeUtf8,
      back: encodeUtf8
    });
    field2.as = () => field2;
    return field2;
  });

  // node_modules/@yume-chan/stream-extra/esm/stream.js
  var { AbortController } = globalThis;
  var ReadableStream2 = /* @__PURE__ */ (() => {
    const { ReadableStream: ReadableStream3 } = globalThis;
    if (!ReadableStream3.from) {
      ReadableStream3.from = function(iterable) {
        const iterator = Symbol.asyncIterator in iterable ? iterable[Symbol.asyncIterator]() : iterable[Symbol.iterator]();
        return new ReadableStream3({
          async pull(controller) {
            const result = await iterator.next();
            if (result.done) {
              controller.close();
              return;
            }
            controller.enqueue(result.value);
          },
          async cancel(reason) {
            await iterator.return?.(reason);
          }
        });
      };
    }
    if (!ReadableStream3.prototype[Symbol.asyncIterator] || !ReadableStream3.prototype.values) {
      ReadableStream3.prototype.values = async function* (options) {
        const reader = this.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              return;
            }
            yield value;
          }
        } finally {
          if (!options?.preventCancel) {
            await reader.cancel();
          }
          reader.releaseLock();
        }
      };
      ReadableStream3.prototype[Symbol.asyncIterator] = // eslint-disable-next-line @typescript-eslint/unbound-method
      ReadableStream3.prototype.values;
    }
    return ReadableStream3;
  })();
  var { WritableStream, TransformStream } = globalThis;

  // node_modules/@yume-chan/stream-extra/esm/task-queue.js
  var TaskQueue = class {
    #ready;
    #disposed = false;
    enqueue(task, bail = false) {
      if (this.#disposed) {
        throw new Error("TaskQueue is disposed");
      }
      if (!this.#ready) {
        try {
          const result2 = task();
          if (isPromiseLike(result2)) {
            this.#ready = result2.then(() => {
            }, (e) => {
              if (bail) {
                throw e;
              }
            });
          }
          return result2;
        } catch (e) {
          if (bail) {
            const promise = Promise.reject(e);
            void promise.catch(() => {
            });
            this.#ready = promise;
          }
          throw e;
        }
      }
      const result = this.#ready.then(() => {
        if (this.#disposed) {
          throw new Error("TaskQueue is disposed");
        }
        return task();
      });
      this.#ready = result.then(() => {
      }, (e) => {
        if (bail || this.#disposed) {
          throw e;
        }
      });
      return result;
    }
    dispose() {
      this.#disposed = true;
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/push-readable.js
  var PushReadableStream = class extends ReadableStream2 {
    /**
     * Create a new `PushReadableStream` from a source.
     *
     * @param source If `source` returns a `Promise`, the stream will be closed
     * when the `Promise` is resolved, and be errored when the `Promise` is rejected.
     * @param strategy
     */
    constructor(source, strategy, logger) {
      let controller;
      const tasks = new TaskQueue();
      let zeroHighWaterMarkAllowEnqueue = false;
      let waterMarkLow;
      const abortController = new AbortController();
      let stopped = false;
      const enqueue = (chunk) => {
        logger?.({
          source: "producer",
          operation: "enqueue",
          value: chunk,
          phase: "start"
        });
        if (abortController.signal.aborted) {
          logger?.({
            source: "producer",
            operation: "enqueue",
            value: chunk,
            phase: "ignored"
          });
          return false;
        }
        if (controller.desiredSize === null) {
          controller.enqueue(chunk);
          throw new Error("unreachable");
        }
        if (zeroHighWaterMarkAllowEnqueue) {
          zeroHighWaterMarkAllowEnqueue = false;
          controller.enqueue(chunk);
          logger?.({
            source: "producer",
            operation: "enqueue",
            value: chunk,
            phase: "complete"
          });
          return true;
        }
        if (controller.desiredSize <= 0) {
          logger?.({
            source: "producer",
            operation: "enqueue",
            value: chunk,
            phase: "waiting"
          });
          waterMarkLow = new PromiseResolver();
          return waterMarkLow.promise.then(() => {
            controller.enqueue(chunk);
            logger?.({
              source: "producer",
              operation: "enqueue",
              value: chunk,
              phase: "complete"
            });
            return true;
          }, () => {
            logger?.({
              source: "producer",
              operation: "enqueue",
              value: chunk,
              phase: "ignored"
            });
            return false;
          });
        }
        controller.enqueue(chunk);
        logger?.({
          source: "producer",
          operation: "enqueue",
          value: chunk,
          phase: "complete"
        });
        return true;
      };
      const close = (explicit) => {
        logger?.({
          source: "producer",
          operation: "close",
          explicit,
          phase: "start"
        });
        if (abortController.signal.aborted || stopped && !explicit) {
          logger?.({
            source: "producer",
            operation: "close",
            explicit,
            phase: "ignored"
          });
          return;
        }
        controller.close();
        stopped = true;
        waterMarkLow?.reject();
        logger?.({
          source: "producer",
          operation: "close",
          explicit,
          phase: "complete"
        });
      };
      const error = (error2, explicit) => {
        logger?.({
          source: "producer",
          operation: "error",
          explicit,
          phase: "start"
        });
        stopped = true;
        controller.error(error2);
        waterMarkLow?.reject();
        logger?.({
          source: "producer",
          operation: "error",
          explicit,
          phase: "complete"
        });
      };
      super({
        start: (controller_) => {
          controller = controller_;
          const result = source({
            abortSignal: abortController.signal,
            enqueue: async (chunk) => (
              // Run `enqueue`s in serial
              // Use `async/await` to always return a `Promise`
              await tasks.enqueue(() => enqueue(chunk))
            ),
            close() {
              close(true);
            },
            error(e) {
              error(e, true);
            }
          });
          if (!stopped && isPromiseLike(result)) {
            result.then(() => close(false), (e) => error(e, false));
          }
        },
        pull: () => {
          logger?.({
            source: "consumer",
            operation: "pull",
            phase: "start"
          });
          if (waterMarkLow) {
            waterMarkLow.resolve(void 0);
            waterMarkLow = void 0;
          } else if (strategy?.highWaterMark === 0) {
            zeroHighWaterMarkAllowEnqueue = true;
          }
          logger?.({
            source: "consumer",
            operation: "pull",
            phase: "complete"
          });
        },
        cancel: (reason) => {
          logger?.({
            source: "consumer",
            operation: "cancel",
            phase: "start"
          });
          stopped = true;
          abortController.abort(reason);
          waterMarkLow?.reject();
          logger?.({
            source: "consumer",
            operation: "cancel",
            phase: "complete"
          });
        }
      }, strategy);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/try-close.js
  function tryClose(value) {
    try {
      const result = value.close();
      if (isPromiseLike(result)) {
        return result.then(() => true, () => false);
      }
      return true;
    } catch {
      return false;
    }
  }
  async function tryCancel(stream) {
    try {
      await stream.cancel();
      return true;
    } catch {
      return false;
    }
  }

  // node_modules/@yume-chan/stream-extra/esm/buffered.js
  var BufferedReadableStream = class {
    #buffered;
    // PERF: `subarray` is slow
    // don't use it until absolutely necessary
    #bufferedOffset = 0;
    #bufferedLength = 0;
    #position = 0;
    get position() {
      return this.#position;
    }
    stream;
    reader;
    constructor(stream) {
      this.stream = stream;
      this.reader = stream.getReader();
    }
    #readBuffered(length) {
      if (!this.#buffered) {
        return void 0;
      }
      const value = this.#buffered.subarray(this.#bufferedOffset, this.#bufferedOffset + length);
      if (this.#bufferedLength > length) {
        this.#position += length;
        this.#bufferedOffset += length;
        this.#bufferedLength -= length;
        return value;
      }
      this.#position += this.#bufferedLength;
      this.#buffered = void 0;
      this.#bufferedOffset = 0;
      this.#bufferedLength = 0;
      return value;
    }
    async #readSource(length) {
      const { done, value } = await this.reader.read();
      if (done) {
        throw new ExactReadableEndedError();
      }
      if (value.length > length) {
        this.#buffered = value;
        this.#bufferedOffset = length;
        this.#bufferedLength = value.length - length;
        this.#position += length;
        return value.subarray(0, length);
      }
      this.#position += value.length;
      return value;
    }
    iterateExactly(length) {
      let state = this.#buffered ? 0 : 1;
      return {
        next: () => {
          switch (state) {
            case 0: {
              const value = this.#readBuffered(length);
              if (value.length === length) {
                state = 2;
              } else {
                length -= value.length;
                state = 1;
              }
              return { done: false, value };
            }
            case 1:
              state = 3;
              return {
                done: false,
                value: this.#readSource(length).then((value) => {
                  if (value.length === length) {
                    state = 2;
                  } else {
                    length -= value.length;
                    state = 1;
                  }
                  return value;
                })
              };
            case 2:
              return { done: true, value: void 0 };
            case 3:
              throw new Error("Can't call `next` before previous Promise resolves");
            default:
              throw new Error("unreachable");
          }
        }
      };
    }
    readExactly = bipedal(function* (then, length) {
      let result;
      let index = 0;
      const initial = this.#readBuffered(length);
      if (initial) {
        if (initial.length === length) {
          return initial;
        }
        result = new Uint8Array(length);
        result.set(initial, index);
        index += initial.length;
        length -= initial.length;
      } else {
        result = new Uint8Array(length);
      }
      while (length > 0) {
        const value = yield* then(this.#readSource(length));
        result.set(value, index);
        index += value.length;
        length -= value.length;
      }
      return result;
    });
    /**
     * Return a readable stream with unconsumed data (if any) and
     * all data from the wrapped stream.
     * @returns A `ReadableStream`
     */
    release() {
      if (this.#bufferedLength > 0) {
        return new PushReadableStream(async (controller) => {
          const buffered = this.#buffered.subarray(this.#bufferedOffset);
          await controller.enqueue(buffered);
          controller.abortSignal.addEventListener("abort", () => {
            void tryCancel(this.reader);
          });
          while (true) {
            const { done, value } = await this.reader.read();
            if (done) {
              return;
            }
            await controller.enqueue(value);
          }
        });
      } else {
        this.reader.releaseLock();
        return this.stream;
      }
    }
    async cancel(reason) {
      await this.reader.cancel(reason);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/buffered-transform.js
  var BufferedTransformStream = class {
    #readable;
    get readable() {
      return this.#readable;
    }
    #writable;
    get writable() {
      return this.#writable;
    }
    constructor(transform) {
      let bufferedStreamController;
      let writableStreamController;
      const buffered = new BufferedReadableStream(new PushReadableStream((controller) => {
        bufferedStreamController = controller;
      }));
      this.#readable = new ReadableStream2({
        async pull(controller) {
          try {
            const value = await transform(buffered);
            controller.enqueue(value);
          } catch (e) {
            if (e instanceof StructEmptyError) {
              controller.close();
              return;
            }
            throw e;
          }
        },
        cancel: (reason) => {
          return writableStreamController.error(reason);
        }
      });
      this.#writable = new WritableStream({
        start(controller) {
          writableStreamController = controller;
        },
        async write(chunk) {
          await bufferedStreamController.enqueue(chunk);
        },
        abort() {
          bufferedStreamController.close();
        },
        close() {
          bufferedStreamController.close();
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/concat.js
  var ConcatStringStream = class {
    // PERF: rope (concat strings) is faster than `[].join('')`
    #result = "";
    #resolver = new PromiseResolver();
    #writable = new WritableStream({
      write: (chunk) => {
        this.#result += chunk;
      },
      close: () => {
        this.#resolver.resolve(this.#result);
        this.#readableController.enqueue(this.#result);
        this.#readableController.close();
      },
      abort: (reason) => {
        this.#resolver.reject(reason);
        this.#readableController.error(reason);
      }
    });
    get writable() {
      return this.#writable;
    }
    #readableController;
    #readable = new ReadableStream2({
      start: (controller) => {
        this.#readableController = controller;
      }
    });
    get readable() {
      return this.#readable;
    }
    constructor() {
      void Object.defineProperties(this.#readable, {
        then: {
          get: () => this.#resolver.promise.then.bind(this.#resolver.promise)
        },
        catch: {
          get: () => this.#resolver.promise.catch.bind(this.#resolver.promise)
        },
        finally: {
          get: () => this.#resolver.promise.finally.bind(this.#resolver.promise)
        }
      });
    }
  };
  var ConcatBufferStream = class {
    #segments = [];
    #resolver = new PromiseResolver();
    #writable = new WritableStream({
      write: (chunk) => {
        this.#segments.push(chunk);
      },
      close: () => {
        let result;
        let offset = 0;
        switch (this.#segments.length) {
          case 0:
            result = EmptyUint8Array;
            break;
          case 1:
            result = this.#segments[0];
            break;
          default:
            result = new Uint8Array(this.#segments.reduce((prev, item) => prev + item.length, 0));
            for (const segment of this.#segments) {
              result.set(segment, offset);
              offset += segment.length;
            }
            break;
        }
        this.#resolver.resolve(result);
        this.#readableController.enqueue(result);
        this.#readableController.close();
      },
      abort: (reason) => {
        this.#resolver.reject(reason);
        this.#readableController.error(reason);
      }
    });
    get writable() {
      return this.#writable;
    }
    #readableController;
    #readable = new ReadableStream2({
      start: (controller) => {
        this.#readableController = controller;
      }
    });
    get readable() {
      return this.#readable;
    }
    constructor() {
      void Object.defineProperties(this.#readable, {
        then: {
          get: () => this.#resolver.promise.then.bind(this.#resolver.promise)
        },
        catch: {
          get: () => this.#resolver.promise.catch.bind(this.#resolver.promise)
        },
        finally: {
          get: () => this.#resolver.promise.finally.bind(this.#resolver.promise)
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/consumable/readable.js
  var ConsumableReadableStream = class _ConsumableReadableStream extends ReadableStream2 {
    static async enqueue(controller, chunk) {
      const output = new Consumable(chunk);
      controller.enqueue(output);
      await output.consumed;
    }
    constructor(source, strategy) {
      let wrappedController;
      let wrappedStrategy;
      if (strategy) {
        wrappedStrategy = {};
        if ("highWaterMark" in strategy) {
          wrappedStrategy.highWaterMark = strategy.highWaterMark;
        }
        if ("size" in strategy) {
          wrappedStrategy.size = (chunk) => {
            return strategy.size(chunk.value);
          };
        }
      }
      super({
        start(controller) {
          wrappedController = {
            enqueue(chunk) {
              return _ConsumableReadableStream.enqueue(controller, chunk);
            },
            close() {
              controller.close();
            },
            error(reason) {
              controller.error(reason);
            }
          };
          return source.start?.(wrappedController);
        },
        pull() {
          return source.pull?.(wrappedController);
        },
        cancel(reason) {
          return source.cancel?.(reason);
        }
      }, wrappedStrategy);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/consumable/wrap-byte-readable.js
  var ConsumableWrapByteReadableStream = class extends ReadableStream2 {
    constructor(stream, chunkSize, min) {
      const reader = stream.getReader({ mode: "byob" });
      let array = new Uint8Array(chunkSize);
      super({
        async pull(controller) {
          const { done, value } = await reader.read(array, { min });
          if (done) {
            controller.close();
            return;
          }
          await ConsumableReadableStream.enqueue(controller, value);
          array = new Uint8Array(value.buffer);
        },
        cancel(reason) {
          return reader.cancel(reason);
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/consumable/wrap-writable.js
  var ConsumableWrapWritableStream = class extends WritableStream {
    constructor(stream) {
      const writer = stream.getWriter();
      super({
        write(chunk) {
          return chunk.tryConsume((chunk2) => writer.write(chunk2));
        },
        abort(reason) {
          return writer.abort(reason);
        },
        close() {
          return writer.close();
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/consumable/writable.js
  var ConsumableWritableStream = class extends WritableStream {
    static async write(writer, value) {
      const consumable = new Consumable(value);
      await writer.write(consumable);
      await consumable.consumed;
    }
    constructor(sink, strategy) {
      let wrappedStrategy;
      if (strategy) {
        wrappedStrategy = {};
        if ("highWaterMark" in strategy) {
          wrappedStrategy.highWaterMark = strategy.highWaterMark;
        }
        if ("size" in strategy) {
          wrappedStrategy.size = (chunk) => {
            return strategy.size(chunk instanceof Consumable ? chunk.value : chunk);
          };
        }
      }
      super({
        start(controller) {
          return sink.start?.(controller);
        },
        write(chunk, controller) {
          return chunk.tryConsume((chunk2) => sink.write?.(chunk2, controller));
        },
        abort(reason) {
          return sink.abort?.(reason);
        },
        close() {
          return sink.close?.();
        }
      }, wrappedStrategy);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/task.js
  var { console: console2 } = globalThis;
  var createTask = /* @__PURE__ */ (() => console2?.createTask?.bind(console2) ?? (() => ({
    run(callback) {
      return callback();
    }
  })))();

  // node_modules/@yume-chan/stream-extra/esm/consumable.js
  var Consumable = class {
    static WritableStream = ConsumableWritableStream;
    static WrapWritableStream = ConsumableWrapWritableStream;
    static ReadableStream = ConsumableReadableStream;
    static WrapByteReadableStream = ConsumableWrapByteReadableStream;
    #task;
    #resolver;
    value;
    consumed;
    constructor(value) {
      this.#task = createTask("Consumable");
      this.value = value;
      this.#resolver = new PromiseResolver();
      this.consumed = this.#resolver.promise;
    }
    consume() {
      this.#resolver.resolve();
    }
    error(error) {
      this.#resolver.reject(error);
    }
    tryConsume(callback) {
      try {
        let result = this.#task.run(() => callback(this.value));
        if (isPromiseLike(result)) {
          result = result.then((value) => {
            this.#resolver.resolve();
            return value;
          }, (e) => {
            this.#resolver.reject(e);
            throw e;
          });
        } else {
          this.#resolver.resolve();
        }
        return result;
      } catch (e) {
        this.#resolver.reject(e);
        throw e;
      }
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/maybe-consumable/index.js
  var maybe_consumable_exports = {};
  __export(maybe_consumable_exports, {
    WrapWritableStream: () => MaybeConsumableWrapWritableStream,
    WritableStream: () => MaybeConsumableWritableStream,
    getValue: () => getValue,
    tryConsume: () => tryConsume
  });

  // node_modules/@yume-chan/stream-extra/esm/maybe-consumable/utils.js
  function getValue(value) {
    return value instanceof Consumable ? value.value : value;
  }
  function tryConsume(value, callback) {
    if (value instanceof Consumable) {
      return value.tryConsume(callback);
    } else {
      return callback(value);
    }
  }

  // node_modules/@yume-chan/stream-extra/esm/maybe-consumable/wrap-writable.js
  var MaybeConsumableWrapWritableStream = class extends WritableStream {
    constructor(stream) {
      const writer = stream.getWriter();
      super({
        write(chunk) {
          return tryConsume(chunk, (chunk2) => writer.write(chunk2));
        },
        abort(reason) {
          return writer.abort(reason);
        },
        close() {
          return writer.close();
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/maybe-consumable/writable.js
  var MaybeConsumableWritableStream = class extends WritableStream {
    constructor(sink, strategy) {
      let wrappedStrategy;
      if (strategy) {
        wrappedStrategy = {};
        if ("highWaterMark" in strategy) {
          wrappedStrategy.highWaterMark = strategy.highWaterMark;
        }
        if ("size" in strategy) {
          wrappedStrategy.size = (chunk) => {
            return strategy.size(chunk instanceof Consumable ? chunk.value : chunk);
          };
        }
      }
      super({
        start(controller) {
          return sink.start?.(controller);
        },
        write(chunk, controller) {
          return tryConsume(chunk, (chunk2) => sink.write?.(chunk2, controller));
        },
        abort(reason) {
          return sink.abort?.(reason);
        },
        close() {
          return sink.close?.();
        }
      }, wrappedStrategy);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/distribution.js
  var BufferCombiner = class {
    #capacity;
    #buffer;
    #offset;
    #available;
    constructor(size) {
      this.#capacity = size;
      this.#buffer = new Uint8Array(size);
      this.#offset = 0;
      this.#available = size;
    }
    /**
     * Pushes data to the combiner.
     * @param data The input data to be split or combined.
     * @returns
     * A generator that yields buffers of specified size.
     * It may yield the same buffer multiple times, consume the data before calling `next`.
     */
    *push(data) {
      let offset = 0;
      let available = data.length;
      if (this.#offset !== 0) {
        if (available >= this.#available) {
          this.#buffer.set(data.subarray(0, this.#available), this.#offset);
          offset += this.#available;
          available -= this.#available;
          yield this.#buffer;
          this.#offset = 0;
          this.#available = this.#capacity;
          if (available === 0) {
            return;
          }
        } else {
          this.#buffer.set(data, this.#offset);
          this.#offset += available;
          this.#available -= available;
          return;
        }
      }
      while (available >= this.#capacity) {
        const end = offset + this.#capacity;
        yield data.subarray(offset, end);
        offset = end;
        available -= this.#capacity;
      }
      if (available > 0) {
        this.#buffer.set(data.subarray(offset), this.#offset);
        this.#offset += available;
        this.#available -= available;
      }
    }
    flush() {
      if (this.#offset === 0) {
        return void 0;
      }
      const output = this.#buffer.subarray(0, this.#offset);
      this.#offset = 0;
      this.#available = this.#capacity;
      return output;
    }
  };
  var DistributionStream = class extends TransformStream {
    constructor(size, combine = false) {
      const combiner = combine ? new BufferCombiner(size) : void 0;
      super({
        async transform(chunk, controller) {
          await maybe_consumable_exports.tryConsume(chunk, async (chunk2) => {
            if (combiner) {
              for (const buffer2 of combiner.push(chunk2)) {
                await Consumable.ReadableStream.enqueue(controller, buffer2);
              }
            } else {
              let offset = 0;
              let available = chunk2.length;
              while (available > 0) {
                const end = offset + size;
                await Consumable.ReadableStream.enqueue(controller, chunk2.subarray(offset, end));
                offset = end;
                available -= size;
              }
            }
          });
        },
        flush(controller) {
          if (combiner) {
            const data = combiner.flush();
            if (data) {
              controller.enqueue(data);
            }
          }
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/wrap-readable.js
  function getWrappedReadableStream(wrapper, controller) {
    if ("start" in wrapper) {
      return wrapper.start(controller);
    } else if (typeof wrapper === "function") {
      return wrapper(controller);
    } else {
      return wrapper;
    }
  }
  var WrapReadableStream = class extends ReadableStream2 {
    readable;
    #reader;
    constructor(wrapper, strategy) {
      super({
        start: async (controller) => {
          const readable = await getWrappedReadableStream(wrapper, controller);
          this.readable = readable;
          this.#reader = this.readable.getReader();
        },
        pull: async (controller) => {
          const { done, value } = await this.#reader.read().catch((e) => {
            if ("error" in wrapper) {
              wrapper.error(e);
            }
            throw e;
          });
          if (done) {
            controller.close();
            if ("close" in wrapper) {
              await wrapper.close?.();
            }
          } else {
            controller.enqueue(value);
          }
        },
        cancel: async (reason) => {
          await this.#reader.cancel(reason);
          if ("cancel" in wrapper) {
            await wrapper.cancel?.(reason);
          }
        }
      }, strategy);
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/duplex.js
  var NOOP = () => {
  };
  var DuplexStreamFactory = class {
    #readableControllers = [];
    #writers = [];
    #writableClosed = false;
    get writableClosed() {
      return this.#writableClosed;
    }
    #closed = new PromiseResolver();
    get closed() {
      return this.#closed.promise;
    }
    #options;
    constructor(options) {
      this.#options = options ?? {};
    }
    wrapReadable(readable, strategy) {
      return new WrapReadableStream({
        start: (controller) => {
          this.#readableControllers.push(controller);
          return readable;
        },
        cancel: async () => {
          await this.close();
        },
        close: async () => {
          await this.dispose();
        }
      }, strategy);
    }
    createWritable(stream) {
      const writer = stream.getWriter();
      this.#writers.push(writer);
      return new WritableStream({
        write: async (chunk) => {
          await writer.write(chunk);
        },
        abort: async (reason) => {
          await writer.abort(reason);
          await this.close();
        },
        close: async () => {
          await writer.close().catch(NOOP);
          await this.close();
        }
      });
    }
    async close() {
      if (this.#writableClosed) {
        return;
      }
      this.#writableClosed = true;
      if (await this.#options.close?.() !== false) {
        await this.dispose();
      }
      for (const writer of this.#writers) {
        writer.close().catch(NOOP);
      }
    }
    async dispose() {
      this.#writableClosed = true;
      this.#closed.resolve();
      for (const controller of this.#readableControllers) {
        tryClose(controller);
      }
      await this.#options.dispose?.();
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/encoding.js
  var Global = globalThis;
  var TextDecoderStream = Global.TextDecoderStream;
  var TextEncoderStream = Global.TextEncoderStream;

  // node_modules/@yume-chan/stream-extra/esm/inspect.js
  var InspectStream = class extends TransformStream {
    constructor(callback) {
      super({
        transform(chunk, controller) {
          callback(chunk);
          controller.enqueue(chunk);
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/pipe-from.js
  function pipeFrom(writable, pair) {
    const writer = pair.writable.getWriter();
    const pipe = pair.readable.pipeTo(writable);
    return new WritableStream({
      async write(chunk) {
        await writer.write(chunk);
      },
      async close() {
        await writer.close();
        await pipe;
      }
    });
  }

  // node_modules/@yume-chan/stream-extra/esm/split-string.js
  var SplitStringStream = class extends TransformStream {
    constructor(separator) {
      let remaining = void 0;
      super({
        transform(chunk, controller) {
          if (remaining) {
            chunk = remaining + chunk;
            remaining = void 0;
          }
          let start = 0;
          while (start < chunk.length) {
            const index = chunk.indexOf(separator, start);
            if (index === -1) {
              remaining = chunk.substring(start);
              break;
            }
            controller.enqueue(chunk.substring(start, index));
            start = index + 1;
          }
        },
        flush(controller) {
          if (remaining) {
            controller.enqueue(remaining);
          }
        }
      });
    }
  };

  // node_modules/@yume-chan/stream-extra/esm/struct-deserialize.js
  var StructDeserializeStream = class extends BufferedTransformStream {
    constructor(struct2) {
      super((stream) => {
        return struct2.deserialize(stream);
      });
    }
  };

  // node_modules/@yume-chan/event/esm/disposable.js
  var AutoDisposable = class {
    #disposables = [];
    constructor() {
      this.dispose = this.dispose.bind(this);
    }
    addDisposable(disposable) {
      this.#disposables.push(disposable);
      return disposable;
    }
    dispose() {
      for (const disposable of this.#disposables) {
        disposable.dispose();
      }
      this.#disposables = [];
    }
  };

  // node_modules/@yume-chan/event/esm/event-emitter.js
  var EventEmitter = class {
    listeners = [];
    constructor() {
      this.event = this.event.bind(this);
    }
    addEventListener(info) {
      this.listeners.push(info);
      const remove = () => {
        const index = this.listeners.indexOf(info);
        if (index !== -1) {
          this.listeners.splice(index, 1);
        }
      };
      remove.dispose = remove;
      return remove;
    }
    event = (listener, thisArg, ...args) => {
      const info = {
        listener,
        thisArg,
        args
      };
      return this.addEventListener(info);
    };
    fire(e) {
      for (const info of this.listeners.slice()) {
        info.listener.call(info.thisArg, e, ...info.args);
      }
    }
    dispose() {
      this.listeners.length = 0;
    }
  };

  // node_modules/@yume-chan/event/esm/sticky-event-emitter.js
  var Undefined = Symbol("undefined");
  var StickyEventEmitter = class extends EventEmitter {
    #value = Undefined;
    addEventListener(info) {
      if (this.#value !== Undefined) {
        info.listener.call(info.thisArg, this.#value, ...info.args);
      }
      return super.addEventListener(info);
    }
    fire(e) {
      this.#value = e;
      super.fire(e);
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/base.js
  var AdbServiceBase = class extends AutoDisposable {
    #adb;
    get adb() {
      return this.#adb;
    }
    constructor(adb) {
      super();
      this.#adb = adb;
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/framebuffer.js
  var Version = struct({ version: u32 }, { littleEndian: true });
  var AdbFrameBufferV1 = struct({
    bpp: u32,
    size: u32,
    width: u32,
    height: u32,
    red_offset: u32,
    red_length: u32,
    blue_offset: u32,
    blue_length: u32,
    green_offset: u32,
    green_length: u32,
    alpha_offset: u32,
    alpha_length: u32,
    data: buffer("size")
  }, { littleEndian: true });
  var AdbFrameBufferV2 = struct({
    bpp: u32,
    colorSpace: u32,
    size: u32,
    width: u32,
    height: u32,
    red_offset: u32,
    red_length: u32,
    blue_offset: u32,
    blue_length: u32,
    green_offset: u32,
    green_length: u32,
    alpha_offset: u32,
    alpha_length: u32,
    data: buffer("size")
  }, { littleEndian: true });
  var AdbFrameBufferError = class extends Error {
    constructor(message, options) {
      super(message, options);
    }
  };
  var AdbFrameBufferUnsupportedVersionError = class extends AdbFrameBufferError {
    constructor(version) {
      super(`Unsupported FrameBuffer version ${version}`);
    }
  };
  var AdbFrameBufferForbiddenError = class extends AdbFrameBufferError {
    constructor() {
      super("FrameBuffer is disabled by current app");
    }
  };
  async function framebuffer(adb) {
    const socket = await adb.createSocket("framebuffer:");
    const stream = new BufferedReadableStream(socket.readable);
    let version;
    try {
      ({ version } = await Version.deserialize(stream));
    } catch (e) {
      if (e instanceof StructEmptyError) {
        throw new AdbFrameBufferForbiddenError();
      }
      throw e;
    }
    switch (version) {
      case 1:
        return await AdbFrameBufferV1.deserialize(stream);
      case 2:
        return await AdbFrameBufferV2.deserialize(stream);
      default:
        throw new AdbFrameBufferUnsupportedVersionError(version);
    }
  }

  // node_modules/@yume-chan/adb/esm/commands/power.js
  var AdbPower = class extends AdbServiceBase {
    reboot(mode = "") {
      return this.adb.createSocketAndWait(`reboot:${mode}`);
    }
    bootloader() {
      return this.reboot("bootloader");
    }
    fastboot() {
      return this.reboot("fastboot");
    }
    recovery() {
      return this.reboot("recovery");
    }
    sideload() {
      return this.reboot("sideload");
    }
    /**
     * Reboot to Qualcomm Emergency Download (EDL) Mode.
     *
     * Only works on some Qualcomm devices.
     */
    qualcommEdlMode() {
      return this.reboot("edl");
    }
    powerOff() {
      return this.adb.subprocess.noneProtocol.spawnWaitText(["reboot", "-p"]);
    }
    powerButton(longPress = false) {
      const args = ["input", "keyevent"];
      if (longPress) {
        args.push("--longpress");
      }
      args.push("POWER");
      return this.adb.subprocess.noneProtocol.spawnWaitText(args);
    }
    /**
     * Reboot to Samsung Odin download mode.
     *
     * Only works on Samsung devices.
     */
    samsungOdin() {
      return this.reboot("download");
    }
  };

  // node_modules/@yume-chan/adb/esm/utils/array-buffer.js
  function toLocalUint8Array(value) {
    if (value.buffer instanceof ArrayBuffer) {
      return value;
    }
    const copy2 = new Uint8Array(value.length);
    copy2.set(value);
    return copy2;
  }

  // node_modules/@yume-chan/adb/esm/utils/auto-reset-event.js
  var AutoResetEvent = class {
    #set;
    #queue = [];
    constructor(initialSet = false) {
      this.#set = initialSet;
    }
    wait() {
      if (!this.#set) {
        this.#set = true;
        if (this.#queue.length === 0) {
          return Promise.resolve();
        }
      }
      const resolver = new PromiseResolver();
      this.#queue.push(resolver);
      return resolver.promise;
    }
    notifyOne() {
      if (this.#queue.length !== 0) {
        this.#queue.pop().resolve();
      } else {
        this.#set = false;
      }
    }
    dispose() {
      for (const item of this.#queue) {
        item.reject(new Error("The AutoResetEvent has been disposed"));
      }
      this.#queue.length = 0;
    }
  };

  // node_modules/@yume-chan/adb/esm/utils/base64.js
  var [charToIndex, indexToChar, paddingChar] = /* @__PURE__ */ (() => {
    const charToIndex2 = [];
    const indexToChar2 = [];
    const paddingChar2 = "=".charCodeAt(0);
    function addRange(start, end) {
      const charCodeStart = start.charCodeAt(0);
      const charCodeEnd = end.charCodeAt(0);
      for (let charCode = charCodeStart; charCode <= charCodeEnd; charCode += 1) {
        charToIndex2[charCode] = indexToChar2.length;
        indexToChar2.push(charCode);
      }
    }
    addRange("A", "Z");
    addRange("a", "z");
    addRange("0", "9");
    addRange("+", "+");
    addRange("/", "/");
    return [charToIndex2, indexToChar2, paddingChar2];
  })();
  function calculateBase64EncodedLength(inputLength) {
    const remainder = inputLength % 3;
    const paddingLength = remainder !== 0 ? 3 - remainder : 0;
    return [(inputLength + paddingLength) / 3 * 4, paddingLength];
  }
  function encodeBase64(input, output) {
    const [outputLength, paddingLength] = calculateBase64EncodedLength(input.length);
    if (!output) {
      output = new Uint8Array(outputLength);
      encodeForward(input, output, paddingLength);
      return output;
    } else {
      if (output.length < outputLength) {
        throw new TypeError("output buffer is too small");
      }
      output = output.subarray(0, outputLength);
      if (input.buffer !== output.buffer) {
        encodeForward(input, output, paddingLength);
      } else if (output.byteOffset + output.length - (paddingLength + 1) <= input.byteOffset + input.length) {
        encodeForward(input, output, paddingLength);
      } else if (output.byteOffset >= input.byteOffset - 1) {
        encodeBackward(input, output, paddingLength);
      } else {
        throw new TypeError("input and output cannot overlap");
      }
      return outputLength;
    }
  }
  function encodeForward(input, output, paddingLength) {
    let inputIndex = 0;
    let outputIndex = 0;
    while (inputIndex < input.length - 2) {
      const x = input[inputIndex];
      inputIndex += 1;
      const y = input[inputIndex];
      inputIndex += 1;
      const z = input[inputIndex];
      inputIndex += 1;
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex += 1;
      output[outputIndex] = indexToChar[(x & 3) << 4 | y >> 4];
      outputIndex += 1;
      output[outputIndex] = indexToChar[(y & 15) << 2 | z >> 6];
      outputIndex += 1;
      output[outputIndex] = indexToChar[z & 63];
      outputIndex += 1;
    }
    if (paddingLength === 2) {
      const x = input[inputIndex];
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex += 1;
      output[outputIndex] = indexToChar[(x & 3) << 4];
      outputIndex += 1;
      output[outputIndex] = paddingChar;
      outputIndex += 1;
      output[outputIndex] = paddingChar;
    } else if (paddingLength === 1) {
      const x = input[inputIndex];
      inputIndex += 1;
      const y = input[inputIndex];
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex += 1;
      output[outputIndex] = indexToChar[(x & 3) << 4 | y >> 4];
      outputIndex += 1;
      output[outputIndex] = indexToChar[(y & 15) << 2];
      outputIndex += 1;
      output[outputIndex] = paddingChar;
    }
  }
  function encodeBackward(input, output, paddingLength) {
    let inputIndex = input.length - 1;
    let outputIndex = output.length - 1;
    if (paddingLength === 2) {
      const x = input[inputIndex];
      inputIndex -= 1;
      output[outputIndex] = paddingChar;
      outputIndex -= 1;
      output[outputIndex] = paddingChar;
      outputIndex -= 1;
      output[outputIndex] = indexToChar[(x & 3) << 4];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex -= 1;
    } else if (paddingLength === 1) {
      const y = input[inputIndex];
      inputIndex -= 1;
      const x = input[inputIndex];
      inputIndex -= 1;
      output[outputIndex] = paddingChar;
      outputIndex -= 1;
      output[outputIndex] = indexToChar[(y & 15) << 2];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[(x & 3) << 4 | y >> 4];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex -= 1;
    }
    while (inputIndex >= 0) {
      const z = input[inputIndex];
      inputIndex -= 1;
      const y = input[inputIndex];
      inputIndex -= 1;
      const x = input[inputIndex];
      inputIndex -= 1;
      output[outputIndex] = indexToChar[z & 63];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[(y & 15) << 2 | z >> 6];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[(x & 3) << 4 | y >> 4];
      outputIndex -= 1;
      output[outputIndex] = indexToChar[x >> 2];
      outputIndex -= 1;
    }
  }

  // node_modules/@yume-chan/adb/esm/utils/hex.js
  function hexCharToNumber(char) {
    if (char < 48) {
      throw new TypeError(`Invalid hex char ${char}`);
    }
    if (char < 58) {
      return char - 48;
    }
    if (char < 65) {
      throw new TypeError(`Invalid hex char ${char}`);
    }
    if (char < 71) {
      return char - 55;
    }
    if (char < 97) {
      throw new TypeError(`Invalid hex char ${char}`);
    }
    if (char < 103) {
      return char - 87;
    }
    throw new TypeError(`Invalid hex char ${char}`);
  }
  function hexToNumber(data) {
    let result = 0;
    for (let i = 0; i < data.length; i += 1) {
      result = result << 4 | hexCharToNumber(data[i]);
    }
    return result;
  }

  // node_modules/@yume-chan/adb/esm/utils/no-op.js
  var NOOP2 = /* @__NO_SIDE_EFFECTS__ */ () => {
  };
  function unreachable(...args) {
    throw new Error("Unreachable. Arguments:\n" + args.join("\n"));
  }

  // node_modules/@yume-chan/adb/esm/utils/sequence-equal.js
  function sequenceEqual(a, b) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) {
        return false;
      }
    }
    return true;
  }

  // node_modules/@yume-chan/adb/esm/commands/reverse.js
  var AdbReverseStringResponse = struct({
    length: string(4),
    content: string({
      field: "length",
      convert(value) {
        return Number.parseInt(value, 16);
      },
      back(value) {
        return value.toString(16).padStart(4, "0");
      }
    })
  }, { littleEndian: true });
  var AdbReverseError = class extends Error {
    constructor(message) {
      super(message);
    }
  };
  var AdbReverseNotSupportedError = class extends AdbReverseError {
    constructor() {
      super("ADB reverse tunnel is not supported on this device when connected wirelessly.");
    }
  };
  var AdbReverseErrorResponse = extend(AdbReverseStringResponse, {}, {
    postDeserialize(value) {
      if (value.content === "more than one device/emulator") {
        throw new AdbReverseNotSupportedError();
      } else {
        throw new AdbReverseError(value.content);
      }
    }
  });
  function decimalToNumber(buffer2) {
    let value = 0;
    for (const byte of buffer2) {
      if (byte < 48 || byte > 57) {
        return value;
      }
      value = value * 10 + byte - 48;
    }
    return value;
  }
  var OKAY = encodeUtf8("OKAY");
  var AdbReverseService = class extends AdbServiceBase {
    #deviceAddressToLocalAddress = /* @__PURE__ */ new Map();
    async createBufferedStream(service) {
      const socket = await this.adb.createSocket(service);
      return new BufferedReadableStream(socket.readable);
    }
    async sendRequest(service) {
      const stream = await this.createBufferedStream(service);
      const response = await stream.readExactly(4);
      if (!sequenceEqual(response, OKAY)) {
        await AdbReverseErrorResponse.deserialize(stream);
      }
      return stream;
    }
    /**
     * Get a list of all reverse port forwarding on the device.
     */
    async list() {
      const stream = await this.createBufferedStream("reverse:list-forward");
      const response = await AdbReverseStringResponse.deserialize(stream);
      return response.content.split("\n").filter((line) => !!line).map((line) => {
        const [deviceSerial, localName, remoteName] = line.split(" ");
        return { deviceSerial, localName, remoteName };
      });
    }
    /**
     * Add a reverse port forwarding for a program that already listens on a port.
     */
    async addExternal(deviceAddress, localAddress) {
      const stream = await this.sendRequest(`reverse:forward:${deviceAddress};${localAddress}`);
      if (deviceAddress.startsWith("tcp:")) {
        const position = stream.position;
        try {
          const length = hexToNumber(await stream.readExactly(4));
          const port = decimalToNumber(await stream.readExactly(length));
          deviceAddress = `tcp:${port}`;
        } catch (e) {
          if (e instanceof ExactReadableEndedError && stream.position === position) {
          } else {
            throw e;
          }
        }
      }
      return deviceAddress;
    }
    /**
     * Add a reverse port forwarding.
     */
    async add(deviceAddress, handler, localAddress) {
      localAddress = await this.adb.transport.addReverseTunnel(handler, localAddress);
      try {
        deviceAddress = await this.addExternal(deviceAddress, localAddress);
        this.#deviceAddressToLocalAddress.set(deviceAddress, localAddress);
        return deviceAddress;
      } catch (e) {
        await this.adb.transport.removeReverseTunnel(localAddress);
        throw e;
      }
    }
    /**
     * Remove a reverse port forwarding.
     */
    async remove(deviceAddress) {
      const localAddress = this.#deviceAddressToLocalAddress.get(deviceAddress);
      if (localAddress) {
        await this.adb.transport.removeReverseTunnel(localAddress);
      }
      await this.sendRequest(`reverse:killforward:${deviceAddress}`);
    }
    /**
     * Remove all reverse port forwarding, including the ones added by other programs.
     */
    async removeAll() {
      await this.adb.transport.clearReverseTunnels();
      this.#deviceAddressToLocalAddress.clear();
      await this.sendRequest(`reverse:killforward-all`);
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/none/process.js
  var AdbNoneProtocolProcessImpl = class {
    #socket;
    get stdin() {
      return this.#socket.writable;
    }
    get output() {
      return this.#socket.readable;
    }
    #exited;
    get exited() {
      return this.#exited;
    }
    constructor(socket, signal) {
      this.#socket = socket;
      if (signal) {
        const exited = new PromiseResolver();
        this.#socket.closed.then(() => exited.resolve(void 0), (e) => exited.reject(e));
        signal.addEventListener("abort", () => {
          exited.reject(signal.reason);
          this.#socket.close();
        });
        this.#exited = exited.promise;
      } else {
        this.#exited = this.#socket.closed;
      }
    }
    kill() {
      return this.#socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/none/pty.js
  var AdbNoneProtocolPtyProcess = class {
    #socket;
    #writer;
    #input;
    get input() {
      return this.#input;
    }
    get output() {
      return this.#socket.readable;
    }
    get exited() {
      return this.#socket.closed;
    }
    constructor(socket) {
      this.#socket = socket;
      this.#writer = this.#socket.writable.getWriter();
      this.#input = new maybe_consumable_exports.WritableStream({
        write: (chunk) => this.#writer.write(chunk)
      });
    }
    sigint() {
      return this.#writer.write(new Uint8Array([3]));
    }
    kill() {
      return this.#socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/utils.js
  function escapeArg(s) {
    let result = "";
    result += `'`;
    let base = 0;
    while (true) {
      const found = s.indexOf(`'`, base);
      if (found === -1) {
        result += s.substring(base);
        break;
      }
      result += s.substring(base, found);
      result += String.raw`'\''`;
      base = found + 1;
    }
    result += `'`;
    return result;
  }
  function splitCommand(command) {
    const result = [];
    let quote;
    let isEscaped = false;
    let start = 0;
    for (let i = 0, len = command.length; i < len; i += 1) {
      if (isEscaped) {
        isEscaped = false;
        continue;
      }
      const char = command.charAt(i);
      switch (char) {
        case " ":
          if (!quote && i !== start) {
            result.push(command.substring(start, i));
            start = i + 1;
          }
          break;
        case "'":
        case '"':
          if (!quote) {
            quote = char;
          } else if (char === quote) {
            quote = void 0;
          }
          break;
        case "\\":
          isEscaped = true;
          break;
      }
    }
    if (start < command.length) {
      result.push(command.substring(start));
    }
    return result;
  }

  // node_modules/@yume-chan/adb/esm/commands/subprocess/none/spawner.js
  var AdbNoneProtocolSpawner = class {
    #spawn;
    constructor(spawn) {
      this.#spawn = spawn;
    }
    spawn(command, signal) {
      signal?.throwIfAborted();
      if (typeof command === "string") {
        command = splitCommand(command);
      }
      return this.#spawn(command, signal);
    }
    async spawnWait(command) {
      const process2 = await this.spawn(command);
      return await process2.output.pipeThrough(new ConcatBufferStream());
    }
    async spawnWaitText(command) {
      const process2 = await this.spawn(command);
      return await process2.output.pipeThrough(new TextDecoderStream()).pipeThrough(new ConcatStringStream());
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/none/service.js
  var AdbNoneProtocolSubprocessService = class extends AdbNoneProtocolSpawner {
    #adb;
    get adb() {
      return this.#adb;
    }
    constructor(adb) {
      super(async (command, signal) => {
        const socket = await this.#adb.createSocket(`exec:${command.join(" ")}`);
        if (signal?.aborted) {
          await socket.close();
          throw signal.reason;
        }
        return new AdbNoneProtocolProcessImpl(socket, signal);
      });
      this.#adb = adb;
    }
    async pty(command) {
      if (command === void 0) {
        command = "";
      } else if (Array.isArray(command)) {
        command = command.join(" ");
      }
      return new AdbNoneProtocolPtyProcess(
        // https://github.com/microsoft/typescript/issues/17002
        await this.#adb.createSocket(`shell:${command}`)
      );
    }
  };

  // node_modules/@yume-chan/adb/esm/features.js
  var AdbFeature = {
    ShellV2: "shell_v2",
    Cmd: "cmd",
    StatV2: "stat_v2",
    ListV2: "ls_v2",
    FixedPushMkdir: "fixed_push_mkdir",
    Abb: "abb",
    AbbExec: "abb_exec",
    SendReceiveV2: "sendrecv_v2",
    DelayedAck: "delayed_ack"
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/shell/shared.js
  var AdbShellProtocolId = {
    Stdin: 0,
    Stdout: 1,
    Stderr: 2,
    Exit: 3,
    CloseStdin: 4,
    WindowSizeChange: 5
  };
  var AdbShellProtocolPacket = struct({
    id: u8(),
    data: buffer(u32)
  }, { littleEndian: true });

  // node_modules/@yume-chan/adb/esm/commands/subprocess/shell/process.js
  var AdbShellProtocolProcessImpl = class {
    #socket;
    #writer;
    #stdin;
    get stdin() {
      return this.#stdin;
    }
    #stdout;
    get stdout() {
      return this.#stdout;
    }
    #stderr;
    get stderr() {
      return this.#stderr;
    }
    #exited;
    get exited() {
      return this.#exited;
    }
    constructor(socket, signal) {
      this.#socket = socket;
      let stdoutController;
      let stderrController;
      this.#stdout = new PushReadableStream((controller) => {
        stdoutController = controller;
      });
      this.#stderr = new PushReadableStream((controller) => {
        stderrController = controller;
      });
      const exited = new PromiseResolver();
      this.#exited = exited.promise;
      socket.readable.pipeThrough(new StructDeserializeStream(AdbShellProtocolPacket)).pipeTo(new WritableStream({
        write: async (chunk) => {
          switch (chunk.id) {
            case AdbShellProtocolId.Exit:
              exited.resolve(chunk.data[0]);
              break;
            case AdbShellProtocolId.Stdout:
              await stdoutController.enqueue(chunk.data);
              break;
            case AdbShellProtocolId.Stderr:
              await stderrController.enqueue(chunk.data);
              break;
            default:
              break;
          }
        }
      })).then(() => {
        stdoutController.close();
        stderrController.close();
        exited.reject(new Error("Socket ended without exit message"));
      }, (e) => {
        stdoutController.error(e);
        stderrController.error(e);
        exited.reject(e);
      });
      if (signal) {
        signal.addEventListener("abort", () => {
          exited.reject(signal.reason);
          this.#socket.close();
        });
      }
      this.#writer = this.#socket.writable.getWriter();
      this.#stdin = new maybe_consumable_exports.WritableStream({
        write: async (chunk) => {
          await this.#writer.write(AdbShellProtocolPacket.serialize({
            id: AdbShellProtocolId.Stdin,
            data: chunk
          }));
        },
        close: () => (
          // Only shell protocol + raw mode supports closing stdin
          this.#writer.write(AdbShellProtocolPacket.serialize({
            id: AdbShellProtocolId.CloseStdin,
            data: EmptyUint8Array
          }))
        )
      });
    }
    kill() {
      return this.#socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/shell/pty.js
  var AdbShellProtocolPtyProcess = class {
    #socket;
    #writer;
    #input;
    get input() {
      return this.#input;
    }
    #stdout;
    get output() {
      return this.#stdout;
    }
    #exited = new PromiseResolver();
    get exited() {
      return this.#exited.promise;
    }
    constructor(socket) {
      this.#socket = socket;
      let stdoutController;
      this.#stdout = new PushReadableStream((controller) => {
        stdoutController = controller;
      });
      socket.readable.pipeThrough(new StructDeserializeStream(AdbShellProtocolPacket)).pipeTo(new WritableStream({
        write: async (chunk) => {
          switch (chunk.id) {
            case AdbShellProtocolId.Exit:
              this.#exited.resolve(chunk.data[0]);
              break;
            case AdbShellProtocolId.Stdout:
              await stdoutController.enqueue(chunk.data);
              break;
          }
        }
      })).then(() => {
        stdoutController.close();
        this.#exited.reject(new Error("Socket ended without exit message"));
      }, (e) => {
        stdoutController.error(e);
        this.#exited.reject(e);
      });
      this.#writer = this.#socket.writable.getWriter();
      this.#input = new maybe_consumable_exports.WritableStream({
        write: (chunk) => this.#writeStdin(chunk)
      });
    }
    #writeStdin(chunk) {
      return this.#writer.write(AdbShellProtocolPacket.serialize({
        id: AdbShellProtocolId.Stdin,
        data: chunk
      }));
    }
    async resize(rows, cols) {
      await this.#writer.write(AdbShellProtocolPacket.serialize({
        id: AdbShellProtocolId.WindowSizeChange,
        // The "correct" format is `${rows}x${cols},${x_pixels}x${y_pixels}`
        // However, according to https://linux.die.net/man/4/tty_ioctl
        // `x_pixels` and `y_pixels` are unused, so always sending `0` should be fine.
        data: encodeUtf8(`${rows}x${cols},0x0\0`)
      }));
    }
    sigint() {
      return this.#writeStdin(new Uint8Array([3]));
    }
    kill() {
      return this.#socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/shell/spawner.js
  var AdbShellProtocolSpawner = class {
    #spawn;
    constructor(spawn) {
      this.#spawn = spawn;
    }
    spawn(command, signal) {
      signal?.throwIfAborted();
      if (typeof command === "string") {
        command = splitCommand(command);
      }
      return this.#spawn(command, signal);
    }
    async spawnWait(command) {
      const process2 = await this.spawn(command);
      const [stdout, stderr, exitCode] = await Promise.all([
        process2.stdout.pipeThrough(new ConcatBufferStream()),
        process2.stderr.pipeThrough(new ConcatBufferStream()),
        process2.exited
      ]);
      return { stdout, stderr, exitCode };
    }
    async spawnWaitText(command) {
      const process2 = await this.spawn(command);
      const [stdout, stderr, exitCode] = await Promise.all([
        process2.stdout.pipeThrough(new TextDecoderStream()).pipeThrough(new ConcatStringStream()),
        process2.stderr.pipeThrough(new TextDecoderStream()).pipeThrough(new ConcatStringStream()),
        process2.exited
      ]);
      return { stdout, stderr, exitCode };
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/shell/service.js
  var AdbShellProtocolSubprocessService = class extends AdbShellProtocolSpawner {
    #adb;
    get adb() {
      return this.#adb;
    }
    get isSupported() {
      return this.#adb.canUseFeature(AdbFeature.ShellV2);
    }
    constructor(adb) {
      super(async (command, signal) => {
        const socket = await this.#adb.createSocket(`shell,v2,raw:${command.join(" ")}`);
        if (signal?.aborted) {
          await socket.close();
          throw signal.reason;
        }
        return new AdbShellProtocolProcessImpl(socket, signal);
      });
      this.#adb = adb;
    }
    async pty(options) {
      let service = "shell,v2,pty";
      if (options?.terminalType) {
        service += `,TERM=` + options.terminalType;
      }
      service += ":";
      if (options) {
        if (typeof options.command === "string") {
          service += options.command;
        } else if (Array.isArray(options.command)) {
          service += options.command.join(" ");
        }
      }
      return new AdbShellProtocolPtyProcess(await this.#adb.createSocket(service));
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/subprocess/service.js
  var AdbSubprocessService = class {
    #adb;
    get adb() {
      return this.#adb;
    }
    #noneProtocol;
    get noneProtocol() {
      return this.#noneProtocol;
    }
    #shellProtocol;
    get shellProtocol() {
      return this.#shellProtocol;
    }
    constructor(adb) {
      this.#adb = adb;
      this.#noneProtocol = new AdbNoneProtocolSubprocessService(adb);
      if (adb.canUseFeature(AdbFeature.ShellV2)) {
        this.#shellProtocol = new AdbShellProtocolSubprocessService(adb);
      }
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/sync/response.js
  function encodeAsciiUnchecked(value) {
    const result = new Uint8Array(value.length);
    for (let i = 0; i < value.length; i += 1) {
      result[i] = value.charCodeAt(i);
    }
    return result;
  }
  // @__NO_SIDE_EFFECTS__
  function adbSyncEncodeId(value) {
    const buffer2 = encodeAsciiUnchecked(value);
    return getUint32LittleEndian(buffer2, 0);
  }
  var AdbSyncResponseId = {
    Entry: /* @__PURE__ */ adbSyncEncodeId("DENT"),
    Entry2: /* @__PURE__ */ adbSyncEncodeId("DNT2"),
    Lstat: /* @__PURE__ */ adbSyncEncodeId("STAT"),
    Stat: /* @__PURE__ */ adbSyncEncodeId("STA2"),
    Lstat2: /* @__PURE__ */ adbSyncEncodeId("LST2"),
    Done: /* @__PURE__ */ adbSyncEncodeId("DONE"),
    Data: /* @__PURE__ */ adbSyncEncodeId("DATA"),
    Ok: /* @__PURE__ */ adbSyncEncodeId("OKAY"),
    Fail: /* @__PURE__ */ adbSyncEncodeId("FAIL")
  };
  var AdbSyncError = class extends Error {
  };
  var AdbSyncFailResponse = struct({ message: string(u32) }, {
    littleEndian: true,
    postDeserialize(value) {
      throw new AdbSyncError(value.message);
    }
  });
  async function adbSyncReadResponse(stream, id, type) {
    if (typeof id === "string") {
      id = /* @__PURE__ */ adbSyncEncodeId(id);
    }
    const buffer2 = await stream.readExactly(4);
    switch (getUint32LittleEndian(buffer2, 0)) {
      case AdbSyncResponseId.Fail:
        await AdbSyncFailResponse.deserialize(stream);
        throw new Error("Unreachable");
      case id:
        return await type.deserialize(stream);
      default:
        throw new Error(`Expected '${id}', but got '${decodeUtf8(buffer2)}'`);
    }
  }
  async function* adbSyncReadResponses(stream, id, type) {
    if (typeof id === "string") {
      id = /* @__PURE__ */ adbSyncEncodeId(id);
    }
    while (true) {
      const buffer2 = await stream.readExactly(4);
      switch (getUint32LittleEndian(buffer2, 0)) {
        case AdbSyncResponseId.Fail:
          await AdbSyncFailResponse.deserialize(stream);
          unreachable();
        case AdbSyncResponseId.Done:
          await stream.readExactly(type.size);
          return;
        case id:
          yield await type.deserialize(stream);
          break;
        default:
          throw new Error(`Expected '${id}' or '${AdbSyncResponseId.Done}', but got '${decodeUtf8(buffer2)}'`);
      }
    }
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/request.js
  var AdbSyncRequestId = {
    List: adbSyncEncodeId("LIST"),
    ListV2: adbSyncEncodeId("LIS2"),
    Send: adbSyncEncodeId("SEND"),
    SendV2: adbSyncEncodeId("SND2"),
    Lstat: adbSyncEncodeId("STAT"),
    Stat: adbSyncEncodeId("STA2"),
    LstatV2: adbSyncEncodeId("LST2"),
    Data: adbSyncEncodeId("DATA"),
    Done: adbSyncEncodeId("DONE"),
    Receive: adbSyncEncodeId("RECV")
  };
  var AdbSyncNumberRequest = struct({ id: u32, arg: u32 }, { littleEndian: true });
  async function adbSyncWriteRequest(writable, id, value) {
    if (typeof id === "string") {
      id = adbSyncEncodeId(id);
    }
    if (typeof value === "number") {
      await writable.write(AdbSyncNumberRequest.serialize({ id, arg: value }));
      return;
    }
    if (typeof value === "string") {
      value = encodeUtf8(value);
    }
    await writable.write(AdbSyncNumberRequest.serialize({ id, arg: value.length }));
    await writable.write(value);
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/stat.js
  var LinuxFileType = {
    Directory: 4,
    File: 8,
    Link: 10
  };
  var AdbSyncLstatResponse = struct({ mode: u32, size: u32, mtime: u32 }, {
    littleEndian: true,
    extra: {
      get type() {
        return this.mode >> 12;
      },
      get permission() {
        return this.mode & 4095;
      }
    },
    postDeserialize(value) {
      if (value.mode === 0 && value.size === 0 && value.mtime === 0) {
        throw new Error("lstat error");
      }
      return value;
    }
  });
  var AdbSyncStatErrorCode = {
    SUCCESS: 0,
    EACCES: 13,
    EEXIST: 17,
    EFAULT: 14,
    EFBIG: 27,
    EINTR: 4,
    EINVAL: 22,
    EIO: 5,
    EISDIR: 21,
    ELOOP: 40,
    EMFILE: 24,
    ENAMETOOLONG: 36,
    ENFILE: 23,
    ENOENT: 2,
    ENOMEM: 12,
    ENOSPC: 28,
    ENOTDIR: 20,
    EOVERFLOW: 75,
    EPERM: 1,
    EROFS: 30,
    ETXTBSY: 26
  };
  var AdbSyncStatErrorName = /* @__PURE__ */ (() => Object.fromEntries(Object.entries(AdbSyncStatErrorCode).map(([key, value]) => [
    value,
    key
  ])))();
  var AdbSyncStatResponse = struct({
    error: u32(),
    dev: u64,
    ino: u64,
    mode: u32,
    nlink: u32,
    uid: u32,
    gid: u32,
    size: u64,
    atime: u64,
    mtime: u64,
    ctime: u64
  }, {
    littleEndian: true,
    extra: {
      get type() {
        return this.mode >> 12;
      },
      get permission() {
        return this.mode & 4095;
      }
    },
    postDeserialize(value) {
      if (value.error) {
        throw new Error(AdbSyncStatErrorName[value.error]);
      }
      return value;
    }
  });
  async function adbSyncLstat(socket, path, v2) {
    const locked = await socket.lock();
    try {
      if (v2) {
        await adbSyncWriteRequest(locked, AdbSyncRequestId.LstatV2, path);
        return await adbSyncReadResponse(locked, AdbSyncResponseId.Lstat2, AdbSyncStatResponse);
      } else {
        await adbSyncWriteRequest(locked, AdbSyncRequestId.Lstat, path);
        const response = await adbSyncReadResponse(locked, AdbSyncResponseId.Lstat, AdbSyncLstatResponse);
        return {
          mode: response.mode,
          // Convert to `BigInt` to make it compatible with `AdbSyncStatResponse`
          size: BigInt(response.size),
          mtime: BigInt(response.mtime),
          get type() {
            return response.type;
          },
          get permission() {
            return response.permission;
          }
        };
      }
    } finally {
      locked.release();
    }
  }
  async function adbSyncStat(socket, path) {
    const locked = await socket.lock();
    try {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.Stat, path);
      return await adbSyncReadResponse(locked, AdbSyncResponseId.Stat, AdbSyncStatResponse);
    } finally {
      locked.release();
    }
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/list.js
  var AdbSyncEntryResponse = extend(AdbSyncLstatResponse, {
    name: string(u32)
  });
  var AdbSyncEntry2Response = extend(AdbSyncStatResponse, {
    name: string(u32)
  });
  async function* adbSyncOpenDirV2(socket, path) {
    const locked = await socket.lock();
    try {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.ListV2, path);
      for await (const item of adbSyncReadResponses(locked, AdbSyncResponseId.Entry2, AdbSyncEntry2Response)) {
        if (item.error !== AdbSyncStatErrorCode.SUCCESS) {
          continue;
        }
        yield item;
      }
    } finally {
      locked.release();
    }
  }
  async function* adbSyncOpenDirV1(socket, path) {
    const locked = await socket.lock();
    try {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.List, path);
      for await (const item of adbSyncReadResponses(locked, AdbSyncResponseId.Entry, AdbSyncEntryResponse)) {
        yield item;
      }
    } finally {
      locked.release();
    }
  }
  async function* adbSyncOpenDir(socket, path, v2) {
    if (v2) {
      yield* adbSyncOpenDirV2(socket, path);
    } else {
      for await (const item of adbSyncOpenDirV1(socket, path)) {
        yield {
          mode: item.mode,
          size: BigInt(item.size),
          mtime: BigInt(item.mtime),
          get type() {
            return item.type;
          },
          get permission() {
            return item.permission;
          },
          name: item.name
        };
      }
    }
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/pull.js
  var AdbSyncDataResponse = struct({ data: buffer(u32) }, { littleEndian: true });
  async function* adbSyncPullGenerator(socket, path) {
    const locked = await socket.lock();
    let done = false;
    try {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.Receive, path);
      for await (const packet of adbSyncReadResponses(locked, AdbSyncResponseId.Data, AdbSyncDataResponse)) {
        yield packet.data;
      }
      done = true;
    } catch (e) {
      done = true;
      throw e;
    } finally {
      if (!done) {
        for await (const packet of adbSyncReadResponses(locked, AdbSyncResponseId.Data, AdbSyncDataResponse)) {
          void packet;
        }
      }
      locked.release();
    }
  }
  function adbSyncPull(socket, path) {
    return ReadableStream2.from(adbSyncPullGenerator(socket, path));
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/push.js
  var ADB_SYNC_MAX_PACKET_SIZE = 64 * 1024;
  var AdbSyncOkResponse = struct({ unused: u32 }, { littleEndian: true });
  async function pipeFileData(locked, file, packetSize, mtime) {
    const abortController = new AbortController();
    file.pipeThrough(new DistributionStream(packetSize, true)).pipeTo(new maybe_consumable_exports.WritableStream({
      write(chunk) {
        return adbSyncWriteRequest(locked, AdbSyncRequestId.Data, chunk);
      }
    }), { signal: abortController.signal }).then(async () => {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.Done, mtime);
      await locked.flush();
    }, NOOP2);
    await adbSyncReadResponse(locked, AdbSyncResponseId.Ok, AdbSyncOkResponse).catch((e) => {
      abortController.abort();
      throw e;
    });
  }
  async function adbSyncPushV1({ socket, filename, file, type = LinuxFileType.File, permission = 438, mtime = Date.now() / 1e3 | 0, packetSize = ADB_SYNC_MAX_PACKET_SIZE }) {
    const locked = await socket.lock();
    try {
      const mode = type << 12 | permission;
      const pathAndMode = `${filename},${mode.toString()}`;
      await adbSyncWriteRequest(locked, AdbSyncRequestId.Send, pathAndMode);
      await pipeFileData(locked, file, packetSize, mtime);
    } finally {
      locked.release();
    }
  }
  var AdbSyncSendV2Flags = {
    None: 0,
    Brotli: 1,
    /**
     * 2
     */
    Lz4: 1 << 1,
    /**
     * 4
     */
    Zstd: 1 << 2,
    DryRun: 2147483648
  };
  var AdbSyncSendV2Request = struct({ id: u32, mode: u32, flags: u32() }, { littleEndian: true });
  async function adbSyncPushV2({ socket, filename, file, type = LinuxFileType.File, permission = 438, mtime = Date.now() / 1e3 | 0, packetSize = ADB_SYNC_MAX_PACKET_SIZE, dryRun = false }) {
    const locked = await socket.lock();
    try {
      await adbSyncWriteRequest(locked, AdbSyncRequestId.SendV2, filename);
      const mode = type << 12 | permission;
      let flags = AdbSyncSendV2Flags.None;
      if (dryRun) {
        flags |= AdbSyncSendV2Flags.DryRun;
      }
      await locked.write(AdbSyncSendV2Request.serialize({
        id: AdbSyncRequestId.SendV2,
        mode,
        flags
      }));
      await pipeFileData(locked, file, packetSize, mtime);
    } finally {
      locked.release();
    }
  }
  function adbSyncPush(options) {
    if (options.v2) {
      return adbSyncPushV2(options);
    }
    if (options.dryRun) {
      throw new Error("dryRun is not supported in v1");
    }
    return adbSyncPushV1(options);
  }

  // node_modules/@yume-chan/adb/esm/commands/sync/socket.js
  var AdbSyncSocketLocked = class {
    #writer;
    #readable;
    #socketLock;
    #writeLock = new AutoResetEvent();
    #combiner;
    get position() {
      return this.#readable.position;
    }
    constructor(writer, readable, bufferSize, lock) {
      this.#writer = writer;
      this.#readable = readable;
      this.#socketLock = lock;
      this.#combiner = new BufferCombiner(bufferSize);
    }
    #write(buffer2) {
      return Consumable.WritableStream.write(this.#writer, buffer2);
    }
    async flush() {
      try {
        await this.#writeLock.wait();
        const buffer2 = this.#combiner.flush();
        if (buffer2) {
          await this.#write(buffer2);
        }
      } finally {
        this.#writeLock.notifyOne();
      }
    }
    async write(data) {
      try {
        await this.#writeLock.wait();
        for (const buffer2 of this.#combiner.push(data)) {
          await this.#write(buffer2);
        }
      } finally {
        this.#writeLock.notifyOne();
      }
    }
    async readExactly(length) {
      await this.flush();
      return await this.#readable.readExactly(length);
    }
    release() {
      this.#combiner.flush();
      this.#socketLock.notifyOne();
    }
    async close() {
      await this.#readable.cancel();
    }
  };
  var AdbSyncSocket = class {
    #lock = new AutoResetEvent();
    #socket;
    #locked;
    constructor(socket, bufferSize) {
      this.#socket = socket;
      this.#locked = new AdbSyncSocketLocked(socket.writable.getWriter(), new BufferedReadableStream(socket.readable), bufferSize, this.#lock);
    }
    async lock() {
      await this.#lock.wait();
      return this.#locked;
    }
    async close() {
      await this.#locked.close();
      await this.#socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/sync/sync.js
  function dirname(path) {
    const end = path.lastIndexOf("/");
    if (end === -1) {
      throw new Error(`Invalid path`);
    }
    if (end === 0) {
      return "/";
    }
    return path.substring(0, end);
  }
  var AdbSync = class {
    _adb;
    _socket;
    #supportsStat;
    #supportsListV2;
    #fixedPushMkdir;
    #supportsSendReceiveV2;
    #needPushMkdirWorkaround;
    get supportsStat() {
      return this.#supportsStat;
    }
    get supportsListV2() {
      return this.#supportsListV2;
    }
    get fixedPushMkdir() {
      return this.#fixedPushMkdir;
    }
    get supportsSendReceiveV2() {
      return this.#supportsSendReceiveV2;
    }
    get needPushMkdirWorkaround() {
      return this.#needPushMkdirWorkaround;
    }
    constructor(adb, socket) {
      this._adb = adb;
      this._socket = new AdbSyncSocket(socket, adb.maxPayloadSize);
      this.#supportsStat = adb.canUseFeature(AdbFeature.StatV2);
      this.#supportsListV2 = adb.canUseFeature(AdbFeature.ListV2);
      this.#fixedPushMkdir = adb.canUseFeature(AdbFeature.FixedPushMkdir);
      this.#supportsSendReceiveV2 = adb.canUseFeature(AdbFeature.SendReceiveV2);
      this.#needPushMkdirWorkaround = this._adb.canUseFeature(AdbFeature.ShellV2) && !this.fixedPushMkdir;
    }
    /**
     * Gets information of a file or folder.
     *
     * If `path` points to a symbolic link, the returned information is about the link itself (with `type` being `LinuxFileType.Link`).
     */
    async lstat(path) {
      return await adbSyncLstat(this._socket, path, this.#supportsStat);
    }
    /**
     * Gets the information of a file or folder.
     *
     * If `path` points to a symbolic link, it will be resolved and the returned information is about the target (with `type` being `LinuxFileType.File` or `LinuxFileType.Directory`).
     */
    async stat(path) {
      if (!this.#supportsStat) {
        throw new Error("Not supported");
      }
      return await adbSyncStat(this._socket, path);
    }
    /**
     * Checks if `path` is a directory, or a symbolic link to a directory.
     *
     * This uses `lstat` internally, thus works on all Android versions.
     */
    async isDirectory(path) {
      try {
        await this.lstat(path + "/");
        return true;
      } catch {
        return false;
      }
    }
    opendir(path) {
      return adbSyncOpenDir(this._socket, path, this.supportsListV2);
    }
    async readdir(path) {
      const results = [];
      for await (const entry of this.opendir(path)) {
        results.push(entry);
      }
      return results;
    }
    /**
     * Reads the content of a file on device.
     *
     * @param filename The full path of the file on device to read.
     * @returns A `ReadableStream` that contains the file content.
     */
    read(filename) {
      return adbSyncPull(this._socket, filename);
    }
    /**
     * Writes a file on device. If the file name already exists, it will be overwritten.
     *
     * @param options The content and options of the file to write.
     */
    async write(options) {
      if (this.needPushMkdirWorkaround) {
        await this._adb.subprocess.noneProtocol.spawnWait([
          "mkdir",
          "-p",
          escapeArg(dirname(options.filename))
        ]);
      }
      await adbSyncPush({
        v2: this.supportsSendReceiveV2,
        socket: this._socket,
        ...options
      });
    }
    lockSocket() {
      return this._socket.lock();
    }
    dispose() {
      return this._socket.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/commands/tcpip.js
  function parsePort(value) {
    if (!value || value === "0") {
      return void 0;
    }
    return Number.parseInt(value, 10);
  }
  var AdbTcpIpService = class extends AdbServiceBase {
    async getListenAddresses() {
      const serviceListenAddresses = await this.adb.getProp("service.adb.listen_addrs");
      const servicePort = await this.adb.getProp("service.adb.tcp.port");
      const persistPort = await this.adb.getProp("persist.adb.tcp.port");
      return {
        serviceListenAddresses: serviceListenAddresses != "" ? serviceListenAddresses.split(",") : [],
        servicePort: parsePort(servicePort),
        persistPort: parsePort(persistPort)
      };
    }
    async setPort(port) {
      if (port <= 0) {
        throw new TypeError(`Invalid port ${port}`);
      }
      const output = await this.adb.createSocketAndWait(`tcpip:${port}`);
      if (output !== `restarting in TCP mode port: ${port}
`) {
        throw new Error(output);
      }
      return output;
    }
    async disable() {
      const output = await this.adb.createSocketAndWait("usb:");
      if (output !== "restarting in USB mode\n") {
        throw new Error(output);
      }
      return output;
    }
  };

  // node_modules/@yume-chan/adb/esm/adb.js
  var Adb = class {
    #transport;
    get transport() {
      return this.#transport;
    }
    get serial() {
      return this.#transport.serial;
    }
    get maxPayloadSize() {
      return this.#transport.maxPayloadSize;
    }
    get banner() {
      return this.#transport.banner;
    }
    get disconnected() {
      return this.#transport.disconnected;
    }
    get clientFeatures() {
      return this.#transport.clientFeatures;
    }
    get deviceFeatures() {
      return this.banner.features;
    }
    subprocess;
    power;
    reverse;
    tcpip;
    constructor(transport) {
      this.#transport = transport;
      this.subprocess = new AdbSubprocessService(this);
      this.power = new AdbPower(this);
      this.reverse = new AdbReverseService(this);
      this.tcpip = new AdbTcpIpService(this);
    }
    canUseFeature(feature) {
      return this.clientFeatures.includes(feature) && this.deviceFeatures.includes(feature);
    }
    /**
     * Creates a new ADB Socket to the specified service or socket address.
     */
    async createSocket(service) {
      return this.#transport.connect(service);
    }
    async createSocketAndWait(service) {
      const socket = await this.createSocket(service);
      return await socket.readable.pipeThrough(new TextDecoderStream()).pipeThrough(new ConcatStringStream());
    }
    getProp(key) {
      return this.subprocess.noneProtocol.spawnWaitText(["getprop", key]).then((output) => output.trim());
    }
    rm(filenames, options) {
      const args = ["rm"];
      if (options?.recursive) {
        args.push("-r");
      }
      if (options?.force) {
        args.push("-f");
      }
      if (Array.isArray(filenames)) {
        for (const filename of filenames) {
          args.push(escapeArg(filename));
        }
      } else {
        args.push(escapeArg(filenames));
      }
      args.push("</dev/null");
      return this.subprocess.noneProtocol.spawnWaitText(args);
    }
    async sync() {
      const socket = await this.createSocket("sync:");
      return new AdbSync(this, socket);
    }
    async framebuffer() {
      return framebuffer(this);
    }
    async close() {
      await this.#transport.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/banner.js
  var AdbBannerKey = {
    Product: "ro.product.name",
    Model: "ro.product.model",
    Device: "ro.product.device",
    Features: "features"
  };
  var AdbBanner = class _AdbBanner {
    static parse(banner) {
      let state;
      let product;
      let model;
      let device;
      let features = [];
      const pieces = banner.split("::");
      if (pieces.length > 1) {
        state = pieces[0].trim() || void 0;
        const props = pieces[1];
        for (const prop of props.split(";")) {
          if (!prop) {
            continue;
          }
          const keyValue = prop.split("=");
          if (keyValue.length !== 2) {
            continue;
          }
          const [key, value] = keyValue;
          switch (key) {
            case AdbBannerKey.Product:
              product = value;
              break;
            case AdbBannerKey.Model:
              model = value;
              break;
            case AdbBannerKey.Device:
              device = value;
              break;
            case AdbBannerKey.Features:
              features = value.split(",");
              break;
          }
        }
      }
      return new _AdbBanner(state, product, model, device, features);
    }
    #state;
    get state() {
      return this.#state;
    }
    #product;
    get product() {
      return this.#product;
    }
    #model;
    get model() {
      return this.#model;
    }
    #device;
    get device() {
      return this.#device;
    }
    #features = [];
    get features() {
      return this.#features;
    }
    // eslint-disable-next-line @typescript-eslint/max-params
    constructor(state, product, model, device, features) {
      this.#state = state;
      this.#product = product;
      this.#model = model;
      this.#device = device;
      this.#features = features;
    }
  };

  // node_modules/@yume-chan/adb/esm/daemon/crypto.js
  function getBigUint(array, byteOffset, length) {
    let result = 0n;
    for (let j = 0; j < length % 8; j += 1) {
      result = result << 8n | BigInt(array[byteOffset + j]);
    }
    for (let i = byteOffset + length % 8; i < byteOffset + length; i += 8) {
      result <<= 64n;
      const value = getUint64BigEndian(array, i);
      result |= value;
    }
    return result;
  }
  function setBigUint(array, byteOffset, length, value, littleEndian) {
    if (littleEndian) {
      while (value > 0n) {
        setInt64LittleEndian(array, byteOffset, value);
        byteOffset += 8;
        value >>= 64n;
      }
    } else {
      let position = byteOffset + length - 8;
      while (value > 0n) {
        setInt64BigEndian(array, position, value);
        position -= 8;
        value >>= 64n;
      }
    }
  }
  function derHeader(data, offset) {
    offset = offset + 1;
    let length = data[offset];
    offset += 1;
    if (length & 128) {
      const lengthBytes = length & 127;
      length = 0;
      for (let i = 0; i < lengthBytes; i += 1) {
        length = length << 8 | data[offset];
        offset += 1;
      }
    }
    return { offset, length };
  }
  function rsaParsePrivateKey(key) {
    let offset = derHeader(key, 0).offset;
    let header = derHeader(key, offset);
    offset = header.offset + header.length;
    header = derHeader(key, offset);
    offset = header.offset + header.length;
    offset = derHeader(key, offset).offset;
    offset = derHeader(key, offset).offset;
    header = derHeader(key, offset);
    offset = header.offset + header.length;
    const nHeader = derHeader(key, offset);
    offset = nHeader.offset + nHeader.length;
    const eHeader = derHeader(key, offset);
    offset = eHeader.offset + eHeader.length;
    const dHeader = derHeader(key, offset);
    const n = getBigUint(key, nHeader.offset, nHeader.length);
    const d = getBigUint(key, dHeader.offset, dHeader.length);
    return [n, d];
  }
  function nonNegativeMod(m, d) {
    const r = m % d;
    if (r > 0) {
      return r;
    }
    return r + (d > 0 ? d : -d);
  }
  function modInverse(a, m) {
    a = nonNegativeMod(a, m);
    if (!a || m < 2) {
      return NaN;
    }
    const s = [];
    let b = m;
    while (b) {
      [a, b] = [b, a % b];
      s.push({ a, b });
    }
    if (a !== 1) {
      return NaN;
    }
    let x = 1;
    let y = 0;
    for (let i = s.length - 2; i >= 0; i -= 1) {
      [x, y] = [y, x - y * Math.floor(s[i].a / s[i].b)];
    }
    return nonNegativeMod(y, m);
  }
  var ModulusLengthInBytes = 2048 / 8;
  var ModulusLengthInWords = ModulusLengthInBytes / 4;
  function adbGetPublicKeySize() {
    return 4 + 4 + ModulusLengthInBytes + ModulusLengthInBytes + 4;
  }
  function adbGeneratePublicKey(privateKey, output) {
    let outputType;
    const outputLength = adbGetPublicKeySize();
    if (!output) {
      output = new Uint8Array(outputLength);
      outputType = "Uint8Array";
    } else {
      if (output.length < outputLength) {
        throw new TypeError("output buffer is too small");
      }
      outputType = "number";
    }
    const outputView = new DataView(output.buffer, output.byteOffset, output.length);
    let outputOffset = 0;
    outputView.setUint32(outputOffset, ModulusLengthInWords, true);
    outputOffset += 4;
    const [n] = rsaParsePrivateKey(privateKey);
    const n0inv = -modInverse(Number(n % 2n ** 32n), 2 ** 32);
    outputView.setInt32(outputOffset, n0inv, true);
    outputOffset += 4;
    setBigUint(output, outputOffset, ModulusLengthInBytes, n, true);
    outputOffset += ModulusLengthInBytes;
    const rr = 2n ** 4096n % n;
    setBigUint(output, outputOffset, ModulusLengthInBytes, rr, true);
    outputOffset += ModulusLengthInBytes;
    outputView.setUint32(outputOffset, 65537, true);
    if (outputType === "Uint8Array") {
      return output;
    } else {
      return outputLength;
    }
  }
  function powMod(base, exponent, modulus) {
    if (modulus === 1n) {
      return 0n;
    }
    let r = 1n;
    base = base % modulus;
    while (exponent > 0n) {
      if (BigInt.asUintN(1, exponent) === 1n) {
        r = r * base % modulus;
      }
      base = base * base % modulus;
      exponent >>= 1n;
    }
    return r;
  }
  var SHA1_DIGEST_LENGTH = 20;
  var ASN1_SEQUENCE = 48;
  var ASN1_OCTET_STRING = 4;
  var ASN1_NULL = 5;
  var ASN1_OID = 6;
  var SHA1_DIGEST_INFO = new Uint8Array([
    ASN1_SEQUENCE,
    13 + SHA1_DIGEST_LENGTH,
    ASN1_SEQUENCE,
    9,
    // SHA-1 (1 3 14 3 2 26)
    ASN1_OID,
    5,
    1 * 40 + 3,
    14,
    3,
    2,
    26,
    ASN1_NULL,
    0,
    ASN1_OCTET_STRING,
    SHA1_DIGEST_LENGTH
  ]);
  function rsaSign(privateKey, data) {
    const [n, d] = rsaParsePrivateKey(privateKey);
    const padded = new Uint8Array(256);
    let index = 0;
    padded[index] = 0;
    index += 1;
    padded[index] = 1;
    index += 1;
    const fillLength = padded.length - SHA1_DIGEST_INFO.length - data.length - 1;
    while (index < fillLength) {
      padded[index] = 255;
      index += 1;
    }
    padded[index] = 0;
    index += 1;
    padded.set(SHA1_DIGEST_INFO, index);
    index += SHA1_DIGEST_INFO.length;
    padded.set(data, index);
    const signature = powMod(getBigUint(padded, 0, padded.length), d, n);
    setBigUint(padded, 0, padded.length, signature, false);
    return padded;
  }

  // node_modules/@yume-chan/adb/esm/daemon/packet.js
  var AdbCommand = {
    Auth: 1213486401,
    // 'AUTH'
    Close: 1163086915,
    // 'CLSE'
    Connect: 1314410051,
    // 'CNXN'
    Okay: 1497451343,
    // 'OKAY'
    Open: 1313165391,
    // 'OPEN'
    Write: 1163154007
    // 'WRTE'
  };
  var AdbPacketHeader = struct({
    command: u32,
    arg0: u32,
    arg1: u32,
    payloadLength: u32,
    checksum: u32,
    magic: s32
  }, { littleEndian: true });
  var AdbPacket = extend(AdbPacketHeader, {
    payload: buffer("payloadLength")
  });
  function calculateChecksum(payload) {
    return payload.reduce((result, item) => result + item, 0);
  }
  var AdbPacketSerializeStream = class extends TransformStream {
    constructor() {
      const headerBuffer = new Uint8Array(AdbPacketHeader.size);
      super({
        transform: async (chunk, controller) => {
          await chunk.tryConsume(async (chunk2) => {
            const init = chunk2;
            init.payloadLength = init.payload.length;
            AdbPacketHeader.serialize(init, headerBuffer);
            await Consumable.ReadableStream.enqueue(controller, headerBuffer);
            if (init.payloadLength) {
              await Consumable.ReadableStream.enqueue(controller, init.payload);
            }
          });
        }
      });
    }
  };

  // node_modules/@yume-chan/adb/esm/daemon/auth.js
  var AdbAuthType = {
    Token: 1,
    Signature: 2,
    PublicKey: 3
  };
  var AdbSignatureAuthenticator = async function* (credentialStore, getNextRequest) {
    for await (const key of credentialStore.iterateKeys()) {
      const packet = await getNextRequest();
      if (packet.arg0 !== AdbAuthType.Token) {
        return;
      }
      const signature = rsaSign(key.buffer, packet.payload);
      yield {
        command: AdbCommand.Auth,
        arg0: AdbAuthType.Signature,
        arg1: 0,
        payload: signature
      };
    }
  };
  var AdbPublicKeyAuthenticator = async function* (credentialStore, getNextRequest) {
    const packet = await getNextRequest();
    if (packet.arg0 !== AdbAuthType.Token) {
      return;
    }
    let privateKey;
    for await (const key of credentialStore.iterateKeys()) {
      privateKey = key;
      break;
    }
    if (!privateKey) {
      privateKey = await credentialStore.generateKey();
    }
    const publicKeyLength = adbGetPublicKeySize();
    const [publicKeyBase64Length] = calculateBase64EncodedLength(publicKeyLength);
    const nameBuffer = privateKey.name?.length ? encodeUtf8(privateKey.name) : EmptyUint8Array;
    const publicKeyBuffer = new Uint8Array(publicKeyBase64Length + (nameBuffer.length ? nameBuffer.length + 1 : 0) + // Space character + name
    1);
    adbGeneratePublicKey(privateKey.buffer, publicKeyBuffer);
    encodeBase64(publicKeyBuffer.subarray(0, publicKeyLength), publicKeyBuffer);
    if (nameBuffer.length) {
      publicKeyBuffer[publicKeyBase64Length] = 32;
      publicKeyBuffer.set(nameBuffer, publicKeyBase64Length + 1);
    }
    yield {
      command: AdbCommand.Auth,
      arg0: AdbAuthType.PublicKey,
      arg1: 0,
      payload: publicKeyBuffer
    };
  };
  var ADB_DEFAULT_AUTHENTICATORS = [
    AdbSignatureAuthenticator,
    AdbPublicKeyAuthenticator
  ];
  var AdbAuthenticationProcessor = class {
    authenticators;
    #credentialStore;
    #pendingRequest = new PromiseResolver();
    #iterator;
    constructor(authenticators, credentialStore) {
      this.authenticators = authenticators;
      this.#credentialStore = credentialStore;
    }
    #getNextRequest = () => {
      return this.#pendingRequest.promise;
    };
    async *#invokeAuthenticator() {
      for (const authenticator of this.authenticators) {
        for await (const packet of authenticator(this.#credentialStore, this.#getNextRequest)) {
          this.#pendingRequest = new PromiseResolver();
          yield packet;
        }
      }
    }
    async process(packet) {
      if (!this.#iterator) {
        this.#iterator = this.#invokeAuthenticator();
      }
      this.#pendingRequest.resolve(packet);
      const result = await this.#iterator.next();
      if (result.done) {
        throw new Error("No authenticator can handle the request");
      }
      return result.value;
    }
    dispose() {
      void this.#iterator?.return?.();
    }
  };

  // node_modules/@yume-chan/adb/esm/daemon/socket.js
  var AdbDaemonSocketController = class {
    #dispatcher;
    localId;
    remoteId;
    localCreated;
    service;
    #readable;
    #readableController;
    get readable() {
      return this.#readable;
    }
    #writableController;
    writable;
    #closed = false;
    #closedPromise = new PromiseResolver();
    get closed() {
      return this.#closedPromise.promise;
    }
    #socket;
    get socket() {
      return this.#socket;
    }
    #availableWriteBytesChanged;
    /**
     * When delayed ack is disabled, returns `Infinity` if the socket is ready to write
     * (exactly one packet can be written no matter how large it is), or `-1` if the socket
     * is waiting for ack message.
     *
     * When delayed ack is enabled, returns a non-negative finite number indicates the number of
     * bytes that can be written to the socket before waiting for ack message.
     */
    #availableWriteBytes = 0;
    constructor(options) {
      this.#dispatcher = options.dispatcher;
      this.localId = options.localId;
      this.remoteId = options.remoteId;
      this.localCreated = options.localCreated;
      this.service = options.service;
      this.#readable = new PushReadableStream((controller) => {
        this.#readableController = controller;
      });
      this.writable = new maybe_consumable_exports.WritableStream({
        start: (controller) => {
          this.#writableController = controller;
          controller.signal.addEventListener("abort", () => {
            this.#availableWriteBytesChanged?.reject(controller.signal.reason);
          });
        },
        write: async (data) => {
          const size = data.length;
          const chunkSize = this.#dispatcher.options.maxPayloadSize;
          for (let start = 0, end = chunkSize; start < size; start = end, end += chunkSize) {
            const chunk = data.subarray(start, end);
            await this.#writeChunk(chunk);
          }
        }
      });
      this.#socket = new AdbDaemonSocket(this);
      this.#availableWriteBytes = options.availableWriteBytes;
    }
    async #writeChunk(data) {
      const length = data.length;
      while (this.#availableWriteBytes < length) {
        const resolver = new PromiseResolver();
        this.#availableWriteBytesChanged = resolver;
        await resolver.promise;
      }
      if (this.#availableWriteBytes === Infinity) {
        this.#availableWriteBytes = -1;
      } else {
        this.#availableWriteBytes -= length;
      }
      await this.#dispatcher.sendPacket(AdbCommand.Write, this.localId, this.remoteId, data);
    }
    async enqueue(data) {
      await this.#readableController.enqueue(data);
    }
    ack(bytes) {
      this.#availableWriteBytes += bytes;
      this.#availableWriteBytesChanged?.resolve();
    }
    async close() {
      if (this.#closed) {
        return;
      }
      this.#closed = true;
      this.#availableWriteBytesChanged?.reject(new Error("Socket closed"));
      try {
        this.#writableController.error(new Error("Socket closed"));
      } catch {
      }
      await this.#dispatcher.sendPacket(AdbCommand.Close, this.localId, this.remoteId, EmptyUint8Array);
    }
    dispose() {
      this.#readableController.close();
      this.#closedPromise.resolve(void 0);
    }
  };
  var AdbDaemonSocket = class {
    #controller;
    get localId() {
      return this.#controller.localId;
    }
    get remoteId() {
      return this.#controller.remoteId;
    }
    get localCreated() {
      return this.#controller.localCreated;
    }
    get service() {
      return this.#controller.service;
    }
    get readable() {
      return this.#controller.readable;
    }
    get writable() {
      return this.#controller.writable;
    }
    get closed() {
      return this.#controller.closed;
    }
    constructor(controller) {
      this.#controller = controller;
    }
    close() {
      return this.#controller.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/daemon/dispatcher.js
  var AdbPacketDispatcher = class {
    // ADB socket id starts from 1
    // (0 means open failed)
    #initializers = new AsyncOperationManager(1);
    /**
     * Socket local ID to the socket controller.
     */
    #sockets = /* @__PURE__ */ new Map();
    #writer;
    options;
    #closed = false;
    #disconnected = new PromiseResolver();
    get disconnected() {
      return this.#disconnected.promise;
    }
    #incomingSocketHandlers = /* @__PURE__ */ new Map();
    #readAbortController = new AbortController();
    constructor(connection, options) {
      this.options = options;
      if (this.options.initialDelayedAckBytes < 0) {
        this.options.initialDelayedAckBytes = 0;
      }
      connection.readable.pipeTo(new WritableStream({
        write: async (packet, controller) => {
          switch (packet.command) {
            case AdbCommand.Close:
              await this.#handleClose(packet);
              break;
            case AdbCommand.Okay:
              this.#handleOkay(packet);
              break;
            case AdbCommand.Open:
              await this.#handleOpen(packet);
              break;
            case AdbCommand.Write:
              this.#handleWrite(packet).catch((e) => {
                controller.error(e);
              });
              break;
            default:
              throw new Error(`Unknown command: ${packet.command.toString(16)}`);
          }
        }
      }), {
        preventCancel: options.preserveConnection ?? false,
        signal: this.#readAbortController.signal
      }).then(() => {
        this.#dispose();
      }, (e) => {
        if (!this.#closed) {
          this.#disconnected.reject(e);
        }
        this.#dispose();
      });
      this.#writer = connection.writable.getWriter();
    }
    async #handleClose(packet) {
      if (packet.arg0 === 0 && this.#initializers.reject(packet.arg1, new Error("Socket open failed"))) {
        return;
      }
      const socket = this.#sockets.get(packet.arg1);
      if (socket) {
        await socket.close();
        socket.dispose();
        this.#sockets.delete(packet.arg1);
        return;
      }
    }
    #handleOkay(packet) {
      let ackBytes;
      if (this.options.initialDelayedAckBytes !== 0) {
        if (packet.payload.length !== 4) {
          throw new Error("Invalid OKAY packet. Payload size should be 4");
        }
        ackBytes = getUint32LittleEndian(packet.payload, 0);
      } else {
        if (packet.payload.length !== 0) {
          throw new Error("Invalid OKAY packet. Payload size should be 0");
        }
        ackBytes = Infinity;
      }
      if (this.#initializers.resolve(packet.arg1, {
        remoteId: packet.arg0,
        availableWriteBytes: ackBytes
      })) {
        return;
      }
      const socket = this.#sockets.get(packet.arg1);
      if (socket) {
        socket.ack(ackBytes);
        return;
      }
      void this.sendPacket(AdbCommand.Close, packet.arg1, packet.arg0, EmptyUint8Array);
    }
    #sendOkay(localId, remoteId, ackBytes) {
      let payload;
      if (this.options.initialDelayedAckBytes !== 0) {
        payload = new Uint8Array(4);
        setUint32LittleEndian(payload, 0, ackBytes);
      } else {
        payload = EmptyUint8Array;
      }
      return this.sendPacket(AdbCommand.Okay, localId, remoteId, payload);
    }
    async #handleOpen(packet) {
      const [localId] = this.#initializers.add();
      this.#initializers.resolve(localId, void 0);
      const remoteId = packet.arg0;
      let availableWriteBytes = packet.arg1;
      let service = decodeUtf8(packet.payload);
      if (service.endsWith("\0")) {
        service = service.substring(0, service.length - 1);
      }
      if (this.options.initialDelayedAckBytes === 0) {
        if (availableWriteBytes !== 0) {
          throw new Error("Invalid OPEN packet. arg1 should be 0");
        }
        availableWriteBytes = Infinity;
      } else {
        if (availableWriteBytes === 0) {
          throw new Error("Invalid OPEN packet. arg1 should be greater than 0");
        }
      }
      const handler = this.#incomingSocketHandlers.get(service);
      if (!handler) {
        await this.sendPacket(AdbCommand.Close, 0, remoteId, EmptyUint8Array);
        return;
      }
      const controller = new AdbDaemonSocketController({
        dispatcher: this,
        localId,
        remoteId,
        localCreated: false,
        service,
        availableWriteBytes
      });
      try {
        await handler(controller.socket);
        this.#sockets.set(localId, controller);
        await this.#sendOkay(localId, remoteId, this.options.initialDelayedAckBytes);
      } catch {
        await this.sendPacket(AdbCommand.Close, 0, remoteId, EmptyUint8Array);
      }
    }
    async #handleWrite(packet) {
      const socket = this.#sockets.get(packet.arg1);
      if (!socket) {
        throw new Error(`Unknown local socket id: ${packet.arg1}`);
      }
      let handled = false;
      const promises = [
        (async () => {
          await socket.enqueue(packet.payload);
          await this.#sendOkay(packet.arg1, packet.arg0, packet.payload.length);
          handled = true;
        })()
      ];
      if (this.options.readTimeLimit) {
        promises.push((async () => {
          await delay(this.options.readTimeLimit);
          if (!handled) {
            throw new Error(`readable of \`${socket.service}\` has stalled for ${this.options.readTimeLimit} milliseconds`);
          }
        })());
      }
      await Promise.race(promises);
    }
    async createSocket(service) {
      if (this.options.appendNullToServiceString) {
        service += "\0";
      }
      const [localId, initializer] = this.#initializers.add();
      await this.sendPacket(AdbCommand.Open, localId, this.options.initialDelayedAckBytes, service);
      const { remoteId, availableWriteBytes } = await initializer;
      const controller = new AdbDaemonSocketController({
        dispatcher: this,
        localId,
        remoteId,
        localCreated: true,
        service,
        availableWriteBytes
      });
      this.#sockets.set(localId, controller);
      return controller.socket;
    }
    addReverseTunnel(service, handler) {
      this.#incomingSocketHandlers.set(service, handler);
    }
    removeReverseTunnel(address) {
      this.#incomingSocketHandlers.delete(address);
    }
    clearReverseTunnels() {
      this.#incomingSocketHandlers.clear();
    }
    async sendPacket(command, arg0, arg1, payload) {
      if (typeof payload === "string") {
        payload = encodeUtf8(payload);
      }
      if (payload.length > this.options.maxPayloadSize) {
        throw new TypeError("payload too large");
      }
      await Consumable.WritableStream.write(this.#writer, {
        command,
        arg0,
        arg1,
        payload,
        checksum: this.options.calculateChecksum ? calculateChecksum(payload) : 0,
        magic: command ^ 4294967295
      });
    }
    async close() {
      await Promise.all(Array.from(this.#sockets.values(), (socket) => socket.close()));
      this.#closed = true;
      this.#readAbortController.abort();
      if (this.options.preserveConnection) {
        this.#writer.releaseLock();
      } else {
        await this.#writer.close();
      }
    }
    #dispose() {
      for (const socket of this.#sockets.values()) {
        socket.dispose();
      }
      this.#disconnected.resolve();
    }
  };

  // node_modules/@yume-chan/adb/esm/daemon/transport.js
  var ADB_DAEMON_VERSION_OMIT_CHECKSUM = 16777217;
  var ADB_DAEMON_DEFAULT_FEATURES = /* @__PURE__ */ (() => [
    AdbFeature.ShellV2,
    AdbFeature.Cmd,
    AdbFeature.StatV2,
    AdbFeature.ListV2,
    AdbFeature.FixedPushMkdir,
    "apex",
    AdbFeature.Abb,
    // only tells the client the symlink timestamp issue in `adb push --sync` has been fixed.
    // No special handling required.
    "fixed_push_symlink_timestamp",
    AdbFeature.AbbExec,
    "remount_shell",
    "track_app",
    AdbFeature.SendReceiveV2,
    "sendrecv_v2_brotli",
    "sendrecv_v2_lz4",
    "sendrecv_v2_zstd",
    "sendrecv_v2_dry_run_send",
    AdbFeature.DelayedAck
  ])();
  var ADB_DAEMON_DEFAULT_INITIAL_PAYLOAD_SIZE = 32 * 1024 * 1024;
  var AdbDaemonTransport = class _AdbDaemonTransport {
    /**
     * Authenticate with the ADB Daemon and create a new transport.
     */
    static async authenticate({ serial, connection, credentialStore, authenticators = ADB_DEFAULT_AUTHENTICATORS, features = ADB_DAEMON_DEFAULT_FEATURES, initialDelayedAckBytes = ADB_DAEMON_DEFAULT_INITIAL_PAYLOAD_SIZE, ...options }) {
      let version = 16777217;
      let maxPayloadSize = 1024 * 1024;
      const resolver = new PromiseResolver();
      const authProcessor = new AdbAuthenticationProcessor(authenticators, credentialStore);
      const abortController = new AbortController();
      const pipe = connection.readable.pipeTo(new WritableStream({
        async write(packet) {
          switch (packet.command) {
            case AdbCommand.Connect:
              version = Math.min(version, packet.arg0);
              maxPayloadSize = Math.min(maxPayloadSize, packet.arg1);
              resolver.resolve(decodeUtf8(packet.payload));
              break;
            case AdbCommand.Auth: {
              const response = await authProcessor.process(packet);
              await sendPacket(response);
              break;
            }
            default:
              break;
          }
        }
      }), {
        // Don't cancel the source ReadableStream on AbortSignal abort.
        preventCancel: true,
        signal: abortController.signal
      }).then(() => {
        resolver.reject(new Error("Connection closed unexpectedly"));
      }, (e) => {
        resolver.reject(e);
      });
      const writer = connection.writable.getWriter();
      async function sendPacket(init) {
        init.checksum = calculateChecksum(init.payload);
        init.magic = init.command ^ 4294967295;
        await Consumable.WritableStream.write(writer, init);
      }
      const actualFeatures = features.slice();
      if (initialDelayedAckBytes <= 0) {
        const index = features.indexOf(AdbFeature.DelayedAck);
        if (index !== -1) {
          actualFeatures.splice(index, 1);
        }
      }
      let banner;
      try {
        await sendPacket({
          command: AdbCommand.Connect,
          arg0: version,
          arg1: maxPayloadSize,
          // The terminating `;` is required in formal definition
          // But ADB daemon (all versions) can still work without it
          payload: encodeUtf8(`host::features=${actualFeatures.join(",")}`)
        });
        banner = await resolver.promise;
      } finally {
        abortController.abort();
        writer.releaseLock();
        await pipe;
      }
      return new _AdbDaemonTransport({
        serial,
        connection,
        version,
        maxPayloadSize,
        banner,
        features: actualFeatures,
        initialDelayedAckBytes,
        ...options
      });
    }
    #connection;
    get connection() {
      return this.#connection;
    }
    #dispatcher;
    #serial;
    get serial() {
      return this.#serial;
    }
    #protocolVersion;
    get protocolVersion() {
      return this.#protocolVersion;
    }
    get maxPayloadSize() {
      return this.#dispatcher.options.maxPayloadSize;
    }
    #banner;
    get banner() {
      return this.#banner;
    }
    get disconnected() {
      return this.#dispatcher.disconnected;
    }
    #clientFeatures;
    get clientFeatures() {
      return this.#clientFeatures;
    }
    constructor({ serial, connection, version, banner, features = ADB_DAEMON_DEFAULT_FEATURES, initialDelayedAckBytes, ...options }) {
      this.#serial = serial;
      this.#connection = connection;
      this.#banner = AdbBanner.parse(banner);
      this.#clientFeatures = features;
      if (features.includes(AdbFeature.DelayedAck)) {
        if (initialDelayedAckBytes <= 0) {
          throw new TypeError("`initialDelayedAckBytes` must be greater than 0 when DelayedAck feature is enabled.");
        }
        if (!this.#banner.features.includes(AdbFeature.DelayedAck)) {
          initialDelayedAckBytes = 0;
        }
      } else {
        initialDelayedAckBytes = 0;
      }
      let calculateChecksum2;
      let appendNullToServiceString;
      if (version >= ADB_DAEMON_VERSION_OMIT_CHECKSUM) {
        calculateChecksum2 = false;
        appendNullToServiceString = false;
      } else {
        calculateChecksum2 = true;
        appendNullToServiceString = true;
      }
      this.#dispatcher = new AdbPacketDispatcher(connection, {
        calculateChecksum: calculateChecksum2,
        appendNullToServiceString,
        initialDelayedAckBytes,
        ...options
      });
      this.#protocolVersion = version;
    }
    connect(service) {
      return this.#dispatcher.createSocket(service);
    }
    addReverseTunnel(handler, address) {
      if (!address) {
        const id = Math.random().toString().substring(2);
        address = `localabstract:reverse_${id}`;
      }
      this.#dispatcher.addReverseTunnel(address, handler);
      return address;
    }
    removeReverseTunnel(address) {
      this.#dispatcher.removeReverseTunnel(address);
    }
    clearReverseTunnels() {
      this.#dispatcher.clearReverseTunnels();
    }
    close() {
      return this.#dispatcher.close();
    }
  };

  // node_modules/@yume-chan/adb/esm/server/observer.js
  function unorderedRemove(array, index) {
    if (index < 0 || index >= array.length) {
      return;
    }
    array[index] = array[array.length - 1];
    array.length -= 1;
  }

  // node_modules/@yume-chan/adb-daemon-webusb/esm/error.js
  var DeviceBusyError = class extends Error {
    constructor(cause) {
      super("The device is already in used by another program", {
        cause
      });
    }
  };

  // node_modules/@yume-chan/adb-daemon-webusb/esm/utils.js
  function isErrorName(e, name) {
    return typeof e === "object" && e !== null && "name" in e && e.name === name;
  }
  function isUsbInterfaceFilter(filter) {
    return filter.classCode !== void 0 && filter.subclassCode !== void 0 && filter.protocolCode !== void 0;
  }
  function matchUsbInterfaceFilter(alternate, filter) {
    return alternate.interfaceClass === filter.classCode && alternate.interfaceSubclass === filter.subclassCode && alternate.interfaceProtocol === filter.protocolCode;
  }
  function findUsbInterface(device, filter) {
    for (const configuration of device.configurations) {
      for (const interface_ of configuration.interfaces) {
        for (const alternate of interface_.alternates) {
          if (matchUsbInterfaceFilter(alternate, filter)) {
            return { configuration, interface_, alternate };
          }
        }
      }
    }
    return void 0;
  }
  function padNumber(value) {
    return value.toString(16).padStart(4, "0");
  }
  function getSerialNumber(device) {
    if (device.serialNumber) {
      return device.serialNumber;
    }
    return padNumber(device.vendorId) + "x" + padNumber(device.productId);
  }
  function findUsbEndpoints(endpoints) {
    if (endpoints.length === 0) {
      throw new TypeError("No endpoints given");
    }
    let inEndpoint;
    let outEndpoint;
    for (const endpoint of endpoints) {
      switch (endpoint.direction) {
        case "in":
          inEndpoint = endpoint;
          if (outEndpoint) {
            return { inEndpoint, outEndpoint };
          }
          break;
        case "out":
          outEndpoint = endpoint;
          if (inEndpoint) {
            return { inEndpoint, outEndpoint };
          }
          break;
      }
    }
    if (!inEndpoint) {
      throw new TypeError("No input endpoint found.");
    }
    if (!outEndpoint) {
      throw new TypeError("No output endpoint found.");
    }
    throw new Error("unreachable");
  }
  function matchFilter(device, filter) {
    if (filter.vendorId !== void 0 && device.vendorId !== filter.vendorId) {
      return false;
    }
    if (filter.productId !== void 0 && device.productId !== filter.productId) {
      return false;
    }
    if (filter.serialNumber !== void 0 && getSerialNumber(device) !== filter.serialNumber) {
      return false;
    }
    if (isUsbInterfaceFilter(filter)) {
      return findUsbInterface(device, filter) || false;
    }
    return true;
  }
  function matchFilters(device, filters, exclusionFilters) {
    if (exclusionFilters && exclusionFilters.length > 0) {
      if (matchFilters(device, exclusionFilters)) {
        return false;
      }
    }
    for (const filter of filters) {
      const result = matchFilter(device, filter);
      if (result) {
        return result;
      }
    }
    return false;
  }

  // node_modules/@yume-chan/adb-daemon-webusb/esm/device.js
  var AdbDefaultInterfaceFilter = {
    classCode: 255,
    subclassCode: 66,
    protocolCode: 1
  };
  function mergeDefaultAdbInterfaceFilter(filters) {
    if (!filters || filters.length === 0) {
      return [AdbDefaultInterfaceFilter];
    } else {
      return filters.map((filter) => ({
        ...filter,
        classCode: filter.classCode ?? AdbDefaultInterfaceFilter.classCode,
        subclassCode: filter.subclassCode ?? AdbDefaultInterfaceFilter.subclassCode,
        protocolCode: filter.protocolCode ?? AdbDefaultInterfaceFilter.protocolCode
      }));
    }
  }
  var AdbDaemonWebUsbConnection = class {
    #device;
    get device() {
      return this.#device;
    }
    #inEndpoint;
    get inEndpoint() {
      return this.#inEndpoint;
    }
    #outEndpoint;
    get outEndpoint() {
      return this.#outEndpoint;
    }
    #readable;
    get readable() {
      return this.#readable;
    }
    #writable;
    get writable() {
      return this.#writable;
    }
    constructor(device, inEndpoint, outEndpoint, usbManager) {
      this.#device = device;
      this.#inEndpoint = inEndpoint;
      this.#outEndpoint = outEndpoint;
      let closed2 = false;
      const duplex = new DuplexStreamFactory({
        close: async () => {
          try {
            closed2 = true;
            await device.raw.close();
          } catch {
          }
        },
        dispose: () => {
          closed2 = true;
          usbManager.removeEventListener("disconnect", handleUsbDisconnect);
        }
      });
      function handleUsbDisconnect(e) {
        if (e.device === device.raw) {
          duplex.dispose().catch(unreachable);
        }
      }
      usbManager.addEventListener("disconnect", handleUsbDisconnect);
      this.#readable = duplex.wrapReadable(new ReadableStream2({
        pull: async (controller) => {
          const packet = await this.#transferIn();
          if (packet) {
            controller.enqueue(packet);
          } else {
            controller.close();
          }
        }
      }, { highWaterMark: 0 }));
      const zeroMask = outEndpoint.packetSize - 1;
      this.#writable = pipeFrom(duplex.createWritable(new maybe_consumable_exports.WritableStream({
        write: async (chunk) => {
          try {
            await device.raw.transferOut(outEndpoint.endpointNumber, toLocalUint8Array(chunk));
            if (zeroMask && (chunk.length & zeroMask) === 0) {
              await device.raw.transferOut(outEndpoint.endpointNumber, EmptyUint8Array);
            }
          } catch (e) {
            if (closed2) {
              return;
            }
            throw e;
          }
        }
      })), new AdbPacketSerializeStream());
    }
    async #transferIn() {
      try {
        while (true) {
          const result = await this.#device.raw.transferIn(this.#inEndpoint.endpointNumber, this.#inEndpoint.packetSize);
          if (result.data.byteLength !== 24) {
            continue;
          }
          const buffer2 = new Uint8Array(result.data.buffer);
          const stream = new Uint8ArrayExactReadable(buffer2);
          const packet = AdbPacketHeader.deserialize(stream);
          if (packet.magic !== (packet.command ^ 4294967295)) {
            continue;
          }
          if (packet.payloadLength !== 0) {
            const result2 = await this.#device.raw.transferIn(this.#inEndpoint.endpointNumber, packet.payloadLength);
            packet.payload = new Uint8Array(result2.data.buffer);
          } else {
            packet.payload = EmptyUint8Array;
          }
          return packet;
        }
      } catch (e) {
        if (isErrorName(e, "NetworkError")) {
          await new Promise((resolve) => {
            setTimeout(() => {
              resolve();
            }, 100);
          });
          if (closed) {
            return void 0;
          }
        }
        throw e;
      }
    }
  };
  var AdbDaemonWebUsbDevice = class _AdbDaemonWebUsbDevice {
    static DeviceBusyError = DeviceBusyError;
    #interface;
    #usbManager;
    #raw;
    get raw() {
      return this.#raw;
    }
    #serial;
    get serial() {
      return this.#serial;
    }
    get name() {
      return this.#raw.productName;
    }
    /**
     * Create a new instance of `AdbDaemonWebUsbConnection` using a specified `USBDevice` instance
     *
     * @param device The `USBDevice` instance obtained elsewhere.
     * @param filters The filters to use when searching for ADB interface. Defaults to {@link ADB_DEFAULT_DEVICE_FILTER}.
     */
    constructor(device, interface_, usbManager) {
      this.#raw = device;
      this.#serial = getSerialNumber(device);
      this.#interface = interface_;
      this.#usbManager = usbManager;
    }
    async #claimInterface() {
      if (!this.#raw.opened) {
        await this.#raw.open();
      }
      const { configuration, interface_, alternate } = this.#interface;
      if (this.#raw.configuration?.configurationValue !== configuration.configurationValue) {
        await this.#raw.selectConfiguration(configuration.configurationValue);
      }
      if (!interface_.claimed) {
        try {
          await this.#raw.claimInterface(interface_.interfaceNumber);
        } catch (e) {
          if (isErrorName(e, "NetworkError")) {
            throw new _AdbDaemonWebUsbDevice.DeviceBusyError(e);
          }
          throw e;
        }
      }
      if (interface_.alternate.alternateSetting !== alternate.alternateSetting) {
        await this.#raw.selectAlternateInterface(interface_.interfaceNumber, alternate.alternateSetting);
      }
      return findUsbEndpoints(alternate.endpoints);
    }
    /**
     * Open the device and create a new connection to the ADB Daemon.
     */
    async connect() {
      const { inEndpoint, outEndpoint } = await this.#claimInterface();
      return new AdbDaemonWebUsbConnection(this, inEndpoint, outEndpoint, this.#usbManager);
    }
  };

  /* Legacy WebUSB/Chrome Apps wireless transport retained for compatibility; wireless UI uses Native Messaging adb. */
  /* Legacy class retained for USB library internals; no UI path instantiates it. */
  var ChromeSocketConnection = class {
    #socketId = null;
    #host;
    #port;
    #readable;
    get readable() {
      return this.#readable;
    }
    #writable;
    get writable() {
      return this.#writable;
    }
    #closed = false;
    #onReceive;
    #onReceiveError;
    constructor(host, port) {
      this.#host = host;
      this.#port = port;
    }
    async connect() {
      const tcp = globalThis.chrome && chrome.sockets && chrome.sockets.tcp;
      if (!tcp) throw new Error("Native Messaging adb bridge is required for wireless ADB.");
      const createInfo = await new Promise((resolve, reject) => {
        tcp.create({}, (info) => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(info);
        });
      });
      this.#socketId = createInfo.socketId;
      const resultCode = await new Promise((resolve) => {
        tcp.connect(this.#socketId, this.#host, this.#port, resolve);
      });
      if (resultCode < 0) {
        try {
          tcp.close(this.#socketId);
        } catch {
        }
        throw new Error(`TCP connect to ${this.#host}:${this.#port} failed (code ${resultCode}). Check IP/port and that wireless debugging is on.`);
      }
      let pushController;
      const byteStream = new PushReadableStream((controller) => {
        pushController = controller;
      });
      this.#onReceive = (info) => {
        if (info.socketId !== this.#socketId) return;
        pushController.enqueue(new Uint8Array(info.data));
      };
      this.#onReceiveError = (info) => {
        if (info.socketId !== this.#socketId) return;
        pushController.error(new Error(`Socket receive error ${info.resultCode}`));
      };
      tcp.onReceive.addListener(this.#onReceive);
      tcp.onReceiveError.addListener(this.#onReceiveError);
      const deserialize = new StructDeserializeStream(AdbPacket);
      byteStream.pipeTo(deserialize.writable).catch(() => {
      });
      this.#readable = deserialize.readable;
      this.#writable = new WritableStream({
        write: async (chunk) => {
          if (this.#closed) throw new Error("Connection closed");
          await chunk.tryConsume(async (packet) => {
            const headerBuffer = new Uint8Array(AdbPacketHeader.size);
            packet.payloadLength = packet.payload.length;
            AdbPacketHeader.serialize(packet, headerBuffer);
            let data;
            if (packet.payloadLength) {
              data = new Uint8Array(AdbPacketHeader.size + packet.payloadLength);
              data.set(headerBuffer, 0);
              data.set(packet.payload, AdbPacketHeader.size);
            } else {
              data = headerBuffer;
            }
            await new Promise((resolve, reject) => {
              tcp.send(this.#socketId, data.buffer, (info) => {
                if (info.resultCode < 0) reject(new Error(`TCP send failed (code ${info.resultCode})`));
                else resolve();
              });
            });
          });
        },
        close: () => this.close(),
        abort: () => this.close()
      });
    }
    async close() {
      if (this.#closed) return;
      this.#closed = true;
      const tcp = globalThis.chrome && chrome.sockets && chrome.sockets.tcp;
      if (!tcp) return;
      if (tcp && this.#socketId != null) {
        try {
          tcp.onReceive.removeListener(this.#onReceive);
          tcp.onReceiveError.removeListener(this.#onReceiveError);
        } catch {
        }
        try {
          tcp.close(this.#socketId);
        } catch {
        }
      }
    }
  };

  // node_modules/@yume-chan/adb-daemon-webusb/esm/observer.js
  var AdbDaemonWebUsbDeviceObserver = class _AdbDaemonWebUsbDeviceObserver {
    static async create(usb, options = {}) {
      const devices = await usb.getDevices();
      return new _AdbDaemonWebUsbDeviceObserver(usb, devices, options);
    }
    #filters;
    #exclusionFilters;
    #usbManager;
    #onDeviceAdd = new EventEmitter();
    onDeviceAdd = this.#onDeviceAdd.event;
    #onDeviceRemove = new EventEmitter();
    onDeviceRemove = this.#onDeviceRemove.event;
    #onListChange = new StickyEventEmitter();
    onListChange = this.#onListChange.event;
    current = [];
    constructor(usb, initial, options = {}) {
      this.#filters = mergeDefaultAdbInterfaceFilter(options.filters);
      this.#exclusionFilters = options.exclusionFilters;
      this.#usbManager = usb;
      this.current = initial.map((device) => this.#convertDevice(device)).filter((device) => !!device);
      this.#onListChange.fire(this.current);
      this.#usbManager.addEventListener("connect", this.#handleConnect);
      this.#usbManager.addEventListener("disconnect", this.#handleDisconnect);
    }
    #convertDevice(device) {
      const interface_ = matchFilters(device, this.#filters, this.#exclusionFilters);
      if (!interface_) {
        return void 0;
      }
      return new AdbDaemonWebUsbDevice(device, interface_, this.#usbManager);
    }
    #handleConnect = (e) => {
      const device = this.#convertDevice(e.device);
      if (!device) {
        return;
      }
      if (this.current.some((item) => item.raw === device.raw)) {
        return;
      }
      const next = this.current.slice();
      next.push(device);
      this.current = next;
      this.#onDeviceAdd.fire([device]);
      this.#onListChange.fire(this.current);
    };
    #handleDisconnect = (e) => {
      const index = this.current.findIndex((device) => device.raw === e.device);
      if (index !== -1) {
        const device = this.current[index];
        const next = this.current.slice();
        unorderedRemove(next, index);
        this.current = next;
        this.#onDeviceRemove.fire([device]);
        this.#onListChange.fire(this.current);
      }
    };
    stop() {
      this.#usbManager.removeEventListener("connect", this.#handleConnect);
      this.#usbManager.removeEventListener("disconnect", this.#handleDisconnect);
      this.#onDeviceAdd.dispose();
      this.#onDeviceRemove.dispose();
      this.#onListChange.dispose();
    }
  };

  // node_modules/@yume-chan/adb-daemon-webusb/esm/manager.js
  var AdbDaemonWebUsbDeviceManager = class _AdbDaemonWebUsbDeviceManager {
    /**
     * Gets the instance of {@link AdbDaemonWebUsbDeviceManager} using browser WebUSB implementation.
     *
     * May be `undefined` if current runtime does not support WebUSB.
     */
    static BROWSER = /* @__PURE__ */ (() => typeof globalThis.navigator !== "undefined" && globalThis.navigator.usb ? new _AdbDaemonWebUsbDeviceManager(globalThis.navigator.usb) : void 0)();
    #usbManager;
    /**
     * Create a new instance of {@link AdbDaemonWebUsbDeviceManager} using the specified WebUSB implementation.
     * @param usbManager A WebUSB compatible interface.
     */
    constructor(usbManager) {
      this.#usbManager = usbManager;
    }
    /**
     * Call `USB#requestDevice()` to prompt the user to select a device.
     */
    async requestDevice(options = {}) {
      const filters = mergeDefaultAdbInterfaceFilter(options.filters);
      try {
        const device = await this.#usbManager.requestDevice({
          filters,
          exclusionFilters: options.exclusionFilters
        });
        const interface_ = matchFilters(device, filters, options.exclusionFilters);
        if (!interface_) {
          return void 0;
        }
        this.#usbManager.dispatchEvent(new USBConnectionEvent("connect", { device }));
        return new AdbDaemonWebUsbDevice(device, interface_, this.#usbManager);
      } catch (e) {
        if (isErrorName(e, "NotFoundError")) {
          return void 0;
        }
        throw e;
      }
    }
    /**
     * Get all connected and requested devices that match the specified filters.
     */
    async getDevices(options = {}) {
      const filters = mergeDefaultAdbInterfaceFilter(options.filters);
      const devices = await this.#usbManager.getDevices();
      const result = [];
      for (const device of devices) {
        const interface_ = matchFilters(device, filters, options.exclusionFilters);
        if (interface_) {
          result.push(new AdbDaemonWebUsbDevice(device, interface_, this.#usbManager));
        }
      }
      return result;
    }
    trackDevices(options = {}) {
      return AdbDaemonWebUsbDeviceObserver.create(this.#usbManager, options);
    }
  };

  // node_modules/@yume-chan/adb-credential-web/esm/index.js
  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("Tango", 1);
      request.onerror = () => {
        reject(request.error);
      };
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("Authentication", { autoIncrement: true });
      };
      request.onsuccess = () => {
        const db = request.result;
        resolve(db);
      };
    });
  }
  async function saveKey(key) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("Authentication", "readwrite");
      const store2 = transaction.objectStore("Authentication");
      const putRequest = store2.add(key);
      putRequest.onerror = () => {
        reject(putRequest.error);
      };
      putRequest.onsuccess = () => {
        resolve();
      };
      transaction.onerror = () => {
        reject(transaction.error);
      };
      transaction.oncomplete = () => {
        db.close();
      };
    });
  }
  async function getAllKeys() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("Authentication", "readonly");
      const store2 = transaction.objectStore("Authentication");
      const getRequest = store2.getAll();
      getRequest.onerror = () => {
        reject(getRequest.error);
      };
      getRequest.onsuccess = () => {
        resolve(getRequest.result);
      };
      transaction.onerror = () => {
        reject(transaction.error);
      };
      transaction.oncomplete = () => {
        db.close();
      };
    });
  }
  var AdbWebCredentialStore = class {
    #appName;
    constructor(appName2 = "Tango") {
      this.#appName = appName2;
    }
    /**
     * Generates a RSA private key and store it into LocalStorage.
     *
     * Calling this method multiple times will overwrite the previous key.
     *
     * @returns The private key in PKCS #8 format.
     */
    async generateKey() {
      const { privateKey: cryptoKey } = await crypto.subtle.generateKey({
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        // 65537
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-1"
      }, true, ["sign", "verify"]);
      const privateKey = new Uint8Array(await crypto.subtle.exportKey("pkcs8", cryptoKey));
      await saveKey(privateKey);
      return {
        buffer: privateKey,
        name: `${this.#appName}@${globalThis.location.hostname}`
      };
    }
    /**
     * Yields the stored RSA private key.
     *
     * This method returns a generator, so `for await...of...` loop should be used to read the key.
     */
    async *iterateKeys() {
      for (const key of await getAllKeys()) {
        yield {
          buffer: key,
          name: `${this.#appName}@${globalThis.location.hostname}`
        };
      }
    }
  };

  // extension/src/drivers/xml-driver.js
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function lit(v) {
    if (!v.includes('"')) return `"${v}"`;
    if (!v.includes("'")) return `'${v}'`;
    return `concat(${v.split('"').map((p) => `"${p}"`).join(`, '"', `)})`;
  }
  function locatorToXpath(loc, platform = "android") {
    const v = loc.value;
    switch (loc.strategy) {
      case "xpath":
        return v;
      case "class name":
        return `//*[local-name()=${lit(v)} or @class=${lit(v)} or @type=${lit(v)}]`;
      case "accessibility id":
        return platform === "ios" ? `//*[@name=${lit(v)}]` : `//*[@content-desc=${lit(v)}]`;
      case "id":
        return platform === "ios" ? `//*[@name=${lit(v)}]` : `//*[@resource-id=${lit(v)}]`;
      case "-android uiautomator": {
        const map = { text: "@text", resourceId: "@resource-id", description: "@content-desc", className: "@class" };
        const preds = [];
        const re = /\.(text|resourceId|description|className|textContains|descriptionContains)\("((?:[^"\\]|\\.)*)"\)/g;
        let m;
        while (m = re.exec(v)) {
          const val = m[2].replace(/\\(.)/g, "$1");
          if (m[1] === "textContains") preds.push(`contains(@text, ${lit(val)})`);
          else if (m[1] === "descriptionContains") preds.push(`contains(@content-desc, ${lit(val)})`);
          else preds.push(`${map[m[1]]}=${lit(val)}`);
        }
        if (!preds.length) throw new Error(`Unsupported UiSelector: ${v}`);
        const inst = v.match(/\.instance\((\d+)\)/);
        return inst ? `(//*[${preds.join(" and ")}])[${Number(inst[1]) + 1}]` : `//*[${preds.join(" and ")}]`;
      }
      case "-ios predicate string": {
        const m = v.match(/^\s*(label|name|value)\s*==\s*"((?:[^"\\]|\\.)*)"\s*$/);
        if (!m) throw new Error(`Unsupported predicate: ${v}`);
        return `//*[@${m[1]}=${lit(m[2].replace(/\\(.)/g, "$1"))}]`;
      }
      default:
        throw new Error(`Unsupported locator strategy: ${loc.strategy}`);
    }
  }
  function boundsOfEl(el) {
    const b = el.getAttribute("bounds");
    if (b) {
      const m = b.match(/\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/);
      if (m) return { x: +m[1], y: +m[2], w: m[3] - m[1], h: m[4] - m[2] };
    }
    if (el.hasAttribute("x")) return { x: +el.getAttribute("x"), y: +el.getAttribute("y"), w: +el.getAttribute("width"), h: +el.getAttribute("height") };
    return null;
  }
  function locateIndexes(xml, loc, platform) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("The page source could not be parsed.");
    const all = Array.from(doc.getElementsByTagName("*"));
    const res = doc.evaluate(locatorToXpath(loc, platform), doc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    const out = [];
    for (let i = 0; i < res.snapshotLength; i++) {
      const k = all.indexOf(res.snapshotItem(i));
      if (k >= 0) out.push(k);
    }
    return out;
  }
  function locate(xml, loc, platform) {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const res = doc.evaluate(locatorToXpath(loc, platform), doc, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    const out = [];
    for (let i = 0; i < res.snapshotLength; i++) {
      const el = res.snapshotItem(i);
      const attrs = {};
      for (const a of el.attributes) attrs[a.name] = a.value;
      out.push({ bounds: boundsOfEl(el), text: attrs.text || attrs.label || attrs.value || attrs["content-desc"] || attrs.name || "", attrs });
    }
    return out;
  }
  var XmlDriver = class {
    constructor() {
      this.platform = "android";
      this.lastSize = null;
    }
    async findAll(loc) {
      return locate(await this.source(), loc, this.platform);
    }
    async waitFor(loc, timeout = 1e4) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        const found = (await this.findAll(loc)).filter((e) => e.bounds && e.bounds.w > 0 && e.bounds.h > 0);
        if (found.length) return found[0];
        await sleep(250);
      }
      throw new Error(`Element not found within ${timeout / 1e3}s: ${loc.strategy} = ${loc.value}`);
    }
    center(b) {
      return { x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) };
    }
    // `el`: the element just found while resolving the step (saves reading the screen again)
    async clickEl(loc, el) {
      const e = el && el.bounds ? el : await this.waitFor(loc);
      const c = this.center(e.bounds);
      await this.tap(c.x, c.y);
    }
    async typeEl(loc, text, el) {
      const e = el && el.bounds ? el : await this.waitFor(loc);
      const c = this.center(e.bounds);
      await this.tap(c.x, c.y);
      await sleep(this.fast ? 120 : 300);
      const current = e.attrs.text || "";
      if (current) await this.clearText(current.length + 2);
      await this.inputText(text);
    }
    async textOf(loc, el) {
      return el && el.bounds ? el.text : (await this.waitFor(loc)).text;
    }
    /** Android permission / system dialogs, read from the screen layout. */
    async alertText() {
      const xml = await this.source();
      if (!/permissioncontroller|android:id\/(alertTitle|message)/.test(xml)) return null;
      const hits = locate(xml, { strategy: "xpath", value: '//*[contains(@resource-id,"permission_message") or @resource-id="android:id/message" or @resource-id="android:id/alertTitle"]' }, "android");
      return hits.length ? hits.map((h) => h.text).filter(Boolean).join(" ") || "System dialog" : null;
    }
    async acceptAlert() {
      const xml = await this.source();
      const btn = locate(xml, { strategy: "xpath", value: '//*[@clickable="true" and (contains(@resource-id,"allow_foreground_only_button") or contains(@resource-id,"allow_button") or contains(@resource-id,"permission_allow") or @resource-id="android:id/button1")]' }, "android")[0];
      if (!btn || !btn.bounds) throw new Error("Could not find an Allow / OK button");
      const c = this.center(btn.bounds);
      await this.tap(c.x, c.y);
    }
  };

  // extension/src/drivers/usb.js
  var import_apk_label = __toESM(require_apk_label());

  // node_modules/@yume-chan/scrcpy/esm/base/audio.js
  var ScrcpyAudioCodec = class _ScrcpyAudioCodec {
    static Opus = /* @__PURE__ */ new _ScrcpyAudioCodec("opus", 1869641075, "audio/opus", "opus");
    static Aac = /* @__PURE__ */ new _ScrcpyAudioCodec("aac", 6381923, "audio/aac", "mp4a.66");
    static Flac = /* @__PURE__ */ new _ScrcpyAudioCodec("flac", 1718378851, "audio/flac", "flac");
    static Raw = /* @__PURE__ */ new _ScrcpyAudioCodec("raw", 7496055, "audio/raw", "");
    optionValue;
    metadataValue;
    mimeType;
    webCodecId;
    constructor(optionValue, metadataValue, mimeType, webCodecId) {
      this.optionValue = optionValue;
      this.metadataValue = metadataValue;
      this.mimeType = mimeType;
      this.webCodecId = webCodecId;
    }
    toOptionValue() {
      return this.optionValue;
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/base/control-message-type.js
  var ScrcpyControlMessageType = {
    InjectKeyCode: 0,
    InjectText: 1,
    InjectTouch: 2,
    InjectScroll: 3,
    BackOrScreenOn: 4,
    ExpandNotificationPanel: 5,
    ExpandSettingPanel: 6,
    CollapseNotificationPanel: 7,
    GetClipboard: 8,
    SetClipboard: 9,
    SetDisplayPower: 10,
    RotateDevice: 11,
    UHidCreate: 12,
    UHidInput: 13,
    UHidDestroy: 14,
    OpenHardKeyboardSettings: 15,
    StartApp: 16,
    ResetVideo: 17
  };

  // node_modules/@yume-chan/scrcpy/esm/base/device-message.js
  var ScrcpyDeviceMessageParsers = class {
    #parsers = [];
    get parsers() {
      return this.#parsers;
    }
    #add(id, parser) {
      if (this.#parsers[id]) {
        throw new Error(`Duplicate parser for id ${id}`);
      }
      this.#parsers[id] = parser;
    }
    add(parser) {
      if (Array.isArray(parser.id)) {
        for (const id of parser.id) {
          this.#add(id, parser);
        }
      } else {
        this.#add(parser.id, parser);
      }
      return parser;
    }
    async parse(id, stream) {
      const parser = this.#parsers[id];
      if (!parser) {
        throw new Error(`Unknown device message id ${id}`);
      }
      return parser.parse(id, stream);
    }
    close() {
      for (const parser of this.#parsers) {
        parser.close();
      }
    }
    error(e) {
      for (const parser of this.#parsers) {
        parser.error(e);
      }
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/base/option-value.js
  function isScrcpyOptionValue(value) {
    return typeof value === "object" && value !== null && "toOptionValue" in value && typeof value.toOptionValue === "function";
  }
  function toScrcpyOptionValue(value, empty) {
    if (isScrcpyOptionValue(value)) {
      value = value.toOptionValue();
    }
    if (value === void 0) {
      return empty;
    }
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      throw new TypeError(`Invalid option value: ${JSON.stringify(value)}`);
    }
    return value.toString();
  }

  // node_modules/@yume-chan/scrcpy/esm/base/video.js
  var ScrcpyVideoCodecId = {
    H264: 1748121140,
    H265: 1748121141,
    AV1: 6387249
  };

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/index.js
  var impl_exports = {};
  __export(impl_exports, {
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes,
    Crop: () => Crop,
    Defaults: () => Defaults,
    InjectScrollControlMessage: () => InjectScrollControlMessage,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    ScrollController: () => ScrollController,
    SerializeOrder: () => SerializeOrder,
    SetClipboardControlMessage: () => SetClipboardControlMessage,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation,
    createMediaStreamTransformer: () => createMediaStreamTransformer,
    createScrollController: () => createScrollController,
    parseDisplay: () => parseDisplay,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays
  });

  // node_modules/@yume-chan/scrcpy/esm/android/key-event.js
  var AndroidKeyEventAction = {
    Down: 0,
    Up: 1
  };
  var AndroidKeyCode = {
    AndroidHome: 3,
    AndroidBack: 4,
    AndroidCall: 5,
    AndroidEndCall: 6,
    Digit0: 7,
    Digit1: 8,
    Digit2: 9,
    Digit3: 10,
    Digit4: 11,
    Digit5: 12,
    Digit6: 13,
    Digit7: 14,
    Digit8: 15,
    Digit9: 16,
    /**
     * '*' key.
     */
    Star: 17,
    // Name not verified
    /**
     * '#' key.
     */
    Pound: 18,
    // Name not verified
    /**
     * Directional Pad Up key.
     */
    ArrowUp: 19,
    /**
     * Directional Pad Down key.
     */
    ArrowDown: 20,
    /**
     * Directional Pad Left key.
     */
    ArrowLeft: 21,
    /**
     * Directional Pad Right key.
     */
    ArrowRight: 22,
    /**
     * Directional Pad Center key.
     */
    AndroidDPadCenter: 23,
    VolumeUp: 24,
    // Name not verified
    VolumeDown: 25,
    // Name not verified
    Power: 26,
    // Name not verified
    AndroidCamera: 27,
    Clear: 28,
    // Name not verified
    KeyA: 29,
    KeyB: 30,
    KeyC: 31,
    KeyD: 32,
    KeyE: 33,
    KeyF: 34,
    KeyG: 35,
    KeyH: 36,
    KeyI: 37,
    KeyJ: 38,
    KeyK: 39,
    KeyL: 40,
    KeyM: 41,
    KeyN: 42,
    KeyO: 43,
    KeyP: 44,
    KeyQ: 45,
    KeyR: 46,
    KeyS: 47,
    KeyT: 48,
    KeyU: 49,
    KeyV: 50,
    KeyW: 51,
    KeyX: 52,
    KeyY: 53,
    KeyZ: 54,
    Comma: 55,
    Period: 56,
    AltLeft: 57,
    AltRight: 58,
    ShiftLeft: 59,
    ShiftRight: 60,
    Tab: 61,
    Space: 62,
    AndroidSymbol: 63,
    AndroidExplorer: 64,
    AndroidEnvelope: 65,
    Enter: 66,
    Backspace: 67,
    Backquote: 68,
    Minus: 69,
    Equal: 70,
    BracketLeft: 71,
    BracketRight: 72,
    Backslash: 73,
    Semicolon: 74,
    Quote: 75,
    Slash: 76,
    At: 77,
    // Name not verified
    AndroidNum: 78,
    AndroidHeadsetHook: 79,
    /**
     * Camera Focus key。
     */
    AndroidFocus: 80,
    Plus: 81,
    // Name not verified
    ContextMenu: 82,
    AndroidNotification: 83,
    AndroidSearch: 84,
    PageUp: 92,
    PageDown: 93,
    Escape: 111,
    Delete: 112,
    ControlLeft: 113,
    ControlRight: 114,
    CapsLock: 115,
    ScrollLock: 116,
    MetaLeft: 117,
    MetaRight: 118,
    AndroidFunction: 119,
    PrintScreen: 120,
    Pause: 121,
    Home: 122,
    End: 123,
    Insert: 124,
    AndroidForward: 125,
    F1: 131,
    F2: 132,
    F3: 133,
    F4: 134,
    F5: 135,
    F6: 136,
    F7: 137,
    F8: 138,
    F9: 139,
    F10: 140,
    F11: 141,
    F12: 142,
    NumLock: 143,
    Numpad0: 144,
    Numpad1: 145,
    Numpad2: 146,
    Numpad3: 147,
    Numpad4: 148,
    Numpad5: 149,
    Numpad6: 150,
    Numpad7: 151,
    Numpad8: 152,
    Numpad9: 153,
    NumpadDivide: 154,
    NumpadMultiply: 155,
    NumpadSubtract: 156,
    NumpadAdd: 157,
    NumpadDecimal: 158,
    NumpadComma: 159,
    // Name not verified
    NumpadEnter: 160,
    NumpadEquals: 161,
    // Name not verified
    NumpadLeftParen: 162,
    // Name not verified
    NumpadRightParen: 163,
    // Name not verified
    VolumeMute: 164,
    // Name not verified
    AndroidAppSwitch: 187,
    // Name not verified
    AndroidCut: 277,
    AndroidCopy: 278,
    AndroidPaste: 279
  };

  // node_modules/@yume-chan/scrcpy/esm/android/motion-event.js
  var AndroidMotionEventAction = {
    Down: 0,
    Up: 1,
    Move: 2,
    Cancel: 3,
    Outside: 4,
    PointerDown: 5,
    PointerUp: 6,
    HoverMove: 7,
    Scroll: 8,
    HoverEnter: 9,
    HoverExit: 10,
    ButtonPress: 11,
    ButtonRelease: 12
  };

  // node_modules/@yume-chan/scrcpy/esm/control/empty.js
  var EmptyControlMessage = struct({ type: u8 }, { littleEndian: false });

  // node_modules/@yume-chan/scrcpy/esm/control/inject-key-code.js
  var ScrcpyInjectKeyCodeControlMessage = /* @__PURE__ */ (() => struct({
    type: u8(ScrcpyControlMessageType.InjectKeyCode),
    action: u8(),
    keyCode: u32(),
    repeat: u32,
    metaState: u32()
  }, { littleEndian: false }))();

  // node_modules/@yume-chan/scrcpy/esm/control/inject-text.js
  var ScrcpyInjectTextControlMessage = struct({ type: u8, text: string(u32) }, { littleEndian: false });

  // node_modules/@yume-chan/scrcpy/esm/control/message-type-map.js
  var ScrcpyControlMessageTypeMap = class {
    #types;
    constructor(options) {
      this.#types = options.controlMessageTypes;
    }
    get(type) {
      const value = this.#types.indexOf(type);
      if (value === -1) {
        throw new TypeError("Invalid or unsupported control message type");
      }
      return value;
    }
    fillMessageType(message, type) {
      message.type = this.get(type);
      return message;
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/control/set-screen-power-mode.js
  var ScrcpySetDisplayPowerControlMessage = struct({ type: u8, mode: u8() }, { littleEndian: false });

  // node_modules/@yume-chan/scrcpy/esm/control/start-app.js
  var ScrcpyStartAppControlMessage = struct({
    type: u8,
    name: string(u8)
  }, { littleEndian: false });

  // node_modules/@yume-chan/scrcpy/esm/control/uhid.js
  var ScrcpyUHidInputControlMessage = /* @__PURE__ */ (() => struct({
    type: u8(ScrcpyControlMessageType.UHidInput),
    id: u16,
    data: buffer(u16)
  }, { littleEndian: false }))();
  var ScrcpyUHidDestroyControlMessage = struct({ type: u8, id: u16 }, { littleEndian: false });

  // node_modules/@yume-chan/scrcpy/esm/control/serializer.js
  var ScrcpyControlMessageSerializer = class {
    #options;
    #typeMap;
    #scrollController;
    constructor(options) {
      this.#options = options;
      this.#typeMap = new ScrcpyControlMessageTypeMap(options);
      this.#scrollController = options.createScrollController();
    }
    injectKeyCode(message) {
      return ScrcpyInjectKeyCodeControlMessage.serialize(this.#typeMap.fillMessageType(message, ScrcpyControlMessageType.InjectKeyCode));
    }
    injectText(text) {
      return ScrcpyInjectTextControlMessage.serialize({
        text,
        type: this.#typeMap.get(ScrcpyControlMessageType.InjectText)
      });
    }
    /**
     * `pressure` is a float value between 0 and 1.
     */
    injectTouch(message) {
      return this.#options.serializeInjectTouchControlMessage(this.#typeMap.fillMessageType(message, ScrcpyControlMessageType.InjectTouch));
    }
    /**
     * `scrollX` and `scrollY` are float values between 0 and 1.
     */
    injectScroll(message) {
      return this.#scrollController.serializeScrollMessage(this.#typeMap.fillMessageType(message, ScrcpyControlMessageType.InjectScroll));
    }
    backOrScreenOn(action) {
      return this.#options.serializeBackOrScreenOnControlMessage({
        action,
        type: this.#typeMap.get(ScrcpyControlMessageType.BackOrScreenOn)
      });
    }
    setDisplayPower(mode) {
      return ScrcpySetDisplayPowerControlMessage.serialize({
        mode,
        type: this.#typeMap.get(ScrcpyControlMessageType.SetDisplayPower)
      });
    }
    expandNotificationPanel() {
      return EmptyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.ExpandNotificationPanel)
      });
    }
    expandSettingPanel() {
      return EmptyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.ExpandSettingPanel)
      });
    }
    collapseNotificationPanel() {
      return EmptyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.CollapseNotificationPanel)
      });
    }
    rotateDevice() {
      return EmptyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.RotateDevice)
      });
    }
    setClipboard(message) {
      return this.#options.serializeSetClipboardControlMessage({
        ...message,
        type: this.#typeMap.get(ScrcpyControlMessageType.SetClipboard)
      });
    }
    uHidCreate(message) {
      if (!this.#options.serializeUHidCreateControlMessage) {
        throw new Error("UHid not supported");
      }
      return this.#options.serializeUHidCreateControlMessage(this.#typeMap.fillMessageType(message, ScrcpyControlMessageType.UHidCreate));
    }
    uHidInput(message) {
      return ScrcpyUHidInputControlMessage.serialize(this.#typeMap.fillMessageType(message, ScrcpyControlMessageType.UHidInput));
    }
    uHidDestroy(id) {
      return ScrcpyUHidDestroyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.UHidDestroy),
        id
      });
    }
    startApp(name, options) {
      if (options?.searchByName) {
        name = "?" + name;
      }
      if (options?.forceStop) {
        name = "+" + name;
      }
      return ScrcpyStartAppControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.StartApp),
        name
      });
    }
    resetVideo() {
      return EmptyControlMessage.serialize({
        type: this.#typeMap.get(ScrcpyControlMessageType.ResetVideo)
      });
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/control/writer.js
  var ScrcpyControlMessageWriter = class {
    #writer;
    #serializer;
    constructor(writer, options) {
      this.#writer = writer;
      this.#serializer = new ScrcpyControlMessageSerializer(options);
    }
    write(message) {
      return Consumable.WritableStream.write(this.#writer, message);
    }
    injectKeyCode(message) {
      return this.write(this.#serializer.injectKeyCode(message));
    }
    injectText(text) {
      return this.write(this.#serializer.injectText(text));
    }
    /**
     * `pressure` is a float value between 0 and 1.
     */
    injectTouch(message) {
      return this.write(this.#serializer.injectTouch(message));
    }
    /**
     * `scrollX` and `scrollY` are float values between 0 and 1.
     */
    async injectScroll(message) {
      const data = this.#serializer.injectScroll(message);
      if (data) {
        await this.write(data);
      }
    }
    async backOrScreenOn(action) {
      const data = this.#serializer.backOrScreenOn(action);
      if (data) {
        await this.write(data);
      }
    }
    setScreenPowerMode(mode) {
      return this.write(this.#serializer.setDisplayPower(mode));
    }
    expandNotificationPanel() {
      return this.write(this.#serializer.expandNotificationPanel());
    }
    expandSettingPanel() {
      return this.write(this.#serializer.expandSettingPanel());
    }
    collapseNotificationPanel() {
      return this.write(this.#serializer.collapseNotificationPanel());
    }
    rotateDevice() {
      return this.write(this.#serializer.rotateDevice());
    }
    async setClipboard(message) {
      const result = this.#serializer.setClipboard(message);
      if (result instanceof Uint8Array) {
        await this.write(result);
      } else {
        await this.write(result[0]);
        await result[1];
      }
    }
    uHidCreate(message) {
      return this.write(this.#serializer.uHidCreate(message));
    }
    uHidInput(message) {
      return this.write(this.#serializer.uHidInput(message));
    }
    uHidDestroy(id) {
      return this.write(this.#serializer.uHidDestroy(id));
    }
    startApp(name, options) {
      return this.write(this.#serializer.startApp(name, options));
    }
    resetVideo() {
      return this.write(this.#serializer.resetVideo());
    }
    releaseLock() {
      this.#writer.releaseLock();
    }
    async close() {
      await this.#writer.close();
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/back-or-screen-on.js
  var BackOrScreenOnControlMessage = EmptyControlMessage;
  function serializeBackOrScreenOnControlMessage(message) {
    if (message.action === AndroidKeyEventAction.Down) {
      return BackOrScreenOnControlMessage.serialize(message);
    }
    return void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/clipboard-stream.js
  var ClipboardDeviceMessage = struct({ content: string(u32) }, { littleEndian: false });
  var ClipboardStream = class extends PushReadableStream {
    #controller;
    id = 0;
    constructor() {
      let controller;
      super((controller_) => {
        controller = controller_;
      });
      this.#controller = controller;
    }
    async parse(_id, stream) {
      const message = await ClipboardDeviceMessage.deserialize(stream);
      await this.#controller.enqueue(message.content);
    }
    close() {
      this.#controller.close();
    }
    error(e) {
      this.#controller.error(e);
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/control-message-types.js
  var ControlMessageTypes = /* @__PURE__ */ (() => [
    /*  0 */
    ScrcpyControlMessageType.InjectKeyCode,
    /*  1 */
    ScrcpyControlMessageType.InjectText,
    /*  2 */
    ScrcpyControlMessageType.InjectTouch,
    /*  3 */
    ScrcpyControlMessageType.InjectScroll,
    /*  4 */
    ScrcpyControlMessageType.BackOrScreenOn,
    /*  5 */
    ScrcpyControlMessageType.ExpandNotificationPanel,
    /*  6 */
    ScrcpyControlMessageType.CollapseNotificationPanel,
    /*  7 */
    ScrcpyControlMessageType.GetClipboard,
    /*  8 */
    ScrcpyControlMessageType.SetClipboard,
    /*  9 */
    ScrcpyControlMessageType.SetDisplayPower,
    /* 10 */
    ScrcpyControlMessageType.RotateDevice
  ])();

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/init.js
  var VideoOrientation = {
    Unlocked: -1,
    Portrait: 0,
    Landscape: 1,
    PortraitFlipped: 2,
    LandscapeFlipped: 3
  };
  function toDashCase(input) {
    return input.replace(/([A-Z])/g, "-$1").toLowerCase();
  }
  var CodecOptionTypes = {
    repeatPreviousFrameAfter: "long",
    maxPtsGapToEncoder: "long"
  };
  var CodecOptions = class _CodecOptions {
    static Empty = /* @__PURE__ */ new _CodecOptions();
    options;
    constructor(options = {}) {
      for (const [key, value] of Object.entries(options)) {
        if (value === void 0) {
          continue;
        }
        if (typeof value !== "number") {
          throw new Error(`Invalid option value for ${key}: ${String(value)}`);
        }
      }
      this.options = options;
    }
    toOptionValue() {
      const entries = Object.entries(this.options).filter(([, value]) => value !== void 0);
      if (entries.length === 0) {
        return void 0;
      }
      return entries.map(([key, value]) => {
        let result = toDashCase(key);
        const type = CodecOptionTypes[key];
        if (type) {
          result += `:${type}`;
        }
        result += `=${value}`;
        return result;
      }).join(",");
    }
  };
  var Crop = class {
    width;
    height;
    x;
    y;
    constructor(width, height, x, y) {
      this.width = width;
      this.height = height;
      this.x = x;
      this.y = y;
    }
    toOptionValue() {
      return `${this.width}:${this.height}:${this.x}:${this.y}`;
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/defaults.js
  var Defaults = {
    logLevel: "debug",
    maxSize: 0,
    bitRate: 8e6,
    maxFps: 0,
    lockVideoOrientation: VideoOrientation.Unlocked,
    tunnelForward: false,
    crop: void 0,
    sendFrameMeta: true,
    control: true,
    displayId: 0,
    showTouches: false,
    stayAwake: false,
    codecOptions: void 0
  };

  // node_modules/@yume-chan/scrcpy/esm/utils/clamp.js
  function clamp(value, min, max) {
    if (value < min) {
      return min;
    }
    if (value > max) {
      return max;
    }
    return value;
  }

  // node_modules/@yume-chan/scrcpy/esm/utils/constants.js
  var DefaultServerPath = "/data/local/tmp/scrcpy-server.jar";

  // node_modules/@yume-chan/scrcpy/esm/utils/omit.js
  // @__NO_SIDE_EFFECTS__
  function omit(value, ...keys) {
    return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/inject-touch.js
  var UnsignedFloat = field(2, "byob", (source, { buffer: buffer2, index, littleEndian }) => {
    source = clamp(source, -1, 1);
    source = source === 1 ? 65535 : source * 65536;
    setUint16(buffer2, index, source, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(2));
    const value = getUint16(data, 0, littleEndian);
    return value === 65535 ? 1 : value / 65536;
  });
  var PointerId = {
    Mouse: -1n,
    Finger: -2n,
    VirtualMouse: -3n,
    VirtualFinger: -4n
  };
  var InjectTouchControlMessage = struct({
    type: u8,
    action: u8(),
    pointerId: u64,
    pointerX: u32,
    pointerY: u32,
    videoWidth: u16,
    videoHeight: u16,
    pressure: UnsignedFloat,
    buttons: u32
  }, { littleEndian: false });
  function serializeInjectTouchControlMessage(message) {
    return InjectTouchControlMessage.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/media-stream-transformer.js
  var MediaStreamRawPacket = struct({ pts: u64, data: buffer(u32) }, { littleEndian: false });
  var PtsConfig = 1n << 63n;
  function createMediaStreamTransformer(options) {
    if (!options.sendFrameMeta) {
      return new TransformStream({
        transform(chunk, controller) {
          controller.enqueue({
            type: "data",
            data: chunk
          });
        }
      });
    }
    const deserializeStream = new StructDeserializeStream(MediaStreamRawPacket);
    return {
      writable: deserializeStream.writable,
      readable: deserializeStream.readable.pipeThrough(new TransformStream({
        transform(packet, controller) {
          if (packet.pts === PtsConfig) {
            controller.enqueue({
              type: "configuration",
              data: packet.data
            });
            return;
          }
          controller.enqueue({
            type: "data",
            pts: packet.pts,
            data: packet.data
          });
        }
      }))
    };
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/parse-display.js
  function parseDisplay(line) {
    const match = line.match(/^\s+scrcpy --display (\d+)$/);
    if (match) {
      return {
        id: Number.parseInt(match[1], 10)
      };
    }
    return void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/parse-video-stream-metadata.js
  async function readString(stream, maxLength) {
    const buffer2 = await stream.readExactly(maxLength);
    return decodeUtf8(buffer2.subarray(0, buffer2.indexOf(0)));
  }
  async function readU16(stream) {
    const buffer2 = await stream.readExactly(2);
    return getUint16BigEndian(buffer2, 0);
  }
  async function readU32(stream) {
    const buffer2 = await stream.readExactly(4);
    return getUint32BigEndian(buffer2, 0);
  }
  async function parseVideoStreamMetadata(stream) {
    const buffered = new BufferedReadableStream(stream);
    const metadata = {
      codec: ScrcpyVideoCodecId.H264
    };
    metadata.deviceName = await readString(buffered, 64);
    metadata.width = await readU16(buffered);
    metadata.height = await readU16(buffered);
    return { stream: buffered.release(), metadata };
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/scroll-controller.js
  var InjectScrollControlMessage = struct({
    type: u8,
    pointerX: u32,
    pointerY: u32,
    videoWidth: u16,
    videoHeight: u16,
    scrollX: s32,
    scrollY: s32
  }, { littleEndian: false });
  var ScrollController = class {
    #accumulatedX = 0;
    #accumulatedY = 0;
    processMessage(message) {
      if (message.scrollX) {
        if (Math.sign(message.scrollX) !== Math.sign(this.#accumulatedX)) {
          this.#accumulatedX = message.scrollX;
        } else {
          this.#accumulatedX += message.scrollX;
        }
      }
      if (message.scrollY) {
        if (Math.sign(message.scrollY) !== Math.sign(this.#accumulatedY)) {
          this.#accumulatedY = message.scrollY;
        } else {
          this.#accumulatedY += message.scrollY;
        }
      }
      const integerX = this.#accumulatedX | 0;
      this.#accumulatedX -= integerX;
      const integerY = this.#accumulatedY | 0;
      this.#accumulatedY -= integerY;
      if (integerX === 0 && integerY === 0) {
        return void 0;
      }
      message.scrollX = integerX;
      message.scrollY = integerY;
      return message;
    }
    serializeScrollMessage(message) {
      const processed = this.processMessage(message);
      if (!processed) {
        return void 0;
      }
      return InjectScrollControlMessage.serialize(processed);
    }
  };
  function createScrollController() {
    return new ScrollController();
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/serialize-order.js
  var SerializeOrder = [
    "logLevel",
    "maxSize",
    "bitRate",
    "maxFps",
    "lockVideoOrientation",
    "tunnelForward",
    "crop",
    "sendFrameMeta",
    "control",
    "displayId",
    "showTouches",
    "stayAwake",
    "codecOptions"
  ];

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/serialize.js
  function serialize(options, order) {
    return order.map((key) => toScrcpyOptionValue(options[key], "-"));
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/set-clipboard.js
  var SetClipboardControlMessage = struct({ type: u8, content: string(u32) }, { littleEndian: false });
  function serializeSetClipboardControlMessage(message) {
    return SetClipboardControlMessage.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/1_15/impl/set-list-display.js
  function setListDisplays(options) {
    options.displayId = -1;
  }

  // node_modules/@yume-chan/scrcpy/esm/1_17/impl/index.js
  var impl_exports2 = {};
  __export(impl_exports2, {
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes,
    Crop: () => Crop,
    Defaults: () => Defaults2,
    EncoderRegex: () => EncoderRegex,
    InjectScrollControlMessage: () => InjectScrollControlMessage,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    ScrollController: () => ScrollController,
    SerializeOrder: () => SerializeOrder2,
    SetClipboardControlMessage: () => SetClipboardControlMessage,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation,
    createMediaStreamTransformer: () => createMediaStreamTransformer,
    createScrollController: () => createScrollController,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_17/impl/defaults.js
  var Defaults2 = /* @__PURE__ */ (() => ({
    ...impl_exports.Defaults,
    encoderName: void 0
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_17/impl/parse-encoder.js
  function parseEncoder(line, encoderNameRegex) {
    const match = line.match(encoderNameRegex);
    if (match) {
      return { type: "video", name: match[1] };
    }
    return void 0;
  }
  var EncoderRegex = /^\s+scrcpy --encoder-name '([^']+)'$/;

  // node_modules/@yume-chan/scrcpy/esm/1_17/impl/serialize-order.js
  var SerializeOrder2 = /* @__PURE__ */ (() => [
    ...impl_exports.SerializeOrder,
    "encoderName"
  ])();

  // node_modules/@yume-chan/scrcpy/esm/1_17/impl/set-list-encoder.js
  function setListEncoders(options) {
    options.encoderName = "_";
  }

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/index.js
  var impl_exports3 = {};
  __export(impl_exports3, {
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults3,
    EncoderRegex: () => EncoderRegex2,
    InjectScrollControlMessage: () => InjectScrollControlMessage,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    ScrollController: () => ScrollController,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer,
    createScrollController: () => createScrollController,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/back-or-screen-on.js
  var BackOrScreenOnControlMessage2 = extend(impl_exports2.BackOrScreenOnControlMessage, { action: u8() });
  function serializeBackOrScreenOnControlMessage2(message) {
    return BackOrScreenOnControlMessage2.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/control-message-types.js
  var ControlMessageTypes2 = /* @__PURE__ */ (() => {
    const result = impl_exports2.ControlMessageTypes.slice();
    result.splice(6, 0, ScrcpyControlMessageType.ExpandSettingPanel);
    return result;
  })();

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/init.js
  var VideoOrientation2 = {
    Initial: -2,
    Unlocked: -1,
    Portrait: 0,
    Landscape: 1,
    PortraitFlipped: 2,
    LandscapeFlipped: 3
  };

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/defaults.js
  var Defaults3 = /* @__PURE__ */ (() => ({
    ...impl_exports2.Defaults,
    logLevel: "debug",
    lockVideoOrientation: VideoOrientation2.Unlocked,
    powerOffOnClose: false
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/parse-encoder.js
  var EncoderRegex2 = /^\s+scrcpy --encoder '([^']+)'$/;

  // node_modules/@yume-chan/scrcpy/esm/1_18/impl/serialize-order.js
  var SerializeOrder3 = /* @__PURE__ */ (() => [
    ...impl_exports2.SerializeOrder,
    "powerOffOnClose"
  ])();

  // node_modules/@yume-chan/scrcpy/esm/1_21/impl/index.js
  var impl_exports4 = {};
  __export(impl_exports4, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults4,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    ScrollController: () => ScrollController,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer,
    createScrollController: () => createScrollController,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_21/impl/defaults.js
  var Defaults4 = /* @__PURE__ */ (() => ({
    ...impl_exports3.Defaults,
    clipboardAutosync: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_21/impl/parse-encoder.js
  var EncoderRegex3 = /^\s+scrcpy --encoder-name '([^']+)'$/;

  // node_modules/@yume-chan/scrcpy/esm/1_21/impl/serialize.js
  function toSnakeCase(input) {
    return input.replace(/([A-Z])/g, "_$1").toLowerCase();
  }
  function serialize2(options, defaults) {
    const result = [];
    for (const [key, value] of Object.entries(options)) {
      const serializedValue = toScrcpyOptionValue(value, void 0);
      if (serializedValue === void 0) {
        continue;
      }
      const defaultValue = toScrcpyOptionValue(defaults[key], void 0);
      if (serializedValue === defaultValue) {
        continue;
      }
      result.push(`${toSnakeCase(key)}=${serializedValue}`);
    }
    return result;
  }

  // node_modules/@yume-chan/scrcpy/esm/1_21/impl/set-clipboard.js
  var AckClipboardDeviceMessage = struct({ sequence: u64 }, { littleEndian: false });
  var SetClipboardControlMessage2 = struct({
    type: u8,
    sequence: u64,
    paste: u8(),
    content: string(u32)
  }, { littleEndian: false });
  var AckClipboardHandler = class {
    #resolvers = /* @__PURE__ */ new Map();
    #closed = false;
    id = 1;
    async parse(_id, stream) {
      const message = await AckClipboardDeviceMessage.deserialize(stream);
      const resolver = this.#resolvers.get(message.sequence);
      if (resolver) {
        resolver.resolve();
        this.#resolvers.delete(message.sequence);
      }
    }
    close() {
      for (const resolver of this.#resolvers.values()) {
        resolver.reject();
      }
      this.#resolvers.clear();
      this.#closed = true;
    }
    error(e) {
      for (const resolver of this.#resolvers.values()) {
        resolver.reject(e);
      }
      this.#resolvers.clear();
      this.#closed = true;
    }
    serializeSetClipboardControlMessage(message) {
      if (message.sequence === 0n) {
        return SetClipboardControlMessage2.serialize(message);
      }
      if (this.#closed) {
        throw new Error();
      }
      const resolver = new PromiseResolver();
      this.#resolvers.set(message.sequence, resolver);
      return [
        SetClipboardControlMessage2.serialize(message),
        resolver.promise
      ];
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/1_22/impl/index.js
  var impl_exports5 = {};
  __export(impl_exports5, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults5,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage2,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    ScrollController: () => ScrollController2,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer,
    createScrollController: () => createScrollController2,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata2,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_22/impl/defaults.js
  var Defaults5 = /* @__PURE__ */ (() => ({
    ...impl_exports4.Defaults,
    downsizeOnError: true,
    sendDeviceMeta: true,
    sendDummyByte: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_22/impl/parse-video-stream-metadata.js
  async function parseVideoStreamMetadata2(options, stream) {
    if (!options.sendDeviceMeta) {
      return { stream, metadata: { codec: ScrcpyVideoCodecId.H264 } };
    } else {
      return impl_exports4.parseVideoStreamMetadata(stream);
    }
  }

  // node_modules/@yume-chan/scrcpy/esm/1_22/impl/scroll-controller.js
  var InjectScrollControlMessage2 = extend(impl_exports4.InjectScrollControlMessage, { buttons: s32 });
  var ScrollController2 = class extends impl_exports4.ScrollController {
    serializeScrollMessage(message) {
      const processed = this.processMessage(message);
      if (!processed) {
        return void 0;
      }
      return InjectScrollControlMessage2.serialize(processed);
    }
  };
  function createScrollController2() {
    return new ScrollController2();
  }

  // node_modules/@yume-chan/scrcpy/esm/1_23/impl/index.js
  var impl_exports6 = {};
  __export(impl_exports6, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults6,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage2,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController2,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController2,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata2,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_23/impl/defaults.js
  var Defaults6 = /* @__PURE__ */ (() => ({
    ...impl_exports5.Defaults,
    cleanup: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_23/impl/media-stream-transformer.js
  var PtsKeyframe = 1n << 62n;
  function createMediaStreamTransformer2(options) {
    if (!options.sendFrameMeta) {
      return new TransformStream({
        transform(chunk, controller) {
          controller.enqueue({
            type: "data",
            data: chunk
          });
        }
      });
    }
    const deserializeStream = new StructDeserializeStream(impl_exports5.MediaStreamRawPacket);
    return {
      writable: deserializeStream.writable,
      readable: deserializeStream.readable.pipeThrough(new TransformStream({
        transform(packet, controller) {
          if (packet.pts === impl_exports5.PtsConfig) {
            controller.enqueue({
              type: "configuration",
              data: packet.data
            });
            return;
          }
          if (packet.pts & PtsKeyframe) {
            controller.enqueue({
              type: "data",
              keyframe: true,
              pts: packet.pts & ~PtsKeyframe,
              data: packet.data
            });
            return;
          }
          controller.enqueue({
            type: "data",
            keyframe: false,
            pts: packet.pts,
            data: packet.data
          });
        }
      }))
    };
  }

  // node_modules/@yume-chan/scrcpy/esm/1_24/impl/defaults.js
  var Defaults7 = /* @__PURE__ */ (() => ({
    ...impl_exports6.Defaults,
    powerOn: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/1_25/impl/index.js
  var impl_exports7 = {};
  __export(impl_exports7, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults7,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseDisplay: () => parseDisplay,
    parseEncoder: () => parseEncoder,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata2,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays,
    setListEncoders: () => setListEncoders
  });

  // node_modules/@yume-chan/scrcpy/esm/1_25/impl/scroll-controller.js
  var SignedFloat = field(2, "byob", (value, { buffer: buffer2, index, littleEndian }) => {
    value = clamp(value, -1, 1);
    value = value === 1 ? 32767 : value * 32768;
    setInt16(buffer2, index, value, littleEndian);
  }, function* (then, reader, { littleEndian }) {
    const data = yield* then(reader.readExactly(2));
    const value = getInt16(data, 0, littleEndian);
    return value === 32767 ? 1 : value / 32768;
  });
  var InjectScrollControlMessage3 = /* @__PURE__ */ (() => struct({
    type: u8(ScrcpyControlMessageType.InjectScroll),
    pointerX: u32,
    pointerY: u32,
    videoWidth: u16,
    videoHeight: u16,
    scrollX: SignedFloat,
    scrollY: SignedFloat,
    buttons: u32
  }, { littleEndian: false }))();
  var ScrollController3 = class {
    serializeScrollMessage(message) {
      return InjectScrollControlMessage3.serialize(message);
    }
  };
  function createScrollController3() {
    return new ScrollController3();
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/index.js
  var impl_exports8 = {};
  __export(impl_exports8, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults8,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay2,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/defaults.js
  var Defaults8 = /* @__PURE__ */ (() => ({
    ...omit(impl_exports7.Defaults, "bitRate", "codecOptions", "encoderName"),
    scid: void 0,
    videoCodec: "h264",
    videoBitRate: 8e6,
    videoCodecOptions: void 0,
    videoEncoder: void 0,
    audio: true,
    audioCodec: "opus",
    audioBitRate: 128e3,
    audioCodecOptions: void 0,
    audioEncoder: void 0,
    listEncoders: false,
    listDisplays: false,
    sendCodecMeta: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/init.js
  var InstanceId = class _InstanceId {
    static NONE = /* @__PURE__ */ new _InstanceId(-1);
    static random() {
      return new _InstanceId(Math.random() * 2147483648 | 0);
    }
    value;
    constructor(value) {
      this.value = value;
    }
    toOptionValue() {
      if (this.value < 0) {
        return void 0;
      }
      return this.value.toString(16);
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/inject-touch.js
  var InjectTouchControlMessage2 = /* @__PURE__ */ (() => struct({
    type: u8(ScrcpyControlMessageType.InjectTouch),
    action: u8(),
    pointerId: u64,
    pointerX: u32,
    pointerY: u32,
    videoWidth: u16,
    videoHeight: u16,
    pressure: impl_exports7.UnsignedFloat,
    actionButton: u32,
    buttons: u32
  }, { littleEndian: false }))();
  function serializeInjectTouchControlMessage2(message) {
    return InjectTouchControlMessage2.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/parse-audio-stream-metadata.js
  async function parseAudioStreamMetadata(stream, options) {
    const buffered = new BufferedReadableStream(stream);
    const buffer2 = await buffered.readExactly(4);
    const codecMetadataValue = getUint32BigEndian(buffer2, 0);
    switch (codecMetadataValue) {
      case 0:
        return {
          type: "disabled"
        };
      case 1:
        return {
          type: "errored"
        };
    }
    if (options.sendCodecMeta) {
      let codec2;
      switch (codecMetadataValue) {
        case ScrcpyAudioCodec.Raw.metadataValue:
          codec2 = ScrcpyAudioCodec.Raw;
          break;
        case ScrcpyAudioCodec.Opus.metadataValue:
          codec2 = ScrcpyAudioCodec.Opus;
          break;
        case ScrcpyAudioCodec.Aac.metadataValue:
          codec2 = ScrcpyAudioCodec.Aac;
          break;
        case ScrcpyAudioCodec.Flac.metadataValue:
          codec2 = ScrcpyAudioCodec.Flac;
          break;
        default:
          throw new Error(`Unknown audio codec metadata value: ${codecMetadataValue}`);
      }
      return {
        type: "success",
        codec: codec2,
        stream: buffered.release()
      };
    }
    let codec;
    switch (options.audioCodec) {
      case "raw":
        codec = ScrcpyAudioCodec.Raw;
        break;
      case "opus":
        codec = ScrcpyAudioCodec.Opus;
        break;
      case "aac":
        codec = ScrcpyAudioCodec.Aac;
        break;
      case "flac":
        codec = ScrcpyAudioCodec.Flac;
        break;
      default:
        throw new Error(`Unknown audio codec metadata value: ${codecMetadataValue}`);
    }
    return {
      type: "success",
      codec,
      stream: new PushReadableStream(async (controller) => {
        await controller.enqueue(buffer2);
        const stream2 = buffered.release();
        const reader = stream2.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          await controller.enqueue(value);
        }
      })
    };
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/parse-display.js
  function parseDisplay2(line) {
    const match = line.match(/^\s+--display=(\d+)\s+\(([^)]+)\)$/);
    if (match) {
      const display = {
        id: Number.parseInt(match[1], 10)
      };
      if (match[2] !== "size unknown") {
        display.resolution = match[2];
      }
      return display;
    }
    return void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/parse-encoder.js
  var EncoderRegex4 = /^\s+--(video|audio)-codec=(\S+)\s+--\1-encoder='([^']+)'$/;
  function parseEncoder2(line) {
    const match = line.match(EncoderRegex4);
    return match ? {
      type: match[1],
      name: match[3],
      codec: match[2]
    } : void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/parse-video-stream-metadata.js
  function toCodecId(codec) {
    switch (codec) {
      case "h264":
        return ScrcpyVideoCodecId.H264;
      case "h265":
        return ScrcpyVideoCodecId.H265;
      case "av1":
        return ScrcpyVideoCodecId.AV1;
      default:
        throw new Error(`Unknown video codec: ${codec}`);
    }
  }
  async function parseAsync(options, stream) {
    const buffered = new BufferedReadableStream(stream);
    let deviceName;
    if (options.sendDeviceMeta) {
      deviceName = await impl_exports7.readString(buffered, 64);
    }
    let codec;
    let width;
    let height;
    if (options.sendCodecMeta) {
      codec = await impl_exports7.readU32(buffered);
      width = await impl_exports7.readU32(buffered);
      height = await impl_exports7.readU32(buffered);
    } else {
      codec = toCodecId(options.videoCodec);
    }
    return {
      stream: buffered.release(),
      metadata: { deviceName, codec, width, height }
    };
  }
  function parseVideoStreamMetadata3(options, stream) {
    if (!options.sendDeviceMeta && !options.sendCodecMeta) {
      return {
        stream,
        metadata: { codec: toCodecId(options.videoCodec) }
      };
    }
    return parseAsync(options, stream);
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/set-list-display.js
  function setListDisplays2(options) {
    options.listDisplays = true;
  }

  // node_modules/@yume-chan/scrcpy/esm/2_0/impl/set-list-encoder.js
  function setListEncoders2(options) {
    options.listEncoders = true;
  }

  // node_modules/@yume-chan/scrcpy/esm/2_1/impl/index.js
  var impl_exports9 = {};
  __export(impl_exports9, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults9,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay2,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_1/impl/defaults.js
  var Defaults9 = /* @__PURE__ */ (() => ({
    ...impl_exports8.Defaults,
    video: true,
    audioSource: "output"
  }))();

  // node_modules/@yume-chan/scrcpy/esm/2_2/impl/defaults.js
  var Defaults10 = /* @__PURE__ */ (() => ({
    ...impl_exports9.Defaults,
    videoSource: "display",
    displayId: 0,
    cameraId: void 0,
    cameraSize: void 0,
    cameraFacing: void 0,
    cameraAr: void 0,
    cameraFps: void 0,
    cameraHighSpeed: false,
    listCameras: false,
    listCameraSizes: false
  }))();

  // node_modules/@yume-chan/scrcpy/esm/2_2/impl/parse-display.js
  function parseDisplay3(line) {
    const match = line.match(/^\s+--display-id=(\d+)\s+\(([^)]+)\)$/);
    if (match) {
      const display = {
        id: Number.parseInt(match[1], 10)
      };
      if (match[2] !== "size unknown") {
        display.resolution = match[2];
      }
      return display;
    }
    return void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/2_3/impl/index.js
  var impl_exports10 = {};
  __export(impl_exports10, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes2,
    Crop: () => Crop,
    Defaults: () => Defaults10,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_4/impl/index.js
  var impl_exports11 = {};
  __export(impl_exports11, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes3,
    Crop: () => Crop,
    Defaults: () => Defaults10,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_4/impl/control-message-types.js
  var ControlMessageTypes3 = /* @__PURE__ */ (() => [
    ...impl_exports10.ControlMessageTypes,
    ScrcpyControlMessageType.UHidCreate,
    ScrcpyControlMessageType.UHidInput,
    ScrcpyControlMessageType.OpenHardKeyboardSettings
  ])();

  // node_modules/@yume-chan/scrcpy/esm/2_4/impl/serialize-uhid-create.js
  var UHidCreateControlMessage = struct({
    type: u8,
    id: u16,
    data: buffer(u16)
  }, { littleEndian: false });
  function serializeUHidCreateControlMessage(message) {
    return UHidCreateControlMessage.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/2_4/impl/uhid-output-stream.js
  var UHidOutputDeviceMessage = struct({
    id: u16,
    data: buffer(u16)
  }, { littleEndian: false });
  var UHidOutputStream = class extends PushReadableStream {
    #controller;
    id = 2;
    constructor() {
      let controller;
      super((controller_) => {
        controller = controller_;
      });
      this.#controller = controller;
    }
    async parse(_id, stream) {
      const message = await UHidOutputDeviceMessage.deserialize(stream);
      await this.#controller.enqueue(message);
    }
    close() {
      this.#controller.close();
    }
    error(e) {
      this.#controller.error(e);
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/2_6/impl/index.js
  var impl_exports12 = {};
  __export(impl_exports12, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes3,
    Crop: () => Crop,
    Defaults: () => Defaults11,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_6/impl/defaults.js
  var Defaults11 = /* @__PURE__ */ (() => ({
    ...impl_exports11.Defaults,
    audioDup: false
  }))();

  // node_modules/@yume-chan/scrcpy/esm/2_7/impl/index.js
  var impl_exports13 = {};
  __export(impl_exports13, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes4,
    Crop: () => Crop,
    Defaults: () => Defaults11,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage2,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder2,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage2,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/2_7/impl/control-message-types.js
  var ControlMessageTypes4 = /* @__PURE__ */ (() => {
    const result = impl_exports12.ControlMessageTypes.slice();
    result.splice(14, 0, ScrcpyControlMessageType.UHidDestroy);
    return result;
  })();

  // node_modules/@yume-chan/scrcpy/esm/2_7/impl/serialize-uhid-create.js
  var UHidCreateControlMessage2 = struct({
    type: u8,
    id: u16,
    name: string(u8),
    data: buffer(u16)
  }, { littleEndian: false });
  function serializeUHidCreateControlMessage2(message) {
    return UHidCreateControlMessage2.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/3_0/impl/index.js
  var impl_exports14 = {};
  __export(impl_exports14, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    CaptureOrientation: () => CaptureOrientation,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes5,
    Crop: () => Crop,
    Defaults: () => Defaults12,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    LockOrientation: () => LockOrientation,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    NewDisplay: () => NewDisplay,
    Orientation: () => Orientation,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage2,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder3,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage2,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/3_0/impl/control-message-types.js
  var ControlMessageTypes5 = /* @__PURE__ */ (() => [
    ...impl_exports13.ControlMessageTypes,
    ScrcpyControlMessageType.StartApp,
    ScrcpyControlMessageType.ResetVideo
  ])();

  // node_modules/@yume-chan/scrcpy/esm/3_0/impl/defaults.js
  var Defaults12 = /* @__PURE__ */ (() => ({
    ...omit(impl_exports13.Defaults, "lockVideoOrientation"),
    captureOrientation: void 0,
    angle: 0,
    screenOffTimeout: void 0,
    listApps: false,
    newDisplay: void 0,
    vdSystemDecorations: true
  }))();

  // node_modules/@yume-chan/scrcpy/esm/3_0/impl/init.js
  var LockOrientation = {
    Unlocked: 0,
    LockedInitial: 1,
    LockedValue: 2
  };
  var Orientation = {
    Orient0: 0,
    Orient90: 90,
    Orient180: 180,
    Orient270: 270
  };
  var CaptureOrientation = class _CaptureOrientation {
    static Unlocked = /* @__PURE__ */ (() => new _CaptureOrientation(LockOrientation.Unlocked, Orientation.Orient0, false))();
    lock;
    orientation;
    flip;
    constructor(lock, orientation, flip = false) {
      this.lock = lock;
      this.orientation = orientation;
      this.flip = flip;
    }
    toOptionValue() {
      if (this.lock === LockOrientation.Unlocked && this.orientation === Orientation.Orient0 && !this.flip) {
        return void 0;
      }
      if (this.lock === LockOrientation.LockedInitial) {
        return "@";
      }
      return (this.lock === LockOrientation.LockedValue ? "@" : "") + (this.flip ? "flip" : "") + this.orientation;
    }
  };
  var NewDisplay = class _NewDisplay {
    static Default = /* @__PURE__ */ new _NewDisplay();
    width;
    height;
    dpi;
    constructor(a, b, c) {
      if (a === void 0) {
        return;
      }
      if (b === void 0) {
        this.dpi = a;
        return;
      }
      this.width = a;
      this.height = b;
      this.dpi = c;
    }
    toOptionValue() {
      if (this.width === void 0 && this.height === void 0 && this.dpi === void 0) {
        return "";
      }
      if (this.width === void 0) {
        return `/${this.dpi}`;
      }
      if (this.dpi === void 0) {
        return `${this.width}x${this.height}`;
      }
      return `${this.width}x${this.height}/${this.dpi}`;
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/3_0/impl/parse-encoder.js
  var EncoderRegex5 = /^\s+--(video|audio)-codec=(\S+)\s+--\1-encoder=(\S+)(?:\s*\((sw|hw|hybrid)\))?(?:\s*\[vendor\])?(?:\s*\(alias for (\S+)\))?$/;
  function toHardwareType(value) {
    switch (value) {
      case "sw":
        return "software";
      case "hw":
        return "hardware";
      case "hybrid":
        return "hybrid";
      default:
        throw new Error(`Unknown hardware type: ${value}`);
    }
  }
  function parseEncoder3(line) {
    const match = line.match(EncoderRegex5);
    return match ? {
      type: match[1],
      name: match[3],
      codec: match[2],
      hardwareType: match[4] ? toHardwareType(match[4]) : void 0,
      vendor: !!match[5],
      aliasFor: match[6]
    } : void 0;
  }

  // node_modules/@yume-chan/scrcpy/esm/3_1/impl/index.js
  var impl_exports15 = {};
  __export(impl_exports15, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    CaptureOrientation: () => CaptureOrientation,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes5,
    Crop: () => Crop,
    Defaults: () => Defaults13,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    LockOrientation: () => LockOrientation,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    NewDisplay: () => NewDisplay,
    Orientation: () => Orientation,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage3,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder3,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage3,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/3_1/impl/defaults.js
  var Defaults13 = /* @__PURE__ */ (() => ({
    ...impl_exports14.Defaults,
    vdDestroyContent: false
  }))();

  // node_modules/@yume-chan/scrcpy/esm/3_1/impl/serialize-uhid-create.js
  var UHidCreateControlMessage3 = struct({
    type: u8,
    id: u16,
    vendorId: u16,
    productId: u16,
    name: string(u8),
    data: buffer(u16)
  }, { littleEndian: false });
  function serializeUHidCreateControlMessage3(message) {
    return UHidCreateControlMessage3.serialize(message);
  }

  // node_modules/@yume-chan/scrcpy/esm/3_2/impl/index.js
  var impl_exports16 = {};
  __export(impl_exports16, {
    AckClipboardDeviceMessage: () => AckClipboardDeviceMessage,
    AckClipboardHandler: () => AckClipboardHandler,
    BackOrScreenOnControlMessage: () => BackOrScreenOnControlMessage2,
    CaptureOrientation: () => CaptureOrientation,
    ClipboardDeviceMessage: () => ClipboardDeviceMessage,
    ClipboardStream: () => ClipboardStream,
    CodecOptions: () => CodecOptions,
    ControlMessageTypes: () => ControlMessageTypes5,
    Crop: () => Crop,
    Defaults: () => Defaults14,
    EncoderRegex: () => EncoderRegex3,
    InjectScrollControlMessage: () => InjectScrollControlMessage3,
    InjectTouchControlMessage: () => InjectTouchControlMessage2,
    InstanceId: () => InstanceId,
    LockOrientation: () => LockOrientation,
    MediaStreamRawPacket: () => MediaStreamRawPacket,
    NewDisplay: () => NewDisplay,
    Orientation: () => Orientation,
    PointerId: () => PointerId,
    PtsConfig: () => PtsConfig,
    PtsKeyframe: () => PtsKeyframe,
    ScrollController: () => ScrollController3,
    SerializeOrder: () => SerializeOrder3,
    SetClipboardControlMessage: () => SetClipboardControlMessage2,
    SignedFloat: () => SignedFloat,
    UHidCreateControlMessage: () => UHidCreateControlMessage3,
    UHidOutputDeviceMessage: () => UHidOutputDeviceMessage,
    UHidOutputStream: () => UHidOutputStream,
    UnsignedFloat: () => UnsignedFloat,
    VideoOrientation: () => VideoOrientation2,
    createMediaStreamTransformer: () => createMediaStreamTransformer2,
    createScrollController: () => createScrollController3,
    parseAudioStreamMetadata: () => parseAudioStreamMetadata,
    parseDisplay: () => parseDisplay3,
    parseEncoder: () => parseEncoder3,
    parseVideoStreamMetadata: () => parseVideoStreamMetadata3,
    readString: () => readString,
    readU16: () => readU16,
    readU32: () => readU32,
    serialize: () => serialize2,
    serializeBackOrScreenOnControlMessage: () => serializeBackOrScreenOnControlMessage2,
    serializeInjectTouchControlMessage: () => serializeInjectTouchControlMessage2,
    serializeSetClipboardControlMessage: () => serializeSetClipboardControlMessage,
    serializeUHidCreateControlMessage: () => serializeUHidCreateControlMessage3,
    setListDisplays: () => setListDisplays2,
    setListEncoders: () => setListEncoders2
  });

  // node_modules/@yume-chan/scrcpy/esm/3_2/impl/defaults.js
  var Defaults14 = /* @__PURE__ */ (() => ({
    ...impl_exports15.Defaults,
    displayImePolicy: void 0
  }))();

  // node_modules/@yume-chan/scrcpy/esm/3_3_1/impl/scroll-controller.js
  var ScrollController4 = class {
    serializeScrollMessage(message) {
      message = {
        ...message,
        scrollX: message.scrollX / 16,
        scrollY: message.scrollY / 16
      };
      return impl_exports16.InjectScrollControlMessage.serialize(message);
    }
  };
  function createScrollController4() {
    return new ScrollController4();
  }

  // node_modules/@yume-chan/scrcpy/esm/3_3_1/options.js
  var ScrcpyOptions3_3_1 = class {
    static Defaults = Defaults14;
    value;
    get controlMessageTypes() {
      return ControlMessageTypes5;
    }
    #clipboard;
    get clipboard() {
      return this.#clipboard;
    }
    #ackClipboardHandler;
    #uHidOutput;
    get uHidOutput() {
      return this.#uHidOutput;
    }
    #deviceMessageParsers = new ScrcpyDeviceMessageParsers();
    get deviceMessageParsers() {
      return this.#deviceMessageParsers;
    }
    constructor(init) {
      this.value = { ...Defaults14, ...init };
      if (this.value.videoSource === "camera") {
        this.value.control = false;
      }
      if (this.value.audioDup) {
        this.value.audioSource = "playback";
      }
      if (this.value.control) {
        if (this.value.clipboardAutosync) {
          this.#clipboard = this.#deviceMessageParsers.add(new ClipboardStream());
          this.#ackClipboardHandler = this.#deviceMessageParsers.add(new AckClipboardHandler());
        }
        this.#uHidOutput = this.#deviceMessageParsers.add(new UHidOutputStream());
      }
    }
    serialize() {
      return serialize2(this.value, Defaults14);
    }
    setListDisplays() {
      setListDisplays2(this.value);
    }
    parseDisplay(line) {
      return parseDisplay3(line);
    }
    setListEncoders() {
      setListEncoders2(this.value);
    }
    parseEncoder(line) {
      return parseEncoder3(line);
    }
    parseVideoStreamMetadata(stream) {
      return parseVideoStreamMetadata3(this.value, stream);
    }
    parseAudioStreamMetadata(stream) {
      return parseAudioStreamMetadata(stream, this.value);
    }
    createMediaStreamTransformer() {
      return createMediaStreamTransformer2(this.value);
    }
    serializeInjectTouchControlMessage(message) {
      return serializeInjectTouchControlMessage2(message);
    }
    serializeBackOrScreenOnControlMessage(message) {
      return serializeBackOrScreenOnControlMessage2(message);
    }
    serializeSetClipboardControlMessage(message) {
      return this.#ackClipboardHandler.serializeSetClipboardControlMessage(message);
    }
    createScrollController() {
      return createScrollController4();
    }
    serializeUHidCreateControlMessage(message) {
      return serializeUHidCreateControlMessage3(message);
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/codec/av1.js
  var AndroidAv1Profile = {
    Main8: 1 << 0,
    Main10: 1 << 1,
    Main10Hdr10: 1 << 12,
    Main10Hdr10Plus: 1 << 13
  };
  var AndroidAv1Level = {
    Level2: 1 << 0,
    Level21: 1 << 1,
    Level22: 1 << 2,
    Level23: 1 << 3,
    Level3: 1 << 4,
    Level31: 1 << 5,
    Level32: 1 << 6,
    Level33: 1 << 7,
    Level4: 1 << 8,
    Level41: 1 << 9,
    Level42: 1 << 10,
    Level43: 1 << 11,
    Level5: 1 << 12,
    Level51: 1 << 13,
    Level52: 1 << 14,
    Level53: 1 << 15,
    Level6: 1 << 16,
    Level61: 1 << 17,
    Level62: 1 << 18,
    Level63: 1 << 19,
    Level7: 1 << 20,
    Level71: 1 << 21,
    Level72: 1 << 22,
    Level73: 1 << 23
  };
  var BitReader = class {
    #data;
    #byte;
    #bytePosition = 0;
    #bitPosition = 7;
    get byteAligned() {
      return this.#bitPosition === 7;
    }
    get ended() {
      return this.#bytePosition >= this.#data.length;
    }
    constructor(data) {
      this.#data = data;
      this.#byte = data[0];
    }
    f1() {
      const value = this.#byte >> this.#bitPosition;
      this.#bitPosition -= 1;
      if (this.#bitPosition < 0) {
        this.#bytePosition += 1;
        this.#bitPosition = 7;
        this.#byte = this.#data[this.#bytePosition];
      }
      return value & 1;
    }
    f(n) {
      let value = 0;
      for (; n > 0; n -= 1) {
        value <<= 1;
        value |= this.f1();
      }
      return value;
    }
    skip(n) {
      if (n <= this.#bitPosition + 1) {
        this.#bytePosition += 1;
        this.#bitPosition = 7;
        this.#byte = this.#data[this.#bytePosition];
        return;
      }
      n -= this.#bitPosition + 1;
      this.#bytePosition += 1;
      const bytes = n / 8 | 0;
      if (bytes > 0) {
        this.#bytePosition += bytes;
        n -= bytes * 8;
      }
      this.#bitPosition = 7 - n;
      this.#byte = this.#data[this.#bytePosition];
    }
    readBytes(n) {
      if (!this.byteAligned) {
        throw new Error("Bytes must be byte-aligned");
      }
      const value = this.#data.subarray(this.#bytePosition, this.#bytePosition + n);
      this.#bytePosition += n;
      this.#byte = this.#data[this.#bytePosition];
      return value;
    }
    getPosition() {
      return [this.#bytePosition, this.#bitPosition];
    }
    setPosition([bytePosition, bitPosition]) {
      this.#bytePosition = bytePosition;
      this.#bitPosition = bitPosition;
      this.#byte = this.#data[bytePosition];
    }
  };
  var ObuType = {
    SequenceHeader: 1,
    TemporalDelimiter: 2,
    FrameHeader: 3,
    TileGroup: 4,
    Metadata: 5,
    Frame: 6,
    RedundantFrameHeader: 7,
    TileList: 8,
    Padding: 15
  };
  var ColorPrimaries = {
    Bt709: 1,
    Unspecified: 2,
    Bt470M: 4,
    Bt470BG: 5,
    Bt601: 6,
    Smpte240: 7,
    GenericFilm: 8,
    Bt2020: 9,
    Xyz: 10,
    Smpte431: 11,
    Smpte432: 12,
    Ebu3213: 22
  };
  var TransferCharacteristics = {
    Bt709: 1,
    Unspecified: 2,
    Bt470M: 4,
    Bt470BG: 5,
    Bt601: 6,
    Smpte240: 7,
    Linear: 8,
    Log100: 9,
    Log100Sqrt10: 10,
    Iec61966: 11,
    Bt1361: 12,
    Srgb: 13,
    Bt2020Ten: 14,
    Bt2020Twelve: 15,
    Smpte2084: 16,
    Smpte428: 17,
    Hlg: 18
  };
  var MatrixCoefficients = {
    Identity: 0,
    Bt709: 1,
    Unspecified: 2,
    Fcc: 4,
    Bt470BG: 5,
    Bt601: 6,
    Smpte240: 7,
    YCgCo: 8,
    Bt2020Ncl: 9,
    Bt2020Cl: 10,
    Smpte2085: 11,
    ChromatNcl: 12,
    ChromatCl: 13,
    ICtCp: 14
  };
  var Av1 = class _Av1 extends BitReader {
    static ObuType = ObuType;
    static ColorPrimaries = ColorPrimaries;
    static TransferCharacteristics = TransferCharacteristics;
    static MatrixCoefficients = MatrixCoefficients;
    #Leb128Bytes = 0;
    uvlc() {
      let leadingZeros = 0;
      while (!this.f1()) {
        leadingZeros += 1;
      }
      if (leadingZeros >= 32) {
        return 2 ** 32 - 1;
      }
      const value = this.f(leadingZeros);
      return value + (1 << leadingZeros >>> 0) - 1;
    }
    leb128() {
      if (!this.byteAligned) {
        throw new Error("LEB128 must be byte-aligned");
      }
      let value = 0n;
      this.#Leb128Bytes = 0;
      for (let i = 0n; i < 8n; i += 1n) {
        const leb128_byte = this.f(8);
        value |= BigInt(leb128_byte & 127) << 7n * i;
        this.#Leb128Bytes += 1;
        if ((leb128_byte & 128) == 0) {
          break;
        }
      }
      return value;
    }
    *annexBBitstream() {
      while (!this.ended) {
        const temporal_unit_size = this.leb128();
        yield* this.temporalUnit(temporal_unit_size);
      }
    }
    *temporalUnit(sz) {
      while (sz > 0) {
        const frame_unit_size = this.leb128();
        sz -= BigInt(this.#Leb128Bytes);
        yield* this.frameUnit(frame_unit_size);
        sz -= frame_unit_size;
      }
    }
    *frameUnit(sz) {
      while (sz > 0) {
        const obu_length = this.leb128();
        sz -= BigInt(this.#Leb128Bytes);
        const obu = this.openBitstreamUnit(obu_length);
        if (obu) {
          yield obu;
        }
        sz -= obu_length;
      }
    }
    #OperatingPointIdc = 0;
    openBitstreamUnit(sz) {
      const obu_header = this.obuHeader();
      let obu_size;
      if (obu_header.obu_has_size_field) {
        obu_size = this.leb128();
      } else if (sz !== void 0) {
        obu_size = sz - 1n - (obu_header.obu_extension_flag ? 1n : 0n);
      } else {
        throw new Error("obu_has_size_field must be true");
      }
      const startPosition = this.getPosition();
      if (obu_header.obu_type !== _Av1.ObuType.SequenceHeader && obu_header.obu_type !== _Av1.ObuType.TemporalDelimiter && this.#OperatingPointIdc !== 0 && obu_header.obu_extension_header) {
        const inTemporalLayer = !!(this.#OperatingPointIdc & 1 << obu_header.obu_extension_header.temporal_id);
        const inSpatialLayer = !!(this.#OperatingPointIdc & 1 << obu_header.obu_extension_header.spatial_id + 8);
        if (!inTemporalLayer || !inSpatialLayer) {
          this.skip(Number(obu_size));
          return;
        }
      }
      let sequence_header_obu;
      switch (obu_header.obu_type) {
        case _Av1.ObuType.SequenceHeader:
          sequence_header_obu = this.sequenceHeaderObu();
          break;
      }
      const currentPosition = this.getPosition();
      const payloadBits = (currentPosition[0] - startPosition[0]) * 8 + (startPosition[1] - currentPosition[1]);
      if (obu_size > 0) {
        this.skip(Number(obu_size) * 8 - payloadBits);
      }
      return {
        obu_header,
        obu_size,
        sequence_header_obu
      };
    }
    obuHeader() {
      const obu_forbidden_bit = !!this.f1();
      if (obu_forbidden_bit) {
        throw new Error("Invalid data");
      }
      const obu_type = this.f(4);
      const obu_extension_flag = !!this.f1();
      const obu_has_size_field = !!this.f1();
      this.f1();
      let obu_extension_header;
      if (obu_extension_flag) {
        obu_extension_header = this.obuExtensionHeader();
      }
      return {
        obu_type,
        obu_extension_flag,
        obu_has_size_field,
        obu_extension_header
      };
    }
    obuExtensionHeader() {
      const temporal_id = this.f(3);
      const spatial_id = this.f(2);
      this.skip(3);
      return { temporal_id, spatial_id };
    }
    static SelectScreenContentTools = 2;
    static SelectIntegerMv = 2;
    sequenceHeaderObu() {
      const seq_profile = this.f(3);
      const still_picture = !!this.f1();
      const reduced_still_picture_header = !!this.f1();
      let timing_info_present_flag = false;
      let timing_info;
      let decoder_model_info_present_flag = false;
      let decoder_model_info;
      let initial_display_delay_present_flag = false;
      let operating_points_cnt_minus_1 = 0;
      const operating_point_idc = [];
      const seq_level_idx = [];
      const seq_tier = [];
      const decoder_model_present_for_this_op = [];
      const initial_display_delay_present_for_this_op = [];
      let operating_parameters_info;
      let initial_display_delay_minus_1;
      if (reduced_still_picture_header) {
        operating_point_idc[0] = 0;
        seq_level_idx[0] = this.f(5);
        seq_tier[0] = 0;
        decoder_model_present_for_this_op[0] = false;
        initial_display_delay_present_for_this_op[0] = false;
      } else {
        timing_info_present_flag = !!this.f1();
        if (timing_info_present_flag) {
          timing_info = this.timingInfo();
          decoder_model_info_present_flag = !!this.f1();
          if (decoder_model_info_present_flag) {
            decoder_model_info = this.decoderModelInfo();
            operating_parameters_info = [];
          }
        }
        initial_display_delay_present_flag = !!this.f1();
        if (initial_display_delay_present_flag) {
          initial_display_delay_minus_1 = [];
        }
        operating_points_cnt_minus_1 = this.f(5);
        for (let i = 0; i <= operating_points_cnt_minus_1; i += 1) {
          operating_point_idc[i] = this.f(12);
          seq_level_idx[i] = this.f(5);
          if (seq_level_idx[i] > 7) {
            seq_tier[i] = this.f1();
          } else {
            seq_tier[i] = 0;
          }
          if (decoder_model_info_present_flag) {
            decoder_model_present_for_this_op[i] = !!this.f1();
            if (decoder_model_present_for_this_op[i]) {
              operating_parameters_info[i] = this.operatingParametersInfo(decoder_model_info);
            }
          } else {
            decoder_model_present_for_this_op[i] = false;
          }
          if (initial_display_delay_present_flag) {
            initial_display_delay_present_for_this_op[i] = !!this.f1();
            if (initial_display_delay_present_for_this_op[i]) {
              initial_display_delay_minus_1[i] = this.f(4);
            }
          }
        }
      }
      const operatingPoint = this.chooseOperatingPoint();
      this.#OperatingPointIdc = operating_point_idc[operatingPoint];
      const frame_width_bits_minus_1 = this.f(4);
      const frame_height_bits_minus_1 = this.f(4);
      const max_frame_width_minus_1 = this.f(frame_width_bits_minus_1 + 1);
      const max_frame_height_minus_1 = this.f(frame_height_bits_minus_1 + 1);
      let frame_id_numbers_present_flag = false;
      let delta_frame_id_length_minus_2;
      let additional_frame_id_length_minus_1;
      if (!reduced_still_picture_header) {
        frame_id_numbers_present_flag = !!this.f1();
        if (frame_id_numbers_present_flag) {
          delta_frame_id_length_minus_2 = this.f(4);
          additional_frame_id_length_minus_1 = this.f(3);
        }
      }
      const use_128x128_superblock = !!this.f1();
      const enable_filter_intra = !!this.f1();
      const enable_intra_edge_filter = !!this.f1();
      let enable_interintra_compound = false;
      let enable_masked_compound = false;
      let enable_warped_motion = false;
      let enable_dual_filter = false;
      let enable_order_hint = false;
      let enable_jnt_comp = false;
      let enable_ref_frame_mvs = false;
      let seq_choose_screen_content_tools = false;
      let seq_force_screen_content_tools = _Av1.SelectScreenContentTools;
      let seq_choose_integer_mv = false;
      let seq_force_integer_mv = _Av1.SelectIntegerMv;
      let order_hint_bits_minus_1;
      if (!reduced_still_picture_header) {
        enable_interintra_compound = !!this.f1();
        enable_masked_compound = !!this.f1();
        enable_warped_motion = !!this.f1();
        enable_dual_filter = !!this.f1();
        enable_order_hint = !!this.f1();
        if (enable_order_hint) {
          enable_jnt_comp = !!this.f1();
          enable_ref_frame_mvs = !!this.f1();
        }
        seq_choose_screen_content_tools = !!this.f1();
        if (!seq_choose_screen_content_tools) {
          seq_force_screen_content_tools = this.f1();
        }
        if (seq_force_screen_content_tools > 0) {
          seq_choose_integer_mv = !!this.f1();
          if (!seq_choose_integer_mv) {
            seq_force_integer_mv = this.f1();
          }
        }
        if (enable_order_hint) {
          order_hint_bits_minus_1 = this.f(3);
        }
      }
      const enable_superres = !!this.f1();
      const enable_cdef = !!this.f1();
      const enable_restoration = !!this.f1();
      const color_config = this.colorConfig(seq_profile);
      const film_grain_params_present = !!this.f1();
      return {
        seq_profile,
        still_picture,
        reduced_still_picture_header,
        timing_info_present_flag,
        timing_info,
        decoder_model_info_present_flag,
        decoder_model_info,
        initial_display_delay_present_flag,
        initial_display_delay_minus_1,
        operating_points_cnt_minus_1,
        operating_point_idc,
        seq_level_idx,
        seq_tier,
        decoder_model_present_for_this_op,
        operating_parameters_info,
        initial_display_delay_present_for_this_op,
        frame_width_bits_minus_1,
        frame_height_bits_minus_1,
        max_frame_width_minus_1,
        max_frame_height_minus_1,
        frame_id_numbers_present_flag,
        delta_frame_id_length_minus_2,
        additional_frame_id_length_minus_1,
        use_128x128_superblock,
        enable_filter_intra,
        enable_intra_edge_filter,
        enable_interintra_compound,
        enable_masked_compound,
        enable_warped_motion,
        enable_dual_filter,
        enable_order_hint,
        enable_jnt_comp,
        enable_ref_frame_mvs,
        seq_choose_screen_content_tools,
        seq_force_screen_content_tools,
        seq_choose_integer_mv,
        seq_force_integer_mv,
        order_hint_bits_minus_1,
        enable_superres,
        enable_cdef,
        enable_restoration,
        color_config,
        film_grain_params_present
      };
    }
    searchSequenceHeaderObu() {
      while (!this.ended) {
        const obu = this.openBitstreamUnit();
        if (!obu) {
          continue;
        }
        if (obu.sequence_header_obu) {
          return obu.sequence_header_obu;
        }
      }
      return void 0;
    }
    timingInfo() {
      const num_units_in_display_tick = this.f(32);
      const time_scale = this.f(32);
      const equal_picture_interval = !!this.f1();
      let num_ticks_per_picture_minus_1;
      if (equal_picture_interval) {
        num_ticks_per_picture_minus_1 = this.uvlc();
      }
      return {
        num_units_in_display_tick,
        time_scale,
        equal_picture_interval,
        num_ticks_per_picture_minus_1
      };
    }
    decoderModelInfo() {
      const buffer_delay_length_minus_1 = this.f(5);
      const num_units_in_decoding_tick = this.f(32);
      const buffer_removal_time_length_minus_1 = this.f(5);
      const frame_presentation_time_length_minus_1 = this.f(5);
      return {
        buffer_delay_length_minus_1,
        num_units_in_decoding_tick,
        buffer_removal_time_length_minus_1,
        frame_presentation_time_length_minus_1
      };
    }
    operatingParametersInfo(decoderModelInfo) {
      const n = decoderModelInfo.buffer_delay_length_minus_1 + 1;
      const decoder_buffer_delay = this.f(n);
      const encoder_buffer_delay = this.f(n);
      const low_delay_mode_flag = !!this.f1();
      return {
        decoder_buffer_delay,
        encoder_buffer_delay,
        low_delay_mode_flag
      };
    }
    chooseOperatingPoint() {
      return 0;
    }
    colorConfig(seq_profile) {
      const high_bitdepth = !!this.f1();
      let twelve_bit = false;
      let BitDepth = 8;
      if (seq_profile === 2 && high_bitdepth) {
        twelve_bit = !!this.f1();
        BitDepth = twelve_bit ? 12 : 10;
      } else if (seq_profile <= 2) {
        BitDepth = high_bitdepth ? 10 : 8;
      }
      let mono_chrome = false;
      if (seq_profile === 1) {
        mono_chrome = !!this.f1();
      }
      const color_description_present_flag = !!this.f1();
      let color_primaries = _Av1.ColorPrimaries.Unspecified;
      let transfer_characteristics = _Av1.TransferCharacteristics.Unspecified;
      let matrix_coefficients = _Av1.MatrixCoefficients.Unspecified;
      if (color_description_present_flag) {
        color_primaries = this.f(8);
        transfer_characteristics = this.f(8);
        matrix_coefficients = this.f(8);
      }
      let color_range = false;
      let subsampling_x;
      let subsampling_y;
      let chroma_sample_position = 0;
      let separate_uv_delta_q = false;
      if (mono_chrome) {
        color_range = !!this.f1();
        subsampling_x = true;
        subsampling_y = true;
      } else {
        if (color_primaries === _Av1.ColorPrimaries.Bt709 && transfer_characteristics === _Av1.TransferCharacteristics.Srgb && matrix_coefficients === _Av1.MatrixCoefficients.Identity) {
          color_range = true;
          subsampling_x = false;
          subsampling_y = false;
        } else {
          color_range = !!this.f1();
          switch (seq_profile) {
            case 0:
              subsampling_x = true;
              subsampling_y = true;
              break;
            case 1:
              subsampling_x = false;
              subsampling_y = false;
              break;
            default:
              if (BitDepth == 12) {
                subsampling_x = !!this.f1();
                if (subsampling_x) {
                  subsampling_y = !!this.f1();
                } else {
                  subsampling_y = false;
                }
              } else {
                subsampling_x = true;
                subsampling_y = false;
              }
              break;
          }
          if (subsampling_x && subsampling_y) {
            chroma_sample_position = this.f(2);
          }
        }
        separate_uv_delta_q = !!this.f1();
      }
      return {
        high_bitdepth,
        twelve_bit,
        BitDepth,
        mono_chrome,
        color_description_present_flag,
        color_primaries,
        transfer_characteristics,
        matrix_coefficients,
        color_range,
        subsampling_x,
        subsampling_y,
        chroma_sample_position,
        separate_uv_delta_q
      };
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/codec/nalu.js
  function* annexBSplitNalu(buffer2) {
    let start = -1;
    let zeroCount = 0;
    let inEmulation = false;
    for (let i = 0; i < buffer2.length; i += 1) {
      const byte = buffer2[i];
      if (inEmulation) {
        if (byte > 3) {
          throw new Error("Invalid data");
        }
        inEmulation = false;
        continue;
      }
      if (byte === 0) {
        zeroCount += 1;
        continue;
      }
      const prevZeroCount = zeroCount;
      zeroCount = 0;
      if (start === -1) {
        if (prevZeroCount >= 2 && byte === 1) {
          start = i + 1;
          continue;
        }
        throw new Error("Invalid data");
      }
      if (prevZeroCount < 2) {
        continue;
      }
      if (byte === 1) {
        yield buffer2.subarray(start, i - prevZeroCount);
        start = i + 1;
        continue;
      }
      if (prevZeroCount > 2) {
        throw new Error("Invalid data");
      }
      switch (byte) {
        case 2:
          throw new Error("Invalid data");
        case 3:
          inEmulation = true;
          break;
        default:
          break;
      }
    }
    if (inEmulation) {
      throw new Error("Invalid data");
    }
    yield buffer2.subarray(start, buffer2.length);
  }
  var NaluSodbBitReader = class {
    #nalu;
    // logical length is `#byteLength * 8 + (7 - #stopBitIndex)`
    #byteLength;
    #stopBitIndex;
    #zeroCount = 0;
    // logical position is `#bytePosition * 8 + (7 - #bitPosition)`
    #bytePosition = 0;
    #bitPosition = 7;
    #byte = 0;
    get byteLength() {
      return this.#byteLength;
    }
    get stopBitIndex() {
      return this.#stopBitIndex;
    }
    get bytePosition() {
      return this.#bytePosition;
    }
    get bitPosition() {
      return this.#bitPosition;
    }
    get ended() {
      return this.#bytePosition >= this.#byteLength && this.#bitPosition <= this.#stopBitIndex;
    }
    constructor(nalu) {
      this.#nalu = nalu;
      for (let i = nalu.length - 1; i >= 0; i -= 1) {
        if (this.#nalu[i] === 0) {
          continue;
        }
        const byte = nalu[i];
        for (let j = 0; j < 8; j += 1) {
          if ((byte >> j & 1) === 1) {
            this.#byteLength = i;
            this.#stopBitIndex = j;
            this.#loadByte();
            return;
          }
        }
      }
      throw new Error("Stop bit not found");
    }
    #loadByte() {
      this.#byte = this.#nalu[this.#bytePosition];
      if (this.#zeroCount === 2 && this.#byte === 3) {
        this.#zeroCount = 0;
        this.#bytePosition += 1;
        this.#loadByte();
        return;
      }
      if (this.#byte === 0) {
        this.#zeroCount += 1;
      } else {
        this.#zeroCount = 0;
      }
    }
    next() {
      if (this.ended) {
        throw new Error("Bit index out of bounds");
      }
      const value = this.#byte >> this.#bitPosition & 1;
      this.#bitPosition -= 1;
      if (this.#bitPosition < 0) {
        this.#bytePosition += 1;
        this.#bitPosition = 7;
        this.#loadByte();
      }
      return value;
    }
    read(length) {
      if (length > 32) {
        throw new Error("Read length too large");
      }
      let result = 0;
      for (let i = 0; i < length; i += 1) {
        result = result << 1 | this.next();
      }
      return result;
    }
    /**
     * Throws an error if the current position is invalid for `skip`.
     *
     * Usually it will throw if `ended` is `true`,
     * except when the bit position is at the stop bit,
     * in which case `ended` will be `true`, but it won't throw.
     * `skip` can skip all remaining bits, and stop at the end position.
     * The next `next` call will throw since there is no more bits to read.
     */
    #checkSkipPosition() {
      if (this.#bytePosition >= this.#byteLength && this.#bitPosition < this.#stopBitIndex) {
        throw new Error("Bit index out of bounds");
      }
    }
    skip(length) {
      if (length <= this.#bitPosition + 1) {
        this.#bitPosition -= length;
        this.#checkSkipPosition();
        return;
      }
      length -= this.#bitPosition + 1;
      this.#bytePosition += 1;
      this.#bitPosition = 7;
      this.#loadByte();
      this.#checkSkipPosition();
      for (; length >= 8; length -= 8) {
        this.#bytePosition += 1;
        this.#loadByte();
        this.#checkSkipPosition();
      }
      this.#bitPosition = 7 - length;
      this.#checkSkipPosition();
    }
    decodeExponentialGolombNumber() {
      let length = 0;
      while (this.next() === 0) {
        length += 1;
      }
      if (length === 0) {
        return 0;
      }
      return (1 << length | this.read(length)) - 1;
    }
    #save() {
      return {
        zeroCount: this.#zeroCount,
        bytePosition: this.#bytePosition,
        bitPosition: this.#bitPosition,
        byte: this.#byte
      };
    }
    #restore(state) {
      this.#zeroCount = state.zeroCount;
      this.#bytePosition = state.bytePosition;
      this.#bitPosition = state.bitPosition;
      this.#byte = state.byte;
    }
    peek(length) {
      const state = this.#save();
      const result = this.read(length);
      this.#restore(state);
      return result;
    }
    readBytes(length) {
      const result = new Uint8Array(length);
      for (let i = 0; i < length; i += 1) {
        result[i] = this.read(8);
      }
      return result;
    }
    peekBytes(length) {
      const state = this.#save();
      const result = this.readBytes(length);
      this.#restore(state);
      return result;
    }
  };

  // node_modules/@yume-chan/scrcpy/esm/codec/h264.js
  var AndroidAvcProfile = {
    Baseline: 1 << 0,
    Main: 1 << 1,
    Extended: 1 << 2,
    High: 1 << 3,
    High10: 1 << 4,
    High422: 1 << 5,
    High444: 1 << 6,
    ConstrainedBaseline: 1 << 16,
    ConstrainedHigh: 1 << 19
  };
  var AndroidAvcLevel = {
    Level1: 1 << 0,
    Level1b: 1 << 1,
    Level11: 1 << 2,
    Level12: 1 << 3,
    Level13: 1 << 4,
    Level2: 1 << 5,
    Level21: 1 << 6,
    Level22: 1 << 7,
    Level3: 1 << 8,
    Level31: 1 << 9,
    Level32: 1 << 10,
    Level4: 1 << 11,
    Level41: 1 << 12,
    Level42: 1 << 13,
    Level5: 1 << 14,
    Level51: 1 << 15,
    Level52: 1 << 16,
    Level6: 1 << 17,
    Level61: 1 << 18,
    Level62: 1 << 19
  };
  function h264ParseSequenceParameterSet(nalu) {
    const reader = new NaluSodbBitReader(nalu);
    if (reader.next() !== 0) {
      throw new Error("Invalid data");
    }
    const nal_ref_idc = reader.read(2);
    const nal_unit_type = reader.read(5);
    if (nal_unit_type !== 7) {
      throw new Error("Invalid data");
    }
    if (nal_ref_idc === 0) {
      throw new Error("Invalid data");
    }
    const profile_idc = reader.read(8);
    const constraint_set = reader.peek(8);
    const constraint_set0_flag = !!reader.next();
    const constraint_set1_flag = !!reader.next();
    const constraint_set2_flag = !!reader.next();
    const constraint_set3_flag = !!reader.next();
    const constraint_set4_flag = !!reader.next();
    const constraint_set5_flag = !!reader.next();
    if (reader.read(2) !== 0) {
      throw new Error("Invalid data");
    }
    const level_idc = reader.read(8);
    const seq_parameter_set_id = reader.decodeExponentialGolombNumber();
    if (profile_idc === 100 || profile_idc === 110 || profile_idc === 122 || profile_idc === 244 || profile_idc === 44 || profile_idc === 83 || profile_idc === 86 || profile_idc === 118 || profile_idc === 128 || profile_idc === 138 || profile_idc === 139 || profile_idc === 134) {
      const chroma_format_idc = reader.decodeExponentialGolombNumber();
      if (chroma_format_idc === 3) {
        reader.next();
      }
      reader.decodeExponentialGolombNumber();
      reader.decodeExponentialGolombNumber();
      reader.next();
      const seq_scaling_matrix_present_flag = !!reader.next();
      if (seq_scaling_matrix_present_flag) {
        const seq_scaling_list_present_flag = [];
        for (let i = 0; i < (chroma_format_idc !== 3 ? 8 : 12); i += 1) {
          seq_scaling_list_present_flag[i] = !!reader.next();
          if (seq_scaling_list_present_flag[i])
            if (i < 6) {
            } else {
            }
        }
      }
    }
    reader.decodeExponentialGolombNumber();
    const pic_order_cnt_type = reader.decodeExponentialGolombNumber();
    if (pic_order_cnt_type === 0) {
      reader.decodeExponentialGolombNumber();
    } else if (pic_order_cnt_type === 1) {
      reader.next();
      reader.decodeExponentialGolombNumber();
      reader.decodeExponentialGolombNumber();
      const num_ref_frames_in_pic_order_cnt_cycle = reader.decodeExponentialGolombNumber();
      const offset_for_ref_frame = [];
      for (let i = 0; i < num_ref_frames_in_pic_order_cnt_cycle; i += 1) {
        offset_for_ref_frame[i] = reader.decodeExponentialGolombNumber();
      }
    }
    reader.decodeExponentialGolombNumber();
    reader.next();
    const pic_width_in_mbs_minus1 = reader.decodeExponentialGolombNumber();
    const pic_height_in_map_units_minus1 = reader.decodeExponentialGolombNumber();
    const frame_mbs_only_flag = reader.next();
    if (!frame_mbs_only_flag) {
      reader.next();
    }
    reader.next();
    const frame_cropping_flag = !!reader.next();
    let frame_crop_left_offset;
    let frame_crop_right_offset;
    let frame_crop_top_offset;
    let frame_crop_bottom_offset;
    if (frame_cropping_flag) {
      frame_crop_left_offset = reader.decodeExponentialGolombNumber();
      frame_crop_right_offset = reader.decodeExponentialGolombNumber();
      frame_crop_top_offset = reader.decodeExponentialGolombNumber();
      frame_crop_bottom_offset = reader.decodeExponentialGolombNumber();
    } else {
      frame_crop_left_offset = 0;
      frame_crop_right_offset = 0;
      frame_crop_top_offset = 0;
      frame_crop_bottom_offset = 0;
    }
    const vui_parameters_present_flag = !!reader.next();
    if (vui_parameters_present_flag) {
    }
    return {
      profile_idc,
      constraint_set,
      constraint_set0_flag,
      constraint_set1_flag,
      constraint_set2_flag,
      constraint_set3_flag,
      constraint_set4_flag,
      constraint_set5_flag,
      level_idc,
      seq_parameter_set_id,
      pic_width_in_mbs_minus1,
      pic_height_in_map_units_minus1,
      frame_mbs_only_flag,
      frame_cropping_flag,
      frame_crop_left_offset,
      frame_crop_right_offset,
      frame_crop_top_offset,
      frame_crop_bottom_offset
    };
  }
  function h264SearchConfiguration(buffer2) {
    let sequenceParameterSet;
    let pictureParameterSet;
    for (const nalu of annexBSplitNalu(buffer2)) {
      const naluType = nalu[0] & 31;
      switch (naluType) {
        case 7:
          sequenceParameterSet = nalu;
          if (pictureParameterSet) {
            return {
              sequenceParameterSet,
              pictureParameterSet
            };
          }
          break;
        case 8:
          pictureParameterSet = nalu;
          if (sequenceParameterSet) {
            return {
              sequenceParameterSet,
              pictureParameterSet
            };
          }
          break;
        default:
          break;
      }
    }
    throw new Error("Invalid data");
  }
  function h264ParseConfiguration(data) {
    const { sequenceParameterSet, pictureParameterSet } = h264SearchConfiguration(data);
    const { profile_idc: profileIndex, constraint_set: constraintSet, level_idc: levelIndex, pic_width_in_mbs_minus1, pic_height_in_map_units_minus1, frame_mbs_only_flag, frame_crop_left_offset, frame_crop_right_offset, frame_crop_top_offset, frame_crop_bottom_offset } = h264ParseSequenceParameterSet(sequenceParameterSet);
    const encodedWidth = (pic_width_in_mbs_minus1 + 1) * 16;
    const encodedHeight = (pic_height_in_map_units_minus1 + 1) * (2 - frame_mbs_only_flag) * 16;
    const cropLeft = frame_crop_left_offset * 2;
    const cropRight = frame_crop_right_offset * 2;
    const cropTop = frame_crop_top_offset * 2;
    const cropBottom = frame_crop_bottom_offset * 2;
    const croppedWidth = encodedWidth - cropLeft - cropRight;
    const croppedHeight = encodedHeight - cropTop - cropBottom;
    return {
      pictureParameterSet,
      sequenceParameterSet,
      profileIndex,
      constraintSet,
      levelIndex,
      encodedWidth,
      encodedHeight,
      cropLeft,
      cropRight,
      cropTop,
      cropBottom,
      croppedWidth,
      croppedHeight
    };
  }

  // node_modules/@yume-chan/scrcpy/esm/codec/h265.js
  var AndroidHevcProfile = {
    Main: 1 << 0,
    Main10: 1 << 1,
    MainStill: 1 << 2,
    Main10Hdr10: 1 << 12,
    Main10Hdr10Plus: 1 << 13
  };
  var AndroidHevcLevel = {
    MainTierLevel1: 1 << 0,
    HighTierLevel1: 1 << 1,
    MainTierLevel2: 1 << 2,
    HighTierLevel2: 1 << 3,
    MainTierLevel21: 1 << 4,
    HighTierLevel21: 1 << 5,
    MainTierLevel3: 1 << 6,
    HighTierLevel3: 1 << 7,
    MainTierLevel31: 1 << 8,
    HighTierLevel31: 1 << 9,
    MainTierLevel4: 1 << 10,
    HighTierLevel4: 1 << 11,
    MainTierLevel41: 1 << 12,
    HighTierLevel41: 1 << 13,
    MainTierLevel5: 1 << 14,
    HighTierLevel5: 1 << 15,
    MainTierLevel51: 1 << 16,
    HighTierLevel51: 1 << 17,
    MainTierLevel52: 1 << 18,
    HighTierLevel52: 1 << 19,
    MainTierLevel6: 1 << 20,
    HighTierLevel6: 1 << 21,
    MainTierLevel61: 1 << 22,
    HighTierLevel61: 1 << 23,
    MainTierLevel62: 1 << 24,
    HighTierLevel62: 1 << 25
  };
  function getSubWidthC(chroma_format_idc) {
    switch (chroma_format_idc) {
      case 0:
      case 3:
        return 1;
      case 1:
      case 2:
        return 2;
      default:
        throw new Error("Invalid chroma_format_idc");
    }
  }
  function getSubHeightC(chroma_format_idc) {
    switch (chroma_format_idc) {
      case 0:
      case 2:
      case 3:
        return 1;
      case 1:
        return 2;
      default:
        throw new Error("Invalid chroma_format_idc");
    }
  }
  function h265ParseNaluHeader(nalu) {
    const reader = new NaluSodbBitReader(nalu);
    if (reader.next() !== 0) {
      throw new Error("Invalid NALU header");
    }
    const nal_unit_type = reader.read(6);
    const nuh_layer_id = reader.read(6);
    const nuh_temporal_id_plus1 = reader.read(3);
    return {
      nal_unit_type,
      nuh_layer_id,
      nuh_temporal_id_plus1
    };
  }
  function h265ParseVideoParameterSet(nalu) {
    const reader = new NaluSodbBitReader(nalu);
    const vps_video_parameter_set_id = reader.read(4);
    const vps_base_layer_internal_flag = !!reader.next();
    const vps_base_layer_available_flag = !!reader.next();
    const vps_max_layers_minus1 = reader.read(6);
    const vps_max_sub_layers_minus1 = reader.read(3);
    const vps_temporal_id_nesting_flag = !!reader.next();
    reader.skip(16);
    const profileTierLevel = h265ParseProfileTierLevel(reader, true, vps_max_sub_layers_minus1);
    const vps_sub_layer_ordering_info_present_flag = !!reader.next();
    const vps_max_dec_pic_buffering_minus1 = [];
    const vps_max_num_reorder_pics = [];
    const vps_max_latency_increase_plus1 = [];
    for (let i = vps_sub_layer_ordering_info_present_flag ? 0 : vps_max_sub_layers_minus1; i <= vps_max_sub_layers_minus1; i += 1) {
      vps_max_dec_pic_buffering_minus1[i] = reader.decodeExponentialGolombNumber();
      vps_max_num_reorder_pics[i] = reader.decodeExponentialGolombNumber();
      vps_max_latency_increase_plus1[i] = reader.decodeExponentialGolombNumber();
    }
    const vps_max_layer_id = reader.read(6);
    const vps_num_layer_sets_minus1 = reader.decodeExponentialGolombNumber();
    const layer_id_included_flag = [];
    for (let i = 1; i <= vps_num_layer_sets_minus1; i += 1) {
      layer_id_included_flag[i] = [];
      for (let j = 0; j <= vps_max_layer_id; j += 1) {
        layer_id_included_flag[i][j] = !!reader.next();
      }
    }
    const vps_timing_info_present_flag = !!reader.next();
    let vps_num_units_in_tick;
    let vps_time_scale;
    let vps_poc_proportional_to_timing_flag;
    let vps_num_ticks_poc_diff_one_minus1;
    let vps_num_hrd_parameters;
    let hrd_layer_set_idx;
    let cprms_present_flag;
    let hrdParameters;
    if (vps_timing_info_present_flag) {
      vps_num_units_in_tick = reader.read(32);
      vps_time_scale = reader.read(32);
      vps_poc_proportional_to_timing_flag = !!reader.next();
      if (vps_poc_proportional_to_timing_flag) {
        vps_num_ticks_poc_diff_one_minus1 = reader.decodeExponentialGolombNumber();
      }
      vps_num_hrd_parameters = reader.decodeExponentialGolombNumber();
      hrd_layer_set_idx = [];
      cprms_present_flag = [true];
      hrdParameters = [];
      for (let i = 0; i < vps_num_hrd_parameters; i += 1) {
        hrd_layer_set_idx[i] = reader.decodeExponentialGolombNumber();
        if (i > 0) {
          cprms_present_flag[i] = !!reader.next();
        }
        hrdParameters[i] = h265ParseHrdParameters(reader, cprms_present_flag[i], vps_max_sub_layers_minus1);
      }
    }
    const vps_extension_flag = !!reader.next();
    return {
      vps_video_parameter_set_id,
      vps_base_layer_internal_flag,
      vps_base_layer_available_flag,
      vps_max_layers_minus1,
      vps_max_sub_layers_minus1,
      vps_temporal_id_nesting_flag,
      profileTierLevel,
      vps_sub_layer_ordering_info_present_flag,
      vps_max_dec_pic_buffering_minus1,
      vps_max_num_reorder_pics,
      vps_max_latency_increase_plus1,
      vps_max_layer_id,
      vps_num_layer_sets_minus1,
      layer_id_included_flag,
      vps_timing_info_present_flag,
      vps_num_units_in_tick,
      vps_time_scale,
      vps_poc_proportional_to_timing_flag,
      vps_num_ticks_poc_diff_one_minus1,
      vps_num_hrd_parameters,
      hrd_layer_set_idx,
      cprms_present_flag,
      hrdParameters,
      vps_extension_flag
    };
  }
  function h265ParseSequenceParameterSet(nalu) {
    const reader = new NaluSodbBitReader(nalu);
    const sps_video_parameter_set_id = reader.read(4);
    const sps_max_sub_layers_minus1 = reader.read(3);
    const sps_temporal_id_nesting_flag = !!reader.next();
    const profileTierLevel = h265ParseProfileTierLevel(reader, true, sps_max_sub_layers_minus1);
    const sps_seq_parameter_set_id = reader.decodeExponentialGolombNumber();
    const chroma_format_idc = reader.decodeExponentialGolombNumber();
    let separate_colour_plane_flag;
    if (chroma_format_idc === 3) {
      separate_colour_plane_flag = !!reader.next();
    }
    const pic_width_in_luma_samples = reader.decodeExponentialGolombNumber();
    const pic_height_in_luma_samples = reader.decodeExponentialGolombNumber();
    const conformance_window_flag = !!reader.next();
    let conf_win_left_offset;
    let conf_win_right_offset;
    let conf_win_top_offset;
    let conf_win_bottom_offset;
    if (conformance_window_flag) {
      conf_win_left_offset = reader.decodeExponentialGolombNumber();
      conf_win_right_offset = reader.decodeExponentialGolombNumber();
      conf_win_top_offset = reader.decodeExponentialGolombNumber();
      conf_win_bottom_offset = reader.decodeExponentialGolombNumber();
    }
    const bit_depth_luma_minus8 = reader.decodeExponentialGolombNumber();
    const bit_depth_chroma_minus8 = reader.decodeExponentialGolombNumber();
    const log2_max_pic_order_cnt_lsb_minus4 = reader.decodeExponentialGolombNumber();
    const sps_max_dec_pic_buffering_minus1 = [];
    const sps_max_num_reorder_pics = [];
    const sps_max_latency_increase_plus1 = [];
    const sps_sub_layer_ordering_info_present_flag = !!reader.next();
    for (let i = sps_sub_layer_ordering_info_present_flag ? 0 : sps_max_sub_layers_minus1; i <= sps_max_sub_layers_minus1; i += 1) {
      sps_max_dec_pic_buffering_minus1[i] = reader.decodeExponentialGolombNumber();
      sps_max_num_reorder_pics[i] = reader.decodeExponentialGolombNumber();
      sps_max_latency_increase_plus1[i] = reader.decodeExponentialGolombNumber();
    }
    const log2_min_luma_coding_block_size_minus3 = reader.decodeExponentialGolombNumber();
    const log2_diff_max_min_luma_coding_block_size = reader.decodeExponentialGolombNumber();
    const log2_min_luma_transform_block_size_minus2 = reader.decodeExponentialGolombNumber();
    const log2_diff_max_min_luma_transform_block_size = reader.decodeExponentialGolombNumber();
    const max_transform_hierarchy_depth_inter = reader.decodeExponentialGolombNumber();
    const max_transform_hierarchy_depth_intra = reader.decodeExponentialGolombNumber();
    const scaling_list_enabled_flag = !!reader.next();
    let sps_scaling_list_data_present_flag;
    let scalingListData;
    if (scaling_list_enabled_flag) {
      sps_scaling_list_data_present_flag = !!reader.next();
      if (sps_scaling_list_data_present_flag) {
        scalingListData = h265ParseScalingListData(reader);
      }
    }
    const amp_enabled_flag = !!reader.next();
    const sample_adaptive_offset_enabled_flag = !!reader.next();
    const pcm_enabled_flag = !!reader.next();
    let pcm_sample_bit_depth_luma_minus1;
    let pcm_sample_bit_depth_chroma_minus1;
    let log2_min_pcm_luma_coding_block_size_minus3;
    let log2_diff_max_min_pcm_luma_coding_block_size;
    let pcm_loop_filter_disabled_flag;
    if (pcm_enabled_flag) {
      pcm_sample_bit_depth_luma_minus1 = reader.read(4);
      pcm_sample_bit_depth_chroma_minus1 = reader.read(4);
      log2_min_pcm_luma_coding_block_size_minus3 = reader.decodeExponentialGolombNumber();
      log2_diff_max_min_pcm_luma_coding_block_size = reader.decodeExponentialGolombNumber();
      pcm_loop_filter_disabled_flag = !!reader.next();
    }
    const num_short_term_ref_pic_sets = reader.decodeExponentialGolombNumber();
    const shortTermRefPicSets = [];
    for (let i = 0; i < num_short_term_ref_pic_sets; i += 1) {
      shortTermRefPicSets[i] = h265ParseShortTermReferencePictureSet(reader, i, num_short_term_ref_pic_sets, shortTermRefPicSets);
    }
    const long_term_ref_pics_present_flag = !!reader.next();
    let num_long_term_ref_pics_sps;
    let lt_ref_pic_poc_lsb_sps;
    let used_by_curr_pic_lt_sps_flag;
    if (long_term_ref_pics_present_flag) {
      num_long_term_ref_pics_sps = reader.decodeExponentialGolombNumber();
      lt_ref_pic_poc_lsb_sps = [];
      used_by_curr_pic_lt_sps_flag = [];
      for (let i = 0; i < num_long_term_ref_pics_sps; i += 1) {
        lt_ref_pic_poc_lsb_sps[i] = reader.read(log2_max_pic_order_cnt_lsb_minus4 + 4);
        used_by_curr_pic_lt_sps_flag[i] = !!reader.next();
      }
    }
    const sps_temporal_mvp_enabled_flag = !!reader.next();
    const strong_intra_smoothing_enabled_flag = !!reader.next();
    const vui_parameters_present_flag = !!reader.next();
    let vuiParameters;
    if (vui_parameters_present_flag) {
      vuiParameters = h265ParseVuiParameters(reader, sps_max_sub_layers_minus1);
    }
    const sps_extension_present_flag = !!reader.next();
    let sps_range_extension_flag;
    let sps_multilayer_extension_flag;
    let sps_3d_extension_flag;
    let sps_scc_extension_flag;
    let sps_extension_4bits;
    if (sps_extension_present_flag) {
      sps_range_extension_flag = !!reader.next();
      sps_multilayer_extension_flag = !!reader.next();
      sps_3d_extension_flag = !!reader.next();
      sps_scc_extension_flag = !!reader.next();
      sps_extension_4bits = reader.read(4);
    }
    if (sps_range_extension_flag) {
      throw new Error("Not implemented");
    }
    let spsMultilayerExtension;
    if (sps_multilayer_extension_flag) {
      spsMultilayerExtension = h265ParseSpsMultilayerExtension(reader);
    }
    let sps3dExtension;
    if (sps_3d_extension_flag) {
      sps3dExtension = h265ParseSps3dExtension(reader);
    }
    if (sps_scc_extension_flag) {
      throw new Error("Not implemented");
    }
    let sps_extension_data_flag;
    if (sps_extension_4bits) {
      sps_extension_data_flag = [];
      let i = 0;
      while (!reader.ended) {
        sps_extension_data_flag[i] = !!reader.next();
        i += 1;
      }
    }
    return {
      sps_video_parameter_set_id,
      sps_max_sub_layers_minus1,
      sps_temporal_id_nesting_flag,
      profileTierLevel,
      sps_seq_parameter_set_id,
      chroma_format_idc,
      separate_colour_plane_flag,
      pic_width_in_luma_samples,
      pic_height_in_luma_samples,
      conformance_window_flag,
      conf_win_left_offset,
      conf_win_right_offset,
      conf_win_top_offset,
      conf_win_bottom_offset,
      bit_depth_luma_minus8,
      bit_depth_chroma_minus8,
      log2_max_pic_order_cnt_lsb_minus4,
      sps_sub_layer_ordering_info_present_flag,
      sps_max_dec_pic_buffering_minus1,
      sps_max_num_reorder_pics,
      sps_max_latency_increase_plus1,
      log2_min_luma_coding_block_size_minus3,
      log2_diff_max_min_luma_coding_block_size,
      log2_min_luma_transform_block_size_minus2,
      log2_diff_max_min_luma_transform_block_size,
      max_transform_hierarchy_depth_inter,
      max_transform_hierarchy_depth_intra,
      scaling_list_enabled_flag,
      sps_scaling_list_data_present_flag,
      scalingListData,
      amp_enabled_flag,
      sample_adaptive_offset_enabled_flag,
      pcm_enabled_flag,
      pcm_sample_bit_depth_luma_minus1,
      pcm_sample_bit_depth_chroma_minus1,
      log2_min_pcm_luma_coding_block_size_minus3,
      log2_diff_max_min_pcm_luma_coding_block_size,
      pcm_loop_filter_disabled_flag,
      num_short_term_ref_pic_sets,
      shortTermRefPicSets,
      long_term_ref_pics_present_flag,
      num_long_term_ref_pics_sps,
      lt_ref_pic_poc_lsb_sps,
      used_by_curr_pic_lt_sps_flag,
      sps_temporal_mvp_enabled_flag,
      strong_intra_smoothing_enabled_flag,
      vui_parameters_present_flag,
      vuiParameters,
      sps_extension_present_flag,
      sps_range_extension_flag,
      sps_multilayer_extension_flag,
      sps_3d_extension_flag,
      sps_scc_extension_flag,
      sps_extension_4bits,
      spsMultilayerExtension,
      sps3dExtension,
      sps_extension_data_flag
    };
  }
  function h265ParseProfileTier(reader) {
    const profile_space = reader.read(2);
    const tier_flag = !!reader.next();
    const profile_idc = reader.read(5);
    const profileCompatibilitySet = reader.peekBytes(4);
    const profile_compatibility_flag = [];
    for (let j = 0; j < 32; j += 1) {
      profile_compatibility_flag[j] = !!reader.next();
    }
    const constraintSet = reader.peekBytes(6);
    const progressive_source_flag = !!reader.next();
    const interlaced_source_flag = !!reader.next();
    const non_packed_constraint_flag = !!reader.next();
    const frame_only_constraint_flag = !!reader.next();
    let max_12bit_constraint_flag;
    let max_10bit_constraint_flag;
    let max_8bit_constraint_flag;
    let max_422chroma_constraint_flag;
    let max_420chroma_constraint_flag;
    let max_monochrome_constraint_flag;
    let intra_constraint_flag;
    let one_picture_only_constraint_flag;
    let lower_bit_rate_constraint_flag;
    let max_14bit_constraint_flag;
    if (profile_idc === 4 || profile_compatibility_flag[4] || profile_idc === 5 || profile_compatibility_flag[5] || profile_idc === 6 || profile_compatibility_flag[6] || profile_idc === 7 || profile_compatibility_flag[7] || profile_idc === 8 || profile_compatibility_flag[8] || profile_idc === 9 || profile_compatibility_flag[9] || profile_idc === 10 || profile_compatibility_flag[10] || profile_idc === 11 || profile_compatibility_flag[11]) {
      max_12bit_constraint_flag = !!reader.next();
      max_10bit_constraint_flag = !!reader.next();
      max_8bit_constraint_flag = !!reader.next();
      max_422chroma_constraint_flag = !!reader.next();
      max_420chroma_constraint_flag = !!reader.next();
      max_monochrome_constraint_flag = !!reader.next();
      intra_constraint_flag = !!reader.next();
      one_picture_only_constraint_flag = !!reader.next();
      lower_bit_rate_constraint_flag = !!reader.next();
      if (profile_idc === 5 || profile_compatibility_flag[5] || profile_idc === 9 || profile_compatibility_flag[9] || profile_idc === 10 || profile_compatibility_flag[10] || profile_idc === 11 || profile_compatibility_flag[11]) {
        max_14bit_constraint_flag = !!reader.next();
        reader.skip(33);
      } else {
        reader.skip(34);
      }
    } else if (profile_idc === 2 || profile_compatibility_flag[2]) {
      reader.skip(7);
      one_picture_only_constraint_flag = !!reader.next();
      reader.skip(35);
    } else {
      reader.skip(43);
    }
    let inbld_flag;
    if (profile_idc === 1 || profile_compatibility_flag[1] || profile_idc === 2 || profile_compatibility_flag[2] || profile_idc === 3 || profile_compatibility_flag[3] || profile_idc === 4 || profile_compatibility_flag[4] || profile_idc === 5 || profile_compatibility_flag[5] || profile_idc === 9 || profile_compatibility_flag[9] || profile_idc === 11 || profile_compatibility_flag[11]) {
      inbld_flag = !!reader.next();
    } else {
      reader.skip(1);
    }
    return {
      profile_space,
      tier_flag,
      profile_idc,
      profileCompatibilitySet,
      profile_compatibility_flag,
      constraintSet,
      progressive_source_flag,
      interlaced_source_flag,
      non_packed_constraint_flag,
      frame_only_constraint_flag,
      max_12bit_constraint_flag,
      max_10bit_constraint_flag,
      max_8bit_constraint_flag,
      max_422chroma_constraint_flag,
      max_420chroma_constraint_flag,
      max_monochrome_constraint_flag,
      intra_constraint_flag,
      one_picture_only_constraint_flag,
      lower_bit_rate_constraint_flag,
      max_14bit_constraint_flag,
      inbld_flag
    };
  }
  function h265ParseProfileTierLevel(reader, profilePresentFlag, maxNumSubLayersMinus1) {
    let generalProfileTier;
    if (profilePresentFlag) {
      generalProfileTier = h265ParseProfileTier(reader);
    }
    const general_level_idc = reader.read(8);
    const sub_layer_profile_present_flag = [];
    const sub_layer_level_present_flag = [];
    for (let i = 0; i < maxNumSubLayersMinus1; i += 1) {
      sub_layer_profile_present_flag[i] = !!reader.next();
      sub_layer_level_present_flag[i] = !!reader.next();
    }
    if (maxNumSubLayersMinus1 > 0) {
      for (let i = maxNumSubLayersMinus1; i < 8; i += 1) {
        reader.read(2);
      }
    }
    const subLayerProfileTier = [];
    const sub_layer_level_idc = [];
    for (let i = 0; i < maxNumSubLayersMinus1; i += 1) {
      if (sub_layer_profile_present_flag[i]) {
        subLayerProfileTier[i] = h265ParseProfileTier(reader);
      }
      if (sub_layer_level_present_flag[i]) {
        sub_layer_level_idc[i] = reader.read(8);
      }
    }
    return {
      generalProfileTier,
      general_level_idc,
      sub_layer_profile_present_flag,
      sub_layer_level_present_flag,
      subLayerProfileTier,
      sub_layer_level_idc
    };
  }
  function h265ParseScalingListData(reader) {
    const scaling_list = [];
    for (let sizeId = 0; sizeId < 4; sizeId += 1) {
      scaling_list[sizeId] = [];
      for (let matrixId = 0; matrixId < 6; matrixId += sizeId === 3 ? 3 : 1) {
        const scaling_list_pred_mode_flag = !!reader.next();
        if (!scaling_list_pred_mode_flag) {
          reader.decodeExponentialGolombNumber();
        } else {
          let nextCoef = 8;
          const coefNum = Math.min(64, 1 << 4 + (sizeId << 1));
          if (sizeId > 1) {
            const scaling_list_dc_coef_minus8 = reader.decodeExponentialGolombNumber();
            nextCoef = scaling_list_dc_coef_minus8 + 8;
          }
          scaling_list[sizeId][matrixId] = [];
          for (let i = 0; i < coefNum; i += 1) {
            const scaling_list_delta_coef = reader.decodeExponentialGolombNumber();
            nextCoef = (nextCoef + scaling_list_delta_coef + 256) % 256;
            scaling_list[sizeId][matrixId][i] = nextCoef;
          }
        }
      }
    }
    return scaling_list;
  }
  function h265ParseShortTermReferencePictureSet(reader, stRpsIdx, num_short_term_ref_pic_sets, sets) {
    let inter_ref_pic_set_prediction_flag = false;
    if (stRpsIdx !== 0) {
      inter_ref_pic_set_prediction_flag = !!reader.next();
    }
    let delta_idx_minus1 = 0;
    let delta_rps_sign = false;
    let abs_delta_rps_minus1 = 0;
    const used_by_curr_pic_flag = [];
    const use_delta_flag = [];
    let num_negative_pics = 0;
    let num_positive_pics = 0;
    const delta_poc_s0_minus1 = [];
    const used_by_curr_pic_s0_flag = [];
    const delta_poc_s1_minus1 = [];
    const used_by_curr_pic_s1_flag = [];
    if (inter_ref_pic_set_prediction_flag) {
      if (stRpsIdx === num_short_term_ref_pic_sets) {
        delta_idx_minus1 = reader.decodeExponentialGolombNumber();
      }
      delta_rps_sign = !!reader.next();
      abs_delta_rps_minus1 = reader.decodeExponentialGolombNumber();
      const RefRpsIdx = stRpsIdx - (delta_idx_minus1 + 1);
      const RefRps = sets[RefRpsIdx];
      const NumDeltaPocs_RefRpsIdx = RefRps.num_negative_pics + RefRps.num_positive_pics;
      for (let j = 0; j <= NumDeltaPocs_RefRpsIdx; j += 1) {
        used_by_curr_pic_flag[j] = !!reader.next();
        if (!used_by_curr_pic_flag[j]) {
          use_delta_flag[j] = !!reader.next();
        } else {
          use_delta_flag[j] = true;
        }
      }
      const DeltaRps = (1 - 2 * Number(delta_rps_sign)) * (abs_delta_rps_minus1 + 1);
      const RefPocS0 = [];
      const RefPocS1 = [];
      const pocS0 = [];
      const pocS1 = [];
      let dPoc = 0;
      for (let i2 = 0; i2 < RefRps.num_negative_pics; i2 += 1) {
        dPoc -= RefRps.delta_poc_s0_minus1[i2] + 1;
        RefPocS0[i2] = dPoc;
      }
      dPoc = 0;
      for (let i2 = 0; i2 < RefRps.num_positive_pics; i2 += 1) {
        dPoc += RefRps.delta_poc_s1_minus1[i2] + 1;
        RefPocS1[i2] = dPoc;
      }
      let i = 0;
      if (RefRps.num_positive_pics > 0) {
        for (let j = RefRps.num_positive_pics - 1; j >= 0; j -= 1) {
          dPoc = RefPocS1[j] + DeltaRps;
          if (dPoc < 0 && use_delta_flag[RefRps.num_negative_pics + j]) {
            pocS0[i] = dPoc;
            used_by_curr_pic_s0_flag[i] = used_by_curr_pic_flag[RefRps.num_negative_pics + j];
            i += 1;
          }
        }
      }
      if (DeltaRps < 0 && use_delta_flag[NumDeltaPocs_RefRpsIdx]) {
        pocS0[i] = DeltaRps;
        used_by_curr_pic_s0_flag[i] = used_by_curr_pic_flag[NumDeltaPocs_RefRpsIdx];
        i += 1;
      }
      for (let j = 0; j < RefRps.num_negative_pics; j += 1) {
        dPoc = RefPocS0[j] + DeltaRps;
        if (dPoc < 0 && use_delta_flag[j]) {
          pocS0[i] = dPoc;
          used_by_curr_pic_s0_flag[i] = used_by_curr_pic_flag[j];
          i += 1;
        }
      }
      num_negative_pics = i;
      let prev = 0;
      for (i = 0; i < num_negative_pics; i += 1) {
        const current = pocS0[i];
        delta_poc_s0_minus1[i] = -(current - prev - 1);
        prev = current;
      }
      i = 0;
      if (RefRps.num_negative_pics > 0) {
        for (let j = RefRps.num_negative_pics - 1; j >= 0; j -= 1) {
          dPoc = RefPocS0[j] + DeltaRps;
          if (dPoc > 0 && use_delta_flag[j]) {
            pocS1[i] = dPoc;
            used_by_curr_pic_s1_flag[i] = used_by_curr_pic_flag[j];
            i += 1;
          }
        }
      }
      if (DeltaRps > 0 && use_delta_flag[NumDeltaPocs_RefRpsIdx]) {
        pocS1[i] = DeltaRps;
        used_by_curr_pic_s1_flag[i] = used_by_curr_pic_flag[NumDeltaPocs_RefRpsIdx];
        i += 1;
      }
      for (let j = 0; j < RefRps.num_positive_pics; j += 1) {
        dPoc = RefPocS1[j] + DeltaRps;
        if (dPoc > 0 && use_delta_flag[RefRps.num_negative_pics + j]) {
          pocS1[i] = dPoc;
          used_by_curr_pic_s1_flag[i] = used_by_curr_pic_flag[RefRps.num_negative_pics + j];
          i += 1;
        }
      }
      num_positive_pics = i;
      prev = 0;
      for (i = 0; i < num_positive_pics; i += 1) {
        const current = pocS1[i];
        delta_poc_s1_minus1[i] = current - prev - 1;
        prev = current;
      }
    } else {
      num_negative_pics = reader.decodeExponentialGolombNumber();
      num_positive_pics = reader.decodeExponentialGolombNumber();
      for (let i = 0; i < num_negative_pics; i += 1) {
        delta_poc_s0_minus1[i] = reader.decodeExponentialGolombNumber();
        used_by_curr_pic_s0_flag[i] = !!reader.next();
      }
      for (let i = 0; i < num_positive_pics; i += 1) {
        delta_poc_s1_minus1[i] = reader.decodeExponentialGolombNumber();
        used_by_curr_pic_s1_flag[i] = !!reader.next();
      }
    }
    return {
      stRpsIdx,
      num_short_term_ref_pic_sets,
      inter_ref_pic_set_prediction_flag,
      delta_idx_minus1,
      delta_rps_sign,
      abs_delta_rps_minus1,
      used_by_curr_pic_flag,
      use_delta_flag,
      num_negative_pics,
      num_positive_pics,
      delta_poc_s0_minus1,
      used_by_curr_pic_s0_flag,
      delta_poc_s1_minus1,
      used_by_curr_pic_s1_flag
    };
  }
  var H265AspectRatioIndicator = {
    Unspecified: 0,
    Square: 1,
    _12_11: 2,
    _10_11: 3,
    _16_11: 4,
    _40_33: 5,
    _24_11: 6,
    _20_11: 7,
    _32_11: 8,
    _80_33: 9,
    _18_11: 10,
    _15_11: 11,
    _64_33: 12,
    _160_99: 13,
    _4_3: 15,
    _3_2: 16,
    _2_1: 17,
    Extended: 255
  };
  function h265ParseVuiParameters(reader, sps_max_sub_layers_minus1) {
    const aspect_ratio_info_present_flag = !!reader.next();
    let aspect_ratio_idc;
    let sar_width;
    let sar_height;
    if (aspect_ratio_info_present_flag) {
      aspect_ratio_idc = reader.read(8);
      if (aspect_ratio_idc === H265AspectRatioIndicator.Extended) {
        sar_width = reader.read(16);
        sar_height = reader.read(16);
      }
    }
    const overscan_info_present_flag = !!reader.next();
    let overscan_appropriate_flag;
    if (overscan_info_present_flag) {
      overscan_appropriate_flag = !!reader.next();
    }
    const video_signal_type_present_flag = !!reader.next();
    let video_format;
    let video_full_range_flag;
    let colour_description_present_flag;
    let colour_primaries;
    let transfer_characteristics;
    let matrix_coeffs;
    if (video_signal_type_present_flag) {
      video_format = reader.read(3);
      video_full_range_flag = !!reader.next();
      colour_description_present_flag = !!reader.next();
      if (colour_description_present_flag) {
        colour_primaries = reader.read(8);
        transfer_characteristics = reader.read(8);
        matrix_coeffs = reader.read(8);
      }
    }
    const chroma_loc_info_present_flag = !!reader.next();
    let chroma_sample_loc_type_top_field;
    let chroma_sample_loc_type_bottom_field;
    if (chroma_loc_info_present_flag) {
      chroma_sample_loc_type_top_field = reader.decodeExponentialGolombNumber();
      chroma_sample_loc_type_bottom_field = reader.decodeExponentialGolombNumber();
    }
    const neutral_chroma_indication_flag = !!reader.next();
    const field_seq_flag = !!reader.next();
    const frame_field_info_present_flag = !!reader.next();
    const default_display_window_flag = !!reader.next();
    let def_disp_win_left_offset;
    let def_disp_win_right_offset;
    let def_disp_win_top_offset;
    let def_disp_win_bottom_offset;
    if (default_display_window_flag) {
      def_disp_win_left_offset = reader.decodeExponentialGolombNumber();
      def_disp_win_right_offset = reader.decodeExponentialGolombNumber();
      def_disp_win_top_offset = reader.decodeExponentialGolombNumber();
      def_disp_win_bottom_offset = reader.decodeExponentialGolombNumber();
    }
    const vui_timing_info_present_flag = !!reader.next();
    let vui_num_units_in_tick;
    let vui_time_scale;
    let vui_poc_proportional_to_timing_flag;
    let vui_num_ticks_poc_diff_one_minus1;
    let vui_hrd_parameters_present_flag;
    let vui_hrd_parameters;
    if (vui_timing_info_present_flag) {
      vui_num_units_in_tick = reader.read(32);
      vui_time_scale = reader.read(32);
      vui_poc_proportional_to_timing_flag = !!reader.next();
      if (vui_poc_proportional_to_timing_flag) {
        vui_num_ticks_poc_diff_one_minus1 = reader.decodeExponentialGolombNumber();
      }
      vui_hrd_parameters_present_flag = !!reader.next();
      if (vui_hrd_parameters_present_flag) {
        vui_hrd_parameters = h265ParseHrdParameters(reader, true, sps_max_sub_layers_minus1);
      }
    }
    const bitstream_restriction_flag = !!reader.next();
    let tiles_fixed_structure_flag;
    let motion_vectors_over_pic_boundaries_flag;
    let restricted_ref_pic_lists_flag;
    let min_spatial_segmentation_idc;
    let max_bytes_per_pic_denom;
    let max_bits_per_min_cu_denom;
    let log2_max_mv_length_horizontal;
    let log2_max_mv_length_vertical;
    if (bitstream_restriction_flag) {
      tiles_fixed_structure_flag = !!reader.next();
      motion_vectors_over_pic_boundaries_flag = !!reader.next();
      restricted_ref_pic_lists_flag = !!reader.next();
      min_spatial_segmentation_idc = reader.decodeExponentialGolombNumber();
      max_bytes_per_pic_denom = reader.decodeExponentialGolombNumber();
      max_bits_per_min_cu_denom = reader.decodeExponentialGolombNumber();
      log2_max_mv_length_horizontal = reader.decodeExponentialGolombNumber();
      log2_max_mv_length_vertical = reader.decodeExponentialGolombNumber();
    }
    return {
      aspect_ratio_info_present_flag,
      aspect_ratio_idc,
      sar_width,
      sar_height,
      overscan_info_present_flag,
      overscan_appropriate_flag,
      video_signal_type_present_flag,
      video_format,
      video_full_range_flag,
      colour_description_present_flag,
      colour_primaries,
      transfer_characteristics,
      matrix_coeffs,
      chroma_loc_info_present_flag,
      chroma_sample_loc_type_top_field,
      chroma_sample_loc_type_bottom_field,
      neutral_chroma_indication_flag,
      field_seq_flag,
      frame_field_info_present_flag,
      default_display_window_flag,
      def_disp_win_left_offset,
      def_disp_win_right_offset,
      def_disp_win_top_offset,
      def_disp_win_bottom_offset,
      vui_timing_info_present_flag,
      vui_num_units_in_tick,
      vui_time_scale,
      vui_poc_proportional_to_timing_flag,
      vui_num_ticks_poc_diff_one_minus1,
      vui_hrd_parameters_present_flag,
      vui_hrd_parameters,
      bitstream_restriction_flag,
      tiles_fixed_structure_flag,
      motion_vectors_over_pic_boundaries_flag,
      restricted_ref_pic_lists_flag,
      min_spatial_segmentation_idc,
      max_bytes_per_pic_denom,
      max_bits_per_min_cu_denom,
      log2_max_mv_length_horizontal,
      log2_max_mv_length_vertical
    };
  }
  function h265ParseHrdParameters(reader, commonInfPresentFlag, maxNumSubLayersMinus1) {
    let nal_hrd_parameters_present_flag;
    let vcl_hrd_parameters_present_flag;
    let sub_pic_hrd_params_present_flag;
    let tick_divisor_minus2;
    let du_cpb_removal_delay_increment_length_minus1;
    let sub_pic_cpb_params_in_pic_timing_sei_flag;
    let dpb_output_delay_du_length_minus1;
    let bit_rate_scale;
    let cpb_size_scale;
    let cpb_size_du_scale;
    let initial_cpb_removal_delay_length_minus1;
    let au_cpb_removal_delay_length_minus1;
    let dpb_output_delay_length_minus1;
    if (commonInfPresentFlag) {
      nal_hrd_parameters_present_flag = !!reader.next();
      vcl_hrd_parameters_present_flag = !!reader.next();
      if (nal_hrd_parameters_present_flag || vcl_hrd_parameters_present_flag) {
        sub_pic_hrd_params_present_flag = !!reader.next();
        if (sub_pic_hrd_params_present_flag) {
          tick_divisor_minus2 = reader.read(8);
          du_cpb_removal_delay_increment_length_minus1 = reader.read(5);
          sub_pic_cpb_params_in_pic_timing_sei_flag = !!reader.next();
          dpb_output_delay_du_length_minus1 = reader.read(5);
        }
        bit_rate_scale = reader.read(4);
        cpb_size_scale = reader.read(4);
        if (sub_pic_hrd_params_present_flag) {
          cpb_size_du_scale = reader.read(4);
        }
        initial_cpb_removal_delay_length_minus1 = reader.read(5);
        au_cpb_removal_delay_length_minus1 = reader.read(5);
        dpb_output_delay_length_minus1 = reader.read(5);
      }
    }
    const fixed_pic_rate_general_flag = [];
    const fixed_pic_rate_within_cvs_flag = [];
    const elemental_duration_in_tc_minus1 = [];
    const low_delay_hrd_flag = [];
    const cpb_cnt_minus1 = [];
    const nalHrdParameters = [];
    const vclHrdParameters = [];
    for (let i = 0; i <= maxNumSubLayersMinus1; i += 1) {
      fixed_pic_rate_general_flag[i] = !!reader.next();
      if (!fixed_pic_rate_general_flag[i]) {
        fixed_pic_rate_within_cvs_flag[i] = !!reader.next();
      }
      if (fixed_pic_rate_within_cvs_flag[i]) {
        elemental_duration_in_tc_minus1[i] = reader.decodeExponentialGolombNumber();
      } else {
        low_delay_hrd_flag[i] = !!reader.next();
      }
      if (!low_delay_hrd_flag[i]) {
        cpb_cnt_minus1[i] = reader.decodeExponentialGolombNumber();
      }
      if (nal_hrd_parameters_present_flag) {
        nalHrdParameters[i] = h265ParseSubLayerHrdParameters(reader, i, getCpbCnt(cpb_cnt_minus1[i]));
      }
      if (vcl_hrd_parameters_present_flag) {
        vclHrdParameters[i] = h265ParseSubLayerHrdParameters(reader, i, getCpbCnt(cpb_cnt_minus1[i]));
      }
    }
    return {
      nal_hrd_parameters_present_flag,
      vcl_hrd_parameters_present_flag,
      sub_pic_hrd_params_present_flag,
      tick_divisor_minus2,
      du_cpb_removal_delay_increment_length_minus1,
      sub_pic_cpb_params_in_pic_timing_sei_flag,
      dpb_output_delay_du_length_minus1,
      bit_rate_scale,
      cpb_size_scale,
      cpb_size_du_scale,
      initial_cpb_removal_delay_length_minus1,
      au_cpb_removal_delay_length_minus1,
      dpb_output_delay_length_minus1,
      fixed_pic_rate_general_flag,
      fixed_pic_rate_within_cvs_flag,
      elemental_duration_in_tc_minus1,
      low_delay_hrd_flag,
      cpb_cnt_minus1,
      nalHrdParameters,
      vclHrdParameters
    };
  }
  function h265ParseSubLayerHrdParameters(reader, subLayerId, CpbCnt) {
    const bit_rate_value_minus1 = [];
    const cpb_size_value_minus1 = [];
    const cpb_size_du_value_minus1 = [];
    const bit_rate_du_value_minus1 = [];
    const cbr_flag = [];
    for (let i = 0; i < CpbCnt; i += 1) {
      bit_rate_value_minus1[i] = reader.decodeExponentialGolombNumber();
      cpb_size_value_minus1[i] = reader.decodeExponentialGolombNumber();
      if (subLayerId > 0) {
        cbr_flag[i] = !!reader.next();
      }
    }
    return {
      bit_rate_value_minus1,
      cpb_size_value_minus1,
      cpb_size_du_value_minus1,
      bit_rate_du_value_minus1,
      cbr_flag
    };
  }
  function getCpbCnt(cpb_cnt_minus_1) {
    return cpb_cnt_minus_1 + 1;
  }
  function h265SearchConfiguration(buffer2) {
    let videoParameterSet;
    let sequenceParameterSet;
    let pictureParameterSet;
    let count = 0;
    for (const nalu of annexBSplitNalu(buffer2)) {
      const header = h265ParseNaluHeader(nalu);
      const raw = {
        ...header,
        data: nalu,
        rbsp: nalu.subarray(2)
      };
      switch (header.nal_unit_type) {
        case 32:
          videoParameterSet = raw;
          break;
        case 33:
          sequenceParameterSet = raw;
          break;
        case 34:
          pictureParameterSet = raw;
          break;
        default:
          continue;
      }
      count += 1;
      if (count === 3) {
        return {
          videoParameterSet,
          sequenceParameterSet,
          pictureParameterSet
        };
      }
    }
    throw new Error("Invalid data");
  }
  function h265ParseSpsMultilayerExtension(reader) {
    const inter_view_mv_vert_constraint_flag = !!reader.next();
    return {
      inter_view_mv_vert_constraint_flag
    };
  }
  function h265ParseSps3dExtension(reader) {
    const iv_di_mc_enabled_flag = [];
    const iv_mv_scal_enabled_flag = [];
    iv_di_mc_enabled_flag[0] = !!reader.next();
    iv_mv_scal_enabled_flag[0] = !!reader.next();
    const log2_ivmc_sub_pb_size_minus3 = reader.decodeExponentialGolombNumber();
    const iv_res_pred_enabled_flag = !!reader.next();
    const depth_ref_enabled_flag = !!reader.next();
    const vsp_mc_enabled_flag = !!reader.next();
    const dbbp_enabled_flag = !!reader.next();
    iv_di_mc_enabled_flag[1] = !!reader.next();
    iv_mv_scal_enabled_flag[1] = !!reader.next();
    const tex_mc_enabled_flag = !!reader.next();
    const log2_texmc_sub_pb_size_minus3 = reader.decodeExponentialGolombNumber();
    const intra_contour_enabled_flag = !!reader.next();
    const intra_dc_only_wedge_enabled_flag = !!reader.next();
    const cqt_cu_part_pred_enabled_flag = !!reader.next();
    const inter_dc_only_enabled_flag = !!reader.next();
    const skip_intra_enabled_flag = !!reader.next();
    return {
      iv_di_mc_enabled_flag,
      iv_mv_scal_enabled_flag,
      log2_ivmc_sub_pb_size_minus3,
      iv_res_pred_enabled_flag,
      depth_ref_enabled_flag,
      vsp_mc_enabled_flag,
      dbbp_enabled_flag,
      tex_mc_enabled_flag,
      log2_texmc_sub_pb_size_minus3,
      intra_contour_enabled_flag,
      intra_dc_only_wedge_enabled_flag,
      cqt_cu_part_pred_enabled_flag,
      inter_dc_only_enabled_flag,
      skip_intra_enabled_flag
    };
  }
  function h265ParseConfiguration(data) {
    const { videoParameterSet, sequenceParameterSet, pictureParameterSet } = h265SearchConfiguration(data);
    const { profileTierLevel: { generalProfileTier: { profile_space: generalProfileSpace, tier_flag: generalTierFlag, profile_idc: generalProfileIndex, profileCompatibilitySet: generalProfileCompatibilitySet, constraintSet: generalConstraintSet }, general_level_idc: generalLevelIndex } } = h265ParseVideoParameterSet(videoParameterSet.rbsp);
    const { chroma_format_idc, pic_width_in_luma_samples: encodedWidth, pic_height_in_luma_samples: encodedHeight, conf_win_left_offset: cropLeft = 0, conf_win_right_offset: cropRight = 0, conf_win_top_offset: cropTop = 0, conf_win_bottom_offset: cropBottom = 0 } = h265ParseSequenceParameterSet(sequenceParameterSet.rbsp);
    const SubWidthC = getSubWidthC(chroma_format_idc);
    const SubHeightC = getSubHeightC(chroma_format_idc);
    const croppedWidth = encodedWidth - SubWidthC * (cropLeft + cropRight);
    const croppedHeight = encodedHeight - SubHeightC * (cropTop + cropBottom);
    return {
      videoParameterSet,
      sequenceParameterSet,
      pictureParameterSet,
      generalProfileSpace,
      generalProfileIndex,
      generalProfileCompatibilitySet,
      generalTierFlag,
      generalLevelIndex,
      generalConstraintSet,
      encodedWidth,
      encodedHeight,
      cropLeft,
      cropRight,
      cropTop,
      cropBottom,
      croppedWidth,
      croppedHeight
    };
  }

  // node_modules/@yume-chan/adb-scrcpy/esm/connection.js
  var SCRCPY_SOCKET_NAME_PREFIX = "scrcpy";
  var AdbScrcpyConnection = class {
    adb;
    options;
    socketName;
    constructor(adb, options) {
      this.adb = adb;
      this.options = options;
      this.socketName = this.getSocketName();
    }
    initialize() {
    }
    getSocketName() {
      let socketName = "localabstract:" + SCRCPY_SOCKET_NAME_PREFIX;
      if (this.options.scid !== void 0) {
        socketName += "_" + this.options.scid.padStart(8, "0");
      }
      return socketName;
    }
    dispose() {
    }
  };
  var AdbScrcpyForwardConnection = class extends AdbScrcpyConnection {
    #disposed = false;
    #connect() {
      return this.adb.createSocket(this.socketName);
    }
    async #connectAndRetry(sendDummyByte) {
      for (let i = 0; !this.#disposed && i < 100; i += 1) {
        try {
          const stream = await this.#connect();
          if (sendDummyByte) {
            const buffered = new BufferedReadableStream(stream.readable);
            await buffered.readExactly(1);
            return {
              readable: buffered.release(),
              writable: stream.writable
            };
          }
          return stream;
        } catch {
          await delay(100);
        }
      }
      throw new Error(`Can't connect to server after 100 retries`);
    }
    async getStreams() {
      let { sendDummyByte } = this.options;
      const streams = {};
      if (this.options.video) {
        const stream = await this.#connectAndRetry(sendDummyByte);
        streams.video = stream.readable;
        sendDummyByte = false;
      }
      if (this.options.audio) {
        const stream = await this.#connectAndRetry(sendDummyByte);
        streams.audio = stream.readable;
        sendDummyByte = false;
      }
      if (this.options.control) {
        const stream = await this.#connectAndRetry(sendDummyByte);
        streams.control = stream;
        sendDummyByte = false;
      }
      return streams;
    }
    dispose() {
      this.#disposed = true;
    }
  };
  var AdbScrcpyReverseConnection = class extends AdbScrcpyConnection {
    #streams;
    #address;
    async initialize() {
      await this.adb.reverse.remove(this.socketName).catch((e) => {
        if (e instanceof AdbReverseNotSupportedError) {
          throw e;
        }
      });
      let queueController;
      const queue = new PushReadableStream((controller) => {
        queueController = controller;
      });
      this.#streams = queue.getReader();
      this.#address = await this.adb.reverse.add(this.socketName, async (socket) => {
        await queueController.enqueue(socket);
      });
    }
    async #accept() {
      return (await this.#streams.read()).value;
    }
    async getStreams() {
      const streams = {};
      if (this.options.video) {
        const stream = await this.#accept();
        streams.video = stream.readable;
      }
      if (this.options.audio) {
        const stream = await this.#accept();
        streams.audio = stream.readable;
      }
      if (this.options.control) {
        const stream = await this.#accept();
        streams.control = stream;
      }
      return streams;
    }
    dispose() {
      this.adb.reverse.remove(this.#address).catch(NOOP2);
    }
  };

  // node_modules/@yume-chan/adb-scrcpy/esm/video.js
  var AdbScrcpyVideoStream = class {
    #options;
    #metadata;
    get metadata() {
      return this.#metadata;
    }
    #stream;
    get stream() {
      return this.#stream;
    }
    #sizeChanged = new StickyEventEmitter();
    get sizeChanged() {
      return this.#sizeChanged.event;
    }
    #width = 0;
    get width() {
      return this.#width;
    }
    #height = 0;
    get height() {
      return this.#height;
    }
    constructor(options, metadata, stream) {
      this.#options = options;
      this.#metadata = metadata;
      this.#stream = stream.pipeThrough(this.#options.createMediaStreamTransformer()).pipeThrough(new InspectStream((packet) => {
        if (packet.type === "configuration") {
          switch (metadata.codec) {
            case ScrcpyVideoCodecId.H264:
              this.#configureH264(packet.data);
              break;
            case ScrcpyVideoCodecId.H265:
              this.#configureH265(packet.data);
              break;
            case ScrcpyVideoCodecId.AV1:
              break;
          }
        } else if (metadata.codec === ScrcpyVideoCodecId.AV1) {
          this.#configureAv1(packet.data);
        }
      }));
    }
    #configureH264(data) {
      const { croppedWidth, croppedHeight } = h264ParseConfiguration(data);
      this.#width = croppedWidth;
      this.#height = croppedHeight;
      this.#sizeChanged.fire({ width: croppedWidth, height: croppedHeight });
    }
    #configureH265(data) {
      const { croppedWidth, croppedHeight } = h265ParseConfiguration(data);
      this.#width = croppedWidth;
      this.#height = croppedHeight;
      this.#sizeChanged.fire({ width: croppedWidth, height: croppedHeight });
    }
    #configureAv1(data) {
      const parser = new Av1(data);
      const sequenceHeader = parser.searchSequenceHeaderObu();
      if (!sequenceHeader) {
        return;
      }
      const { max_frame_width_minus_1, max_frame_height_minus_1 } = sequenceHeader;
      const width = max_frame_width_minus_1 + 1;
      const height = max_frame_height_minus_1 + 1;
      this.#width = width;
      this.#height = height;
      this.#sizeChanged.fire({ width, height });
    }
  };

  // node_modules/@yume-chan/adb-scrcpy/esm/client.js
  function arrayToStream(array) {
    return new PushReadableStream(async (controller) => {
      for (const item of array) {
        await controller.enqueue(item);
      }
    });
  }
  function concatStreams(...streams) {
    return new PushReadableStream(async (controller) => {
      for (const stream of streams) {
        const reader = stream.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          await controller.enqueue(value);
        }
      }
    });
  }
  var AdbScrcpyExitedError = class extends Error {
    output;
    constructor(output) {
      super("scrcpy server exited prematurely");
      this.output = output;
    }
  };
  var AdbScrcpyClient = class _AdbScrcpyClient {
    static async pushServer(adb, file, filename = DefaultServerPath) {
      const sync = await adb.sync();
      try {
        await sync.write({
          filename,
          file
        });
      } finally {
        await sync.dispose();
      }
    }
    static async start(adb, path, options) {
      let connection;
      let process2;
      try {
        try {
          connection = options.createConnection(adb);
          await connection.initialize();
        } catch (e) {
          if (e instanceof AdbReverseNotSupportedError) {
            options.value.tunnelForward = true;
            connection = options.createConnection(adb);
            await connection.initialize();
          } else {
            connection = void 0;
            throw e;
          }
        }
        const args = [
          `CLASSPATH=${path}`,
          // Set environment variable
          "app_process",
          "/",
          // Parent dir (unused but required)
          "com.genymobile.scrcpy.Server",
          options.version,
          ...options.serialize()
        ];
        if (options.spawner) {
          process2 = await options.spawner.spawn(args);
        } else {
          process2 = await adb.subprocess.noneProtocol.spawn(args);
        }
        const output = process2.output.pipeThrough(new TextDecoderStream()).pipeThrough(new SplitStringStream("\n"));
        const lines = [];
        const abortController = new AbortController();
        const pipe = output.pipeTo(new WritableStream({
          write(chunk) {
            lines.push(chunk);
          }
        }), {
          signal: abortController.signal,
          preventCancel: true
        }).catch((e) => {
          if (abortController.signal.aborted) {
            return;
          }
          throw e;
        });
        const streams = await Promise.race([
          process2.exited.then(() => {
            throw new AdbScrcpyExitedError(lines);
          }),
          connection.getStreams()
        ]);
        abortController.abort();
        await pipe;
        return new _AdbScrcpyClient({
          options,
          process: process2,
          output: concatStreams(arrayToStream(lines), output),
          videoStream: streams.video,
          audioStream: streams.audio,
          controlStream: streams.control
        });
      } catch (e) {
        await process2?.kill();
        throw e;
      } finally {
        connection?.dispose();
      }
    }
    /**
     * This method will modify the given `options`,
     * so don't reuse it elsewhere.
     */
    static getEncoders(adb, path, options) {
      options.setListEncoders();
      return options.getEncoders(adb, path);
    }
    /**
     * This method will modify the given `options`,
     * so don't reuse it elsewhere.
     */
    static getDisplays(adb, path, options) {
      options.setListDisplays();
      return options.getDisplays(adb, path);
    }
    #options;
    #process;
    #output;
    get output() {
      return this.#output;
    }
    get exited() {
      return this.#process.exited;
    }
    #videoStream;
    /**
     * Gets a `Promise` that resolves to the parsed video stream.
     *
     * On server version 2.1 and above, it will be `undefined` if
     * video is disabled by `options.video: false`.
     *
     * Note: if it's not `undefined`, it must be consumed to prevent
     * the connection from being blocked.
     */
    get videoStream() {
      return this.#videoStream;
    }
    #audioStream;
    /**
     * Gets a `Promise` that resolves to the parsed audio stream.
     *
     * On server versions before 2.0, it will always be `undefined`.
     * On server version 2.0 and above, it will be `undefined` if
     * audio is disabled by `options.audio: false`.
     *
     * Note: if it's not `undefined`, it must be consumed to prevent
     * the connection from being blocked.
     */
    get audioStream() {
      return this.#audioStream;
    }
    #controller;
    /**
     * Gets the control message writer.
     *
     * On server version 1.22 and above, it will be `undefined` if
     * control is disabled by `options.control: false`.
     */
    get controller() {
      return this.#controller;
    }
    get clipboard() {
      return this.#options.clipboard;
    }
    constructor({ options, process: process2, output, videoStream, audioStream, controlStream }) {
      this.#options = options;
      this.#process = process2;
      this.#output = output;
      this.#videoStream = videoStream ? this.#createVideoStream(videoStream) : void 0;
      this.#audioStream = audioStream ? this.#createAudioStream(audioStream) : void 0;
      if (controlStream) {
        this.#controller = new ScrcpyControlMessageWriter(controlStream.writable.getWriter(), options);
        this.#parseDeviceMessages(controlStream.readable).catch(() => {
        });
      }
    }
    async #parseDeviceMessages(controlStream) {
      const buffered = new BufferedReadableStream(controlStream);
      try {
        while (true) {
          let id;
          try {
            const result = await buffered.readExactly(1);
            id = result[0];
          } catch (e) {
            if (e instanceof ExactReadableEndedError) {
              this.#options.deviceMessageParsers.close();
              break;
            }
            throw e;
          }
          await this.#options.deviceMessageParsers.parse(id, buffered);
        }
      } catch (e) {
        this.#options.deviceMessageParsers.error(e);
        await tryCancel(buffered);
      }
    }
    async #createVideoStream(initialStream) {
      const { metadata, stream } = await this.#options.parseVideoStreamMetadata(initialStream);
      return new AdbScrcpyVideoStream(this.#options, metadata, stream);
    }
    async #createAudioStream(initialStream) {
      if (!this.#options.parseAudioStreamMetadata) {
        throw new Error("parsing audio stream is not supported in this version");
      }
      const metadata = await this.#options.parseAudioStreamMetadata(initialStream);
      switch (metadata.type) {
        case "disabled":
        case "errored":
          return metadata;
        case "success":
          return {
            ...metadata,
            stream: metadata.stream.pipeThrough(this.#options.createMediaStreamTransformer())
          };
        default:
          throw new Error(`Unexpected audio metadata type ${metadata["type"]}`);
      }
    }
    async close() {
      await this.#process.kill();
    }
  };

  // node_modules/@yume-chan/adb-scrcpy/esm/1_15/impl/get-displays.js
  async function getDisplays(adb, path, options) {
    try {
      const client = await AdbScrcpyClient.start(adb, path, options);
      await client.close();
      throw new Error("Unexpected server output");
    } catch (e) {
      if (e instanceof AdbScrcpyExitedError) {
        if (e.output[0]?.startsWith("[server] ERROR:")) {
          throw e;
        }
        const displays = [];
        for (const line of e.output) {
          const display = options.parseDisplay(line);
          if (display) {
            displays.push(display);
          }
        }
        return displays;
      }
      throw e;
    }
  }

  // node_modules/@yume-chan/adb-scrcpy/esm/2_0/impl/get-encoders.js
  async function getEncoders(adb, path, options) {
    try {
      const client = await AdbScrcpyClient.start(adb, path, options);
      await client.close();
      throw new Error("Unexpected server output");
    } catch (e) {
      if (e instanceof AdbScrcpyExitedError) {
        if (e.output[0]?.startsWith("[server] ERROR:")) {
          throw e;
        }
        const encoders = [];
        for (const line of e.output) {
          const encoder = options.parseEncoder(line);
          if (encoder) {
            encoders.push(encoder);
          }
        }
        return encoders;
      }
      throw e;
    }
  }

  // node_modules/@yume-chan/adb-scrcpy/esm/2_1/impl/create-connection.js
  function createConnection(adb, options) {
    const connectionOptions = {
      scid: toScrcpyOptionValue(options.scid, void 0),
      video: options.video,
      audio: options.audio,
      control: options.control,
      sendDummyByte: options.sendDummyByte
    };
    if (options.tunnelForward) {
      return new AdbScrcpyForwardConnection(adb, connectionOptions);
    } else {
      return new AdbScrcpyReverseConnection(adb, connectionOptions);
    }
  }

  // node_modules/@yume-chan/adb-scrcpy/esm/3_3_3.js
  var AdbScrcpyOptions3_3_3 = class extends ScrcpyOptions3_3_1 {
    version;
    spawner;
    constructor(init, clientOptions) {
      super(init);
      this.version = clientOptions?.version ?? "3.3.3";
      this.spawner = clientOptions?.spawner;
    }
    getEncoders(adb, path) {
      return getEncoders(adb, path, this);
    }
    getDisplays(adb, path) {
      return getDisplays(adb, path, this);
    }
    createConnection(adb) {
      return createConnection(adb, this.value);
    }
  };

  // node_modules/@yume-chan/adb-scrcpy/esm/latest.js
  var AdbScrcpyOptionsLatest = class extends AdbScrcpyOptions3_3_3 {
    constructor(init, clientOptions) {
      super(init, clientOptions);
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/codec/utils.js
  function hexDigits(value) {
    return value.toString(16).toUpperCase();
  }
  function hexTwoDigits(value) {
    return value.toString(16).toUpperCase().padStart(2, "0");
  }
  function decimalTwoDigits(value) {
    return value.toString(10).padStart(2, "0");
  }

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/codec/av1.js
  var Av1Codec = class {
    #decoder;
    #updateSize;
    #options;
    #config;
    #configured = false;
    constructor(decoder, updateSize, options) {
      this.#decoder = decoder;
      this.#updateSize = updateSize;
      this.#options = options;
    }
    #parseConfig(data) {
      const parser = new Av1(data);
      const sequenceHeader = parser.searchSequenceHeaderObu();
      if (!sequenceHeader) {
        return;
      }
      const { seq_profile: seqProfile, seq_level_idx: [seqLevelIdx = 0], max_frame_width_minus_1, max_frame_height_minus_1, color_config: { BitDepth, mono_chrome: monoChrome, subsampling_x: subsamplingX, subsampling_y: subsamplingY, chroma_sample_position: chromaSamplePosition, color_description_present_flag } } = sequenceHeader;
      let colorPrimaries;
      let transferCharacteristics;
      let matrixCoefficients;
      let colorRange;
      if (color_description_present_flag) {
        ({
          color_primaries: colorPrimaries,
          transfer_characteristics: transferCharacteristics,
          matrix_coefficients: matrixCoefficients,
          color_range: colorRange
        } = sequenceHeader.color_config);
      } else {
        colorPrimaries = Av1.ColorPrimaries.Bt709;
        transferCharacteristics = Av1.TransferCharacteristics.Bt709;
        matrixCoefficients = Av1.MatrixCoefficients.Bt709;
        colorRange = false;
      }
      const width = max_frame_width_minus_1 + 1;
      const height = max_frame_height_minus_1 + 1;
      this.#updateSize(width, height);
      const codec = [
        "av01",
        seqProfile.toString(16),
        decimalTwoDigits(seqLevelIdx) + (sequenceHeader.seq_tier[0] ? "H" : "M"),
        decimalTwoDigits(BitDepth),
        monoChrome ? "1" : "0",
        (subsamplingX ? "1" : "0") + (subsamplingY ? "1" : "0") + chromaSamplePosition.toString(),
        decimalTwoDigits(colorPrimaries),
        decimalTwoDigits(transferCharacteristics),
        decimalTwoDigits(matrixCoefficients),
        colorRange ? "1" : "0"
      ].join(".");
      this.#config = {
        codec,
        hardwareAcceleration: this.#options?.hardwareAcceleration ?? "no-preference",
        optimizeForLatency: true
      };
      this.#configured = false;
    }
    decode(packet) {
      if (packet.type === "configuration") {
        return;
      }
      this.#parseConfig(packet.data);
      if (!this.#config) {
        throw new Error("Decoder not configured");
      }
      if (packet.keyframe) {
        if (this.#decoder.decodeQueueSize) {
          this.#decoder.reset();
          this.#decoder.configure(this.#config);
          this.#configured = true;
        } else if (!this.#configured) {
          this.#decoder.configure(this.#config);
          this.#configured = true;
        }
      }
      this.#decoder.decode(new EncodedVideoChunk({
        // AV1 requires Scrcpy 2.0 where `keyframe` flag must be set
        type: packet.keyframe ? "key" : "delta",
        timestamp: 0,
        data: packet.data
      }));
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/codec/h26x.js
  var H26xDecoder = class {
    #decoder;
    #config;
    #configured = false;
    constructor(decoder) {
      this.#decoder = decoder;
    }
    #configureAndDecodeFirstKeyframe(config, packet) {
      this.#decoder.configure(config);
      this.#configured = true;
      const { raw } = config;
      const data = new Uint8Array(raw.length + packet.data.length);
      data.set(raw, 0);
      data.set(packet.data, raw.length);
      this.#decoder.decode(new EncodedVideoChunk({
        type: "key",
        timestamp: 0,
        data
      }));
    }
    decode(packet) {
      if (packet.type === "configuration") {
        this.#config = {
          ...this.configure(packet.data),
          raw: packet.data
        };
        this.#configured = false;
        return;
      }
      if (!this.#config) {
        throw new Error("Decoder not configured");
      }
      if (packet.keyframe) {
        if (this.#decoder.decodeQueueSize) {
          this.#decoder.reset();
          this.#configureAndDecodeFirstKeyframe(this.#config, packet);
          return;
        }
        if (!this.#configured) {
          this.#configureAndDecodeFirstKeyframe(this.#config, packet);
          return;
        }
      }
      if (!this.#configured) {
        if (packet.keyframe === void 0) {
          this.#configureAndDecodeFirstKeyframe(this.#config, packet);
          return;
        }
        throw new Error("Expect a keyframe but got a delta frame");
      }
      this.#decoder.decode(new EncodedVideoChunk({
        // Treat `undefined` as `key`, otherwise won't decode.
        type: packet.keyframe === false ? "delta" : "key",
        timestamp: 0,
        data: packet.data
      }));
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/codec/h264.js
  var H264Decoder = class extends H26xDecoder {
    #updateSize;
    #options;
    constructor(decoder, updateSize, options) {
      super(decoder);
      this.#updateSize = updateSize;
      this.#options = options;
    }
    configure(data) {
      const { profileIndex, constraintSet, levelIndex, croppedWidth, croppedHeight } = h264ParseConfiguration(data);
      this.#updateSize(croppedWidth, croppedHeight);
      const codec = "avc1." + hexTwoDigits(profileIndex) + hexTwoDigits(constraintSet) + hexTwoDigits(levelIndex);
      return {
        codec,
        hardwareAcceleration: this.#options?.hardwareAcceleration ?? "no-preference",
        optimizeForLatency: true
      };
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/codec/h265.js
  var H265Decoder = class extends H26xDecoder {
    #updateSize;
    #options;
    constructor(decoder, updateSize, options) {
      super(decoder);
      this.#updateSize = updateSize;
      this.#options = options;
    }
    configure(data) {
      const { generalProfileSpace, generalProfileIndex, generalProfileCompatibilitySet, generalTierFlag, generalLevelIndex, generalConstraintSet, croppedWidth, croppedHeight } = h265ParseConfiguration(data);
      this.#updateSize(croppedWidth, croppedHeight);
      const codec = [
        "hev1",
        ["", "A", "B", "C"][generalProfileSpace] + generalProfileIndex.toString(),
        hexDigits(getUint32LittleEndian(generalProfileCompatibilitySet, 0)),
        (generalTierFlag ? "H" : "L") + generalLevelIndex.toString(),
        ...Array.from(generalConstraintSet, hexDigits)
      ].join(".");
      return {
        codec,
        // Microsoft Edge requires explicit size to work
        codedWidth: croppedWidth,
        codedHeight: croppedHeight,
        hardwareAcceleration: this.#options?.hardwareAcceleration ?? "no-preference",
        optimizeForLatency: true
      };
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/pool.js
  var Pool = class {
    #controller;
    #readable = new ReadableStream({
      start: (controller) => {
        this.#controller = controller;
      },
      pull: (controller) => {
        controller.enqueue(this.#initializer());
      }
    }, { highWaterMark: 0 });
    #reader = this.#readable.getReader();
    #initializer;
    #size = 0;
    #capacity;
    constructor(initializer, capacity) {
      this.#initializer = initializer;
      this.#capacity = capacity;
    }
    async borrow() {
      const result = await this.#reader.read();
      return result.value;
    }
    return(value) {
      if (this.#size < this.#capacity) {
        this.#controller.enqueue(value);
        this.#size += 1;
      }
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/snapshot.js
  var VideoFrameCapturer = class {
    #canvas;
    #context;
    constructor() {
      if (typeof OffscreenCanvas !== "undefined") {
        this.#canvas = new OffscreenCanvas(1, 1);
      } else {
        this.#canvas = document.createElement("canvas");
        this.#canvas.width = 1;
        this.#canvas.height = 1;
      }
      this.#context = this.#canvas.getContext("bitmaprenderer", {
        alpha: false
      });
    }
    async capture(frame) {
      this.#canvas.width = frame.displayWidth;
      this.#canvas.height = frame.displayHeight;
      const bitmap = await createImageBitmap(frame);
      this.#context.transferFromImageBitmap(bitmap);
      if (this.#canvas instanceof OffscreenCanvas) {
        return await this.#canvas.convertToBlob({
          type: "image/png"
        });
      } else {
        return new Promise((resolve, reject) => {
          this.#canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error("Failed to convert canvas to blob"));
            } else {
              resolve(blob);
            }
          }, "image/png");
        });
      }
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/decoder.js
  var VideoFrameCapturerPool = /* @__PURE__ */ new Pool(() => new VideoFrameCapturer(), 4);
  var WebCodecsVideoDecoder = class {
    static get isSupported() {
      return typeof globalThis.VideoDecoder !== "undefined";
    }
    static capabilities = {
      h264: {},
      h265: {},
      av1: {}
    };
    #codec;
    get codec() {
      return this.#codec;
    }
    #renderer;
    get renderer() {
      return this.#renderer;
    }
    #options;
    #codecDecoder;
    #writable;
    get writable() {
      return this.#writable;
    }
    #error;
    #controller;
    #framesDraw = 0;
    #framesPresented = 0;
    get framesRendered() {
      return this.#framesPresented;
    }
    #framesSkipped = 0;
    get framesSkipped() {
      return this.#framesSkipped;
    }
    #sizeChanged = new StickyEventEmitter();
    get sizeChanged() {
      return this.#sizeChanged.event;
    }
    #width = 0;
    get width() {
      return this.#width;
    }
    #height = 0;
    get height() {
      return this.#height;
    }
    #decoder;
    #drawing = false;
    #nextFrame;
    #captureFrame;
    #animationFrameId = 0;
    /**
     * Create a new WebCodecs video decoder.
     */
    constructor({ codec, renderer, ...options }) {
      this.#codec = codec;
      this.#renderer = renderer;
      this.#options = options;
      this.#decoder = new VideoDecoder({
        output: (frame) => {
          this.#captureFrame?.close();
          this.#captureFrame = frame.clone();
          if (this.#drawing) {
            if (this.#nextFrame) {
              this.#nextFrame.close();
              this.#framesSkipped += 1;
            }
            this.#nextFrame = frame;
            return;
          }
          void this.#draw(frame);
        },
        error: (error) => {
          this.#setError(error);
        }
      });
      switch (this.#codec) {
        case ScrcpyVideoCodecId.H264:
          this.#codecDecoder = new H264Decoder(this.#decoder, this.#updateSize, this.#options);
          break;
        case ScrcpyVideoCodecId.H265:
          this.#codecDecoder = new H265Decoder(this.#decoder, this.#updateSize, this.#options);
          break;
        case ScrcpyVideoCodecId.AV1:
          this.#codecDecoder = new Av1Codec(this.#decoder, this.#updateSize, this.#options);
          break;
        default:
          throw new Error(`Unsupported codec: ${this.#codec}`);
      }
      this.#writable = new WritableStream({
        start: (controller) => {
          if (this.#error) {
            controller.error(this.#error);
          } else {
            this.#controller = controller;
          }
        },
        write: (packet) => {
          this.#codecDecoder.decode(packet);
        }
      });
      this.#handleAnimationFrame();
    }
    #setError(error) {
      if (this.#controller) {
        try {
          this.#controller.error(error);
        } catch {
        }
      } else {
        this.#error = error;
      }
    }
    async #draw(frame) {
      try {
        this.#drawing = true;
        this.#updateSize(frame.displayWidth, frame.displayHeight);
        await this.#renderer.draw(frame);
        this.#framesDraw += 1;
        frame.close();
        if (this.#nextFrame) {
          const frame2 = this.#nextFrame;
          this.#nextFrame = void 0;
          await this.#draw(frame2);
        }
        this.#drawing = false;
      } catch (error) {
        this.#setError(error);
      }
    }
    #updateSize = (width, height) => {
      this.#renderer.setSize(width, height);
      this.#width = width;
      this.#height = height;
      this.#sizeChanged.fire({ width, height });
    };
    #handleAnimationFrame = () => {
      if (this.#framesDraw > 0) {
        this.#framesPresented += 1;
        this.#framesSkipped += this.#framesDraw - 1;
        this.#framesDraw = 0;
      }
      this.#animationFrameId = requestAnimationFrame(this.#handleAnimationFrame);
    };
    async snapshot() {
      const frame = this.#captureFrame;
      if (!frame) {
        return void 0;
      }
      const capturer = await VideoFrameCapturerPool.borrow();
      const result = await capturer.capture(frame);
      VideoFrameCapturerPool.return(capturer);
      return result;
    }
    dispose() {
      cancelAnimationFrame(this.#animationFrameId);
      if (this.#decoder.state !== "closed") {
        this.#decoder.close();
      }
      this.#nextFrame?.close();
      this.#captureFrame?.close();
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-tinyh264/esm/decoder.js
  var import_yuv_buffer = __toESM(require_yuv_buffer(), 1);
  var import_yuv_canvas = __toESM(require_yuv_canvas(), 1);

  // node_modules/@yume-chan/scrcpy-decoder-tinyh264/esm/wrapper.js
  var import_meta = {};
  var worker;
  var workerReady = false;
  var pendingResolvers = [];
  var streamId = 0;
  var PICTURE_READY_SUBSCRIPTIONS = /* @__PURE__ */ new Map();
  function subscribePictureReady(streamId2, handler) {
    PICTURE_READY_SUBSCRIPTIONS.set(streamId2, handler);
    return {
      dispose() {
        PICTURE_READY_SUBSCRIPTIONS.delete(streamId2);
      }
    };
  }
  var TinyH264Wrapper = class extends AutoDisposable {
    streamId;
    #pictureReadyEvent = new EventEmitter();
    get onPictureReady() {
      return this.#pictureReadyEvent.event;
    }
    constructor(streamId2) {
      super();
      this.streamId = streamId2;
      this.addDisposable(subscribePictureReady(streamId2, this.#handlePictureReady));
    }
    #handlePictureReady = (e) => {
      this.#pictureReadyEvent.fire(e);
    };
    feed(data) {
      worker.postMessage({
        type: "decode",
        data,
        offset: 0,
        length: data.byteLength,
        renderStateId: this.streamId
      }, [data]);
    }
    dispose() {
      super.dispose();
      worker.postMessage({
        type: "release",
        renderStateId: this.streamId
      });
    }
  };
  function createTinyH264Wrapper() {
    if (!worker) {
      worker = new Worker(new URL("./worker.js", import_meta.url), {
        type: "module"
      });
      worker.addEventListener("message", ({ data }) => {
        switch (data.type) {
          case "decoderReady":
            workerReady = true;
            for (const resolver of pendingResolvers) {
              resolver.resolve(new TinyH264Wrapper(streamId));
              streamId += 1;
            }
            pendingResolvers.length = 0;
            break;
          case "pictureReady":
            PICTURE_READY_SUBSCRIPTIONS.get(data.renderStateId)?.(data);
            break;
        }
      });
    }
    if (!workerReady) {
      const resolver = new PromiseResolver();
      pendingResolvers.push(resolver);
      return resolver.promise;
    }
    const decoder = new TinyH264Wrapper(streamId);
    streamId += 1;
    return Promise.resolve(decoder);
  }

  // node_modules/@yume-chan/scrcpy-decoder-tinyh264/esm/decoder.js
  var noop2 = () => {
  };
  function createCanvas() {
    if (typeof document !== "undefined") {
      return document.createElement("canvas");
    }
    if (typeof OffscreenCanvas !== "undefined") {
      return new OffscreenCanvas(1, 1);
    }
    throw new Error("no canvas input found nor any canvas can be created");
  }
  var TinyH264Decoder = class {
    static capabilities = {
      h264: {
        maxProfile: AndroidAvcProfile.Baseline,
        maxLevel: AndroidAvcLevel.Level4
      }
    };
    #renderer;
    get renderer() {
      return this.#renderer;
    }
    #sizeChanged = new StickyEventEmitter();
    get sizeChanged() {
      return this.#sizeChanged.event;
    }
    #width = 0;
    get width() {
      return this.#width;
    }
    #height = 0;
    get height() {
      return this.#height;
    }
    #frameRendered = 0;
    get framesRendered() {
      return this.#frameRendered;
    }
    #frameSkipped = 0;
    get framesSkipped() {
      return this.#frameSkipped;
    }
    #writable;
    get writable() {
      return this.#writable;
    }
    #yuvCanvas;
    #initializer;
    constructor({ canvas } = {}) {
      if (canvas) {
        this.#renderer = canvas;
      } else {
        this.#renderer = createCanvas();
      }
      this.#writable = new WritableStream({
        write: async (packet) => {
          switch (packet.type) {
            case "configuration":
              await this.#configure(packet.data);
              break;
            case "data": {
              if (!this.#initializer) {
                throw new Error("Decoder not configured");
              }
              const wrapper = await this.#initializer.promise;
              wrapper.feed(packet.data.slice().buffer);
              break;
            }
          }
        }
      });
    }
    async #configure(data) {
      this.dispose();
      this.#initializer = new PromiseResolver();
      if (!this.#yuvCanvas) {
        const canvas = createCanvas();
        const attributes = {
          // Disallow software rendering.
          // Other rendering methods are faster than software-based WebGL.
          failIfMajorPerformanceCaveat: true
        };
        const gl = canvas.getContext("webgl2", attributes) || canvas.getContext("webgl", attributes);
        this.#yuvCanvas = import_yuv_canvas.default.attach(this.#renderer, {
          webGL: !!gl
        });
      }
      const { encodedWidth, encodedHeight, croppedWidth, croppedHeight, cropLeft, cropTop } = h264ParseConfiguration(data);
      this.#width = croppedWidth;
      this.#height = croppedHeight;
      this.#sizeChanged.fire({
        width: croppedWidth,
        height: croppedHeight
      });
      const chromaWidth = encodedWidth / 2;
      const chromaHeight = encodedHeight / 2;
      const format = import_yuv_buffer.default.format({
        width: encodedWidth,
        height: encodedHeight,
        chromaWidth,
        chromaHeight,
        cropLeft,
        cropTop,
        cropWidth: croppedWidth,
        cropHeight: croppedHeight,
        displayWidth: croppedWidth,
        displayHeight: croppedHeight
      });
      const wrapper = await createTinyH264Wrapper();
      this.#initializer.resolve(wrapper);
      const uPlaneOffset = encodedWidth * encodedHeight;
      const vPlaneOffset = uPlaneOffset + chromaWidth * chromaHeight;
      wrapper.onPictureReady(({ data: data2 }) => {
        this.#frameRendered += 1;
        const array = new Uint8Array(data2);
        const frame = import_yuv_buffer.default.frame(format, import_yuv_buffer.default.lumaPlane(format, array, encodedWidth, 0), import_yuv_buffer.default.chromaPlane(format, array, chromaWidth, uPlaneOffset), import_yuv_buffer.default.chromaPlane(format, array, chromaWidth, vPlaneOffset));
        this.#yuvCanvas.drawFrame(frame);
      });
      wrapper.feed(data.slice().buffer);
    }
    dispose() {
      this.#initializer?.promise.then((wrapper) => wrapper.dispose()).catch(noop2);
      this.#initializer = void 0;
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/render/canvas.js
  var CanvasVideoFrameRenderer = class {
    #canvas;
    get canvas() {
      return this.#canvas;
    }
    constructor(canvas) {
      if (canvas) {
        this.#canvas = canvas;
      } else {
        this.#canvas = createCanvas();
      }
    }
    setSize(width, height) {
      if (this.#canvas.width !== width || this.#canvas.height !== height) {
        this.#canvas.width = width;
        this.#canvas.height = height;
      }
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/render/bitmap.js
  var BitmapVideoFrameRenderer = class extends CanvasVideoFrameRenderer {
    #context;
    constructor(canvas) {
      super(canvas);
      this.#context = this.canvas.getContext("bitmaprenderer", {
        alpha: false
      });
    }
    async draw(frame) {
      const bitmap = await createImageBitmap(frame);
      this.#context.transferFromImageBitmap(bitmap);
    }
  };

  // node_modules/@yume-chan/scrcpy-decoder-webcodecs/esm/video/render/webgl.js
  var Resolved = Promise.resolve();
  function createContext(canvas, enableCapture) {
    const attributes = {
      // Low-power GPU should be enough for video rendering.
      powerPreference: "low-power",
      alpha: false,
      // Disallow software rendering.
      // Other rendering methods are faster than software-based WebGL.
      failIfMajorPerformanceCaveat: true,
      preserveDrawingBuffer: !!enableCapture
    };
    return canvas.getContext("webgl2", attributes) || canvas.getContext("webgl", attributes);
  }
  var WebGLVideoFrameRenderer = class _WebGLVideoFrameRenderer extends CanvasVideoFrameRenderer {
    static vertexShaderSource = `
        attribute vec2 xy;

        varying highp vec2 uv;

        void main(void) {
            gl_Position = vec4(xy, 0.0, 1.0);
            // Map vertex coordinates (-1 to +1) to UV coordinates (0 to 1).
            // UV coordinates are Y-flipped relative to vertex coordinates.
            uv = vec2((1.0 + xy.x) / 2.0, (1.0 - xy.y) / 2.0);
        }
`;
    static fragmentShaderSource = `
        varying highp vec2 uv;

        uniform sampler2D texture;

        void main(void) {
            gl_FragColor = texture2D(texture, uv);
        }
`;
    static get isSupported() {
      const canvas = createCanvas();
      return !!createContext(canvas);
    }
    #context;
    /**
     * Create a new WebGL frame renderer.
     * @param canvas The canvas to render frames to.
     * @param enableCapture
     * Whether to allow capturing the canvas content using APIs like `readPixels` and `toDataURL`.
     * Enable this option may reduce performance.
     */
    constructor(canvas, enableCapture) {
      super(canvas);
      const gl = createContext(this.canvas, enableCapture);
      if (!gl) {
        throw new Error("WebGL not supported");
      }
      this.#context = gl;
      const vertexShader = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vertexShader, _WebGLVideoFrameRenderer.vertexShaderSource);
      gl.compileShader(vertexShader);
      if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(vertexShader));
      }
      const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fragmentShader, _WebGLVideoFrameRenderer.fragmentShaderSource);
      gl.compileShader(fragmentShader);
      if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(fragmentShader));
      }
      const shaderProgram = gl.createProgram();
      gl.attachShader(shaderProgram, vertexShader);
      gl.attachShader(shaderProgram, fragmentShader);
      gl.linkProgram(shaderProgram);
      if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(shaderProgram));
      }
      gl.useProgram(shaderProgram);
      const vertexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
      const xyLocation = gl.getAttribLocation(shaderProgram, "xy");
      gl.vertexAttribPointer(xyLocation, 2, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(xyLocation);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    draw(frame) {
      const gl = this.#context;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
      return Resolved;
    }
  };

  // extension/src/drivers/mirror.js
  var SERVER_PATH = "/data/local/tmp/mobile-stud-scrcpy-server.jar";
  var SERVER_URL = "vendor/scrcpy-server-v3.3.3";
  var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  var ScrcpyMirror = class _ScrcpyMirror {
    static get supported() {
      return typeof VideoDecoder !== "undefined" && WebCodecsVideoDecoder.isSupported;
    }
    /**
     * @param adb       connected Adb instance
     * @param devSize   { width, height } of the screen in device pixels (what the layout dump uses)
     */
    static async start(adb, devSize) {
      const bin = new Uint8Array(await (await fetch(SERVER_URL)).arrayBuffer());
      await AdbScrcpyClient.pushServer(adb, new ReadableStream2({ start(c) {
        c.enqueue(bin);
        c.close();
      } }), SERVER_PATH);
      const options = new AdbScrcpyOptionsLatest({
        audio: false,
        control: true,
        video: true,
        maxSize: 1600,
        videoBitRate: 6e6,
        maxFps: 30,
        stayAwake: true,
        clipboardAutosync: true,
        powerOffOnClose: false,
        logLevel: "warn"
      });
      const client = await AdbScrcpyClient.start(adb, SERVER_PATH, options);
      const video = await client.videoStream;
      const renderer = WebGLVideoFrameRenderer.isSupported ? new WebGLVideoFrameRenderer() : new BitmapVideoFrameRenderer();
      const decoder = new WebCodecsVideoDecoder({ codec: video.metadata.codec, renderer });
      const m = new _ScrcpyMirror(client, video, decoder, renderer.canvas, devSize);
      if (client.clipboard) {
        client.clipboard.pipeTo(new WritableStream({
          write(text) {
            m.emitClipboard(text);
          }
        })).catch(() => {
        });
      }
      video.stream.pipeTo(decoder.writable).catch(() => {
      }).finally(() => {
        m.closed = true;
      });
      client.exited?.then?.(() => {
        m.closed = true;
      }, () => {
        m.closed = true;
      });
      return m;
    }
    constructor(client, video, decoder, canvas, devSize) {
      this.client = client;
      this.video = video;
      this.decoder = decoder;
      this.canvas = canvas;
      this.devSize = devSize;
      this.closed = false;
      this.clipboardListeners = /* @__PURE__ */ new Set();
      this.clipboardSequence = 0n;
      canvas.className = "live-canvas";
    }
    emitClipboard(text) {
      for (const listener of this.clipboardListeners) listener(text);
    }
    onClipboard(listener) {
      this.clipboardListeners.add(listener);
      return () => this.clipboardListeners.delete(listener);
    }
    setClipboard(text) {
      this.clipboardSequence += 1n;
      return this.ctrl.setClipboard({ sequence: this.clipboardSequence, paste: false, content: text });
    }
    get ctrl() {
      if (!this.client.controller) throw new Error("Phone control is not available");
      return this.client.controller;
    }
    /** Device pixels → video pixels (the stream is downscaled). */
    toVideo(x, y) {
      const vw = this.decoder.width || this.video.width, vh = this.decoder.height || this.video.height;
      let { width: dw, height: dh } = this.devSize;
      if (vw > vh !== dw > dh) [dw, dh] = [dh, dw];
      return { x: Math.round(x * vw / dw), y: Math.round(y * vh / dh), vw, vh };
    }
    async touch(action, x, y) {
      const p = this.toVideo(x, y);
      await this.ctrl.injectTouch({
        action,
        pointerId: PointerId.Finger,
        pointerX: p.x,
        pointerY: p.y,
        videoWidth: p.vw,
        videoHeight: p.vh,
        pressure: action === AndroidMotionEventAction.Up ? 0 : 1,
        actionButton: 0,
        buttons: 0
      });
    }
    async tap(x, y) {
      await this.touch(AndroidMotionEventAction.Down, x, y);
      await sleep2(40);
      await this.touch(AndroidMotionEventAction.Up, x, y);
    }
    async swipe(x1, y1, x2, y2, ms = 350) {
      const steps = 12;
      await this.touch(AndroidMotionEventAction.Down, x1, y1);
      for (let i = 1; i <= steps; i++) {
        await sleep2(ms / steps);
        await this.touch(AndroidMotionEventAction.Move, x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps);
      }
      await this.touch(AndroidMotionEventAction.Up, x2, y2);
    }
    async key(keyCode, times = 1) {
      for (let i = 0; i < times; i++) {
        await this.ctrl.injectKeyCode({ action: AndroidKeyEventAction.Down, keyCode, repeat: 0, metaState: 0 });
        await this.ctrl.injectKeyCode({ action: AndroidKeyEventAction.Up, keyCode, repeat: 0, metaState: 0 });
      }
    }
    back() {
      return this.key(AndroidKeyCode.AndroidBack);
    }
    async clearText(n) {
      await this.key(AndroidKeyCode.End);
      await this.key(AndroidKeyCode.Backspace, Math.min(n, 200));
    }
    async text(t) {
      if (/^[\x20-\x7e]*$/.test(t)) return this.ctrl.injectText(t);
      await this.ctrl.setClipboard({ sequence: 0n, paste: true, content: t });
    }
    /** Current frame as an image (for thumbnails, AI and reports). */
    async snapshot() {
      const blob = await this.decoder.snapshot();
      return blob ? URL.createObjectURL(blob) : null;
    }
    async close() {
      this.closed = true;
      try {
        this.decoder.dispose();
      } catch {
      }
      try {
        await this.client.close();
      } catch {
      }
    }
  };

  // extension/src/drivers/usb.js
  var PKG2 = /^[A-Za-z][\w.]*$/;
  function normalizeDump(xml) {
    const src = new DOMParser().parseFromString(xml, "application/xml");
    const out = document.implementation.createDocument(null, null, null);
    const copy2 = (node) => {
      let tag = node.nodeName;
      if (tag === "node") tag = (node.getAttribute("class") || "android.view.View").replace(/[^\w.-]/g, "_");
      const el = out.createElement(tag);
      for (const a of node.attributes) el.setAttribute(a.name, a.value);
      for (const c of node.children) el.appendChild(copy2(c));
      return el;
    };
    out.appendChild(copy2(src.documentElement));
    return new XMLSerializer().serializeToString(out);
  }
  function pngSize(bytes) {
    const sig = [137, 80, 78, 71];
    if (bytes.length < 24 || !sig.every((b, i) => bytes[i] === b)) return null;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: dv.getUint32(16), height: dv.getUint32(20) };
  }
  function shellQuote(s) {
    return `'${String(s).replace(/'/g, `'\\''`)}'`;
  }
  var UsbDriver = class _UsbDriver extends XmlDriver {
    static get supported() {
      return !!AdbDaemonWebUsbDeviceManager.BROWSER;
    }
    /** Devices the user already allowed: lets us reconnect without a prompt. */
    static async knownDevices() {
      const M = AdbDaemonWebUsbDeviceManager.BROWSER;
      return M ? M.getDevices() : [];
    }
    static async connect({ device, onAuthPrompt } = {}) {
      const M = AdbDaemonWebUsbDeviceManager.BROWSER;
      if (!M) throw new Error("This browser has no WebUSB. Use Chrome or Edge, or the desktop helper.");
      device = device || await M.requestDevice();
      if (!device) throw new Error("No phone selected.");
      let connection;
      try {
        connection = await device.connect();
      } catch (e) {
        if (e instanceof AdbDaemonWebUsbDevice.DeviceBusyError || /busy|claim/i.test(e.message)) {
          const err = new Error("Another ADB program is using the phone (adb server, Android Studio or Appium).");
          err.busy = true;
          throw err;
        }
        throw e;
      }
      const timer = setTimeout(() => onAuthPrompt && onAuthPrompt(), 1200);
      let transport;
      try {
        transport = await AdbDaemonTransport.authenticate({
          serial: device.serial,
          connection,
          credentialStore: new AdbWebCredentialStore("Mobile Stud")
        });
      } finally {
        clearTimeout(timer);
      }
      const d = new _UsbDriver(new Adb(transport), device);
      await d.init();
      return d;
    }
    /** Legacy compatibility guard; the wireless UI uses Native Messaging adb. */
    static async connectWireless() {
      throw new Error("Wireless ADB uses the Native Messaging adb bridge. Use AdbClient instead.");
    }
    constructor(adb, device) {
      super();
      this.kind = "usb";
      this.adb = adb;
      this.serial = device.serial;
      this.name = device.name;
      this.app = { appPackage: "", appActivity: "" };
      this._url = null;
    }
    sh(cmd) {
      return this.adb.subprocess.noneProtocol.spawnWaitText([cmd]);
    }
    bin(cmd) {
      return this.adb.subprocess.noneProtocol.spawnWait([cmd]);
    }
    async init() {
      const [model, release] = await Promise.all([
        this.sh("getprop ro.product.model"),
        this.sh("getprop ro.build.version.release")
      ]);
      this.name = `${model.trim() || this.name} \xB7 Android ${release.trim()}`;
      this.userApps = await this.userPackages().catch(() => []);
      const wm = await this.sh("wm size").catch(() => "");
      const m = wm.match(/Override size:\s*(\d+)x(\d+)/) || wm.match(/Physical size:\s*(\d+)x(\d+)/);
      if (m) this.devSize = { width: +m[1], height: +m[2] };
      await this.refreshCurrentApp().catch(() => {
      });
    }
    /** Package and activity in the foreground right now (any app, including Settings). */
    async foreground() {
      const out = await this.sh('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"');
      const m = out.match(/([A-Za-z][\w.]*)\/([\w.$]+)/);
      return m ? { appPackage: m[1], appActivity: m[2].startsWith(".") ? m[1] + m[2] : m[2] } : null;
    }
    /** Only an installed (user) app counts as the app under test — never Settings, the launcher, etc. */
    async refreshCurrentApp() {
      const fg = await this.foreground();
      if (fg && (this.userApps || []).includes(fg.appPackage)) this.app = fg;
      return this.app;
    }
    /** Installed (user) apps — used to recognize the app under test. */
    async userPackages() {
      const out = await this.sh("pm list packages -3");
      return out.split("\n").map((l) => l.replace("package:", "").trim()).filter((p) => PKG2.test(p));
    }
    /** Every app with a launcher icon (what you see in the app drawer), incl. preinstalled ones. Names are guessed until labelOf() reads them. */
    async listApps() {
      const out = await this.sh("cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER");
      let pkgs = [...new Set((out.match(/^\s*([A-Za-z][\w.]*)\/[\w.$]+\s*$/gm) || []).map((l) => l.trim().split("/")[0]))];
      const user = new Set(this.userApps || await this.userPackages());
      if (!pkgs.length) pkgs = [...user];
      return pkgs.filter((p) => PKG2.test(p)).map((pkg) => ({ pkg, label: (0, import_apk_label.guessName)(pkg), guessed: true, user: user.has(pkg) }));
    }
    /** The app's real name, read from its APK (only the parts needed). Returns { label, key } — key changes when the app updates. */
    async labelOf(pkg) {
      if (!PKG2.test(pkg)) return null;
      const path = ((await this.sh(`pm path ${pkg}`)).match(/package:(\S*base\.apk)/) || [])[1];
      if (!path) return null;
      const size = Number((await this.sh(`stat -c %s ${path}`)).trim());
      if (!size) return null;
      const read = async (off, len) => {
        const bs = 4096, skip = Math.floor(off / bs), count = Math.ceil((off + len) / bs) - skip;
        const buf = await this.bin(`dd if=${path} bs=${bs} skip=${skip} count=${count} 2>/dev/null`);
        return buf.subarray(off - skip * bs, off - skip * bs + len);
      };
      return { label: await (0, import_apk_label.apkLabel)(read, size), key: `${path}:${size}` };
    }
    async isInstalled(pkg) {
      return PKG2.test(pkg) && /package:/.test(await this.sh(`pm path ${pkg}`));
    }
    async launch(pkg) {
      if (!PKG2.test(pkg)) throw new Error("Invalid package name");
      const r = await this.sh(`am force-stop ${pkg}; monkey -p ${pkg} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; cmd package resolve-activity --brief ${pkg}`);
      const line = r.trim().split("\n").reverse().find((l) => l.includes("/"));
      const act = line ? line.split("/")[1].trim() : "";
      this.app = { appPackage: pkg, appActivity: act.startsWith(".") ? pkg + act : act };
      const end = Date.now() + 4e3;
      while (Date.now() < end) {
        const f = await this.sh('dumpsys window | grep -E "mCurrentFocus"').catch(() => "");
        if (f.includes(pkg + "/")) break;
        await sleep(150);
      }
      await sleep(350);
    }
    get launchWaits() {
      return true;
    }
    /** Live screen + instant input (scrcpy). Falls back to screenshots if it can't start. */
    async startMirror() {
      if (this.mirror || !ScrcpyMirror.supported || !this.devSize) return null;
      this.mirror = await ScrcpyMirror.start(this.adb, this.devSize);
      this.live = true;
      this.lastSize = this.devSize;
      return this.mirror;
    }
    async screenshot() {
      if (this.mirror && !this.mirror.closed) {
        const url = await this.mirror.snapshot();
        if (url) {
          if (this._url) URL.revokeObjectURL(this._url);
          this._url = url;
          this.lastSize = this.devSize;
          return { url, ...this.devSize };
        }
      }
      const bytes = await this.bin("screencap -p");
      const size = pngSize(bytes);
      if (!size) throw new Error("Screenshot failed. Unlock the phone and try again.");
      if (this._url) URL.revokeObjectURL(this._url);
      this._url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
      this.lastSize = size;
      return { url: this._url, ...size };
    }
    async source() {
      const cmd = "F=/sdcard/mstud_dump.xml; rm -f $F; if command -v timeout >/dev/null 2>&1; then timeout 10 uiautomator dump $F >/dev/null 2>&1; else uiautomator dump $F >/dev/null 2>&1; fi; cat $F 2>/dev/null";
      for (let i = 0; i < 2; i++) {
        const out = await this.sh(cmd);
        const start = out.indexOf("<?xml") >= 0 ? out.indexOf("<?xml") : out.indexOf("<hierarchy");
        if (start >= 0 && out.includes("</hierarchy>")) return normalizeDump(out.slice(start, out.lastIndexOf("</hierarchy>") + 12));
        await sleep(400);
      }
      throw new Error("Could not read the screen layout (the app may be animating). Try again.");
    }
    get fast() {
      return !!(this.mirror && !this.mirror.closed);
    }
    /** Keys typed in the recorder go to the phone one by one (only when streaming: instant input). */
    get liveTyping() {
      return this.fast;
    }
    tap(x, y) {
      return this.fast ? this.mirror.tap(x, y) : this.sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
    }
    async swipe(dir) {
      const { width: w, height: h } = this.devSize || this.lastSize || await this.screenshot();
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error("Could not determine Android screen size for swipe.");
      const cx = w / 2, cy = h / 2;
      const marginX = Math.max(48, Math.round(w * 0.2));
      const marginY = Math.max(96, Math.round(h * 0.2));
      const move = {
        up: [cx, h - marginY, cx, marginY],
        down: [cx, marginY, cx, h - marginY],
        left: [w - marginX, cy, marginX, cy],
        right: [marginX, cy, w - marginX, cy]
      }[dir];
      if (!move) throw new Error(`Unsupported swipe direction: ${dir}`);
      if (this.fast) return this.mirror.swipe(...move);
      await this.sh(`input swipe ${move.map(Math.round).join(" ")} 450`);
    }
    async back() {
      if (this.fast) return this.mirror.back();
      await this.sh("input keyevent 4");
    }
    async clearText(n) {
      if (this.fast) return this.mirror.clearText(n);
      await this.sh("input keyevent 123");
      const keys = Array(Math.min(n, 200)).fill("67").join(" ");
      if (keys) await this.sh(`input keyevent ${keys}`);
    }
    /** Type into the field at (x, y) without reading the screen again (recording already knows the field). */
    async typeAt(x, y, text, currentLength = 0) {
      await this.tap(x, y);
      await sleep(250);
      if (currentLength) await this.clearText(currentLength + 2);
      await this.inputText(text);
    }
    async inputText(text) {
      if (!this.fast && ScrcpyMirror.supported) await this.startMirror();
      if (this.fast) return this.mirror.text(text);
      if (/[^\x20-\x7e]/.test(text)) throw new Error("USB mode can type plain ASCII text only. Use the desktop helper for other characters.");
      for (let i = 0; i < text.length; i += 60) {
        await this.sh(`input text ${shellQuote(text.slice(i, i + 60).replace(/ /g, "%s"))}`);
      }
    }
    /** Install an app file (APK) on the phone: copy it over USB, then let Android install it. */
    async installApk(file, onProgress = () => {
    }) {
      const tmp = "/data/local/tmp/mtr-install.apk";
      const bytes = new Uint8Array(await file.arrayBuffer());
      onProgress(`Copying ${(bytes.length / 1048576).toFixed(1)} MB to the phone\u2026`);
      const sync = await this.adb.sync();
      try {
        const CH = 64 * 1024;
        let off = 0;
        await sync.write({ filename: tmp, file: new ReadableStream2({ pull(c) {
          if (off >= bytes.length) {
            c.close();
            return;
          }
          c.enqueue(bytes.subarray(off, off + CH));
          off += CH;
        } }) });
      } finally {
        await sync.dispose();
      }
      onProgress("Installing\u2026 (the phone may ask you to allow it)");
      const out = await this.sh(`pm install -r -t -g ${tmp} 2>&1; rm -f ${tmp}`);
      if (!/Success/.test(out)) throw new Error(`Android didn't install it: ${(out.match(/Failure \[[^\]]*\]/) || [out.trim().split("\n").pop() || "unknown error"])[0]}`);
      return true;
    }
    // ---- phone simulator: show another phone's screen size and density on this phone
    get canSimulate() {
      return true;
    }
    async display() {
      return parseWm(await this.sh("wm size; wm density"));
    }
    async setDisplay(screen) {
      await this.sh(wmSetCmd(screen));
      await this._displayChanged();
    }
    async restoreDisplay(prev) {
      await this.sh(wmRestoreCmd(prev));
      await this._displayChanged();
    }
    async _displayChanged() {
      await sleep(700);
      const d = await this.display();
      this.devSize = { width: d.current.width, height: d.current.height };
      this.lastSize = this.devSize;
    }
    /** Close and start the app again, timed by Android: { ms, activity }. */
    async coldLaunch(pkg) {
      const r = parseColdLaunch(await this.sh(coldLaunchCmd(pkg)));
      const act = r.activity.split("/")[1] || "";
      this.app = { appPackage: pkg, appActivity: act.startsWith(".") ? pkg + act : act };
      return r;
    }
    caps() {
      const c = { platformName: "Android", "appium:automationName": "UiAutomator2", "appium:udid": this.serial };
      if (this.app.appPackage) c["appium:appPackage"] = this.app.appPackage;
      if (this.app.appActivity) c["appium:appActivity"] = this.app.appActivity;
      c["appium:noReset"] = true;
      return c;
    }
    async disconnect() {
      if (this.mirror) {
        await this.mirror.close();
        this.mirror = null;
      }
      try {
        await this.adb.close();
      } catch {
      }
    }
  };

  // extension/src/drivers/demo.js
  var W = 1080;
  var H = 2340;
  var DENSITY = 420;
  var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  // ===== Native adb support =====
  var ADB_HOST = "com.mobiletestrecorder.adb";
  var AdbClient = class _AdbClient {
    constructor(port) {
      this.port = port;
      this._id = 0;
      this._pending = new Map();
      this._chunks = new Map();
      this._closed = false;
      port.onMessage.addListener((message) => {
        const id = message && message.reqId;
        if (id == null) return;
        if (message.chunk) {
          const chunk = this._chunks.get(id) || { total: message.chunk.total, parts: [] };
          chunk.parts[message.chunk.index] = message.data || "";
          this._chunks.set(id, chunk);
          if (chunk.parts.filter((part) => part !== void 0).length !== chunk.total) return;
          this._chunks.delete(id);
          message = { ...message, data: JSON.parse(chunk.parts.join("")), chunk: null };
        }
        const pending = this._pending.get(id);
        if (!pending) return;
        this._pending.delete(id);
        clearTimeout(pending.timer);
        if (message.ok) pending.resolve(message.data);
        else pending.reject(new Error(message.error || "adb bridge error"));
      });
      port.onDisconnect.addListener(() => {
        const message = port.error?.message || (globalThis.chrome || globalThis.browser)?.runtime?.lastError?.message;
        this._closed = true;
        for (const pending of this._pending.values()) {
          clearTimeout(pending.timer);
          pending.reject(new Error(message || "adb bridge disconnected"));
        }
        this._pending.clear();
      });
    }
    static connect(timeout = 9000) {
      return new Promise((resolve) => {
        const c = globalThis.chrome || globalThis.browser;
        if (!c?.runtime?.connectNative) return resolve(null);
        let port;
        let done = false;
        const finish = (value) => { if (!done) { done = true; resolve(value); } };
        const abort = () => {
          try { port?.disconnect(); } catch {}
          finish(null);
        };
        try { port = c.runtime.connectNative(ADB_HOST); } catch { return finish(null); }
        const onDisconnect = () => finish(null);
        port.onDisconnect.addListener(onDisconnect);
        const onMessage = (message) => {
          if (message?.ok) {
            port.onMessage.removeListener(onMessage);
            finish(new _AdbClient(port));
          } else if (message && !message.ok) {
            port.onMessage.removeListener(onMessage);
            abort();
          }
        };
        port.onMessage.addListener(onMessage);
        try { port.postMessage({ cmd: "list" }); } catch { abort(); }
        setTimeout(() => { if (!done) abort(); }, timeout);
      });
    }
    call(cmd, args = {}) {
      return new Promise((resolve, reject) => {
        if (this._closed) return reject(new Error("adb bridge closed"));
        const reqId = ++this._id;
        const timer = setTimeout(() => {
          if (!this._pending.has(reqId)) return;
          this._pending.delete(reqId);
          reject(new Error(`adb command '${cmd}' timed out`));
        }, 60000);
        this._pending.set(reqId, { resolve, reject, timer });
        try { this.port.postMessage({ cmd, args, reqId }); }
        catch (error) { clearTimeout(timer); this._pending.delete(reqId); reject(error); }
      });
    }
    close() {
      try { this.port.disconnect(); } catch {}
      this._closed = true;
    }
  };
  var AdbNativeDriver = class _AdbNativeDriver extends XmlDriver {
    constructor(client, target, info = {}) {
      super();
      this.kind = "adb";
      this.platform = "android";
      this.client = client;
      this.serial = target;
      this.name = info.model ? `${info.model} · Android ${info.version || ""}`.trim() : `Android · ${target}`;
      this.app = { appPackage: "", appActivity: "" };
      this.devSize = info.devSize || null;
      this.userApps = [];
    }
    static async connect({ client, target, info } = {}) {
      if (!client || !target) throw new Error("adb bridge did not find an Android device.");
      const d = new _AdbNativeDriver(client, target, info);
      d.userApps = await client.call("apps", { target }).catch(() => []);
      return d;
    }
    sh(cmd) { return this.client.call("shell", { target: this.serial, cmd }).then((result) => result.out || ""); }
    async init() {
      const [info, size] = await Promise.all([
        this.client.call("device_info", { target: this.serial }).catch(() => ({})),
        this.client.call("size", { target: this.serial }).catch(() => ({}))
      ]);
      if (info.model) this.name = `${info.model} · Android ${info.version || ""}`.trim();
      if (size.width && size.height) this.devSize = { width: size.width, height: size.height };
      this.userApps = await this.client.call("apps", { target: this.serial }).catch(() => []);
    }
    async screenshot() {
      const result = await this.client.call("screenshot", { target: this.serial });
      const url = `data:image/png;base64,${result.png}`;
      if (result.width && result.height) this.lastSize = { width: result.width, height: result.height };
      return { url, ...(this.lastSize || this.devSize || {}) };
    }
    async source() {
      const result = await this.client.call("dump", { target: this.serial });
      return result.xml;
    }
    tap(x, y) { return this.client.call("tap", { target: this.serial, x: Math.round(x), y: Math.round(y) }); }
    async swipe(dir) {
      const { width: w, height: h } = this.devSize || this.lastSize || await this.screenshot();
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error("Could not determine Android screen size for swipe.");
      const cx = w / 2, cy = h / 2;
      const marginX = Math.max(48, Math.round(w * 0.2));
      const marginY = Math.max(96, Math.round(h * 0.2));
      const move = {
        up: [cx, h - marginY, cx, marginY],
        down: [cx, marginY, cx, h - marginY],
        left: [w - marginX, cy, marginX, cy],
        right: [marginX, cy, w - marginX, cy]
      }[dir];
      if (!move) throw new Error(`Unsupported swipe direction: ${dir}`);
      return this.client.call("swipe", { target: this.serial, x1: Math.round(move[0]), y1: Math.round(move[1]), x2: Math.round(move[2]), y2: Math.round(move[3]), speed: 450 });
    }
    back() { return this.client.call("key", { target: this.serial, key: "BACK" }); }
    inputText(text) { return this.client.call("type", { target: this.serial, text }); }
    async clearText(n) { for (let i = 0; i < Math.min(n, 200); i++) await this.client.call("key", { target: this.serial, key: "DEL" }); }
    async typeAt(x, y, text, currentLength = 0) { await this.tap(x, y); await sleep(250); if (currentLength) await this.clearText(currentLength + 2); await this.inputText(text); }
    async foreground() {
      const out = await this.sh('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"').catch(() => "");
      const match = out.match(/([A-Za-z][\w.]*)\/([\w.$]+)/);
      return match ? { appPackage: match[1], appActivity: match[2].startsWith(".") ? match[1] + match[2] : match[2] } : null;
    }
    async launch(pkg) {
      await this.client.call("launch", { target: this.serial, pkg });
      this.app = { appPackage: pkg, appActivity: "" };
    }
    async listApps() { this.userApps = await this.client.call("apps", { target: this.serial }); return this.userApps.map((pkg) => ({ pkg, label: pkg, guessed: true, user: true })); }
    caps() { return { platformName: "Android", "appium:automationName": "UiAutomator2", "appium:udid": this.serial, "appium:noReset": true, ...(this.app.appPackage ? { "appium:appPackage": this.app.appPackage } : {}) }; }
    get launchWaits() { return true; }
    get fast() { return false; }
    get liveTyping() { return false; }
    async disconnect() { this.client.close(); }
  };
  // ===== end Native adb support =====

  // ===== HarmonyOS / hdc support =====
  var HDC_HOST = "com.mobiletestrecorder.hdc";

  /** Convert a HarmonyOS uitest dumpLayout JSON tree into XML compatible with locate(). */
  function harmonyJsonToXml(node, depth = 0) {
    if (!node || typeof node !== "object") return "";
    const type = node.type || node.name || node.componentType || "Node";
    const attrs = [];
    const safe = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    if (node.id != null && node.id !== "") attrs.push(`resource-id="${safe(node.id)}"`, `id="${safe(node.id)}"`);
    if (node.key != null && node.key !== "") attrs.push(`key="${safe(node.key)}"`);
    if (node.text != null && node.text !== "") attrs.push(`text="${safe(node.text)}"`);
    if (node.description != null && node.description !== "") attrs.push(`content-desc="${safe(node.description)}"`, `description="${safe(node.description)}"`);
    if (node.contentDescription != null && node.contentDescription !== "") attrs.push(`content-desc="${safe(node.contentDescription)}"`);
    attrs.push(`class="${safe(type)}"`, `type="${safe(type)}"`);
    for (const f of ["enabled", "focused", "checked", "selected", "clickable", "visible", "index"]) {
      if (node[f] != null && node[f] !== "") attrs.push(`${f}="${safe(node[f])}"`);
    }
    let bx = null, by = null, bw = null, bh = null;
    const b = node.bounds || node.rect || node.frame;
    if (Array.isArray(b) && b.length >= 4) {
      [bx, by, bw, bh] = b;
    } else if (b && typeof b === "object") {
      if ("x" in b) { bx = b.x; by = b.y; bw = b.width; bh = b.height; }
      else if ("left" in b) {
        bx = b.left; by = b.top;
        if ("right" in b) { bw = b.right - b.left; bh = (b.bottom ?? b.height) - b.top; }
        else { bw = b.width; bh = b.height; }
      }
    }
    if (bx != null) {
      attrs.push(`x="${bx}" y="${by}" width="${bw}" height="${bh}"`);
      attrs.push(`bounds="[${bx},${by}][${Number(bx) + Number(bw)},${Number(by) + Number(bh)}]"`);
    }
    const children = node.children || node.child || [];
    const childXml = Array.isArray(children)
      ? children.map((c) => harmonyJsonToXml(c, depth + 1)).join("")
      : "";
    const tag = safe(type).replace(/[^A-Za-z0-9_]/g, "_") || "Node";
    return `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}>${childXml}</${tag}>`;
  }

  function harmonyToXml(json) {
    const root = json && (json.root || json);
    const inner = harmonyJsonToXml(root);
    return `<?xml version='1.0' encoding='UTF-8'?><hierarchy rotation="0">${inner}</hierarchy>`;
  }

  var HdcClient = class _HdcClient {
    constructor(port) {
      this.port = port;
      this._id = 0;
      this._pending = new Map();
      this._closed = false;
      port.onMessage.addListener((m) => {
        const id = m && m.reqId;
        if (id != null) {
          const p = this._pending.get(id);
          if (p) {
            this._pending.delete(id);
            if (m.ok) p.resolve(m.data);
            else p.reject(new Error(m.error || "hdc bridge error"));
          }
        }
      });
      port.onDisconnect.addListener(() => {
        this._closed = true;
        for (const p of this._pending.values()) p.reject(new Error("hdc bridge disconnected"));
        this._pending.clear();
      });
    }
    static connect(timeout = 15000) {
      return new Promise((resolve) => {
        const c = globalThis.chrome || globalThis.browser;
        if (!c || !c.runtime || !c.runtime.connectNative) return resolve(null);
        let port, done = false;
        const finish = (v) => { if (!done) { done = true; resolve(v); } };
        try {
          port = c.runtime.connectNative(HDC_HOST);
        } catch (e) {
          return finish(null);
        }
        port.onDisconnect.addListener(() => {
          const e = c.runtime.lastError;
          finish(null);
        });
        port.postMessage({ cmd: "list" });
        const onMsg = (m) => {
          if (m && m.ok) {
            port.onMessage.removeListener(onMsg);
            finish(new _HdcClient(port));
          } else if (m && !m.ok && /not found|hdc/i.test(m.error || "")) {
            port.onMessage.removeListener(onMsg);
            finish(null);
          }
        };
        port.onMessage.addListener(onMsg);
        setTimeout(() => finish(null), timeout);
      });
    }
    call(cmd, args = {}) {
      return new Promise((resolve, reject) => {
        if (this._closed) return reject(new Error("hdc bridge closed"));
        const id = ++this._id;
        this._pending.set(id, { resolve, reject });
        try {
          this.port.postMessage({ cmd, args, reqId: id });
        } catch (e) {
          this._pending.delete(id);
          reject(e);
        }
        setTimeout(() => {
          if (this._pending.has(id)) {
            this._pending.delete(id);
            reject(new Error(`hdc command '${cmd}' timed out`));
          }
        }, 60000);
      });
    }
    close() {
      try { this.port.disconnect(); } catch {
      }
      this._closed = true;
    }
  };

  var HdcDriver = class _HdcDriver extends XmlDriver {
    constructor(client, target, info = {}) {
      super();
      this.kind = "hdc";
      this.platform = "harmony";
      this.client = client;
      this.target = target;
      this.serial = target;
      this.name = info.model || `HarmonyOS ${target}`;
      this.app = { appPackage: "", appActivity: "" };
      this.devSize = info.devSize || null;
      this.userApps = [];
    }
    static async connect({ client, target } = {}) {
      if (!client) throw new Error("hdc bridge not available.");
      const info = {};
      try {
        const di = await client.call("device_info", { target });
        info.model = di.model;
        if (di.version) info.model += ` \xB7 API ${di.version}`;
      } catch {
      }
      try {
        const sz = await client.call("size", { target });
        if (sz.width && sz.height) info.devSize = { width: sz.width, height: sz.height };
      } catch {
      }
      const d = new _HdcDriver(client, target, info);
      try {
        d.userApps = await client.call("apps", { target });
      } catch {
        d.userApps = [];
      }
      return d;
    }
    sh(cmd) {
      return this.client.call("shell", { target: this.target, cmd }).then((r) => r.out || "");
    }
    async init() {
      if (!this.devSize) {
        try {
          const sz = await this.client.call("size", { target: this.target });
          if (sz.width && sz.height) this.devSize = { width: sz.width, height: sz.height };
        } catch {
        }
      }
    }
    async screenshot() {
      const r = await this.client.call("screenshot", { target: this.target });
      const url = `data:image/png;base64,${r.png}`;
      if (r.width && r.height) this.lastSize = { width: r.width, height: r.height };
      return { url, ...(this.lastSize || this.devSize || {}) };
    }
    async source() {
      const json = await this.client.call("dump", { target: this.target });
      return harmonyToXml(json);
    }
    tap(x, y) {
      return this.client.call("tap", { target: this.target, x: Math.round(x), y: Math.round(y) });
    }
    async swipe(dir) {
      const { width: w, height: h } = this.devSize || this.lastSize || await this.screenshot();
      if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw new Error("Could not determine Android screen size for swipe.");
      const cx = w / 2, cy = h / 2;
      const marginX = Math.max(48, Math.round(w * 0.2));
      const marginY = Math.max(96, Math.round(h * 0.2));
      const move = {
        up: [cx, h - marginY, cx, marginY],
        down: [cx, marginY, cx, h - marginY],
        left: [w - marginX, cy, marginX, cy],
        right: [marginX, cy, w - marginX, cy]
      }[dir];
      if (!move) throw new Error(`Unsupported swipe direction: ${dir}`);
      return this.client.call("swipe", { target: this.target, x1: Math.round(move[0]), y1: Math.round(move[1]), x2: Math.round(move[2]), y2: Math.round(move[3]), speed: 450 });
    }
    back() {
      return this.client.call("key", { target: this.target, key: "BACK" });
    }

    inputText(text) {
      return this.client.call("type", { target: this.target, text });
    }
    async clearText(n) {
      for (let i = 0; i < Math.min(n, 200); i++) await this.client.call("key", { target: this.target, key: "DEL" });
    }
    async typeAt(x, y, text, currentLength = 0) {
      await this.tap(x, y);
      await sleep(250);
      if (currentLength) await this.clearText(currentLength + 2);
      await this.inputText(text);
    }
    async launch(pkg) {
      if (!pkg) throw new Error("Bundle name is required");
      const r = await this.client.call("launch", { target: this.target, bundleName: pkg });
      this.app = { appPackage: pkg, appActivity: "" };
      return r;
    }
    caps() {
      const c = { platformName: "HarmonyOS", "appium:automationName": "HarmonyOS", "appium:udid": this.serial };
      if (this.app.appPackage) c["appium:appPackage"] = this.app.appPackage;
      c["appium:noReset"] = true;
      return c;
    }
    get launchWaits() {
      return false;
    }
    async listApps() {
      const names = await this.client.call("apps", { target: this.target });
      this.userApps = names || [];
      return (names || []).map((pkg) => ({ pkg, label: pkg, guessed: true, user: true }));
    }
    async installApk() {
      throw new Error("App install is not supported for HarmonyOS devices in this version.");
    }
    disconnect() {
      try { this.client.close(); } catch {
      }
    }
    get fast() {
      return false;
    }
    get liveTyping() {
      return false;
    }
  };
  // ===== end HarmonyOS / hdc support =====

  var DemoDriver = class extends XmlDriver {
    constructor(n = 1) {
      super();
      this.kind = "demo";
      this.serial = n === 1 ? "demo-device" : `demo-device-${n}`;
      this.name = n === 1 ? "Demo phone \xB7 Android 15" : `Demo phone ${n} \xB7 Android 14`;
      this.app = { appPackage: "com.aiqeacademy.demo", appActivity: "com.aiqeacademy.demo.MainActivity" };
      this.state = { screen: "login", user: "", pass: "", focus: null, scroll: 0, error: "" };
      this.scr = { width: W, height: H, density: DENSITY };
      this.override = null;
    }
    get W() {
      return this.scr.width;
    }
    get H() {
      return this.scr.height;
    }
    get k() {
      return this.scr.density / DENSITY;
    }
    /** Move an element laid out for 1080×2340 onto the current screen: same dp sizes, stretched to the width. */
    fit(e) {
      const k = this.k, [x1, y1, x2, y2] = e.b, right = x1 > W / 2;
      const nx1 = right ? this.W - (W - x1) * k : x1 * k;
      const nx2 = right || x2 >= 960 ? this.W - (W - x2) * k : x2 * k;
      return { ...e, b: [nx1, y1 * k, nx2, y2 * k].map(Math.round) };
    }
    /** Package shown on the current screen (the demo also has a home screen and a Settings screen). */
    screenPackage() {
      return { launcher: "com.android.launcher3", settings: "com.android.settings" }[this.state.screen] || this.app.appPackage;
    }
    elements() {
      return this.baseElements().map((e) => this.fit(e)).filter((e) => e.b[1] < this.H);
    }
    baseElements() {
      const s = this.state;
      if (s.screen === "splash") return [{ cls: "android.widget.TextView", text: "Demo app", b: [240, 1100, 840, 1240], size: 80, bold: true, color: "#ffffff", splash: true }];
      const P = "com.aiqeacademy.demo:id/";
      if (s.screen === "launcher") {
        return [
          { cls: "android.widget.TextView", text: "Demo app", desc: "Demo app", b: [120, 900, 480, 1260], button: true, icon: "#0f766e" },
          { cls: "android.widget.TextView", text: "Settings", desc: "Settings", b: [600, 900, 960, 1260], button: true, icon: "#64748b" }
        ];
      }
      if (s.screen === "settings") {
        return [
          { cls: "android.widget.TextView", text: "Settings", b: [80, 200, 1e3, 320], size: 64, bold: true },
          ...["Wi-Fi", "Bluetooth", "Display", "Developer options"].map((t, i) => ({ cls: "android.widget.TextView", text: t, b: [80, 400 + i * 200, 1e3, 560 + i * 200], row: true }))
        ];
      }
      if (s.screen === "login") {
        const els2 = [
          { cls: "android.widget.TextView", text: "Welcome back", rid: P + "title", b: [80, 260, 1e3, 380], size: 72, bold: true },
          { cls: "android.widget.EditText", text: s.user, hint: "Username", rid: P + "username", b: [80, 520, 1e3, 680], field: "user" },
          { cls: "android.widget.EditText", text: s.pass ? "\u2022".repeat(s.pass.length) : "", hint: "Password", rid: P + "password", b: [80, 740, 1e3, 900], field: "pass", password: true },
          { cls: "android.widget.Button", text: "Sign in", desc: "login-button", rid: P + "login", b: [80, 1e3, 1e3, 1160], button: true },
          { cls: "android.widget.TextView", text: "Forgot password?", b: [80, 1220, 600, 1300], link: true }
        ];
        if (s.error) els2.push({ cls: "android.widget.TextView", text: s.error, rid: P + "error", b: [80, 1340, 1e3, 1420], color: "#dc2626" });
        return els2;
      }
      const els = [
        { cls: "android.widget.TextView", text: `Hello, ${s.user}`, rid: P + "greeting", b: [80, 200, 1e3, 320], size: 64, bold: true },
        { cls: "android.widget.Button", text: "Log out", desc: "logout-button", rid: P + "logout", b: [700, 360, 1e3, 480], button: true }
      ];
      for (let i = 0; i < 14; i++) {
        const top = 560 + i * 200 - s.scroll;
        if (top < 520 || top > this.H / this.k - 120) continue;
        els.push({ cls: "android.widget.TextView", text: `Course ${i + 1}: ${["Appium", "Playwright", "Maestro", "Flutter", "Espresso", "XCUITest", "AI testing"][i % 7]}`, rid: P + "item_title", b: [80, top, 1e3, top + 160], row: true });
      }
      return els;
    }
    async source() {
      const nodes = this.elements().map((e, i) => `<${e.cls} index="${i}" package="${this.screenPackage()}" class="${e.cls}" text="${esc(e.password ? "" : e.text)}"${e.hint ? ` hint="${esc(e.hint)}"` : ""} resource-id="${e.rid || ""}" content-desc="${esc(e.desc || "")}" checkable="false" clickable="${e.button || e.field || e.link || e.row ? "true" : "false"}" enabled="true" focusable="${e.field ? "true" : "false"}" focused="${this.state.focus === e.field && e.field ? "true" : "false"}" password="${e.password ? "true" : "false"}" bounds="[${e.b[0]},${e.b[1]}][${e.b[2]},${e.b[3]}]" displayed="true"/>`).join("\n      ");
      return `<?xml version="1.0" encoding="UTF-8"?>
<hierarchy index="0" class="hierarchy" rotation="0" width="${this.W}" height="${this.H}">
  <android.widget.FrameLayout index="0" package="${this.screenPackage()}" class="android.widget.FrameLayout" text="" resource-id="" content-desc="" clickable="false" bounds="[0,0][${this.W},${this.H}]" displayed="true">
    <android.widget.LinearLayout index="0" package="${this.screenPackage()}" class="android.widget.LinearLayout" text="" resource-id="" content-desc="" clickable="false" bounds="[0,0][${this.W},${this.H}]" displayed="true">
      ${nodes}
    </android.widget.LinearLayout>
  </android.widget.FrameLayout>
</hierarchy>`;
    }
    /** Demo "live view": a canvas redrawn after every action, like the streamed phone screen. */
    async startMirror() {
      this.devSize = { width: this.W, height: this.H };
      const c = document.createElement("canvas");
      c.width = this.W;
      c.height = this.H;
      c.className = "live-canvas";
      this.liveCanvas = c;
      this.live = true;
      this.mirror = { canvas: c, closed: false, decoder: { framesRendered: 0 }, close() {
        this.closed = true;
      } };
      await this.redraw();
      return this.mirror;
    }
    async redraw() {
      if (!this.liveCanvas) return;
      const img = new Image();
      img.src = (await this.screenshot()).url;
      await img.decode();
      if (this.liveCanvas.width !== this.W || this.liveCanvas.height !== this.H) return;
      this.liveCanvas.getContext("2d").drawImage(img, 0, 0);
      if (this.mirror) this.mirror.decoder.framesRendered++;
    }
    async screenshot() {
      const W2 = this.W, H2 = this.H, k = this.k, px = (n) => Math.round(n * k);
      const c = document.createElement("canvas");
      c.width = W2;
      c.height = H2;
      const g = c.getContext("2d");
      const splash = this.state.screen === "splash";
      g.fillStyle = splash ? "#0f766e" : "#ffffff";
      g.fillRect(0, 0, W2, H2);
      g.fillStyle = "#0f766e";
      g.fillRect(0, 0, W2, px(110));
      g.fillStyle = "#fff";
      g.font = `${px(40)}px sans-serif`;
      g.fillText("9:41", px(40), px(72));
      if (!splash) {
        g.textAlign = "right";
        g.fillText("Demo app", W2 - px(40), px(72));
        g.textAlign = "left";
      }
      for (const e of this.elements()) {
        const [x1, y1, x2, y2] = e.b;
        if (e.field) {
          g.strokeStyle = this.state.focus === e.field ? "#0f766e" : "#cbd5e1";
          g.lineWidth = px(5);
          g.strokeRect(x1, y1, x2 - x1, y2 - y1);
          g.fillStyle = e.text ? "#0f172a" : "#94a3b8";
          g.font = `${px(48)}px sans-serif`;
          g.fillText(e.text || e.hint, x1 + px(36), (y1 + y2) / 2 + px(16));
        } else if (e.button) {
          g.fillStyle = e.icon || "#0f766e";
          g.fillRect(x1, y1, x2 - x1, y2 - y1);
          g.fillStyle = "#fff";
          g.font = `bold ${px(50)}px sans-serif`;
          g.textAlign = "center";
          g.fillText(e.text, (x1 + x2) / 2, (y1 + y2) / 2 + px(17));
          g.textAlign = "left";
        } else if (e.row) {
          g.fillStyle = "#f1f5f9";
          g.fillRect(x1, y1, x2 - x1, y2 - y1);
          g.fillStyle = "#0f172a";
          g.font = `${px(46)}px sans-serif`;
          g.fillText(e.text, x1 + px(36), (y1 + y2) / 2 + px(16));
        } else {
          g.fillStyle = e.color || (e.link ? "#0f766e" : "#0f172a");
          g.font = `${e.bold ? "bold " : ""}${px(e.size || 44)}px sans-serif`;
          if (e.splash) {
            g.textAlign = "center";
            g.fillText(e.text, W2 / 2, (y1 + y2) / 2 + px(28));
            g.textAlign = "left";
          } else g.fillText(e.text, x1, (y1 + y2) / 2 + px(16));
        }
      }
      this.lastSize = { width: W2, height: H2 };
      return { url: c.toDataURL("image/png"), width: W2, height: H2 };
    }
    hit(x, y) {
      return this.elements().find((e) => x >= e.b[0] && x <= e.b[2] && y >= e.b[1] && y <= e.b[3]);
    }
    async _tap(x, y) {
      const s = this.state, e = this.hit(x, y);
      await sleep(60);
      s.focus = e && e.field ? e.field : null;
      if (!e) return;
      if (s.screen === "launcher") {
        if (e.text === "Demo app") s.screen = "login";
        else if (e.text === "Settings") s.screen = "settings";
        return;
      }
      if (e.text === "Sign in") {
        if (!s.user || !s.pass) {
          s.error = "Enter username and password";
          return;
        }
        Object.assign(s, { screen: "home", error: "", focus: null, scroll: 0 });
      } else if (e.text === "Log out") Object.assign(s, { screen: "login", user: "", pass: "" });
    }
    async typeAt(x, y, text, currentLength = 0) {
      await this.tap(x, y);
      if (currentLength) await this.clearText(currentLength);
      await this.inputText(text);
    }
    async _inputText(t) {
      if (this.state.focus) this.state[this.state.focus] += t;
    }
    async _clearText(n) {
      if (this.state.focus) this.state[this.state.focus] = this.state[this.state.focus].slice(0, -n);
    }
    async _swipe(dir) {
      if (this.state.screen === "home") this.state.scroll = Math.max(0, Math.min(1600, this.state.scroll + (dir === "up" ? 600 : dir === "down" ? -600 : 0)));
    }
    async _back() {
      const s = this.state;
      s.screen = s.screen === "home" ? "login" : "launcher";
    }
    async listApps() {
      return [{ pkg: this.app.appPackage, label: "Demo app", user: true }, { pkg: "com.android.settings", label: "Settings", user: false }];
    }
    async isInstalled(pkg) {
      return pkg === this.app.appPackage || pkg === "com.android.settings";
    }
    async _launch() {
      this.state = { screen: "login", user: "", pass: "", focus: null, scroll: 0, error: "" };
    }
    async foreground() {
      return { appPackage: this.screenPackage(), appActivity: "" };
    }
    async refreshCurrentApp() {
      return this.app;
    }
    caps() {
      return {
        platformName: "Android",
        "appium:automationName": "UiAutomator2",
        "appium:udid": "emulator-5554",
        "appium:appPackage": this.app.appPackage,
        "appium:appActivity": this.app.appActivity,
        "appium:noReset": true
      };
    }
    get liveTyping() {
      return true;
    }
    async tap(x, y) {
      await this._tap(x, y);
      await this.redraw();
    }
    async inputText(t) {
      await this._inputText(t);
      await this.redraw();
    }
    async clearText(n) {
      await this._clearText(n);
      await this.redraw();
    }
    async swipe(d) {
      await this._swipe(d);
      await this.redraw();
    }
    async back() {
      await this._back();
      await this.redraw();
    }
    async launch(p) {
      await this._launch(p);
      await this.redraw();
    }
    get launchWaits() {
      return true;
    }
    // ---- phone simulator: the demo app reflows to the chosen screen
    get canSimulate() {
      return true;
    }
    async display() {
      const physical = { width: W, height: H, density: DENSITY }, o = this.override;
      return { physical, override: o, current: o || physical, sizeOverridden: !!o, densityOverridden: !!o };
    }
    async setDisplay({ width, height, density }) {
      this.override = { width: Math.round(width), height: Math.round(height), density: Math.round(density) };
      this._applyDisplay();
    }
    async restoreDisplay(prev) {
      this.override = prev && prev.override ? { ...prev.override } : null;
      this._applyDisplay();
    }
    _applyDisplay() {
      this.scr = this.override || { width: W, height: H, density: DENSITY };
      this.devSize = { width: this.W, height: this.H };
      this.lastSize = this.devSize;
      this.state.scroll = 0;
    }
    /** A cold start with a short splash screen; bigger screens take a little longer to draw (it's a demo). */
    async coldLaunch() {
      const t0 = performance.now();
      this.state = { screen: "splash", user: "", pass: "", focus: null, scroll: 0, error: "" };
      await this.redraw();
      await sleep(650 + Math.round(this.W * this.H / (W * H) * 300) + Math.round(Math.random() * 120));
      await this._launch();
      await this.redraw();
      return { ms: Math.round(performance.now() - t0), activity: this.app.appActivity };
    }
    async disconnect() {
    }
  };

  // extension/src/drivers/mjpeg.js
  var sleep3 = (ms) => new Promise((r) => setTimeout(r, ms));
  var MjpegMirror = class _MjpegMirror {
    constructor(img) {
      this.canvas = img;
      this.closed = false;
      this.decoder = { framesRendered: 0, width: 0, height: 0 };
      this._thumb = new OffscreenCanvas(24, 48);
      this._g = this._thumb.getContext("2d", { willReadFrequently: true });
      this._prev = null;
      this._same = 0;
      img.addEventListener("error", () => {
        this.closed = true;
      });
      this._timer = setInterval(() => this._tick(), 250);
    }
    static async start(url, timeout = 2e4) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.className = "live-canvas";
      img.draggable = false;
      img.alt = "Live screen of the iPhone";
      const m = new _MjpegMirror(img);
      img.src = url;
      const t0 = Date.now();
      while (!img.naturalWidth) {
        if (m.closed) throw new Error("the iPhone screen stream could not be opened");
        if (Date.now() - t0 > timeout) {
          m.close();
          throw new Error("no picture from WebDriverAgent yet");
        }
        await sleep3(100);
      }
      m.decoder.width = img.naturalWidth;
      m.decoder.height = img.naturalHeight;
      return m;
    }
    /** Count a "frame" whenever the picture visibly changes (MJPEG has no frame events). */
    _tick() {
      if (this.closed || !this.canvas.naturalWidth) return;
      try {
        this._g.drawImage(this.canvas, 0, 0, 24, 48);
        const d = this._g.getImageData(0, 0, 24, 48).data;
        let diff = 0;
        if (this._prev) for (let i = 0; i < d.length; i += 4) diff += Math.abs(d[i] - this._prev[i]) + Math.abs(d[i + 1] - this._prev[i + 1]);
        if (!this._prev || diff > 0) this.decoder.framesRendered++;
        this._prev = d;
      } catch {
      }
    }
    /** The current frame as a PNG blob URL (for screenshots in run reports). */
    async snapshot() {
      const img = this.canvas;
      if (!img.naturalWidth) return null;
      const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
      c.getContext("2d").drawImage(img, 0, 0);
      return URL.createObjectURL(await c.convertToBlob({ type: "image/png" }));
    }
    close() {
      this.closed = true;
      clearInterval(this._timer);
      this.canvas.src = "";
    }
  };

  // extension/src/drivers/helper.js
  var HOST = "com.aiqeacademy.mobilestud";
  var ext = globalThis.chrome || globalThis.browser;
  var HelperClient = class _HelperClient {
    constructor(base, token, port) {
      this.base = base;
      this.token = token;
      this.port = port;
    }
    async api(method, path, body, sid) {
      let res;
      try {
        res = await fetch(this.base + path, {
          method,
          headers: { "content-type": "application/json", "x-stud-token": this.token, ...sid ? { "x-stud-sid": sid } : {} },
          body: body ? JSON.stringify(body) : void 0
        });
      } catch {
        throw new Error("The desktop helper stopped responding. Reload this page to restart it.");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    }
    /** Send a file (an app to install) to the helper. */
    async upload(path, file) {
      let res;
      try {
        res = await fetch(this.base + path, { method: "POST", headers: { "content-type": "application/octet-stream", "x-stud-token": this.token }, body: file });
      } catch {
        throw new Error("The desktop helper stopped responding. Reload this page to restart it.");
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    }
    /** Start the helper through native messaging. Resolves null if it is not installed. */
    static launch(timeout = 45e3) {
      return new Promise((resolve) => {
        if (!ext || !ext.runtime || !ext.runtime.connectNative) return resolve(null);
        let port, done = false;
        const finish = (v) => {
          if (!done) {
            done = true;
            resolve(v);
          }
        };
        _HelperClient.lastError = "";
        try {
          port = ext.runtime.connectNative(HOST);
        } catch (e) {
          _HelperClient.lastError = e.message;
          return finish(null);
        }
        port.onMessage.addListener((m) => {
          if (m && m.type === "ready") {
            const c = new _HelperClient(`http://127.0.0.1:${m.port}`, m.token, port);
            Object.assign(c, { engine: m.engine, engineNote: m.engineNote, mcpUrl: m.mcpUrl, version: m.version });
            finish(c);
          }
        });
        port.onDisconnect.addListener(() => {
          const e = ext.runtime.lastError;
          _HelperClient.lastError = e && e.message || "The helper closed before it was ready.";
          finish(null);
        });
        port.postMessage({ type: "hello" });
        setTimeout(() => finish(null), timeout);
      });
    }
    /** Connect to a helper started by hand (node companion/server.js) with its pairing code. */
    static async manual(url, token) {
      const c = new _HelperClient(url.replace(/\/+$/, ""), token);
      await c.api("GET", "/tests");
      const h = await c.api("GET", "/health");
      Object.assign(c, { engine: h.engine, engineNote: h.engineNote, mcpUrl: h.mcpUrl, version: h.version });
      return c;
    }
  };
  var HelperDriver = class _HelperDriver {
    constructor(client, ctx, device, sid = "main") {
      this.kind = "helper";
      this.sid = sid;
      this.device = device;
      this.client = { api: (m, p, b) => client.api(m, p, b, sid) };
      this.helper = client;
      this.ctx = ctx;
      this.platform = ctx.platform;
      this.serial = device.udid;
      this.name = device.name;
      this.app = { appPackage: ctx.caps["appium:appPackage"] || ctx.caps["appium:bundleId"] || "", appActivity: ctx.caps["appium:appActivity"] || "" };
      this.lastSize = ctx.screen;
    }
    static async start(client, opts, device, sid = "main") {
      const r = await client.api("POST", "/session", opts, sid);
      return new _HelperDriver(client, r.ctx, device, sid);
    }
    /** The screen size in the layout's units (points on iOS) — what the live picture is mapped onto. */
    get devSize() {
      return this.lastSize || this.ctx.screen;
    }
    /** iOS: show WebDriverAgent's live MJPEG stream instead of taking a screenshot after every action. */
    async startMirror() {
      if (this.mirror && !this.mirror.closed) return this.mirror;
      if (!this.ctx.mjpegPort || !this.helper.token) return null;
      const url = `${this.helper.base}/mjpeg?sid=${encodeURIComponent(this.sid)}&token=${encodeURIComponent(this.helper.token)}&t=${Date.now()}`;
      this.mirror = await MjpegMirror.start(url);
      this.live = true;
      return this.mirror;
    }
    async screenshot() {
      if (this.mirror && !this.mirror.closed) {
        const url = await this.mirror.snapshot().catch(() => null);
        if (url) {
          if (this._url) URL.revokeObjectURL(this._url);
          this._url = url;
          return { url, ...this.devSize };
        }
      }
      const { image, rect } = await this.client.api("GET", "/screen");
      this.lastSize = { width: rect.width, height: rect.height };
      return { url: `data:image/png;base64,${image}`, width: rect.width, height: rect.height };
    }
    async source() {
      return (await this.client.api("GET", "/source")).xml;
    }
    tap(x, y) {
      return this.client.api("POST", "/tap", { x, y });
    }
    swipe(direction) {
      return this.client.api("POST", "/swipe", { direction });
    }
    back() {
      return this.client.api("POST", "/back", {});
    }
    waitFor(locator, timeout = 1e4) {
      return this.client.api("POST", "/element", { op: "wait", locator, timeout });
    }
    // `el`: what waitFor returned ({ id }) — the helper then acts on that element without searching again
    clickEl(locator, el) {
      return this.client.api("POST", "/element", { op: "click", locator, id: el && el.id });
    }
    typeEl(locator, text, el) {
      return this.client.api("POST", "/element", { op: "type", locator, text, id: el && el.id });
    }
    async textOf(locator, el) {
      return (await this.client.api("POST", "/element", { op: "text", locator, id: el && el.id })).text;
    }
    async scrollTo(locator) {
      return (await this.client.api("POST", "/element", { op: "scroll", locator })).found;
    }
    async alertText() {
      return (await this.client.api("POST", "/alert", { op: "text" })).text;
    }
    acceptAlert() {
      return this.client.api("POST", "/alert", { op: "accept" });
    }
    async listApps() {
      const sim = this.device && this.device.simulator ? "&simulator=1" : "";
      const apps = (await this.helper.api("GET", `/apps?udid=${encodeURIComponent(this.serial)}&platform=${this.platform}${sim}`).catch(() => ({ apps: [] }))).apps;
      if (this.platform === "ios" && this.app.appPackage && !apps.some((a) => a.pkg === this.app.appPackage)) apps.push({ pkg: this.app.appPackage, label: this.app.appPackage, user: true });
      return apps;
    }
    async isInstalled(id) {
      const q = `udid=${encodeURIComponent(this.serial)}&id=${encodeURIComponent(id)}&platform=${this.platform}${this.device && this.device.simulator ? "&simulator=1" : ""}`;
      return (await this.helper.api("GET", `/installed?${q}`)).installed;
    }
    async launch(appId) {
      await this.client.api("POST", "/app", { op: "restart", id: appId });
      this.app = { ...this.app, appPackage: appId };
    }
    async refreshCurrentApp() {
      return this.app;
    }
    /** Install an APK on this Android phone or emulator (through the helper's adb). */
    async installApk(file, onProgress = () => {
    }) {
      if (this.platform !== "android") throw new Error("APK files install on Android phones and emulators.");
      onProgress("Installing\u2026 (large apps take a minute)");
      await this.helper.upload(`/android/install?udid=${encodeURIComponent(this.serial)}`, file);
    }
    // ---- phone simulator (Android through the helper's adb)
    get canSimulate() {
      return this.platform === "android";
    }
    async display() {
      return parseWm((await this.helper.api("POST", "/android/display", { udid: this.serial, op: "get" })).out);
    }
    async setDisplay(s) {
      await this._display({ op: "set", width: s.width, height: s.height, density: s.density });
    }
    async restoreDisplay(prev) {
      await this._display({ op: "restore", prev });
    }
    async _display(body) {
      const d = parseWm((await this.helper.api("POST", "/android/display", { udid: this.serial, ...body })).out);
      this.lastSize = { width: d.current.width, height: d.current.height };
    }
    async coldLaunch(pkg) {
      return parseColdLaunch((await this.helper.api("POST", "/android/cold-launch", { udid: this.serial, id: pkg })).out);
    }
    caps() {
      const c = { ...this.ctx.caps };
      delete c["appium:newCommandTimeout"];
      return c;
    }
    async disconnect() {
      if (this.mirror) {
        this.mirror.close();
        this.mirror = null;
      }
      await this.client.api("DELETE", "/session").catch(() => {
      });
    }
  };

  // extension/src/recorder.js
  var import_heal = __toESM(require_heal());
  var import_source2 = __toESM(require_source());
  var import_agent = __toESM(require_agent());

  // extension/src/store.js
  var area = globalThis.chrome && chrome.storage && chrome.storage.local || null;
  var store = {
    async get(key) {
      if (area) return new Promise((r) => area.get(key, (v2) => r(v2 ? v2[key] : void 0)));
      const v = localStorage.getItem(`mstud:${key}`);
      return v ? JSON.parse(v) : void 0;
    },
    async set(key, value) {
      if (area) return new Promise((r) => area.set({ [key]: value }, r));
      localStorage.setItem(`mstud:${key}`, JSON.stringify(value));
    }
  };

  // extension/src/simulator.js
  var import_devices = __toESM(require_devices());
  var import_layout_check = __toESM(require_layout_check());
  var DEFAULT_CHECK = [
    { id: "google-pixel-9", mode: "main" },
    { id: "samsung-galaxy-s24", mode: "main" },
    { id: "samsung-galaxy-a15", mode: "main" },
    { id: "samsung-galaxy-z-fold6", mode: "main" },
    { id: "samsung-galaxy-z-fold6", mode: "inner" },
    { id: "microsoft-surface-duo-2", mode: "spanned" },
    { id: "generic-small-android-360-640", mode: "main" }
  ];
  var FILM_AT = [500, 1e3, 2e3, 4e3];
  var BRANDS = ["Apple", "Google", "Samsung", "Microsoft", "OnePlus", "Xiaomi", "Motorola", "Nothing", "Sony", "Oppo", "Vivo", "Realme", "Huawei", "Generic"];
  function initSimulator(ctx) {
    const { $: $2, S: S2, toast: toast2, guard: guard2, esc: esc3, sleep: sleep4, store: store2, restartLive: restartLive2, startLive: startLive2, refresh: refresh2, enterStudio: enterStudio2, connectUsb: connectUsb2, makeDemo, screenGeom: screenGeom2, showTab: showTab2 } = ctx;
    const P = { purpose: "show", filter: "all", sel: null, macHelper: null };
    const DC = { list: DEFAULT_CHECK.slice(), results: [], stop: false };
    store2.get("dcList").then((v) => {
      if (Array.isArray(v) && v.length) DC.list = v.filter((x) => (0, import_devices.findDevice)(x.id));
      renderModels();
    });
    const modeLabel = (dev, mode) => {
      if (!mode || mode === "main") return dev.form === "foldable" && dev.modes ? "Folded (cover screen)" : dev.form === "dual" ? "One screen" : "Default screen";
      return (dev.modes.find((m) => m.id === mode) || {}).label || mode;
    };
    const shortMode = (dev, mode) => !mode || mode === "main" ? dev.modes ? dev.form === "dual" ? "single" : "cover" : "" : mode;
    const simKey = (d) => `sim:${d.serial || d.name}`;
    const sameScreen = (a, b) => a && b && a.width === b.width && a.height === b.height && a.density === b.density;
    function osScope() {
      if (P.purpose === "pick") return P.pickScope || "all";
      if (S2.driver && S2.driver.kind === "web") return "all";
      if (P.purpose === "add") return "android";
      if (S2.driver) return S2.driver.platform === "ios" ? "ios" : "android";
      return S2.homePlatform === "ios" ? "ios" : "android";
    }
    async function isMacHelper() {
      if (!S2.helper) return false;
      if (P.macHelper == null) {
        const h = await S2.helper.api("GET", "/health").catch(() => ({}));
        P.macHelper = h.platform === "darwin" && h.xcode !== false;
        P.macNoXcode = h.platform === "darwin" && h.xcode === false;
      }
      return P.macHelper;
    }
    function placeFrame() {
      const ph = $2("phone"), sim = S2.sim;
      ph.classList.toggle("sim", !!sim);
      ph.classList.remove("form-tablet", "form-dual", "form-foldable", "form-phone");
      const cut = $2("cutout"), hinge = $2("hinge");
      cut.classList.add("hidden");
      hinge.classList.add("hidden");
      if (!sim || !sim.screen) return;
      const dev = (0, import_devices.findDevice)(sim.id);
      if (dev) ph.classList.add(`form-${dev.form}`);
      const g = screenGeom2();
      if (!g) return;
      const k = g.sp.width / sim.screen.width;
      const u = (dp) => dp * sim.screen.dpr * k;
      if (sim.screen.hinge) {
        const w = sim.screen.hinge * k, x = (g.sp.width - w) / 2;
        Object.assign(hinge.style, { left: `${g.left + x * g.kx}px`, top: `${g.top}px`, width: `${Math.max(2, w * g.kx)}px`, height: `${g.sp.height * g.ky}px` });
        hinge.classList.remove("hidden");
      }
      const kind = !sim.web && dev && (sim.mode === "main" || !sim.mode) ? dev.cutout : "none";
      const shape = { island: [124, 36, 11], notch: [160, 30, 0], punch: [13, 13, 12] }[kind];
      if (shape) {
        const [w, h, top] = shape.map(u);
        Object.assign(cut.style, { left: `${g.left + (g.sp.width - w) / 2 * g.kx}px`, top: `${g.top + top * g.ky}px`, width: `${w * g.kx}px`, height: `${h * g.ky}px` });
        cut.className = `cutout ${kind}`;
      }
    }
    new ResizeObserver(() => placeFrame()).observe($2("phone"));
    function updateSimUI() {
      const d = S2.driver;
      const can = !!(d && (d.canSimulate || d.platform === "ios" && S2.helper));
      $2("simBar").classList.toggle("hidden", !can);
      if (S2.sim) {
        const dev = (0, import_devices.findDevice)(S2.sim.id);
        const name = dev ? dev.name : "Custom size";
        const sm = dev && shortMode(dev, S2.sim.mode);
        $2("simInfo").innerHTML = `${S2.sim.web ? "\u{1F310} " : ""}<b>${esc3(name)}</b>${sm ? ` \xB7 ${esc3(sm)}` : ""} \xB7 ${S2.sim.screen.width}\xD7${S2.sim.screen.height} px \xB7 ${S2.sim.screen.dp[0]}\xD7${S2.sim.screen.dp[1]} ${dev && dev.platform === "ios" ? "pt" : "dp"} \xB7 ${S2.sim.screen.density} dpi`;
        $2("simInfo").title = dev ? `${dev.name} \u2014 ${modeLabel(dev, S2.sim.mode)}` : "Custom size";
        $2("simBtn").textContent = "\u{1F4D0} Change phone";
        $2("simReset").classList.toggle("hidden", !!S2.sim.web);
      } else {
        $2("simInfo").textContent = d && d.platform === "ios" && d.device && d.device.simulator ? "iOS simulator" : "";
        $2("simBtn").textContent = "\u{1F4D0} Simulate a phone";
        $2("simReset").classList.add("hidden");
      }
      placeFrame();
    }
    async function afterDisplayChange() {
      const d = S2.driver;
      if (!d) return;
      S2.xml = null;
      S2.xmlSpace = null;
      S2.shot = null;
      if (d.startMirror) {
        if (d.mirror || S2.live) await restartLive2(true);
        else await startLive2(d);
      }
      await refresh2();
      updateSimUI();
    }
    async function applySim(id, mode, custom) {
      const d = S2.driver;
      if (!d || !d.canSimulate) throw new Error("This device can\u2019t show other screen sizes.");
      if (S2.rec === "recording") throw new Error("Pause or stop recording before changing the phone.");
      const dev = id && (0, import_devices.findDevice)(id);
      const screen = custom || (0, import_devices.screenOf)(dev, mode);
      const prev = S2.sim ? S2.sim.prev : await d.display();
      await d.setDisplay(screen, dev || void 0);
      S2.sim = { id: dev ? dev.id : null, mode: mode || "main", screen, prev, web: d.kind === "web" };
      await store2.set(simKey(d), S2.sim);
      await afterDisplayChange();
      const iphone = dev && dev.platform === "ios" && d.platform !== "ios";
      toast2(`Now showing ${dev ? dev.name : "a custom size"} (${screen.width}\xD7${screen.height}, ${screen.density} dpi)${iphone ? " \u2014 the iPhone\u2019s screen size on Android" : ""}.`);
    }
    async function backToReal() {
      const d = S2.driver;
      if (!d || !S2.sim) return;
      if (S2.rec === "recording") throw new Error("Pause or stop recording before changing the phone.");
      await d.restoreDisplay(S2.sim.prev);
      S2.sim = null;
      await store2.set(simKey(d), null);
      await afterDisplayChange();
      toast2("Back to the phone\u2019s own screen.");
    }
    async function onConnect(d) {
      S2.sim = null;
      if (d.kind === "web") {
        const cur = await d.display();
        S2.sim = { id: d.device ? d.device.id : null, mode: d.screen.mode || "main", screen: d.screen, prev: cur, web: true };
        updateSimUI();
        return;
      }
      if (d.canSimulate) {
        const rec = await store2.get(simKey(d));
        if (rec && rec.screen) {
          const cur = await d.display().catch(() => null);
          if (cur && sameScreen(cur.current, rec.screen)) {
            S2.sim = rec;
            const dev = (0, import_devices.findDevice)(rec.id);
            toast2(`This phone is still showing ${dev ? dev.name : "a simulated size"} from last time. \u201C\u21A9 Real screen\u201D puts its own screen back.`);
          } else await store2.set(simKey(d), null);
        }
      }
      updateSimUI();
      const p = S2.pendingSim;
      S2.pendingSim = null;
      if (p && d.canSimulate) await applySim(p.id, p.mode, p.custom).catch((e) => toast2(e.message, true));
    }
    async function onDisconnect(d) {
      if (d && S2.sim && d.restoreDisplay) {
        try {
          await d.restoreDisplay(S2.sim.prev);
          await store2.set(simKey(d), null);
        } catch {
        }
      }
      S2.sim = null;
      updateSimUI();
    }
    function openPicker(purpose, opts = {}) {
      P.purpose = purpose;
      P.onPick = opts.onPick || null;
      P.pickScope = opts.scope || "all";
      P.sel = null;
      const os = osScope();
      $2("simTitle").textContent = purpose === "pick" ? "\u{1F4F1} Choose a phone" : purpose === "add" ? os === "all" ? "\u{1F4D0} Add phones to the device check" : "\u{1F4D0} Add Android phones to the device check" : os === "ios" ? "\u{1F4D0} Choose an iPhone or iPad" : os === "all" ? "\u{1F4D0} Choose a phone" : "\u{1F4D0} Choose an Android phone";
      $2("simSearch").placeholder = os === "ios" ? "Search: iPhone 16, Pro Max, SE, iPad\u2026" : "Search: Pixel 9, Galaxy, Fold, Duo, 360\u2026";
      document.querySelectorAll("#simFilters button").forEach((b) => b.classList.toggle("hidden", os !== "all" && !!b.dataset.os && b.dataset.os !== os));
      const cur = document.querySelector(`#simFilters button[data-f="${P.filter}"]`);
      if (!cur || cur.classList.contains("hidden")) {
        P.filter = "all";
        syncFilters();
      }
      $2("simApply").textContent = purpose === "pick" ? "Use this phone" : purpose === "add" ? "Add" : S2.driver && S2.driver.canSimulate ? `Show on ${S2.driver.kind === "demo" ? "the demo phone" : "this phone"}` : "Show this phone";
      $2("simCustomBox").classList.toggle("hidden", os === "ios" || purpose === "pick");
      $2("simMsg").textContent = "";
      renderList();
      renderPick();
      $2("simDlg").showModal();
      $2("simSearch").focus();
    }
    function matches(dev) {
      const f = P.filter;
      const scope = osScope();
      if (scope !== "all" && dev.platform !== scope) return false;
      if (f === "iphone" && dev.form === "tablet") return false;
      if (f === "fold" && !(dev.form === "foldable" || dev.form === "dual")) return false;
      if (f === "tablet" && dev.form !== "tablet") return false;
      if (["Google", "Samsung"].includes(f) && dev.brand !== f) return false;
      if (f === "other" && ["Apple", "Google", "Samsung"].includes(dev.brand)) return false;
      const q = $2("simSearch").value.trim().toLowerCase();
      if (!q) return true;
      const hay = `${dev.brand} ${dev.name} ${dev.form} ${dev.dp.join("x")} ${dev.dp.join("\xD7")} ${(0, import_devices.screenOf)(dev).width}x${(0, import_devices.screenOf)(dev).height} ${dev.year || ""}`.toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    }
    function renderList() {
      const box = $2("simList");
      box.innerHTML = "";
      const added = new Set(DC.list.map((x) => `${x.id}|${x.mode}`));
      const list = import_devices.DEVICES.filter(matches);
      if (!list.length) {
        box.innerHTML = '<span class="muted">No phone matches. Try fewer words, or use a custom size below.</span>';
        return;
      }
      for (const brand of BRANDS) {
        const items = list.filter((d) => d.brand === brand);
        if (!items.length) continue;
        const h = document.createElement("div");
        h.className = "brand-h";
        h.textContent = brand === "Generic" ? "Common sizes" : brand;
        box.appendChild(h);
        for (const dev of items) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "sim-item" + (P.sel && P.sel.id === dev.id ? " sel" : "") + (P.purpose === "add" && added.has(`${dev.id}|main`) ? " added" : "");
          const r = dev.dp[0] / dev.dp[1], hh = 26, ww = Math.max(10, Math.round(hh * r));
          b.innerHTML = `<span class="shape" style="width:${ww}px;height:${hh}px"></span><div><b>${esc3(dev.name)}</b><small>${esc3((0, import_devices.describeScreen)(dev))}${dev.year ? ` \xB7 ${dev.year}` : ""}${dev.modes ? ` \xB7 ${dev.form === "dual" ? "dual screen" : "foldable"}` : ""}</small></div>`;
          b.onclick = () => {
            P.sel = { id: dev.id, mode: "main" };
            box.querySelectorAll(".sim-item.sel").forEach((x) => x.classList.remove("sel"));
            b.classList.add("sel");
            renderPick();
          };
          b.ondblclick = () => $2("simApply").click();
          box.appendChild(b);
        }
      }
    }
    async function renderPick() {
      const dev = P.sel && P.sel.id && (0, import_devices.findDevice)(P.sel.id);
      $2("simPick").classList.toggle("hidden", !dev);
      $2("simApply").disabled = !dev && !(P.sel && P.sel.custom);
      const where = $2("simWhere");
      where.innerHTML = "";
      if (!dev) {
        if (P.sel && P.sel.custom) renderWhere(null);
        return;
      }
      $2("simPickName").textContent = `${dev.brand === "Generic" ? "" : dev.brand + " "}${dev.name}`;
      $2("simPickDesc").textContent = (0, import_devices.describeScreen)(dev, P.sel.mode);
      const modes = $2("simModes");
      modes.innerHTML = "";
      if (dev.modes) {
        for (const m of ["main", ...dev.modes.map((x) => x.id)]) {
          const l = document.createElement("label");
          l.className = "inline";
          if (P.purpose === "add") l.innerHTML = `<input type="checkbox" value="${m}" ${m === P.sel.mode || (P.sel.modes || []).includes(m) ? "checked" : ""}/> ${esc3(modeLabel(dev, m))}`;
          else l.innerHTML = `<input type="radio" name="simMode" value="${m}" ${m === P.sel.mode ? "checked" : ""}/> ${esc3(modeLabel(dev, m))}`;
          l.querySelector("input").onchange = () => {
            if (P.purpose === "add") P.sel.modes = [...modes.querySelectorAll("input:checked")].map((i) => i.value);
            else P.sel.mode = m;
            $2("simPickDesc").textContent = (0, import_devices.describeScreen)(dev, P.purpose === "add" ? (P.sel.modes || [])[0] || "main" : P.sel.mode);
          };
          modes.appendChild(l);
        }
        if (P.purpose === "add" && !P.sel.modes) P.sel.modes = [P.sel.mode];
      }
      const d = S2.driver;
      let note = "";
      if (dev.platform === "ios") {
        note = await isMacHelper() ? "Opens as the real iOS simulator of this model on your Mac (needs Xcode; the first start takes a minute or two). Install your app on it from Xcode or with the helper." : P.macNoXcode ? "iPhone simulators need Xcode, which isn\u2019t installed on this Mac. Install Xcode from the Mac App Store (free), open it once, then come back. Real iPhones don\u2019t need Xcode \u2014 use Set up iPhone on the Home screen." : "Exact iPhone and iPad models open as iOS simulators, which need a Mac with Xcode and the desktop helper.";
      } else if (dev.form === "dual") note = "Spanned shows one app across both screens with the hinge in the middle \u2014 anything under the hinge is hidden on the real Surface Duo.";
      else if (dev.form === "foldable" && dev.modes) note = "Check both screens: apps often break when they move from the narrow cover screen to the wide inner screen.";
      if (d && d.canSimulate && (d.kind === "usb" || d.kind === "wireless")) note += " Your phone shows this size until you choose \u201C\u21A9 Real screen\u201D or disconnect.";
      $2("simNote").textContent = note.trim();
      renderWhere(dev);
    }
    async function renderWhere(dev) {
      const where = $2("simWhere");
      where.innerHTML = "";
      if (P.purpose === "add" || P.purpose === "pick") return;
      const d = S2.driver;
      const opts = [];
      if (osScope() === "ios") {
        if (dev && dev.sim && await isMacHelper()) opts.push(["iossim", "As an iOS simulator on this Mac"]);
        if (!opts.length) {
          $2("simApply").disabled = true;
          return;
        }
      } else if (d && d.canSimulate) {
        return;
      } else {
        opts.push(["usb", "On my Android phone (USB) \u2014 runs your app"]);
        opts.push(["demo", "On the demo phone (sample app only)"]);
      }
      where.innerHTML = opts.map(([v, t], i) => `<label class="inline small-text"><input type="radio" name="simWhere" value="${v}" ${i === 0 ? "checked" : ""}/> ${esc3(t)}</label>`).join("");
    }
    function readCustom() {
      const w = +$2("simW").value, h = +$2("simH").value, den = +$2("simD").value || 420;
      if (!(w >= 200 && h >= 200)) throw new Error("Enter a width and height in pixels (200 or more).");
      const dpr = den / 160;
      return { width: Math.round(w), height: Math.round(h), density: Math.round(den), dp: [Math.round(w / dpr), Math.round(h / dpr)], dpr, hinge: 0, mode: "main", label: "Custom size" };
    }
    async function applyPicked() {
      const sel = P.sel;
      if (!sel) return;
      if (P.purpose === "pick") {
        $2("simDlg").close();
        if (P.onPick) P.onPick({ id: sel.id, mode: sel.mode || "main" });
        return;
      }
      if (P.purpose === "add") {
        const modes = sel.modes && sel.modes.length ? sel.modes : [sel.mode || "main"];
        for (const mode of modes) if (!DC.list.some((x) => x.id === sel.id && x.mode === mode)) DC.list.push({ id: sel.id, mode });
        store2.set("dcList", DC.list);
        renderModels();
        renderList();
        $2("simMsg").className = "msg ok";
        $2("simMsg").textContent = `Added ${(0, import_devices.findDevice)(sel.id).name}. Pick more, or close.`;
        return;
      }
      const where = (document.querySelector('input[name="simWhere"]:checked') || {}).value || (osScope() === "ios" ? "none" : "here");
      if (where === "none") throw new Error("Exact iPhone models need a Mac with Xcode and the desktop helper.");
      const custom = sel.custom || null;
      if (where === "iossim") return openIosSimulator((0, import_devices.findDevice)(sel.id));
      if (where === "here") {
        $2("simDlg").close();
        return applySim(sel.id, sel.mode, custom);
      }
      S2.pendingSim = { id: sel.id, mode: sel.mode, custom };
      $2("simDlg").close();
      if (where === "demo") return enterStudio2(makeDemo());
      if (where === "usb") {
        $2("simHomeMsg").textContent = "Pick your phone in the browser\u2019s list, then allow USB debugging on the phone.";
        return connectUsb2();
      }
    }
    async function openIosSimulator(dev) {
      $2("simMsg").className = "msg";
      $2("simMsg").textContent = `Opening the ${dev.name} simulator\u2026 the first boot can take a minute or two.`;
      $2("simApply").disabled = true;
      try {
        const r = await S2.helper.api("POST", "/ios/simulator", { name: dev.sim });
        $2("simMsg").textContent = `Starting a test session on ${r.name}\u2026`;
        const device = { platform: "ios", udid: r.udid, name: r.name, simulator: true, state: "booted" };
        const drv = await ctx.HelperDriver.start(S2.helper, { platform: "ios", udid: r.udid, simulator: true }, device);
        $2("simDlg").close();
        await enterStudio2(drv);
        $2("simInfo").innerHTML = `iOS simulator \xB7 <b>${esc3(dev.name)}</b> \xB7 ${esc3((0, import_devices.describeScreen)(dev))}`;
      } catch (e) {
        $2("simMsg").className = "msg err";
        $2("simMsg").textContent = e.message;
      } finally {
        $2("simApply").disabled = false;
      }
    }
    function renderModels() {
      const box = $2("dcModels");
      if (!box) return;
      box.innerHTML = DC.list.length ? "" : '<span class="muted small-text">No phones yet \u2014 \uFF0B Add phones, or use the popular set.</span>';
      DC.list.forEach((x, i) => {
        const dev = (0, import_devices.findDevice)(x.id);
        if (!dev) return;
        const c = document.createElement("span");
        c.className = "chip";
        const sm = shortMode(dev, x.mode);
        c.innerHTML = `${esc3(dev.name)}${sm ? ` <span class="muted">\xB7 ${esc3(sm)}</span>` : ""}<button title="Remove">\u2715</button>`;
        c.title = (0, import_devices.describeScreen)(dev, x.mode);
        c.querySelector("button").onclick = () => {
          DC.list.splice(i, 1);
          store2.set("dcList", DC.list);
          renderModels();
        };
        box.appendChild(c);
      });
    }
    function renderCheckHeader() {
      const app = $2("appSelect").value;
      $2("dcApp").textContent = app && app !== "*" ? ($2("appSelect").selectedOptions[0] || {}).textContent || app : "pick the app on the left";
      renderModels();
    }
    async function thumb(url, h = 300) {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.height = h;
      c.width = Math.max(1, Math.round(h * img.naturalWidth / img.naturalHeight));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.72);
    }
    const timeClass = (ms) => ms < 1e3 ? "good" : ms < 2e3 ? "slow" : "bad";
    function cardHtml(r) {
      const dev = (0, import_devices.findDevice)(r.id);
      const name = `${dev.name}${r.mode !== "main" || dev.modes ? ` \xB7 ${modeLabel(dev, r.mode)}` : ""}`;
      const spec = `${r.screen.width}\xD7${r.screen.height} px \xB7 ${r.screen.dp[0]}\xD7${r.screen.dp[1]} dp \xB7 ${r.screen.density} dpi`;
      const time = r.error ? `<span class="dc-time bad">failed</span>` : r.ms != null ? `<span class="dc-time ${timeClass(r.ms)}" title="Android's own measure: from the start request until the first screen was drawn">${(r.ms / 1e3).toFixed(2)} s</span>` : '<span class="muted">\u2026</span>';
      const film = (r.frames || []).map((f) => `<figure><img src="${f.src}" alt=""/><figcaption>${esc3(f.label)}</figcaption></figure>`).join("");
      const issues = r.issues ? r.issues.length ? `<ul class="dc-issues">${r.issues.map((i) => `<li class="${i.level}">${esc3(i.text)}</li>`).join("")}</ul>` : '<div class="dc-ok">\u2713 No layout problems found on the loaded screen.</div>' : "";
      return `<h4><span>${esc3(name)}</span>${time}</h4><div class="spec">${esc3(spec)}</div>${r.error ? `<div class="msg err">${esc3(r.error)}</div>` : ""}${film ? `<div class="film">${film}</div>` : ""}${issues}`;
    }
    function renderResults() {
      const box = $2("dcResults");
      box.innerHTML = "";
      for (const r of DC.results) {
        const c = document.createElement("div");
        c.className = "dc-card" + (r.running ? " running" : "");
        c.innerHTML = cardHtml(r);
        box.appendChild(c);
      }
      $2("dcReport").classList.toggle("hidden", !DC.results.some((r) => r.ms != null || r.error));
    }
    async function runCheck() {
      const d = S2.driver;
      if (!d) throw new Error("Connect a phone first.");
      if (d.kind === "web" && !d.wrap) throw new Error("Open the website first.");
      if (!d.canSimulate || !d.coldLaunch) throw new Error(d.platform === "ios" ? "Device check runs on Android phones and emulators (and the demo phone). For iPhones, open each model as a simulator." : "This device can\u2019t show other screen sizes.");
      if (S2.rec === "recording") throw new Error("Pause or stop recording first.");
      const pkg = $2("appSelect").value;
      if (!pkg || pkg === "*") throw new Error("Choose the app to check (App under test, on the left).");
      if (!DC.list.length) throw new Error("Add at least one phone.");
      const film = $2("dcFilm").checked, layout = $2("dcLayout").checked;
      DC.stop = false;
      DC.results = DC.list.map((x) => ({ ...x, screen: (0, import_devices.screenOf)((0, import_devices.findDevice)(x.id), x.mode) }));
      renderResults();
      S2.checking = true;
      $2("dcRun").classList.add("hidden");
      $2("dcStop").classList.remove("hidden");
      const before = S2.sim ? { ...S2.sim } : null;
      const real = before ? before.prev : await d.display();
      try {
        for (let i = 0; i < DC.results.length && !DC.stop; i++) {
          const r = DC.results[i];
          r.running = true;
          renderResults();
          $2("dcStatus").textContent = `${i + 1} of ${DC.results.length}: ${(0, import_devices.findDevice)(r.id).name}\u2026`;
          try {
            await d.setDisplay(r.screen, (0, import_devices.findDevice)(r.id));
            S2.sim = { id: r.id, mode: r.mode, screen: r.screen, prev: real, web: d.kind === "web" };
            if (d.startMirror) await restartLive2(true);
            updateSimUI();
            await sleep4(400);
            const t0 = performance.now();
            let res = null, err = null;
            const launching = d.coldLaunch(pkg).then((x) => {
              res = x;
            }, (e) => {
              err = e;
            });
            r.frames = [];
            if (film) {
              for (const at of FILM_AT) {
                const wait = t0 + at - performance.now();
                if (wait > 0) await sleep4(wait);
                const shot = await d.screenshot().catch(() => null);
                if (shot) r.frames.push({ label: `${(at / 1e3).toFixed(1)} s`, src: await thumb(shot.url).catch(() => "") });
                renderResults();
              }
            }
            await launching;
            if (err) throw err;
            r.ms = res.ms;
            renderResults();
            const settle = t0 + 4e3 - performance.now();
            if (settle > 0) await sleep4(settle);
            if (layout) {
              const xml = await d.source();
              const sp = (0, import_layout_check.layoutSpace)(xml) || { width: r.screen.width, height: r.screen.height };
              const k = sp.width / r.screen.width;
              r.issues = (0, import_layout_check.checkLayout)(xml, { ...sp, density: r.screen.density * k, platform: d.kind === "web" ? "web" : d.platform || "android", hinge: r.screen.hinge * k });
            }
            if (!film) {
              const shot = await d.screenshot().catch(() => null);
              if (shot) r.frames = [{ label: "loaded", src: await thumb(shot.url).catch(() => "") }];
            }
          } catch (e) {
            r.error = e.message;
          }
          r.running = false;
          renderResults();
        }
      } finally {
        $2("dcStatus").textContent = "Putting the phone\u2019s screen back\u2026";
        try {
          if (before) {
            await d.setDisplay(before.screen, (0, import_devices.findDevice)(before.id) || void 0);
            S2.sim = before;
          } else {
            await d.restoreDisplay(real);
            S2.sim = null;
          }
        } catch (e) {
          toast2(e.message, true);
        }
        S2.checking = false;
        $2("dcRun").classList.remove("hidden");
        $2("dcStop").classList.add("hidden");
        await afterDisplayChange().catch(() => {
        });
        const done = DC.results.filter((r) => r.ms != null);
        $2("dcStatus").textContent = DC.stop ? "Stopped." : done.length ? `Done: ${done.length} of ${DC.results.length} phones. Slowest ${(Math.max(...done.map((r) => r.ms)) / 1e3).toFixed(2)} s, ${DC.results.reduce((n, r) => n + (r.issues || []).length, 0)} layout notes.` : "Done.";
      }
    }
    function reportHtml() {
      const app = $2("dcApp").textContent;
      const cards = DC.results.map((r) => `<section class="dc-card">${cardHtml(r)}</section>`).join("\n");
      return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Device check \xB7 ${esc3(app)}</title><style>
body{font:14px system-ui,sans-serif;margin:24px;color:#1b2332;background:#f3f5f9}h1{font-size:20px}.dc-card{background:#fff;border:1px solid #dce2eb;border-radius:10px;padding:12px;margin:0 0 12px}
h4{margin:0;display:flex;justify-content:space-between}.spec,.muted,figcaption{color:#64708a;font-size:12px}.film{display:flex;gap:6px;overflow-x:auto;margin:8px 0}figure{margin:0;text-align:center}
.film img{height:180px;border:1px solid #dce2eb;border-radius:6px}.good{color:#15803d}.slow{color:#b45309}.bad,.error{color:#dc2626}.warn{color:#b45309}.dc-ok{color:#15803d}ul{padding-left:18px}</style></head>
<body><h1>Device check \xB7 ${esc3(app)}</h1><p class="muted">${(/* @__PURE__ */ new Date()).toLocaleString()} \xB7 on ${esc3(S2.driver ? S2.driver.name : "")} \xB7 launch time is Android's own measure (start request \u2192 first screen drawn) \xB7 made with APP UI Recorder</p>${cards}</body></html>`;
    }
    $2("simBtn").onclick = () => openPicker("show");
    $2("simHome").onclick = () => openPicker("show");
    $2("simReset").onclick = (e) => guard2(backToReal, e.target);
    $2("simClose").onclick = () => $2("simDlg").close();
    $2("simSearch").oninput = () => renderList();
    function syncFilters() {
      document.querySelectorAll("#simFilters button").forEach((b) => b.classList.toggle("active", b.dataset.f === P.filter));
    }
    document.querySelectorAll("#simFilters button").forEach((b) => b.onclick = () => {
      P.filter = b.dataset.f;
      syncFilters();
      renderList();
    });
    $2("simCustomUse").onclick = () => {
      try {
        const custom = readCustom();
        P.sel = { id: null, mode: "main", custom };
        $2("simList").querySelectorAll(".sim-item.sel").forEach((x) => x.classList.remove("sel"));
        $2("simPick").classList.add("hidden");
        $2("simApply").disabled = P.purpose === "add";
        $2("simMsg").className = "msg";
        $2("simMsg").textContent = P.purpose === "add" ? "Custom sizes can\u2019t be added to the device check yet \u2014 pick a phone." : `Custom: ${custom.width}\xD7${custom.height} px at ${custom.density} dpi (${custom.dp[0]}\xD7${custom.dp[1]} dp).`;
        renderWhere(null);
      } catch (err) {
        $2("simMsg").className = "msg err";
        $2("simMsg").textContent = err.message;
      }
    };
    $2("simApply").onclick = (e) => guard2(applyPicked, e.target);
    $2("dcAdd").onclick = () => openPicker("add");
    $2("dcQuick").onclick = () => {
      DC.list = DEFAULT_CHECK.slice();
      store2.set("dcList", DC.list);
      renderModels();
    };
    $2("dcClear").onclick = () => {
      DC.list = [];
      store2.set("dcList", DC.list);
      renderModels();
    };
    $2("dcRun").onclick = (e) => guard2(runCheck, e.target);
    $2("dcStop").onclick = () => {
      DC.stop = true;
      $2("dcStatus").textContent = "Stopping after this phone\u2026";
    };
    $2("dcReport").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([reportHtml()], { type: "text/html" }));
      a.download = `device-check-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/[:T]/g, "-")}.html`;
      a.click();
    };
    $2("appSelect").addEventListener("change", renderCheckHeader);
    window.addEventListener("resize", placeFrame);
    return { onConnect, onDisconnect, placeFrame, updateSimUI, renderCheckHeader, applySim, backToReal, openPicker, DC };
  }

  // extension/src/phonesim.js
  var import_devices2 = __toESM(require_devices());
  var import_apk_label2 = __toESM(require_apk_label());

  // extension/src/drivers/web.js
  var ext2 = globalThis.browser || globalThis.chrome;
  var UA = {
    ios: (v = "18_1") => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${v.split("_")[0]}.${v.split("_")[1] || 0} Mobile/15E148 Safari/604.1`,
    ipad: () => "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    android: (model = "Pixel 9") => `Mozilla/5.0 (Linux; Android 15; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`,
    androidTablet: (model = "Pixel Tablet") => `Mozilla/5.0 (Linux; Android 15; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36`
  };
  var RULE_IDS = [9101, 9102];
  var ORIGINS = ["<all_urls>"];
  function uaFor(device) {
    if (!device) return UA.android();
    if (device.platform === "ios") return device.form === "tablet" ? UA.ipad() : UA.ios();
    const model = device.generic ? "Mobile" : device.name.replace(/^Galaxy /, "SM-").replace(/[()]/g, "");
    return device.form === "tablet" ? UA.androidTablet(model) : UA.android(model);
  }
  function requestWebAccess() {
    if (!ext2.permissions) return Promise.resolve(true);
    return ext2.permissions.request({ origins: ORIGINS }).catch(() => ext2.permissions.contains({ origins: ORIGINS }));
  }
  async function hasWebAccess() {
    return !ext2.permissions || ext2.permissions.contains({ origins: ORIGINS });
  }
  async function registerScripts() {
    if ((ext2.runtime.getManifest().content_scripts || []).some((c) => (c.js || []).includes("web/agent.js"))) return;
    const want = [
      { id: "mtr-emulate", js: ["web/emulate.js"], matches: ["<all_urls>"], allFrames: true, runAt: "document_start", world: "MAIN", persistAcrossSessions: true },
      { id: "mtr-agent", js: ["web/agent.js"], matches: ["<all_urls>"], allFrames: true, runAt: "document_start", persistAcrossSessions: true }
    ];
    const have = await ext2.scripting.getRegisteredContentScripts({ ids: want.map((w) => w.id) }).catch(() => []);
    const missing = want.filter((w) => !have.some((h) => h.id === w.id));
    if (missing.length) await ext2.scripting.registerContentScripts(missing);
  }
  async function setLauncher(on) {
    if (!ext2.scripting) return;
    await ext2.storage.local.set({ launcherOff: !on });
    if ((ext2.runtime.getManifest().content_scripts || []).some((c) => (c.js || []).includes("web/launcher.js"))) {
      if (on) {
        const tabs = await ext2.tabs.query({ url: ["http://*/*", "https://*/*"] }).catch(() => []);
        for (const t of tabs) ext2.scripting.executeScript({ target: { tabId: t.id }, files: ["web/launcher.js"] }).catch(() => {
        });
      }
      return;
    }
    const have = await ext2.scripting.getRegisteredContentScripts({ ids: ["mtr-launcher"] }).catch(() => []);
    if (on && !have.length && await hasWebAccess()) {
      await ext2.scripting.registerContentScripts([{ id: "mtr-launcher", js: ["web/launcher.js"], matches: ["<all_urls>"], excludeMatches: ["*://*/*.pdf"], allFrames: false, runAt: "document_idle", persistAcrossSessions: true }]).catch(() => {
      });
      const tabs = await ext2.tabs.query({ url: ["http://*/*", "https://*/*"] }).catch(() => []);
      for (const t of tabs) ext2.scripting.executeScript({ target: { tabId: t.id }, files: ["web/launcher.js"] }).catch(() => {
      });
    } else if (!on && have.length) await ext2.scripting.unregisterContentScripts({ ids: ["mtr-launcher"] }).catch(() => {
    });
  }
  async function setRules(tabId, ua, mobileHints) {
    const rules = [
      {
        id: RULE_IDS[0],
        priority: 1,
        action: { type: "modifyHeaders", requestHeaders: [
          { header: "user-agent", operation: "set", value: ua },
          { header: "sec-ch-ua-mobile", operation: "set", value: mobileHints.mobile ? "?1" : "?0" },
          { header: "sec-ch-ua-platform", operation: "set", value: mobileHints.platform }
        ] },
        condition: { tabIds: [tabId], resourceTypes: ["main_frame", "sub_frame", "xmlhttprequest", "script", "stylesheet", "image", "font", "media", "other", "ping", "websocket"] }
      },
      {
        id: RULE_IDS[1],
        priority: 1,
        action: { type: "modifyHeaders", responseHeaders: [
          { header: "x-frame-options", operation: "remove" },
          { header: "content-security-policy", operation: "remove" },
          { header: "cross-origin-opener-policy", operation: "remove" },
          { header: "cross-origin-embedder-policy", operation: "remove" }
        ] },
        condition: { tabIds: [tabId], resourceTypes: ["sub_frame"] }
      }
    ];
    await ext2.declarativeNetRequest.updateSessionRules({ removeRuleIds: RULE_IDS, addRules: rules });
  }
  async function clearRules() {
    try {
      await ext2.declarativeNetRequest.updateSessionRules({ removeRuleIds: RULE_IDS });
    } catch {
    }
  }
  var WebDriver = class _WebDriver extends XmlDriver {
    /** device: a phone from shared/devices.js; screen: screenOf(device, mode); url: the site. */
    constructor({ device, screen, url }) {
      super();
      this.kind = "web";
      this.platform = "android";
      this.web = true;
      this.device = device;
      this.screen = screen;
      this.startUrl = url;
      this.serial = `web:${device ? device.id : "custom"}`;
      this.name = `${device ? device.name : "Custom size"} \xB7 website`;
      this.app = { appPackage: url, appActivity: "" };
      this.token = Math.random().toString(36).slice(2) + Date.now().toString(36);
      this.pending = /* @__PURE__ */ new Map();
      this.seq = 0;
      this.ready = null;
      this.onMessage = (e) => this.message(e);
      window.addEventListener("message", this.onMessage);
    }
    static async open(opts) {
      if (!await (opts.access || requestWebAccess())) throw new Error("APP UI Recorder needs access to websites to show them in the phone. Click \u201COpen\u201D again and choose Allow.");
      const d = new _WebDriver(opts);
      d.tabId = (await ext2.tabs.getCurrent()).id;
      await registerScripts();
      const { launcherOff } = await ext2.storage.local.get("launcherOff");
      if (!launcherOff) await setLauncher(true);
      await d.applyNetwork();
      d.devSize = { width: d.vw, height: d.vh };
      d.lastSize = d.devSize;
      return d;
    }
    get vw() {
      return this.screen.dp[0];
    }
    get vh() {
      return this.screen.dp[1];
    }
    get ua() {
      return uaFor(this.device);
    }
    async applyNetwork() {
      const ios = this.device && this.device.platform === "ios";
      await setRules(this.tabId, this.ua, { mobile: !(this.device && this.device.form === "tablet"), platform: ios ? '"iOS"' : '"Android"' });
    }
    frameName() {
      const ios = this.device && this.device.platform === "ios";
      return "mtr:" + JSON.stringify({ token: this.token, ua: this.ua, ios, dpr: this.screen.dpr, model: this.device ? this.device.name : "" });
    }
    // ---------------------------------------------------------------- the phone frame (shown as the "live view")
    async startMirror() {
      const wrap = document.createElement("div");
      wrap.className = "web-screen";
      const f = document.createElement("iframe");
      f.name = this.frameName();
      f.setAttribute("allow", "clipboard-read; clipboard-write; fullscreen; geolocation; camera; microphone; focus-without-user-activation");
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      const cover = document.createElement("div");
      cover.className = "web-cover";
      cover.tabIndex = -1;
      this.cover = cover;
      wrap.append(f, cover);
      this.frame = f;
      this.wrap = wrap;
      this.layout();
      this.onResize = () => this.layout();
      window.addEventListener("resize", this.onResize);
      cover.addEventListener("wheel", (e) => {
        e.preventDefault();
        this.call("scroll", { delta: e.deltaY }).catch(() => {
        });
      }, { passive: false });
      this.mirror = { canvas: wrap, closed: false, decoder: { framesRendered: 0 }, close: () => {
        this.mirror.closed = true;
      } };
      this.live = true;
      this.loading = this.navigate(this.currentUrl || this.startUrl);
      this.loading.catch(() => {
      });
      return this.mirror;
    }
    /** Fit the phone-sized page into the panel (the page itself keeps the phone's size). */
    layout() {
      if (!this.wrap) return;
      const maxH = Math.max(260, window.innerHeight - 330), maxW = Math.max(240, ((document.querySelector(".phone-wrap") || {}).clientWidth || 420) - 24);
      const s = Math.min(1, maxH / this.vh, maxW / this.vw);
      Object.assign(this.wrap.style, { width: `${Math.round(this.vw * s)}px`, height: `${Math.round(this.vh * s)}px` });
      Object.assign(this.frame.style, { width: `${this.vw}px`, height: `${this.vh}px`, transform: `scale(${s})` });
    }
    message(e) {
      const m = e.data;
      if (!this.frame || e.source !== this.frame.contentWindow || !m || m.mtr !== this.token) return;
      if (m.ev === "ready") {
        this.currentUrl = m.url;
        this.title = m.title;
        if (this.readyWait) {
          this.readyWait();
          this.readyWait = null;
        }
        this.bump();
        return;
      }
      if (m.ev === "changed") {
        this.bump();
        return;
      }
      const p = this.pending.get(m.id);
      if (!p) return;
      this.pending.delete(m.id);
      if (m.ok) p.resolve(m.result);
      else p.reject(new Error(m.error));
    }
    bump() {
      if (this.mirror) this.mirror.decoder.framesRendered++;
    }
    /** Load a page and wait until the recorder's helper in it says hello. */
    async navigate(url, fresh = false) {
      if (!this.frame) return;
      const p = this._navigate(url, fresh);
      this.loading = p;
      p.catch(() => {
      });
      return p;
    }
    async _navigate(url, fresh) {
      const ready = new Promise((r) => {
        this.readyWait = r;
      });
      this.currentUrl = url;
      this.frame.src = url;
      const ok = await Promise.race([ready.then(() => true), sleep(25e3).then(() => false)]);
      if (!ok) throw new Error("The site didn\u2019t finish loading in the phone (or it blocks being shown inside another page). Try again, or check the address.");
      await sleep(300);
    }
    call(op, args, ms = 1e4) {
      if (!this.frame || !this.frame.contentWindow) return Promise.reject(new Error("The site isn\u2019t open."));
      const id = ++this.seq;
      return new Promise((resolve, reject) => {
        this.pending.set(id, { resolve, reject });
        this.frame.contentWindow.postMessage({ mtr: this.token, id, op, args }, "*");
        setTimeout(() => {
          if (this.pending.has(id)) {
            this.pending.delete(id);
            reject(new Error("The page didn\u2019t answer (it may still be loading)."));
          }
        }, ms);
      });
    }
    // ---------------------------------------------------------------- the driver interface the recorder uses
    async source() {
      if (this.loading) await this.loading;
      for (let i = 0; i < 3; i++) {
        try {
          return await this.call("dump", {});
        } catch (e) {
          if (i === 2) throw e;
          await sleep(500);
        }
      }
      return "";
    }
    async screenshot() {
      const r = this.wrap ? this.wrap.getBoundingClientRect() : null;
      if (!r || !r.width) throw new Error("The site isn\u2019t shown yet.");
      const url = await ext2.tabs.captureVisibleTab(void 0, { format: "png" });
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = img.naturalWidth / window.innerWidth;
      const c = document.createElement("canvas");
      c.width = this.vw * Math.min(2, this.screen.dpr);
      c.height = this.vh * Math.min(2, this.screen.dpr);
      c.getContext("2d").drawImage(img, r.left * k, r.top * k, r.width * k, r.height * k, 0, 0, c.width, c.height);
      return { url: c.toDataURL("image/png"), width: this.vw, height: this.vh };
    }
    /** The site may move the keyboard focus into itself; give it back to the recorder (typing goes through it). */
    refocus() {
      if (this.cover && document.activeElement === this.frame) this.cover.focus({ preventScroll: true });
    }
    async tap(x, y) {
      await this.call("tap", { x, y });
      this.refocus();
      await sleep(150);
    }
    async clickEl(loc, el) {
      const e = el && el.attrs ? el : await this.waitFor(loc);
      const css = e.attrs && e.attrs.css;
      const c = this.center(e.bounds);
      await this.call("tap", { css, x: c.x, y: c.y });
      this.refocus();
      await sleep(150);
    }
    async typeEl(loc, text, el) {
      await this.clickEl(loc, el);
      await this.call("clear", {});
      await this.call("type", { text });
    }
    async typeAt(x, y, text, currentLength = 0) {
      await this.tap(x, y);
      if (currentLength) await this.call("clear", {});
      await this.call("type", { text });
    }
    async inputText(t) {
      await this.call("type", { text: t });
    }
    async clearText(n) {
      await this.call("clear", { n });
    }
    async pressKey(key) {
      await this.call("press", { key });
    }
    async swipe(dir) {
      await this.call("scroll", { dir });
      await sleep(250);
    }
    async back() {
      await this.call("back", {}).catch(() => {
      });
      await sleep(600);
    }
    get liveTyping() {
      return true;
    }
    // "apps" are websites: the one under test is its address
    async listApps() {
      const u = this.startUrl;
      let label = u;
      try {
        label = new URL(u).host;
      } catch {
      }
      return [{ pkg: u, label, user: true }];
    }
    async isInstalled() {
      return true;
    }
    async foreground() {
      return { appPackage: this.app.appPackage, appActivity: "" };
    }
    async refreshCurrentApp() {
      return this.app;
    }
    /** Fresh start of a website: load its address again. */
    async launch(url) {
      const u = url && /^https?:/.test(url) ? url : this.startUrl;
      this.app = { appPackage: u, appActivity: "" };
      await this.navigate(u, true);
    }
    get launchWaits() {
      return true;
    }
    // ---------------------------------------------------------------- simulate another phone (the whole picker works here too)
    get canSimulate() {
      return true;
    }
    async display() {
      const cur = { width: this.screen.width, height: this.screen.height, density: this.screen.density };
      return { physical: cur, override: null, current: cur, sizeOverridden: false, densityOverridden: false, device: this.device, screen: this.screen };
    }
    async setDisplay(screen, device) {
      this.screen = screen;
      if (device) {
        this.device = device;
        this.name = `${device.name} \xB7 website`;
      }
      this.devSize = { width: this.vw, height: this.vh };
      this.lastSize = this.devSize;
      if (this.frame) this.frame.name = this.frameName();
      await this.applyNetwork();
      this.layout();
    }
    async restoreDisplay(prev) {
      if (prev && prev.screen) await this.setDisplay(prev.screen, prev.device);
    }
    /** Load the site fresh and report how long it took (navigation timing in the page). */
    async coldLaunch(url) {
      const t0 = performance.now();
      await this.launch(url);
      const t = await this.call("timing", {}).catch(() => ({}));
      return { ms: t.lcp || t.load || Math.round(performance.now() - t0), activity: "", timing: t };
    }
    caps() {
      const d = this.device;
      return { platformName: "web", "mtr:web": {
        url: this.startUrl,
        device: d ? d.name : "Custom",
        viewport: { width: this.vw, height: this.vh },
        deviceScaleFactor: this.screen.dpr,
        isMobile: !(d && d.form === "tablet"),
        hasTouch: true,
        userAgent: this.ua,
        ios: !!(d && d.platform === "ios")
      } };
    }
    async disconnect() {
      window.removeEventListener("message", this.onMessage);
      if (this.onResize) window.removeEventListener("resize", this.onResize);
      if (this.frame) this.frame.src = "about:blank";
      await clearRules();
    }
  };

  // extension/src/phonesim.js
  function initPhoneSim(ctx) {
    const { $: $2, S: S2, toast: toast2, guard: guard2, esc: esc3, store: store2, enterStudio: enterStudio2, connectUsb: connectUsb2, SIM: SIM2, HelperDriver: HelperDriver2, loadApps: loadApps2 } = ctx;
    const ext3 = globalThis.browser || globalThis.chrome;
    const PS = { id: "apple-iphone-16", mode: "main", recent: [], pendingInstall: null };
    store2.get("psPhone").then((v) => {
      if (v && (0, import_devices2.findDevice)(v.id)) Object.assign(PS, { id: v.id, mode: v.mode || "main" });
      renderPhone();
    });
    store2.get("psRecent").then((v) => {
      if (Array.isArray(v)) PS.recent = v;
      renderRecent();
    });
    const dev = () => (0, import_devices2.findDevice)(PS.id);
    const modeName = (d, m) => !m || m === "main" ? d.form === "dual" ? "One screen" : d.modes ? "Folded (cover screen)" : "Default screen" : (d.modes.find((x) => x.id === m) || {}).label || m;
    function renderPhone() {
      const d = dev();
      if (!d) return;
      $2("psPhoneName").textContent = d.brand === "Generic" ? d.name : `${d.brand} ${d.name}`;
      $2("psPhoneDesc").textContent = (0, import_devices2.describeScreen)(d, PS.mode);
      const s = (0, import_devices2.screenOf)(d, PS.mode), h = 80, w = Math.max(24, Math.min(120, Math.round(h * s.dp[0] / s.dp[1])));
      Object.assign($2("psPhonePic").style, { width: `${w}px`, height: `${h}px` });
      const box = $2("psModes");
      box.innerHTML = "";
      if (d.modes) {
        for (const m of ["main", ...d.modes.map((x) => x.id)]) {
          const l = document.createElement("label");
          l.className = "inline small-text";
          l.innerHTML = `<input type="radio" name="psMode" value="${m}" ${m === PS.mode ? "checked" : ""}/> ${esc3(modeName(d, m))}`;
          l.querySelector("input").onchange = () => {
            PS.mode = m;
            save();
            renderPhone();
          };
          box.appendChild(l);
        }
      }
      updateInstall();
    }
    const save = () => store2.set("psPhone", { id: PS.id, mode: PS.mode });
    function renderRecent() {
      const box = $2("psRecent");
      box.innerHTML = PS.recent.length ? '<span class="muted">Recent:</span>' : "";
      for (const u of PS.recent) {
        const b = document.createElement("button");
        b.className = "ghost small";
        let host = u;
        try {
          host = new URL(u).host;
        } catch {
        }
        b.textContent = host;
        b.title = u;
        b.onclick = () => {
          $2("psUrl").value = u;
          $2("psOpenSite").click();
        };
        box.appendChild(b);
      }
    }
    function show(site) {
      if (S2.rec === "recording") return toast2("Pause or stop recording first.", true);
      $2("connectView").classList.add("hidden");
      $2("studioView").classList.add("hidden");
      $2("phoneSimView").classList.remove("hidden");
      $2("psNav").classList.add("active");
      $2("homeBtn").classList.remove("hidden");
      $2("viewSwitch").classList.add("hidden");
      if (S2.driver) {
        $2("psResumeText").innerHTML = `Open now: <b>${esc3(S2.driver.name)}</b>.`;
        $2("psResume").classList.remove("hidden");
      } else $2("psResume").classList.add("hidden");
      if (site) {
        $2("psUrl").value = site;
        $2("psUrl").focus();
      }
      renderPhone();
    }
    function hide() {
      $2("phoneSimView").classList.add("hidden");
      $2("psNav").classList.remove("active");
    }
    function normalizeUrl(v) {
      v = v.trim();
      if (!v) throw new Error("Type the website address, e.g. www.example.com");
      if (!/^[a-z]+:\/\//i.test(v)) v = (/^(localhost|127\.|\d+\.\d+\.\d+\.\d+)(:|\/|$)/.test(v) ? "http://" : "https://") + v;
      const u = new URL(v);
      if (!/^https?:$/.test(u.protocol)) throw new Error("Only http and https websites can be opened.");
      return u.href;
    }
    async function openSite() {
      const url = normalizeUrl($2("psUrl").value);
      const access = requestWebAccess();
      const d = dev();
      $2("psSiteMsg").className = "msg";
      $2("psSiteMsg").textContent = `Opening ${url} as ${d.name}\u2026`;
      const driver = await WebDriver.open({ device: d, screen: (0, import_devices2.screenOf)(d, PS.mode), url, access });
      PS.recent = [url, ...PS.recent.filter((x) => x !== url)].slice(0, 5);
      store2.set("psRecent", PS.recent);
      renderRecent();
      $2("psOpenSite").textContent = "Open website";
      $2("psOpenSite").classList.remove("pulse");
      hide();
      await enterStudio2(driver);
      $2("psSiteMsg").textContent = "";
    }
    function updateInstall() {
      const f = $2("psFile").files[0], d = dev();
      $2("psInstall").disabled = !f;
      if (!f) return;
      const apk = /\.apk$/i.test(f.name);
      $2("psAppMsg").className = "msg";
      $2("psAppMsg").textContent = apk ? `Android app. It's installed on ${S2.driver && S2.driver.installApk && S2.driver.platform === "android" ? `the connected ${S2.driver.kind === "usb" ? "phone" : "device"} (${S2.driver.name})` : "your Android phone (you'll pick it after clicking Install)"} and shown as ${d.name}.` : d.platform !== "ios" || !d.sim ? "iPhone/iPad apps open in an iOS simulator \u2014 choose an iPhone or iPad above." : `iPhone/iPad app. It opens in the ${d.name} simulator on your Mac.`;
    }
    async function installAndOpen() {
      const file = $2("psFile").files[0];
      if (!file) throw new Error("Choose an app file first.");
      const d = dev();
      if (/\.apk$/i.test(file.name)) {
        const info = await (0, import_apk_label2.apkInfo)(async (off, len) => new Uint8Array(await file.slice(off, off + len).arrayBuffer()), file.size);
        if (!info.pkg) throw new Error("Could not read the app\u2019s package name from this APK.");
        const job = { file, info, id: d.id, mode: PS.mode };
        const drv2 = S2.driver;
        if (drv2 && drv2.installApk && drv2.platform === "android" && drv2.kind !== "web") return installOn(drv2, job);
        PS.pendingInstall = job;
        $2("psAppMsg").className = "msg";
        $2("psAppMsg").textContent = "Pick your Android phone in the browser\u2019s list (USB debugging on), then allow it on the phone.";
        await connectUsb2();
        return;
      }
      if (d.platform !== "ios" || !d.sim) throw new Error("Choose an iPhone or iPad above for an iOS app.");
      if (!S2.helper) throw new Error("iPhone apps open in an iOS simulator, which needs the desktop helper on a Mac with Xcode. Install the helper from Home.");
      const h = await S2.helper.api("GET", "/health").catch(() => ({}));
      if (h.platform !== "darwin") throw new Error("iPhone simulators need a Mac with Xcode. On Windows, Android apps (.apk) and websites work.");
      $2("psAppMsg").className = "msg";
      $2("psAppMsg").textContent = `Starting the ${d.name} simulator and installing the app\u2026 (the first start can take a minute or two)`;
      const r = await S2.helper.upload(`/ios/simulator/install?name=${encodeURIComponent(d.sim)}`, file);
      $2("psAppMsg").textContent = `Installed ${r.appName || r.bundleId}. Connecting\u2026`;
      const device = { platform: "ios", udid: r.udid, name: r.name, simulator: true, state: "booted" };
      const drv = await HelperDriver2.start(S2.helper, { platform: "ios", udid: r.udid, simulator: true, bundleId: r.bundleId }, device);
      drv.app = { ...drv.app || {}, appPackage: r.bundleId };
      hide();
      await enterStudio2(drv);
      await chooseApp(r.bundleId);
      $2("psAppMsg").textContent = "";
    }
    async function installOn(drv, job) {
      const say = (t) => {
        $2("psAppMsg").className = "msg";
        $2("psAppMsg").textContent = t;
        toast2(t);
      };
      say(`Installing ${job.info.label || job.info.pkg} on ${drv.name}\u2026`);
      await drv.installApk(job.file, say);
      hide();
      if (S2.driver !== drv) await enterStudio2(drv);
      else {
        $2("phoneSimView").classList.add("hidden");
        $2("studioView").classList.remove("hidden");
        $2("viewSwitch").classList.remove("hidden");
      }
      if (drv.canSimulate) await SIM2.applySim(job.id, job.mode).catch((e) => toast2(e.message, true));
      await drv.launch(job.info.pkg).catch(() => {
      });
      await chooseApp(job.info.pkg, job.info.label);
      say(`${job.info.label || job.info.pkg} is installed and open, shown as ${(0, import_devices2.findDevice)(job.id).name}. Press \u23FA Start to record.`);
    }
    async function chooseApp(pkg, label) {
      await loadApps2().catch(() => {
      });
      const sel = $2("appSelect");
      if (![...sel.options].some((o) => o.value === pkg)) sel.appendChild(new Option(label ? `${label} \u2014 ${pkg}` : pkg, pkg));
      sel.value = pkg;
      sel.dispatchEvent(new Event("change"));
    }
    async function afterConnect(drv) {
      const job = PS.pendingInstall;
      PS.pendingInstall = null;
      if (!job) return;
      if (!drv.installApk || drv.platform !== "android") return toast2("Connect an Android phone or emulator to install the APK.", true);
      await installOn(drv, job).catch((e) => toast2(e.message, true));
    }
    $2("psNav").onclick = () => show();
    $2("psResumeBtn").onclick = () => {
      hide();
      $2("studioView").classList.remove("hidden");
      $2("viewSwitch").classList.remove("hidden");
    };
    $2("psPick").onclick = () => SIM2.openPicker("pick", { scope: "all", onPick: (p) => {
      PS.id = p.id;
      PS.mode = p.mode;
      save();
      renderPhone();
    } });
    $2("psOpenSite").onclick = (e) => guard2(() => openSite().catch((err) => {
      $2("psSiteMsg").className = "msg err";
      $2("psSiteMsg").textContent = err.message;
    }), e.target);
    $2("psUrl").onkeydown = (e) => {
      if (e.key === "Enter") $2("psOpenSite").click();
    };
    $2("psFile").onchange = updateInstall;
    $2("psInstall").onclick = (e) => guard2(() => installAndOpen().catch((err) => {
      $2("psAppMsg").className = "msg err";
      $2("psAppMsg").textContent = err.message;
    }), e.target);
    async function pendingSite() {
      if (!ext3.storage || !ext3.storage.session) return;
      const { openSite: site, openDevice, openNow } = await ext3.storage.session.get(["openSite", "openDevice", "openNow"]);
      if (!site) return;
      await ext3.storage.session.remove(["openSite", "openDevice", "openNow"]);
      if (openDevice && (0, import_devices2.findDevice)(openDevice.id)) {
        PS.id = openDevice.id;
        PS.mode = openDevice.mode || "main";
        save();
      }
      if (openNow && S2.rec === "recording") {
        show(site);
        return toast2("Stop recording, then click Open website.", true);
      }
      show(site);
      if (!openNow) return;
      if (await hasWebAccess()) {
        $2("psOpenSite").click();
        return;
      }
      let host = site;
      try {
        host = new URL(site).host.replace(/^www\./, "");
      } catch {
      }
      $2("psOpenSite").textContent = `Allow & open ${host}`;
      $2("psOpenSite").classList.add("pulse");
      $2("psSiteMsg").className = "msg";
      $2("psSiteMsg").innerHTML = `<b>One-time step:</b> click <b>Allow &amp; open</b>, then <b>Allow</b> in Chrome's box. After this, \u201CRecord &amp; run tests\u201D opens pages here straight away.`;
      $2("psOpenSite").focus();
      toast2(`Click \u201CAllow & open ${host}\u201D to load the page for recording (only needed once).`);
    }
    async function renderLauncher() {
      const { launcherOff, launcherHidden } = await ext3.storage.local.get(["launcherOff", "launcherHidden"]);
      $2("psLauncher").checked = !launcherOff && await hasWebAccess();
      const hidden = launcherHidden || [], box = $2("psHidden");
      box.classList.toggle("hidden", !hidden.length);
      box.innerHTML = hidden.length ? "<span>Hidden on:</span>" : "";
      for (const h of hidden) {
        const c = document.createElement("span");
        c.className = "chip";
        c.innerHTML = `${esc3(h.replace(/^www\./, ""))} <button class="ghost small" title="Show it on this site again">Show</button>`;
        c.querySelector("button").onclick = async () => {
          const cur = (await ext3.storage.local.get("launcherHidden")).launcherHidden || [];
          await ext3.storage.local.set({ launcherHidden: cur.filter((x) => x !== h) });
          toast2(`The \u{1F4F1} View on phone button is back on ${h}.`);
        };
        box.appendChild(c);
      }
      if (hidden.length > 1) {
        const all = document.createElement("button");
        all.className = "ghost small";
        all.textContent = "Show on all";
        all.onclick = async () => {
          await ext3.storage.local.set({ launcherHidden: [] });
          toast2("The \u{1F4F1} View on phone button is back on every site.");
        };
        box.appendChild(all);
      }
    }
    ext3.storage.local.get("launcherOff").then(async ({ launcherOff }) => {
      if (!launcherOff && await hasWebAccess()) await setLauncher(true);
    });
    renderLauncher();
    ext3.storage.onChanged.addListener((ch, area2) => {
      if (area2 === "local" && (ch.launcherOff || ch.launcherHidden)) renderLauncher();
    });
    $2("psLauncher").onchange = async () => {
      const on = $2("psLauncher").checked;
      const access = on ? requestWebAccess() : null;
      if (on && !await access) {
        $2("psLauncher").checked = false;
        return;
      }
      await setLauncher(on);
      toast2(on ? "The \u{1F4F1} View on phone button now shows at the top of your websites." : "The \u{1F4F1} View on phone button is turned off.");
    };
    pendingSite();
    if (ext3.storage && ext3.storage.onChanged) ext3.storage.onChanged.addListener((ch, area2) => {
      if (area2 === "session" && ch.openSite && ch.openSite.newValue) pendingSite();
    });
    const q = new URLSearchParams(location.search).get("site");
    if (q) show(q);
    return { show, hide, afterConnect };
  }

  // extension/src/recorder.js
  var AI_FEATURES = true ? false : true;

  // ===== i18n (中文 / English) =====
  var I18N = {
    zh: {
      brandTitle: "移动测试录制器",
      brandSub: "Android & iOS · 作者 bigworldxld",
      homeBtn: "🏠 首页",
      homeTitle: "返回首页 — 重新选择设备或切换 Android/iOS",
      psNav: "📱 手机模拟器 — 录制与运行",
      viewRec: "⏺ 录制器",
      viewInsp: "🔍 检查器",
      viewTitle: "录制器：录制并运行测试 · 检查器：仅查找元素和定位器",
      disconnect: "断开连接",
      helperChecking: "助手：检查中…",
      settings: "⚙ 设置",
      // Connect view
      resumeBack: "回到设备 →",
      connectTitle: "连接设备以开始录制",
      connectDesc: "选择平台，连接手机、模拟器或仿真器，通过点击屏幕录制测试。",
      platAndroid: "🤖 Android",
      platIos: "📱 iOS",
      badgeNoInstall: "无需安装",
      usbTitle: "🤖 通过 USB 连接 Android 手机",
      usbStep1: "在手机上开启 开发者选项 → USB 调试。",
      usbStep2: "用 USB 线连接手机。",
      usbStep3: "点击连接，选择手机，然后在手机上点击允许。",
      usbConnect: "连接 Android 手机",
      badgeNoUsb: "无需 USB 线",
      wifiTitle: "📶 通过 Wi-Fi 连接 Android",
      wifiStep1: "在手机上开启 开发者选项 → 无线调试。",
      wifiStep2: "点击 使用配对码配对设备 — 记下 IP 地址、配对端口 和 6 位配对码。",
      wifiStep3: "填入下方并点击 配对。配对成功后，手机会显示一个 连接端口 — 用它来连接。",
      wifiHostPh: "手机 IP，例如 192.168.1.23",
      wifiPortPh: "连接端口",
      wifiConnect: "连接",
      wifiPairSummary: "配对新设备（仅首次）",
      wifiPairPortPh: "配对端口",
      wifiPairCodePh: "6 位配对码",
      wifiPair: "配对",
      wifiNote: "Android 10 及以下：先通过 USB 连接一次，运行 adb tcpip 5555，然后填入 IP 和端口 5555 并连接。无需配对。",
      platHarmony: "🟠 HarmonyOS",
      badgeHdc: "华为 hdc",
      hdcTitle: "🤖 通过 USB 或 Wi-Fi 连接 HarmonyOS / OpenHarmony",
      hdcStep1: "安装 DevEco Studio（自带 hdc），确保 hdc 在 PATH 中，或设置 HDC_PATH 环境变量。",
      hdcStep2: "用 USB 连接手机并开启 开发者模式（连续点击 版本号 7 次 → 开发者选项 → USB 调试）。",
      hdcStep3: "注册 hdc 桥（仅一次）：编辑 companion/hdc_bridge.json 填入你的扩展 ID，然后双击 register-hdc-bridge.reg。",
      hdcStep4: "点击 刷新设备，选择设备后点击 连接。",
      hdcNoDev: "— 无设备 —",
      hdcRefresh: "刷新",
      hdcConnect: "连接",
      hdcNote: "Wi-Fi：在终端运行一次 hdc tconn &lt;ip&gt;:5555，设备就会出现在列表中。hdc 同时支持 USB 和 TCP 目标。",
      badgeHelper: "桌面助手 · Windows & Mac",
      iosTitle: "📱 通过 USB 连接 iPhone",
      iosStep1: "插入 iPhone，解锁并点击 信任。",
      iosStep2: "点击 设置 iPhone 并用你的免费 Apple ID 登录一次 — 助手会为测试准备好 iPhone。无需 Xcode，无需付费账号。",
      iosStep3: "点击 连接。下次只需插入并连接。",
      iosSetup: "设置 iPhone",
      helperTitle: "📱 模拟器、更多手机与运行脚本",
      helperNote: "iOS 需要 安装有 Xcode 的 Mac。下方列出模拟器（▶ 点击启动）；真机 iPhone 需要插入并信任，且已开启 开发者模式。",
      helperPowered: "由 Appium MCP 驱动：内置 Android 和 iOS 驱动，自动设置 WebDriverAgent，同一会话对 Claude 开放。",
      helperChecking2: "正在检查助手…",
      helperApp: "应用",
      helperAppPh: "包名 / Bundle ID（可选）",
      helperAct: "Activity",
      helperActPh: "主 Activity（可选）",
      helperStart: "开始会话",
      helperHow: "如何安装助手",
      badgeNew: "新功能",
      simTitle: "📐 手机模拟器",
      simDesc: "选择任意手机 — iPhone、Pixel、Galaxy、折叠屏、Surface Duo 等 — 以其精确屏幕尺寸和密度查看你的应用。在其上录制测试，或运行 设备检查：启动时间、应用加载情况以及各手机上的布局问题。",
      simChoose: "选择手机",
      badgeTry: "试试看",
      demoTitle: "✨ 演示手机",
      demoDesc: "一个带有登录界面和列表的模拟应用。适合体验录制器、定位器和代码生成。",
      demoOpen: "打开演示手机",
      // Studio
      appUnderTest: "被测应用",
      restartApp: "↻ 重启应用",
      recIdle: "未录制 — 点击仅控制手机",
      modeSelect: "🔍 选择元素",
      modeSelectTitle: "点击元素查看其定位器 — 不操作手机",
      modeUse: "👆 使用手机",
      modeUseTitle: "点击会操作手机，可切换到其他屏幕（不录制任何内容）",
      modeInteract: "👆 交互",
      modeInteractTitle: "点击手机；点击文本框并用键盘输入 (1)",
      modeType: "⌨ 文本输入",
      modeTypeTitle: "点击元素，输入文本并发送到手机",
      textInputTargetLabel: "文本输入目标",
      textInputValueLabel: "要输入的文本",
      textInputValuePh: "支持数字、字母、中文和其他符号",
      textInputDone: "完成并发送",
      textInputCancel: "取消",
      modeAssertVis: "✔ 断言可见",
      modeAssertVisTitle: "添加检查：某元素可见 (2)",
      modeAssertText: "🔤 断言文本",
      modeAssertTextTitle: "添加检查：某元素的文本 (3)",
      modeInspect: "🔍 检查",
      modeInspectTitle: "查看元素定位器，不做任何操作 (4)",
      simBtn: "📐 模拟手机",
      simReset: "↩ 真实屏幕",
      screenLoading: "加载屏幕…",
      busy: "⏳ 正在操作手机…",
      elHover: "将鼠标悬停在屏幕上以查看每个元素及其定位器。",
      typeDone: "✓ 完成 (Enter)",
      typeCancel: "取消 (Esc)",
      tbBack: "◀ 返回",
      tbWait: "⏱ 等待",
      tbRefresh: "⟳",
      tbFollow: "跟随手机",
      tbFollowTitle: "当手机自行变化时（加载、动画、你在手机上的操作），保持屏幕和元素与手机同步",
      recStart: "⏺ 开始录制",
      recPause: "⏸ 暂停",
      recResume: "⏺ 继续",
      recStop: "⏹ 停止",
      recReady: "就绪",
      recFresh: "从全新应用启动开始",
      recFreshTitle: "添加第一步：重启应用，使测试始终从同一屏幕开始",
      unsaved: "你有未保存的操作。",
      recNew: "开始新录制",
      recAppend: "继续当前录制",
      cancel: "取消",
      // Tabs
      tabRecorder: "⏺ 录制器",
      tabLibrary: "📚 用例库",
      tabRun: "▶ 运行",
      tabExport: "> 导出",
      tabLocators: "🔍 定位器",
      tabDevcheck: "📐 设备检查",
      tabAI: "✨ AI",
      tabTestCase: "测试用例",
      // Device check
      dcDesc: "在下方每部手机上全新启动应用 — 本手机依次显示各手机的屏幕尺寸和密度 — 并报告首屏耗时、应用加载的胶片图以及布局问题。结束时恢复手机自身屏幕。",
      dcApp: "应用：",
      dcAppNote: "（左侧的被测应用）",
      dcAdd: "＋ 添加手机",
      dcQuick: "常用组合",
      dcClear: "清空",
      dcFilm: "胶片图",
      dcLayout: "布局检查",
      dcRun: "▶ 运行设备检查",
      dcStop: "⏹ 停止",
      dcReport: "⬇ 下载报告",
      // Recorder
      testNamePh: "测试名称，例如 使用有效用户登录",
      saveTest: "💾 保存到用例库",
      unsavedChanges: "未保存的更改",
      emptyBig: "⏺",
      empty1: "点击 开始录制，然后使用左侧的手机屏幕。每次点击、输入的文本、滑动和返回都会被记录为一个操作。",
      empty2: "未录制时你可以自由点击以到达测试应开始的屏幕 — 不会录制任何内容。",
      empty3: "使用 ✔ 断言可见 和 断言文本 添加检查。",
      runThis: "▶ 运行此测试",
      clear: "🗑 清空",
      createTc: "📝 创建测试用例",
      codePreview: "代码预览",
      // Library
      savedTests: "已保存测试",
      passed: "通过",
      failed: "失败",
      notRun: "未运行",
      searchPh: "搜索测试…",
      runAll: "▶ 全部运行",
      importLib: "⬆ 导入",
      // Run
      runOn: "运行于",
      addUsb: "+ 添加 USB 手机",
      addDemo: "+ 添加演示手机",
      runNothing: "无运行中任务。从录制器或用例库运行测试。",
      speedSlow: "慢",
      speedNormal: "正常",
      speedFast: "快",
      runFresh: "全新启动应用",
      runStop: "⏹ 停止",
      saveHealed: "↻ 保存修复后的定位器到测试",
      recentRuns: "最近运行",
      hTest: "测试",
      hResult: "结果",
      hSteps: "步骤",
      hTime: "耗时",
      hWhen: "时间",
      // Export
      exportDesc: "导出录制器中打开的测试。",
      genCode: "生成代码",
      codePh: "生成的代码显示在此处。可在运行前编辑。",
      copy: "复制",
      download: "下载",
      testJson: "⬇ 测试 JSON",
      runScript: "▶ 运行脚本",
      runCmdPh: "运行命令覆盖，例如 robot {file}",
      run: "运行",
      stop: "停止",
      // Inspector
      iSelect: "⬚ 选择元素",
      iUse: "👆 点击/滑动",
      selectedEl: "选中元素",
      selectHint: "在手机或源码中选择一个元素以开始。",
      appSource: "应用源码",
      filterPh: "按文本、id、描述或类名筛选…",
      searchEl: "搜索元素",
      locator: "定位器策略",
      selector: "选择器",
      search: "搜索",
      close: "关闭",
      // Settings
      settingsTitle: "设置",
      look: "外观",
      dark: "深色主题",
      aiBeta: "AI (beta)",
      aiShow: "显示 AI 功能（用 AI 创建测试、测试用例编写、优化代码）",
      provider: "供应商",
      model: "模型",
      modelPh: "留空 = 默认",
      baseUrl: "Base URL",
      baseUrlPh: "仅 OpenAI 兼容或 Ollama",
      apiKey: "API 密钥",
      apiKeyPh: "仅保存在此浏览器中",
      genCodeTitle: "生成的代码",
      appiumUrl: "脚本中使用的 Appium 服务器 URL",
      appiumUrlPh: "http://127.0.0.1:4723",
      liveSessions: "实时会话",
      remoteServer: "远程 Appium 服务器（可选）",
      remoteServerPh: "留空 = 内置 Appium MCP 驱动（推荐）",
      useClaude: "与 Claude 配合使用",
      claudeDesc: "当此标签页打开时，助手会共享其 Appium MCP 服务器，包括你的实时会话和已保存测试。在 Claude Code 中运行：",
      claudeDesc2: "然后可以这样提问，例如：“重放我的登录流程测试，修复损坏的定位器，并将其写成 pytest 测试”。",
      claudeDesc3: "Claude Desktop、Cursor 或 VS Code（无需浏览器）— 添加到 MCP 配置：",
      helperManual: "助手（手动连接）",
      helperManualDesc: "仅当你自己用 node companion/server.js 启动助手时才需要。",
      helperUrl: "助手 URL",
      helperUrlPh: "http://127.0.0.1:4799",
      pairCode: "配对码",
      save: "保存",
      tcHint: "先录制一个流程，再创建正式测试用例。",
      // helper dialog
      helperDlgTitle: "配置 Native Messaging 桥",
      helperDlgDesc: "Android / HarmonyOS 设备通过本机 adb / hdc 命令行工具与扩展通信。需要先注册 Native Messaging 桥，扩展才能调用这些工具。",
      helperStep1: "安装 Python 和 adb / hdc，确保命令已加入 PATH（或设置 ADB_PATH / HDC_PATH 环境变量）。",
      helperStep2a: "编辑桥配置文件",
      helperStep2b: "companion/adb_bridge.json 和 companion/hdc_bridge.json，将 allowed_origins 中的扩展 ID 替换为当前扩展 ID，path 改为本机脚本的绝对路径。",
      helperStep2Mac: "macOS / Linux：将 manifest 放入 ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/（或对应浏览器目录），确保 path 指向可执行的 Python 脚本。",
      helperStep2Win: "Windows：双击 companion/register-adb-bridge.reg 和 companion/register-hdc-bridge.reg 导入注册表。",
      helperStep3: "重新加载扩展并连接设备。Android 选择 Android USB，鸿蒙切换到 HarmonyOS 标签。",
      helperTrouble: "配置后仍无法连接？",
      helperTrouble1: "确认 Python 可执行：在 PowerShell / 终端运行 python --version。",
      helperTrouble2: "确认 adb / hdc 已加入 PATH，或设置 ADB_PATH / HDC_PATH 环境变量。",
      helperTrouble3: "检查 allowed_origins 是否包含当前扩展 ID，path 是否指向存在的脚本文件。",
      helperTrouble4: "仍然卡住？请参阅 <a href=\"https://blog.bigworldxld.dpdns.org/app_ui_recorder/\" target=\"_blank\" rel=\"noopener\">配置指南</a>。",
      helperNote2: "iPhone 需要桌面 helper（Appium MCP 引擎）；Android / HarmonyOS 只需配置 Native Messaging 桥即可使用录制、回放和终端功能。",
      helperDevSummary: "手动配置（不使用安装脚本）",
      helperDevDesc: "参考项目目录中的 README.md §2.2 完成手动配置。",
      helperRecheck: "重新检查",
      // language
      langLabel: "语言"
    },
    en: {
      brandTitle: "APP UI Recorder",
      brandSub: "for Android & iOS · by bigworldxld",
      homeBtn: "🏠 Home",
      homeTitle: "Home — pick another device or switch between Android and iOS",
      psNav: "📱 Phone Simulator — Record & Run",
      viewRec: "⏺ Recorder",
      viewInsp: "🔍 Inspector",
      viewTitle: "Recorder: record and run tests · Inspector: only find elements and locators",
      disconnect: "Disconnect",
      helperChecking: "Helper: checking…",
      settings: "⚙ Settings",
      resumeBack: "Back to the device →",
      connectTitle: "Connect a device to start recording",
      connectDesc: "Pick the platform, connect a phone, emulator or simulator, and record tests by clicking on its screen.",
      platAndroid: "🤖 Android",
      platIos: "📱 iOS",
      badgeNoInstall: "No install",
      usbTitle: "🤖 Android phone over USB",
      usbStep1: "Turn on <b>Developer options → USB debugging</b> on the phone.",
      usbStep2: "Plug it in with a USB cable.",
      usbStep3: "Click Connect, pick the phone, then tap <b>Allow</b> on the phone.",
      usbConnect: "Connect Android phone",
      badgeNoUsb: "No USB cable",
      wifiTitle: "📶 Android over Wi-Fi",
      wifiStep1: "On the phone: <b>Developer options → Wireless debugging</b> → turn on.",
      wifiStep2: "Tap <b>Pair device with pairing code</b> — note the <b>IP address, pairing port</b> and the <b>6-digit code</b>.",
      wifiStep3: "Fill them in below and click <b>Pair</b>. Once paired, the phone shows a <b>connect port</b> — use it to Connect.",
      wifiHostPh: "Phone IP, e.g. 192.168.1.23",
      wifiPortPh: "Connect port",
      wifiConnect: "Connect",
      wifiPairSummary: "Pair a new device (first time only)",
      wifiPairPortPh: "Pairing port",
      wifiPairCodePh: "6-digit pairing code",
      wifiPair: "Pair",
      wifiNote: "Android 10 and below: connect once over USB, run <code>adb tcpip 5555</code>, then fill IP and port 5555 above and Connect. No pairing needed.",
      platHarmony: "🟠 HarmonyOS",
      badgeHdc: "Huawei hdc",
      hdcTitle: "🤖 HarmonyOS / OpenHarmony over USB or Wi-Fi",
      hdcStep1: "Install <b>DevEco Studio</b> (ships <code>hdc</code>) and make sure <code>hdc</code> is on your PATH, or set the <code>HDC_PATH</code> environment variable.",
      hdcStep2: "Connect the phone by USB and turn on <b>Developer mode</b> (tap <b>Build number</b> 7 times → <b>Developer options</b> → <b>USB debugging</b>).",
      hdcStep3: "Register the hdc bridge (one time): edit <code>companion/hdc_bridge.json</code> with your extension ID, then double-click <code>register-hdc-bridge.reg</code>.",
      hdcStep4: "Click <b>Refresh devices</b>, pick your device and click <b>Connect</b>.",
      hdcNoDev: "— no device —",
      hdcRefresh: "Refresh",
      hdcConnect: "Connect",
      hdcNote: "Wi-Fi: run <code>hdc tconn &lt;ip&gt;:5555</code> once in a terminal, then the device appears in the list. hdc supports both USB and TCP targets.",
      badgeHelper: "Desktop helper · Windows & Mac",
      iosTitle: "📱 iPhone over USB",
      iosStep1: "Plug the iPhone in, unlock it and tap <b>Trust</b>.",
      iosStep2: "Click <b>Set up iPhone</b> and sign in once with your free Apple ID — the helper prepares the iPhone for testing. No Xcode, no paid account.",
      iosStep3: "Click <b>Connect</b>. Next time it's just plug in and connect.",
      iosSetup: "Set up iPhone",
      helperTitle: "📱 Emulators, more phones & running scripts",
      helperNote: "iOS needs a <b>Mac with Xcode</b>. Simulators are listed below (▶ click to start one); a real iPhone needs to be plugged in and trusted, with Developer Mode on.",
      helperPowered: "Powered by <b>Appium MCP</b>: built-in Android and iOS drivers, automatic WebDriverAgent setup, and the same session is open to Claude.",
      helperChecking2: "Checking for the helper…",
      helperApp: "App",
      helperAppPh: "Package / bundle id (optional)",
      helperAct: "Activity",
      helperActPh: "Main activity (optional)",
      helperStart: "Start session",
      helperHow: "How to install the helper",
      badgeNew: "New",
      simTitle: "📐 Phone simulator",
      simDesc: "Pick any phone — iPhone, Pixel, Galaxy, foldables, Surface Duo and more — and see your app at its exact screen size and density. Record tests on it, or run a <b>Device check</b>: launch time, how the app loads and layout problems on each phone.",
      simChoose: "Choose a phone",
      badgeTry: "Try it",
      demoTitle: "✨ Demo phone",
      demoDesc: "A simulated app with a login screen and a list. Good for trying the recorder, locators and code generation.",
      demoOpen: "Open demo phone",
      appUnderTest: "App under test",
      restartApp: "↻ Restart app",
      recIdle: "Not recording — clicks only control the phone",
      modeSelect: "🔍 Select element",
      modeSelectTitle: "Click an element to see its locators — the phone is not touched",
      modeUse: "👆 Use the phone",
      modeUseTitle: "Clicks tap the phone so you can move to another screen (nothing is recorded)",
      modeInteract: "👆 Interact",
      modeInteractTitle: "Tap the phone; click a text field and type on your keyboard (1)",
      modeType: "⌨ Text input",
      modeTypeTitle: "Click an element, enter text, and send it to the phone",
      textInputTargetLabel: "Text input target",
      textInputValueLabel: "Text to enter",
      textInputValuePh: "Numbers, letters, Chinese, and symbols are supported",
      textInputDone: "Done and send",
      textInputCancel: "Cancel",
      modeAssertVis: "✔ Assert visible",
      modeAssertVisTitle: "Add a check that an element is visible (2)",
      modeAssertText: "🔤 Assert text",
      modeAssertTextTitle: "Add a check on an element's text (3)",
      modeInspect: "🔍 Inspect",
      modeInspectTitle: "See an element's locators without doing anything (4)",
      simBtn: "📐 Simulate a phone",
      simReset: "↩ Real screen",
      screenLoading: "Loading screen…",
      busy: "⏳ Working on the phone…",
      elHover: "Hover over the screen to see each element and its locator.",
      typeDone: "✓ Done (Enter)",
      typeCancel: "Cancel (Esc)",
      tbBack: "◀ Back",
      tbWait: "⏱ Wait",
      tbRefresh: "⟳",
      tbFollow: "Follow phone",
      tbFollowTitle: "Keep the screen and its elements in step with the phone when it changes by itself (loading, animations, things you do on the phone)",
      recStart: "⏺ Start recording",
      recPause: "⏸ Pause",
      recResume: "⏺ Resume",
      recStop: "⏹ Stop",
      recReady: "Ready",
      recFresh: "Start from a fresh app launch",
      recFreshTitle: "Adds a first step that restarts the app, so the test always starts from the same screen",
      unsaved: "You have unsaved actions.",
      recNew: "Start a new recording",
      recAppend: "Continue this one",
      cancel: "Cancel",
      tabRecorder: "⏺ Recorder",
      tabLibrary: "📚 Library",
      tabRun: "▶ Run",
      tabExport: "&lt;/&gt; Export",
      tabLocators: "🔍 Locators",
      tabDevcheck: "📐 Device check",
      tabAI: "✨ AI",
      tabTestCase: "Test case",
      dcDesc: "Starts the app fresh on each phone below — this phone shows each one's screen size and density in turn — and reports how long the first screen takes, a filmstrip of the app loading, and layout problems. The phone's own screen is put back at the end.",
      dcApp: "App:",
      dcAppNote: "(the App under test, on the left)",
      dcAdd: "＋ Add phones",
      dcQuick: "Popular set",
      dcClear: "Clear",
      dcFilm: "Filmstrip",
      dcLayout: "Layout checks",
      dcRun: "▶ Run device check",
      dcStop: "⏹ Stop",
      dcReport: "⬇ Download report",
      testNamePh: "Test name, e.g. Login with valid user",
      saveTest: "💾 Save to Library",
      unsavedChanges: "Unsaved changes",
      emptyBig: "⏺",
      empty1: "Click <b>“Start recording”</b>, then use the phone screen on the left. Every tap, text you type, swipe and Back is recorded as an action.",
      empty2: "While not recording you can click around freely to reach the screen where your test should start — nothing is recorded.",
      empty3: "Add checks with <b>✔ Assert visible</b> and <b>🔤 Assert text</b>.",
      runThis: "▶ Run this test",
      clear: "🗑 Clear",
      createTc: "📝 Create test case",
      codePreview: "Code preview",
      savedTests: "Saved tests",
      passed: "Passed",
      failed: "Failed",
      notRun: "Not run",
      searchPh: "Search tests…",
      runAll: "▶ Run all",
      importLib: "⬆ Import",
      runOn: "Run on",
      addUsb: "+ Add USB phone",
      addDemo: "+ Add demo phone",
      runNothing: "Nothing running. Run a test from the Recorder or the Library.",
      speedSlow: "Slow",
      speedNormal: "Normal",
      speedFast: "Fast",
      runFresh: "Fresh app start",
      runStop: "⏹ Stop",
      saveHealed: "↻ Save healed locators to the test",
      recentRuns: "Recent runs",
      hTest: "Test",
      hResult: "Result",
      hSteps: "Steps",
      hTime: "Time",
      hWhen: "When",
      exportDesc: "Exports the test open in the Recorder.",
      genCode: "Generate code",
      codePh: "Generated code appears here. You can edit it before running.",
      copy: "Copy",
      download: "Download",
      testJson: "⬇ Test JSON",
      runScript: "▶ Run script",
      runCmdPh: "Run command override, e.g. robot {file}",
      run: "Run",
      stop: "Stop",
      iSelect: "⬚ Select Elements",
      iUse: "👆 Tap / Swipe",
      selectedEl: "Selected Element",
      selectHint: "Select an element on the phone or in the source to begin.",
      appSource: "App Source",
      filterPh: "Filter by text, id, description or class…",
      searchEl: "Search for element",
      locator: "Locator strategy",
      selector: "Selector",
      search: "Search",
      close: "Close",
      settingsTitle: "Settings",
      look: "Look",
      dark: "Dark theme",
      aiBeta: "AI (beta)",
      aiShow: "Show AI features (create tests with AI, test case writer, refine code)",
      provider: "Provider",
      model: "Model",
      modelPh: "Blank = default",
      baseUrl: "Base URL",
      baseUrlPh: "OpenAI-compatible or Ollama only",
      apiKey: "API key",
      apiKeyPh: "Stored in this browser only",
      genCodeTitle: "Generated code",
      appiumUrl: "Appium server URL used in scripts",
      appiumUrlPh: "http://127.0.0.1:4723",
      liveSessions: "Live sessions",
      remoteServer: "Remote Appium server (optional)",
      remoteServerPh: "Blank = built-in Appium MCP drivers (recommended)",
      useClaude: "Use with Claude",
      claudeDesc: "The helper shares its Appium MCP server, including your live session and saved tests, while this tab is open. In Claude Code run:",
      claudeDesc2: "Then ask, for example: “replay my Login flow test, fix any broken locators, and write it as a pytest test”.",
      claudeDesc3: "Claude Desktop, Cursor or VS Code (works without the browser) — add to the MCP config:",
      helperManual: "Helper (manual connection)",
      helperManualDesc: "Only needed if you start the helper yourself with <code>node companion/server.js</code>.",
      helperUrl: "Helper URL",
      helperUrlPh: "http://127.0.0.1:4799",
      pairCode: "Pairing code",
      save: "Save",
      tcHint: "Record a flow, then create a formal test case.",
      // helper dialog
      helperDlgTitle: "Configure Native Messaging bridge",
      helperDlgDesc: "Android / HarmonyOS devices communicate with the extension through the local adb / hdc command-line tools. You need to register the Native Messaging bridge first.",
      helperStep1: "Install Python and adb / hdc, make sure the commands are in PATH (or set ADB_PATH / HDC_PATH environment variables).",
      helperStep2a: "Edit the bridge config files",
      helperStep2b: "companion/adb_bridge.json and companion/hdc_bridge.json: replace the extension ID in allowed_origins with your extension ID, and set path to the absolute path of the script on this machine.",
      helperStep2Mac: "macOS / Linux: place the manifest in ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/ (or the corresponding browser directory), and make sure path points to an executable Python script.",
      helperStep2Win: "Windows: double-click companion/register-adb-bridge.reg and companion/register-hdc-bridge.reg to import the registry entries.",
      helperStep3: "Reload the extension and connect a device. Choose Android USB for Android, or switch to the HarmonyOS tab for Huawei devices.",
      helperTrouble: "Still cannot connect after configuration?",
      helperTrouble1: "Make sure Python works: run python --version in PowerShell / Terminal.",
      helperTrouble2: "Make sure adb / hdc is in PATH, or set the ADB_PATH / HDC_PATH environment variable.",
      helperTrouble3: "Check that allowed_origins contains your extension ID and that path points to an existing script file.",
      helperTrouble4: "Still stuck? See the <a href=\"https://blog.bigworldxld.dpdns.org/app_ui_recorder/\" target=\"_blank\" rel=\"noopener\">configuration guide</a>.",
      helperNote2: "iPhones need the desktop helper (Appium MCP engine); Android / HarmonyOS only need the Native Messaging bridge for recording, replay and terminal features.",
      helperDevSummary: "Manual configuration (without install scripts)",
      helperDevDesc: "See README.md §2.2 in the project folder for manual configuration steps.",
      helperRecheck: "Check again",
      langLabel: "Language"
    }
  };
  var LANG = (localStorage.getItem("mtr_lang") || "zh");
  function t(key, vars) {
    let s = (I18N[LANG] && I18N[LANG][key]) || (I18N.en[key]) || key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
    return s;
  }
  function setLang(lang) {
    LANG = I18N[lang] ? lang : "zh";
    localStorage.setItem("mtr_lang", LANG);
    document.documentElement.lang = LANG;
    applyI18n();
    const btn = $("langBtn");
    if (btn) btn.textContent = LANG === "zh" ? "🌐 中/EN" : "🌐 EN/中";
  }
  function applyI18n(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-i18n]").forEach((el) => {
      const text = t(el.getAttribute("data-i18n"));
      const firstElement = el.firstElementChild;
      if (!firstElement) {
        el.textContent = text;
        return;
      }
      const textNode = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
      if (textNode) textNode.nodeValue = text;
      else el.insertBefore(document.createTextNode(text + " "), firstElement);
    });
    scope.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.placeholder = t(el.getAttribute("data-i18n-ph"));
    });
    scope.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.title = t(el.getAttribute("data-i18n-title"));
    });
    scope.querySelectorAll("[data-i18n-value]").forEach((el) => {
      el.value = t(el.getAttribute("data-i18n-value"));
    });
  }
  // ===== end i18n =====

  var $ = (id) => document.getElementById(id);
  var RELEASES = "";
  var INSTALLERS = {
    "mac-arm64": { file: "MobileStudHelper-mac-arm64.pkg", label: "macOS \u2014 Apple Silicon (M1\u2013M4)" },
    "mac-x64": { file: "MobileStudHelper-mac-x64.pkg", label: "macOS \u2014 Intel" },
    "windows-x64": { file: "MobileStudHelper-windows-x64.exe", label: "Windows (64-bit)" }
  };
  async function detectInstaller() {
    const uad = navigator.userAgentData;
    let os = uad && uad.platform || navigator.platform || "";
    if (/mac/i.test(os)) {
      try {
        const { architecture } = await uad.getHighEntropyValues(["architecture"]);
        return architecture === "arm" ? "mac-arm64" : architecture === "x86" ? "mac-x64" : "mac";
      } catch {
        return "mac";
      }
    }
    if (/win/i.test(os)) return "windows-x64";
    return null;
  }
  async function renderDownloads(box = $("helperDownloads")) {
    if (box.id === "helperDownloads") {
      $("helperSteps").classList.remove("hidden");
      $("helperDev").open = false;
    }
    box.innerHTML = '<p class="muted">请参阅 <a href="https://blog.bigworldxld.dpdns.org/app_ui_recorder/" target="_blank" rel="noopener">配置指南</a> 完成 Native Messaging 桥配置。</p>';
  }
  var esc2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var S = {
    driver: null,
    helper: null,
    helperDevices: [],
    pickedHelperDevice: null,
    settings: { aiProvider: "anthropic", aiModel: "", aiBaseUrl: "", aiKey: "", appiumUrl: "http://127.0.0.1:4723", sessionServerUrl: "", helperUrl: "", helperToken: "" },
    healed: {},
    testCase: null,
    agent: null,
    mode: "interact",
    steps: [],
    nextId: 1,
    xml: null,
    shot: null,
    busy: false,
    pinned: null,
    pendingType: null,
    pendingTextInput: null,
    liveTimer: null,
    runId: null,
    savedCtx: null,
    recApp: null,
    screenPkg: null,
    reading: null,
    acting: false,
    xmlError: null,
    rec: "idle",
    recAccum: 0,
    recSince: 0,
    recTimer: null,
    dirty: false,
    currentTest: null,
    running: null,
    lastHealed: null
  };
  function toast(msg2, err = false) {
    const t = $("toast");
    t.textContent = msg2;
    t.className = "toast" + (err ? " err" : "");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.add("hidden"), err ? 7e3 : 2600);
  }
  async function guard(fn, btn) {
    if (btn) btn.disabled = true;
    try {
      return await fn();
    } catch (e) {
      console.error(e);
      toast(e.message, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  function msg(id, text, cls = "") {
    const el = $(id);
    el.textContent = text;
    el.className = "msg " + cls;
  }
  function download(name, text) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  async function initHelper(found) {
    S.helper = found || await HelperClient.launch();
    if (!S.helper && S.settings.helperUrl && S.settings.helperToken) {
      S.helper = await HelperClient.manual(S.settings.helperUrl, S.settings.helperToken).catch(() => null);
    }
    const chip = $("helperChip");
    if (S.helper) {
      const mcp = S.helper.engine === "appium-mcp";
      chip.textContent = "Helper: connected";
      chip.title = mcp ? `Devices run on Appium MCP. Claude can join at ${S.helper.mcpUrl || "(sharing off)"}` : S.helper.engineNote || "Using a separately installed Appium server";
      chip.className = mcp ? "chip ok" : "chip warn";
      await loadHelperDevices();
      renderLibrary();
    } else {
      chip.textContent = "Helper: not installed";
      chip.className = "chip muted";
      $("helperHow").textContent = "配置步骤与手动配置";
      $("helperHow").className = "ghost small";
      $("helperDevices").innerHTML = '<span class="muted">Native Messaging \u6865\u672a\u914d\u7f6e \u2014 Android / HarmonyOS \u9700\u8981\u914d\u7f6e\u6865\u624d\u80fd\u8fde\u63a5\u3002\u8bf7\u53c2\u9605 <a href="https://blog.bigworldxld.dpdns.org/app_ui_recorder/" target="_blank" rel="noopener">\u914d\u7f6e\u6307\u5357</a> \u5b8c\u6210\u8bbe\u7f6e\u3002</span><div id="helperCardDownloads" class="downloads"></div><button id="helperCardRecheck" class="small" style="width:auto">\u91cd\u65b0\u68c0\u67e5</button>';
      renderDownloads($("helperCardDownloads"));
      helperProblem();
      watchForHelper();
      $("helperCardRecheck").onclick = () => $("helperRecheck").click();
    }
  }
  function watchForHelper() {
    if (S.helperWatch) return;
    S.helperWatch = setInterval(async () => {
      if (S.helper) {
        clearInterval(S.helperWatch);
        S.helperWatch = null;
        return;
      }
      if (document.hidden || S.helperChecking) return;
      S.helperChecking = true;
      try {
        const c = await HelperClient.launch(8e3);
        if (c) {
          clearInterval(S.helperWatch);
          S.helperWatch = null;
          if ($("helperDlg").open) $("helperDlg").close();
          await initHelper(c);
          toast("Desktop helper connected \u2014 iPhones, emulators and script runs are ready.");
        }
      } finally {
        S.helperChecking = false;
      }
    }, 4e3);
  }
  function helperProblem() {
    const err = HelperClient.lastError || "";
    if (!err || /not found/i.test(err)) return;
    const id = typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id || "";
    let why = err;
    if (/forbidden/i.test(err)) why = `The helper is installed but doesn't allow this copy of the extension (ID <code>${esc2(id)}</code>). This happens when the extension was loaded from a different folder or installed from the Chrome Web Store. Fix: in Terminal run <code>sudo "/Library/Application Support/MobileStud/node/bin/node" "/Library/Application Support/MobileStud/app/companion/install.js" --bundled --system --extension-id ${esc2(id)}</code> (Mac installer) or <code>node companion/install.js --extension-id ${esc2(id)}</code> (project folder), then quit and reopen Chrome.`;
    else if (/exited|closed/i.test(err)) why = `The helper is installed but stopped while starting. Chrome says: \u201C${esc2(err)}\u201D.`;
    else why = esc2(err);
    $("helperDevices").insertAdjacentHTML("afterbegin", `<p class="msg err">\u26A0 ${why}</p>`);
    $("helperChip").title = err;
  }
  async function loadHelperDevices() {
    const box = $("helperDevices");
    try {
      const { devices, notes } = await S.helper.api("GET", "/devices");
      S.helperDevices = devices;
      box.innerHTML = devices.length ? "" : `<span class="muted">No devices found. ${esc2(notes.join(" "))} Boot a simulator/emulator or plug in a phone.</span>`;
      for (const d of devices) {
        const el = document.createElement("div");
        el.className = "item";
        el.dataset.plat = d.platform === "ios" ? "ios" : "android";
        if (el.dataset.plat !== S.homePlatform) el.classList.add("hidden");
        el.innerHTML = `<span>${d.platform === "ios" ? "\u{1F4F1} " : "\u{1F916} "}${esc2(d.name)}${d.emulator ? " (emulator)" : d.simulator ? " (simulator)" : ""}</span><small>${esc2(d.state === "off" ? "\u25B6 click to start" : d.state === "device" || d.state === "booted" ? d.platform : d.state)}</small>`;
        el.onclick = async () => {
          if (d.platform === "ios" && !d.simulator) return openIosSetup(d.udid);
          if (d.state === "off") {
            el.querySelector("small").textContent = "Starting\u2026 (up to a few minutes)";
            try {
              const r = await S.helper.api("POST", "/devices/start", { udid: d.udid });
              Object.assign(d, { udid: r.udid, state: d.platform === "ios" ? "booted" : "device" });
              el.querySelector("small").textContent = d.platform;
            } catch (e) {
              el.querySelector("small").textContent = "could not start";
              msg("helperMsg", e.message, "err");
              return;
            }
          }
          S.pickedHelperDevice = d;
          box.querySelectorAll(".item").forEach((i) => i.classList.toggle("sel", i === el));
          $("helperForm").classList.remove("hidden");
          document.querySelector(".hApk").classList.toggle("hidden", d.platform === "ios");
          $("hApp").placeholder = d.platform === "ios" ? "Bundle id, e.g. com.apple.Preferences (optional)" : "Package, e.g. com.example.app (optional)";
        };
        box.appendChild(el);
      }
      setHomePlatform(S.homePlatform);
    } catch (e) {
      box.innerHTML = `<span class="muted">${esc2(e.message)}</span>`;
    }
  }
  $("helperStart").onclick = (e) => guard(async () => {
    const d = S.pickedHelperDevice;
    if (!d) throw new Error("Pick a device first.");
    msg("helperMsg", d.platform === "ios" ? "Preparing WebDriverAgent and starting the session\u2026 the first time can take a few minutes." : "Starting the session\u2026 the first start can take a minute.");
    const app = $("hApp").value.trim();
    const opts = { platform: d.platform, udid: d.udid, simulator: !!d.simulator, remoteServerUrl: S.settings.sessionServerUrl || void 0 };
    if (d.platform === "ios") opts.bundleId = app;
    else {
      opts.appPackage = app;
      opts.appActivity = $("hActivity").value.trim();
    }
    try {
      const drv = await HelperDriver.start(S.helper, opts, d);
      msg("helperMsg", "");
      await enterStudio(drv);
    } catch (err) {
      msg("helperMsg", err.message, "err");
    }
  }, e.target);
  $("helperHow").onclick = () => {
    renderDownloads();
    $("helperDlg").showModal();
  };
  $("helperRecheck").onclick = (e) => guard(async () => {
    $("helperDlg").close();
    await initHelper();
    if (!S.helper) toast("Helper not found yet. If you just installed it, fully quit and reopen the browser.", true);
  }, e.target);
  var IOS = { timer: null, busy: false, last: null, udid: "" };
  async function openIosSetup(udid) {
    if (!S.helper) S.helper = await HelperClient.launch().catch(() => null);
    if (!S.helper) {
      $("iosCardMsg").innerHTML = "iPhones are connected through the free desktop helper. Install it first:";
      renderDownloads();
      $("helperDlg").showModal();
      return;
    }
    IOS.udid = udid || IOS.udid || "";
    $("iosMsg").textContent = "";
    $("iosSteps").innerHTML = '<li class="info"><span class="ic">\u23F3</span><span>Checking\u2026</span></li>';
    IOS.stepsHtml = "";
    if (!$("iosDlg").open) $("iosDlg").showModal();
    await iosCheck();
    clearInterval(IOS.timer);
    IOS.timer = setInterval(() => {
      if ($("iosDlg").open && !IOS.busy && document.visibilityState === "visible") iosCheck();
    }, 4e3);
  }
  $("iosSetup").onclick = () => openIosSetup();
  $("iosClose").onclick = () => $("iosDlg").close();
  $("iosDlg").addEventListener("close", () => clearInterval(IOS.timer));
  $("iosRecheck").onclick = () => iosCheck();
  $("iosPhone").onchange = () => {
    IOS.udid = $("iosPhone").value;
    iosCheck();
  };
  async function iosCheck() {
    if (IOS.busy) return;
    let r;
    try {
      r = await S.helper.api("GET", `/ios/check?udid=${encodeURIComponent(IOS.udid)}`);
    } catch (e) {
      $("iosMsg").textContent = e.message;
      $("iosMsg").className = "msg err";
      return;
    }
    IOS.last = r;
    const phones = r.phones || [];
    const sel = $("iosPhone");
    const want = r.phone && r.phone.udid || "";
    const sig = phones.map((p) => p.udid).join() + "|" + want;
    if (sel.dataset.sig !== sig) {
      sel.innerHTML = phones.length ? phones.map((p) => `<option value="${esc2(p.udid)}">${esc2(p.name)}${p.os ? ` \xB7 iOS ${esc2(p.os)}` : ""}</option>`).join("") : '<option value="">No iPhone plugged in</option>';
      sel.value = want;
      sel.dataset.sig = sig;
    }
    if (r.phone) IOS.udid = r.phone.udid;
    const stepsHtml = r.steps.map((st) => {
      const cls = st.ok === true ? "ok" : st.ok === false ? "bad" : "info";
      const ic = st.ok === true ? "\u2713" : st.ok === false ? "\u2717" : "\u2022";
      let act = st.action ? `<button class="small act ${["prepare", "createProfile", "installWda"].includes(st.action.id) ? "primary" : ""}" data-act="${esc2(st.action.id)}">${esc2(st.action.label)}</button>` : "";
      if (st.action && st.action.id === "installWda") act = appleIdForm(st.action);
      return `<li class="${cls}"><span class="ic">${ic}</span><span>${esc2(st.title)}</span>${st.fix ? `<span class="fix">${esc2(st.fix)}</span>` : ""}${act}</li>`;
    }).join("");
    const typing = document.activeElement && $("iosSteps").contains(document.activeElement) && document.activeElement.matches("input, select, textarea");
    if (stepsHtml === IOS.stepsHtml || typing) {
      iosAfterRender(r);
      return;
    }
    IOS.stepsHtml = stepsHtml;
    $("iosSteps").innerHTML = stepsHtml;
    const keepEmail = IOS.formEmail, keepPw = IOS.formPw, keepRem = IOS.formRemember;
    $("iosSteps").querySelectorAll("[data-act]").forEach((b) => {
      const st = r.steps.find((x) => x.action && x.action.id === b.dataset.act);
      b.onclick = () => iosAction(st.action, b);
    });
    if ($("iosEmail")) {
      if (keepEmail != null) $("iosEmail").value = keepEmail;
      if (keepPw) $("iosPw").value = keepPw;
      if (keepRem != null) $("iosRemember").checked = keepRem;
      $("iosEmail").oninput = () => {
        IOS.formEmail = $("iosEmail").value;
      };
      $("iosPw").oninput = () => {
        IOS.formPw = $("iosPw").value;
      };
      $("iosRemember").onchange = () => {
        IOS.formRemember = $("iosRemember").checked;
      };
      $("iosPw").onkeydown = (e) => {
        if (e.key === "Enter") $("iosSteps").querySelector('[data-act="installWda"]').click();
      };
    }
    iosAfterRender(r);
  }
  function iosAfterRender(r) {
    const usable = (r.profiles || []).filter((p) => p.usable);
    $("iosProfiles").classList.toggle("hidden", usable.length < 2);
    if (usable.length >= 2) {
      $("iosProfiles").innerHTML = `Sign WebDriverAgent with <select id="iosProfileSel">${usable.map((p) => `<option value="${esc2(p.uuid)}">${esc2(p.teamName || p.team)} \u2014 ${esc2(p.bundleId)}</option>`).join("")}</select>`;
      $("iosProfileSel").value = r.profile ? r.profile.uuid : usable[0].uuid;
      $("iosProfileSel").onchange = (e) => guard(async () => {
        await S.helper.api("POST", "/ios/profile", { udid: IOS.udid, profile: e.target.value });
        await iosCheck();
      });
    }
    if (r.ready && !IOS.busy && $("iosMsg").classList.contains("err")) $("iosMsg").textContent = "";
    if (r.expiresSoon && !IOS.busy && !$("iosMsg").textContent) {
      $("iosMsg").className = "msg";
      $("iosMsg").textContent = "WebDriverAgent's free signature runs out soon \u2014 renew it in the step above (or tick \u201CRemember\u201D so it renews by itself).";
    }
    $("iosConnect").disabled = !r.ready;
    $("iosConnect").textContent = r.ready && r.phone ? `Connect ${r.phone.name}` : "Connect";
  }
  function appleIdForm(a) {
    return `<div class="act ios-form">
    <div class="row gap wrap"><input id="iosEmail" type="email" autocomplete="username" placeholder="Apple ID (email)" value="${esc2(a.email || "")}" />
      <input id="iosPw" type="password" autocomplete="current-password" placeholder="${a.remembered ? "Password (remembered \u2014 leave empty)" : "Apple ID password"}" /></div>
    <label class="inline small-text"><input type="checkbox" id="iosRemember" checked /> Remember on this computer \u2014 the helper renews WebDriverAgent every week by itself</label>
    <button class="small primary" data-act="installWda">${esc2(a.label)}</button>
    <p class="muted small-text">Free Apple ID works. Your password goes only to Apple, from the helper on this computer \u2014 never to bigworldxld. \u201CRemember\u201D keeps it in this computer's password store (Keychain / Credential Manager).</p>
  </div>`;
  }
  async function followIosJob(id) {
    const say = (t, err) => {
      $("iosMsg").innerHTML = t;
      $("iosMsg").className = "msg" + (err ? " err" : "");
    };
    for (; ; ) {
      let j;
      try {
        j = await S.helper.api("GET", `/ios/free/job?id=${encodeURIComponent(id)}`);
      } catch (e) {
        say(esc2(e.message), true);
        return false;
      }
      if (j.state === "done") {
        say("\u2713 WebDriverAgent is installed. First time with this Apple ID? On the iPhone: Settings \u2192 General \u2192 VPN &amp; Device Management \u2192 your Apple ID \u2192 <b>Trust</b>.");
        return true;
      }
      if (j.state === "error") {
        say(esc2(j.error || "Signing failed."), true);
        return false;
      }
      if (j.state === "2fa") {
        if (!$("iosCode")) {
          const sms = j.twofa && j.twofa.numbers || [];
          say(`<div class="ios-2fa"><b>Two-factor code</b><span id="ios2faMsg">${esc2(j.message || "enter the 6-digit code Apple sent to your devices.")}</span>
          <div class="row gap wrap"><input id="iosCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" />
          <button class="small primary" id="iosCodeGo">Verify</button>
          ${sms.map((n) => `<button class="small ghost" data-sms="${esc2(n.id)}">Text me at ${esc2(n.number)}</button>`).join("")}
          <button class="small ghost" id="iosCodeCancel">Cancel</button></div></div>`);
          const send = (ans) => S.helper.api("POST", "/ios/free/answer", { job: id, answer: ans }).catch((e) => say(esc2(e.message), true));
          $("iosCode").focus();
          $("iosMsg").scrollIntoView({ block: "nearest" });
          $("iosCodeGo").onclick = () => {
            const c = $("iosCode").value.replace(/\D/g, "");
            if (c.length === 6) send({ code: c });
          };
          $("iosCode").onkeydown = (e) => {
            if (e.key === "Enter") $("iosCodeGo").click();
          };
          $("iosMsg").querySelectorAll("[data-sms]").forEach((b) => b.onclick = () => send({ sms: Number(b.dataset.sms) }));
          $("iosCodeCancel").onclick = () => send({ abort: true });
        } else if ($("ios2faMsg").textContent !== (j.message || "")) {
          $("ios2faMsg").textContent = j.message || "";
          if (j.twofa && j.twofa.lastError) {
            $("iosCode").value = "";
            $("iosCode").focus();
          }
        }
      } else {
        const pct = Math.round((j.p || 0) * 100);
        say(`<div class="ios-prog"><div style="width:${pct}%"></div></div><span class="small-text">${esc2(j.message || "Working\u2026")}</span>`);
      }
      await sleep(800);
    }
  }
  async function iosAction(a, btn) {
    const say = (t, err) => {
      $("iosMsg").textContent = t;
      $("iosMsg").className = "msg" + (err ? " err" : "");
    };
    IOS.busy = true;
    btn.disabled = true;
    try {
      if (a.id === "revealDevmode") {
        const r = await S.helper.api("POST", "/ios/devmode/reveal", { udid: IOS.udid });
        say(r.message, !r.ok);
      }
      if (a.id === "installWda") {
        const email = $("iosEmail").value.trim(), password = $("iosPw").value;
        if (!/.+@.+/.test(email)) {
          say("Enter your Apple ID (the email you sign in to Apple with).", true);
          return;
        }
        if (!password && !a.remembered) {
          say("Enter your Apple ID password.", true);
          return;
        }
        const phone = IOS.last && IOS.last.phone;
        const { job } = await S.helper.api("POST", "/ios/free/install", { udid: IOS.udid, name: phone && phone.name, email, password, remember: $("iosRemember").checked });
        IOS.formPw = "";
        $("iosPw").value = "";
        await followIosJob(job);
      }
      if (a.id === "pair") {
        say("Check the iPhone: unlock it and tap \u201CTrust\u201D\u2026");
        const r = await S.helper.api("POST", "/ios/pair", { udid: IOS.udid });
        say(r.ok ? "Trusted." : r.message, !r.ok);
      }
      if (a.id === "createProfile") {
        say("Creating a signing profile with your Apple ID \u2014 Xcode builds WebDriverAgent once (2\u20135 minutes). Keep the iPhone plugged in and unlocked\u2026");
        await S.helper.api("POST", "/ios/create-profile", { udid: IOS.udid, team: a.team });
        say("Signing profile created.");
      }
      if (a.id === "prepare") {
        say("Downloading WebDriverAgent, signing it and getting it ready for this iPhone (about a minute)\u2026");
        await S.helper.api("POST", "/ios/prepare", { udid: IOS.udid, profile: a.profile });
        say("Ready. With a free Apple ID, trust it once on the iPhone: Settings \u2192 General \u2192 VPN & Device Management \u2192 your Apple ID \u2192 Trust.");
      }
    } catch (e) {
      say(e.message, true);
    } finally {
      IOS.busy = false;
      btn.disabled = false;
      await iosCheck();
    }
  }
  $("iosConnect").onclick = (e) => guard(async () => {
    const r = IOS.last;
    if (!r || !r.ready || !r.phone) return;
    const p = r.phone;
    $("iosMsg").className = "msg";
    $("iosMsg").textContent = `Starting WebDriverAgent on ${p.name}\u2026 keep it unlocked (the first time can take a minute).`;
    IOS.busy = true;
    try {
      const device = { platform: "ios", udid: p.udid, name: `${p.name}${p.os ? ` (iOS ${p.os})` : ""}`, simulator: false, state: "device" };
      const drv = await HelperDriver.start(S.helper, { platform: "ios", udid: p.udid, simulator: false, free: r.mode === "free", provisioningProfileUuid: r.profile && r.profile.uuid }, device);
      $("iosDlg").close();
      await enterStudio(drv);
    } catch (err) {
      $("iosMsg").className = "msg err";
      $("iosMsg").textContent = err.message;
    } finally {
      IOS.busy = false;
    }
  }, e.target);
  async function connectUsb(device) {
    msg("usbMsg", "Connecting…");
    const native = await AdbClient.connect();
    if (native) {
      try {
        const devices = await native.call("list");
        const wanted = device && device.serial;
        const connected = devices.filter((item) => item.state === "device");
        const selected = connected.find((item) => item.serial === wanted) || (connected.length === 1 ? connected[0] : null);
        if (selected) {
          await enterStudio(await AdbNativeDriver.connect({ client: native, target: selected.serial }));
          msg("usbMsg", "");
          return;
        }
        native.close();
      } catch (e) {
        if (S.driver && S.driver.client === native) await closeDevice();
        else native.close();
      }
    }
    if (!UsbDriver.supported) {
      msg("usbMsg", "adb was not found or no Android device was detected. Install Android platform-tools, or use Chrome/Edge WebUSB.", "err");
      return;
    }
    const opts = { device, onAuthPrompt: () => msg("usbMsg", "📱 Check your phone and tap “Allow” on the USB debugging prompt.") };
    try {
      await enterStudio(await UsbDriver.connect(opts));
      msg("usbMsg", "");
    } catch (e) {
      if (e.busy && S.helper) {
        msg("usbMsg", "Releasing the phone from the adb server\u2026");
        await S.helper.api("POST", "/adb/release").catch(() => {
        });
        await sleep(800);
        try {
          await enterStudio(await UsbDriver.connect(opts));
          msg("usbMsg", "");
          return;
        } catch (e2) {
          e = e2;
        }
      }
      const extra = e.busy ? " Close Android Studio / Appium, or run \u201Cadb kill-server\u201D in a terminal, then click Connect again." : "";
      if (/No device selected|No phone selected/i.test(e.message) || e.name === "NotFoundError") msg("usbMsg", "No phone picked. If your phone is not in the list, check the cable and that USB debugging is on.", "err");
      else msg("usbMsg", e.message + extra, "err");
    }
  }
  async function connectWireless() {
    const host = $("wlHost").value.trim();
    const port = parseInt($("wlPort").value, 10);
    if (!host || !port) { msg("wlMsg", "Enter the phone IP and the connect port shown under Wireless debugging.", "err"); return; }
    msg("wlMsg", "Connecting over Wi-Fi with adb…");
    let client = null;
    try {
      client = await AdbClient.connect(5000);
      if (!client) throw new Error("adb Native Messaging bridge not found. Install adb and register companion/adb_bridge.json.");
      const result = await client.call("connect", { host, port });
      const devices = await client.call("list");
      const target = result.serial || `${host}:${port}`;
      if (!devices.some((device) => device.serial === target && device.state === "device")) throw new Error(`adb did not report ${target} as an authorized device.`);
      await enterStudio(await AdbNativeDriver.connect({ client, target }));
      msg("wlMsg", "");
    } catch (e) {
      if (client) client.close();
      msg("wlMsg", e.message + " Make sure the phone is on the same Wi-Fi, Wireless debugging is on, and the connect port is current.", "err");
    }
  }
  async function pairWireless() {
    const host = $("wlHost").value.trim();
    const pairPort = parseInt($("wlPairPort").value, 10);
    const code = $("wlPairCode").value.trim();
    if (!host || !pairPort || !/^\d{6}$/.test(code)) { msg("wlMsg", "Enter the IP, pairing port and 6-digit code from the phone.", "err"); return; }
    msg("wlMsg", "Pairing with adb…");
    let client = null;
    try {
      client = await AdbClient.connect(5000);
      if (!client) throw new Error("adb Native Messaging bridge not found. Install adb and register companion/adb_bridge.json.");
      await client.call("pair", { host, port: pairPort, code });
      msg("wlMsg", "Paired successfully. Now enter the current connect port and click Connect.", "ok");
    } catch (e) {
      msg("wlMsg", e.message + " Check the IP, pairing port and 6-digit code shown under Wireless debugging.", "err");
    } finally {
      if (client) client.close();
    }
  }
  $("usbConnect").onclick = () => connectUsb();
  $("wlConnect").onclick = () => connectWireless();
  $("wlPair").onclick = () => pairWireless();

  // ---- HarmonyOS / hdc ----
  var hdcClient = null;
  async function hdcEnsureClient() {
    if (hdcClient) return hdcClient;
    const c = await HdcClient.connect();
    if (!c) {
      msg("hdcMsg", "hdc bridge not found. Install DevEco Studio (or add hdc to PATH), edit companion/hdc_bridge.json with your extension ID, run register-hdc-bridge.reg, then reload the extension.", "err");
      return null;
    }
    hdcClient = c;
    return c;
  }
  async function hdcRefresh() {
    const sel = $("hdcDevice");
    sel.innerHTML = '<option value="" data-i18n="hdcNoDev">— no device —</option>';
    const client = await hdcEnsureClient();
    if (!client) return;
    try {
      const devices = await client.call("list");
      if (!devices.length) {
        msg("hdcMsg", "No hdc devices found. Connect a phone by USB (enable USB debugging) or run 'hdc tconn <ip>:5555' for Wi-Fi.", "warn");
        return;
      }
      devices.forEach((d) => {
        const o = document.createElement("option");
        o.value = d.serial;
        o.textContent = `${d.serial} (${d.state})`;
        sel.appendChild(o);
      });
      if (devices.length === 1) sel.value = devices[0].serial;
      msg("hdcMsg", `${devices.length} device(s) found.`, "ok");
      applyI18n(sel);
    } catch (e) {
      msg("hdcMsg", String(e && e.message || e), "err");
    }
  }
  async function connectHdc() {
    const target = $("hdcDevice").value;
    if (!target) {
      msg("hdcMsg", "Pick a device first.", "err");
      return;
    }
    const client = await hdcEnsureClient();
    if (!client) return;
    try {
      const driver = await HdcDriver.connect({ client, target });
      await driver.init();
      enterStudio(driver);
    } catch (e) {
      msg("hdcMsg", String(e && e.message || e), "err");
    }
  }
  $("hdcRefresh").onclick = () => hdcRefresh();
  $("hdcConnect").onclick = () => connectHdc();
  var scrcpyRunning = false;
  var webUsbClipboardStop = null;
  var webUsbClipboardBusy = false;
  async function writeComputerClipboard(text) {
    if (typeof text !== "string") return;
    await navigator.clipboard.writeText(text);
  }
  async function syncComputerClipboardToPhone(driver) {
    if (webUsbClipboardBusy || !driver?.mirror || driver.mirror.closed) return;
    webUsbClipboardBusy = true;
    try {
      const text = await navigator.clipboard.readText();
      await driver.mirror.setClipboard(text);
      msg("scrcpyMsg", "已把电脑剪贴板同步到手机。", "ok");
    } catch (e) {
      msg("scrcpyMsg", `读取电脑剪贴板失败：${String(e && e.message || e)}`, "err");
    } finally {
      webUsbClipboardBusy = false;
    }
  }
  function stopWebUsbClipboard() {
    if (webUsbClipboardStop) webUsbClipboardStop();
    webUsbClipboardStop = null;
    document.removeEventListener("copy", handleWebUsbCopy, true);
    document.removeEventListener("paste", handleWebUsbPaste, true);
    window.removeEventListener("focus", handleWebUsbFocus);
  }
  function handleWebUsbCopy() {
    const driver = S.driver;
    if (!scrcpyRunning || driver?.kind !== "usb") return;
    setTimeout(() => syncComputerClipboardToPhone(driver), 0);
  }
  function handleWebUsbPaste(event) {
    const driver = S.driver;
    if (!scrcpyRunning || driver?.kind !== "usb" || !driver.mirror) return;
    const text = event.clipboardData?.getData("text/plain");
    if (typeof text === "string") driver.mirror.setClipboard(text).catch((e) => msg("scrcpyMsg", String(e && e.message || e), "err"));
  }
  function handleWebUsbFocus() {
    const driver = S.driver;
    if (scrcpyRunning && driver?.kind === "usb") syncComputerClipboardToPhone(driver);
  }
  function startWebUsbClipboard(driver) {
    stopWebUsbClipboard();
    if (!driver.mirror || driver.mirror.closed) throw new Error("WebUSB 的 scrcpy 控制通道尚未启动，请刷新实时画面后重试。");
    webUsbClipboardStop = driver.mirror.onClipboard((text) => {
      writeComputerClipboard(text).then(() => msg("scrcpyMsg", "已把手机剪贴板同步到电脑。", "ok"), (e) => msg("scrcpyMsg", `写入电脑剪贴板失败：${String(e && e.message || e)}`, "err"));
    });
    document.addEventListener("copy", handleWebUsbCopy, true);
    document.addEventListener("paste", handleWebUsbPaste, true);
    window.addEventListener("focus", handleWebUsbFocus);
  }
  function updateClipboardUI() {
    const kind = S.driver && S.driver.kind;
    const android = kind === "adb" || kind === "usb";
    $("androidClipboard").classList.toggle("hidden", !android);
    $("harmonyClipboard").classList.toggle("hidden", kind !== "hdc");
    $("clipboardUnavailable").classList.toggle("hidden", android || kind === "hdc");
    if (kind === "usb") $("androidClipboardHint").textContent = "通过当前 WebUSB 连接中的 scrcpy server 同步剪贴板。开启后，手机复制会写入电脑；电脑在本页面复制、粘贴，或复制后切回本页面时，会同步到手机。";
    else if (kind === "adb") $("androidClipboardHint").textContent = "通过本机 scrcpy 同步剪贴板。会打开 scrcpy 窗口；在该窗口按 Ctrl+V 可将电脑剪贴板同步并粘贴到手机。（如果报错没有 scrcpy，请先安装：https://github.com/Genymobile/scrcpy）";
    if (!S.driver) $("clipboardHint").textContent = "请先连接支持 Android ADB 或华为 HDC 的手机。";
    else if (!android && kind !== "hdc") $("clipboardHint").textContent = "当前连接模式不支持双向复制。";
    $("scrcpyToggle").textContent = scrcpyRunning ? "关闭双向复制" : "开启双向复制";
    $("scrcpyToggle").setAttribute("aria-pressed", String(scrcpyRunning));
  }
  async function toggleScrcpy() {
    const driver = S.driver;
    if (!driver || !["adb", "usb"].includes(driver.kind)) return;
    const button = $("scrcpyToggle");
    button.disabled = true;
    msg("scrcpyMsg", scrcpyRunning ? "正在关闭…" : "正在开启…");
    try {
      if (driver.kind === "adb") {
        const result = await driver.client.call("scrcpy", { action: scrcpyRunning ? "stop" : "start", target: driver.serial });
        if (!result || result.running !== true) throw new Error("scrcpy 未确认启动，请检查 Terminal 中的 scrcpy 输出。");
        scrcpyRunning = true;
      } else if (scrcpyRunning) {
        stopWebUsbClipboard();
        scrcpyRunning = false;
      } else {
        startWebUsbClipboard(driver);
        scrcpyRunning = true;
        await syncComputerClipboardToPhone(driver);
      }
      msg("scrcpyMsg", scrcpyRunning ? "双向复制已开启。" : "双向复制已关闭。", "ok");
    } catch (e) {
      if (driver.kind === "usb") stopWebUsbClipboard();
      scrcpyRunning = false;
      msg("scrcpyMsg", String(e && e.message || e), "err");
    } finally {
      button.disabled = false;
      updateClipboardUI();
    }
  }
  async function getHarmonyClipboard() {
    const driver = S.driver;
    if (!driver || driver.kind !== "hdc") return;
    const button = $("harmonyClipboardGet");
    button.disabled = true;
    msg("harmonyClipboardMsg", "正在获取…");
    try {
      const result = await driver.client.call("clipboard_get", { target: driver.serial });
      $("harmonyClipboardText").value = result && result.text || "";
      msg("harmonyClipboardMsg", "已获取手机粘贴板。", "ok");
    } catch (e) {
      msg("harmonyClipboardMsg", String(e && e.message || e), "err");
    } finally {
      button.disabled = false;
    }
  }
  async function sendHarmonyClipboard() {
    const driver = S.driver;
    if (!driver || driver.kind !== "hdc") return;
    const button = $("harmonyClipboardSend");
    button.disabled = true;
    msg("harmonyClipboardMsg", "正在发送…");
    try {
      await driver.client.call("clipboard_set", { target: driver.serial, text: $("harmonyClipboardText").value });
      msg("harmonyClipboardMsg", "已发送到手机粘贴板。", "ok");
    } catch (e) {
      msg("harmonyClipboardMsg", String(e && e.message || e), "err");
    } finally {
      button.disabled = false;
    }
  }
  $("scrcpyToggle").onclick = () => toggleScrcpy();
  $("harmonyClipboardGet").onclick = () => getHarmonyClipboard();
  $("harmonyClipboardSend").onclick = () => sendHarmonyClipboard();
  updateClipboardUI();
  async function autoConnectUsb() {
    if (!UsbDriver.supported || S.driver) return;
    const known = await UsbDriver.knownDevices().catch(() => []);
    if (known.length === 1) connectUsb(known[0]);
  }
  if (navigator.usb) navigator.usb.addEventListener("connect", () => setTimeout(autoConnectUsb, 600));
  $("demoConnect").onclick = () => enterStudio(new DemoDriver());
  async function enterStudio(driver) {
    if (S.driver && S.driver !== driver) await closeDevice();
    S.driver = driver;
    $("resumeBar").classList.add("hidden");
    $("homeBtn").classList.remove("hidden");
    $("connectView").classList.add("hidden");
    $("phoneSimView").classList.add("hidden");
    $("psNav").classList.remove("active");
    $("studioView").classList.remove("hidden");
    $("deviceChip").textContent = `${driver.kind === "usb" ? "\u{1F50C} USB" : driver.kind === "wireless" ? "\u{1F4F6} Wi-Fi" : driver.kind === "hdc" ? "\u{1F7E0} HarmonyOS" : driver.kind === "demo" ? "\u2728 Demo" : driver.kind === "web" ? "\u{1F310}" : "\u{1F5A5} Helper"} \xB7 ${driver.name}`;
    $("deviceChip").classList.remove("hidden");
    $("disconnectBtn").classList.remove("hidden");
    $("viewSwitch").classList.remove("hidden");
    updateClipboardUI();
    updateRecUI();
    stopLiveUI();
    for (const id of ["framework", "previewFw"]) {
      const sel = $(id);
      if (driver.kind === "web") sel.value = "playwright";
      else if (driver.kind === "hdc") sel.value = "hdc_python";
      else if (sel.value === "playwright") sel.value = "wdio";
    }
    if ($("framework").onchange) frameworkUI();
    const apps = loadApps();
    if (driver.startMirror) {
      $("screenMsg").textContent = "Starting live view\u2026";
      await startLive(driver);
    }
    await apps;
    await refresh();
    await SIM.onConnect(driver).catch((e) => toast(e.message, true));
    await PSIM.afterConnect(driver).catch((e) => toast(e.message, true));
  }
  async function closeDevice() {
    if (S.rec !== "idle") stopRecording(true);
    if (S.running) S.running.stop = true;
    if (S.pendingType) cancelTyping();
    const d = S.driver;
    if (d && d.kind === "adb" && scrcpyRunning) {
      try {
        await d.client.call("scrcpy", { action: "stop", target: d.serial });
      } catch {
      }
    }
    stopWebUsbClipboard();
    scrcpyRunning = false;
    S.driver = null;
    updateClipboardUI();
    S.xml = null;
    await SIM.onDisconnect(d);
    stopLiveUI();
    if (d) {
      try {
        await d.disconnect();
      } catch {
      }
    }
  }
  function goHome() {
    if (S.rec === "recording") return toast("Pause or stop recording before going Home.", true);
    if (S.pendingType) finishTyping();
    $("studioView").classList.add("hidden");
    $("phoneSimView").classList.add("hidden");
    $("psNav").classList.remove("active");
    $("connectView").classList.remove("hidden");
    $("viewSwitch").classList.add("hidden");
    $("homeBtn").classList.add("hidden");
    if (S.driver) {
      $("resumeText").innerHTML = `Still connected: <b>${esc2(S.driver.name)}</b>. Pick another device below to switch.`;
      $("resumeBar").classList.remove("hidden");
    }
    if (S.helper) loadHelperDevices();
    updateTabIdentity();
  }
  $("homeBtn").onclick = () => goHome();
  $("resumeBtn").onclick = () => {
    $("connectView").classList.add("hidden");
    $("studioView").classList.remove("hidden");
    $("viewSwitch").classList.remove("hidden");
    $("homeBtn").classList.remove("hidden");
    $("resumeBar").classList.add("hidden");
    refresh();
  };
  $("disconnectBtn").onclick = () => guard(async () => {
    await closeDevice();
    $("studioView").classList.add("hidden");
    $("connectView").classList.remove("hidden");
    $("deviceChip").classList.add("hidden");
    $("disconnectBtn").classList.add("hidden");
    $("viewSwitch").classList.add("hidden");
    $("homeBtn").classList.add("hidden");
    $("resumeBar").classList.add("hidden");
    if (S.helper) loadHelperDevices();
    updateTabIdentity();
  });
  S.homePlatform = "android";
  function setHomePlatform(p) {
    S.homePlatform = p;
    document.querySelectorAll("#platformSwitch button").forEach((b) => b.classList.toggle("active", b.dataset.plat === p));
    document.querySelectorAll(".card[data-for]").forEach((c) => c.classList.toggle("hidden", c.dataset.for !== p));
    $("iosNote").classList.toggle("hidden", p !== "ios");
    $("helperTitle").textContent = p === "ios" ? "\u{1F5A5} iOS simulators (and running scripts)" : "\u{1F4F1} Emulators, more phones & running scripts";
    document.querySelectorAll("#helperDevices .item[data-plat]").forEach((i) => i.classList.toggle("hidden", i.dataset.plat !== p));
    const shown = document.querySelectorAll("#helperDevices .item[data-plat]:not(.hidden)").length;
    const none = $("helperDevices").querySelector(".none-plat");
    if (none) none.remove();
    if (S.helperDevices && S.helperDevices.length && !shown) {
      const n = document.createElement("span");
      n.className = "muted none-plat";
      n.textContent = p === "ios" ? "No iOS simulators or iPhones found. iOS needs a Mac with Xcode." : "No Android emulators or phones found by the helper.";
      $("helperDevices").appendChild(n);
    }
    store.set("homePlatform", p);
  }
  document.querySelectorAll("#platformSwitch button").forEach((b) => b.onclick = () => setHomePlatform(b.dataset.plat));
  var appText = (a) => `${a.label}  \u2014  ${a.pkg}`;
  async function loadApps() {
    const sel = $("appSelect");
    const driver = S.driver;
    sel.innerHTML = '<option value="">Loading apps\u2026</option>';
    const apps = await driver.listApps().catch(() => []);
    const cache = await store.get("appLabels") || {};
    for (const a of apps) if (cache[a.pkg] && cache[a.pkg].label) {
      a.label = cache[a.pkg].label;
      a.guessed = false;
    }
    const remembered = (await store.get("appByDevice") || {})[driver.serial];
    const cur = driver.app.appPackage;
    for (const p of [remembered, cur]) if (p && p !== "*" && !apps.some((a) => a.pkg === p)) apps.push({ pkg: p, label: cache[p] && cache[p].label || p, user: true });
    const byName = (a, b) => a.label.localeCompare(b.label);
    sel.innerHTML = "";
    sel.appendChild(new Option("\u2014 Choose the app you are testing \u2014", ""));
    const group = (label, list) => {
      if (!list.length) return;
      const g = document.createElement("optgroup");
      g.label = label;
      list.sort(byName).forEach((a) => {
        const o = new Option(appText(a), a.pkg);
        g.appendChild(o);
      });
      sel.appendChild(g);
    };
    group("Your apps", apps.filter((a) => a.user));
    group("Preinstalled apps", apps.filter((a) => !a.user));
    sel.appendChild(new Option("(No specific app \u2014 record everything)", "*"));
    sel.value = remembered && [...sel.options].some((o) => o.value === remembered) ? remembered : cur || "";
    onAppChosen();
    if (driver.labelOf) {
      (async () => {
        for (const a of [...apps.filter((x) => x.user), ...apps.filter((x) => !x.user)]) {
          if (S.driver !== driver) return;
          if (!a.guessed) continue;
          try {
            const r = await driver.labelOf(a.pkg);
            if (!r || !r.label) continue;
            a.label = r.label;
            a.guessed = false;
            cache[a.pkg] = r;
            const o = [...sel.options].find((x) => x.value === a.pkg);
            if (o) o.textContent = appText(a);
            await store.set("appLabels", cache);
          } catch {
          }
        }
      })();
    }
  }
  async function onAppChosen() {
    const v = $("appSelect").value;
    $("appSelect").classList.remove("need");
    if (S.driver && v && v !== "*") S.driver.app = { appPackage: v, appActivity: "" };
    $("launchApp").disabled = !v || v === "*";
    if (S.driver && v) {
      const m = await store.get("appByDevice") || {};
      m[S.driver.serial] = v;
      await store.set("appByDevice", m);
    }
  }
  $("appSelect").onchange = () => onAppChosen();
  $("launchApp").onclick = (e) => guard(async () => {
    const p = $("appSelect").value;
    if (!p || p === "*") throw new Error("Choose the app you are testing first.");
    await recordAndDo("launch", null, null, { appId: p });
  }, e.target);
  function setBusy(v) {
    S.busy = v;
    $("phone").classList.toggle("busy", v);
  }
  function screenEl() {
    return S.live ? $("liveWrap").firstElementChild || $("screen") : $("screen");
  }
  async function startLive(driver) {
    if (!driver.startMirror) return false;
    try {
      const m = await driver.startMirror();
      if (!m || S.driver !== driver) return false;
      $("liveWrap").innerHTML = "";
      $("liveWrap").appendChild(m.canvas);
      $("liveWrap").classList.remove("hidden");
      $("screen").classList.add("hidden");
      $("liveBadge").classList.remove("hidden");
      $("live").closest("label").classList.add("hidden");
      S.live = true;
      if (S.sync) {
        S.sync.frames = -1;
        S.sync.readFrames = -2;
        S.sync.sig = null;
        S.sync.prevSig = null;
      }
      return true;
    } catch (e) {
      console.warn("live view unavailable", e);
      toast(`Live view isn't available on this phone (${e.message}). Using screenshots instead.`, true);
      return false;
    }
  }
  function stopLiveUI() {
    S.live = false;
    $("liveWrap").innerHTML = "";
    $("liveWrap").classList.add("hidden");
    $("screen").classList.remove("hidden");
    $("liveBadge").classList.add("hidden");
  }
  async function restartLive(quiet) {
    const d = S.driver;
    if (!d || !d.startMirror || !d.devSize) return false;
    if (d.mirror) {
      try {
        await d.mirror.close();
      } catch {
      }
      d.mirror = null;
    }
    stopLiveUI();
    const ok = await startLive(d);
    if (!ok && !quiet) toast("Live view could not restart \u2014 showing screenshots that refresh by themselves.", true);
    return ok;
  }
  var withTimeout = (p, ms, msg2) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg2)), ms))]);
  async function refresh() {
    if (!S.driver) return;
    setBusy(true);
    try {
      if (S.live) {
        S.shot = { url: null, ...S.driver.devSize };
      } else {
        const shot = await S.driver.screenshot();
        S.shot = shot;
        $("screen").src = shot.url;
      }
      $("screenMsg").classList.add("hidden");
    } catch (e) {
      $("screenMsg").textContent = e.message;
      $("screenMsg").classList.remove("hidden");
      setBusy(false);
      return;
    }
    setBusy(false);
    S.xml = null;
    S.xmlError = null;
    if (S.pinned) {
      S.pinned = null;
      hideBox("sel");
    }
    if (!S.pendingType) $("elInfo").innerHTML = '<span class="muted">\u23F3 Reading the screen\u2026</span>';
    const job = (async () => {
      try {
        S.xml = await withTimeout(S.driver.source(), 25e3, "Reading the screen took too long (the app may be animating).");
        S.screenPkg = screenPackage(S.xml);
      } catch (e) {
        S.xmlError = e.message;
        S.screenPkg = S.driver.foreground ? await S.driver.foreground().then((f) => f && f.appPackage).catch(() => null) : null;
      }
    })();
    S.reading = job;
    await job;
    if (S.reading === job) S.reading = null;
    S.sync.lastXml = Date.now();
    if (S.driver && S.driver.mirror && S.driver.mirror.decoder) {
      S.sync.readFrames = S.sync.frames = S.driver.mirror.decoder.framesRendered;
      screenSig().then((g) => {
        if (g) S.sync.sig = g;
      });
    }
    if (S.view === "inspector") {
      renderTree();
      if ($("xmlSource") && !$("xmlSource").classList.contains("hidden")) renderXmlTree();
    }
    SIM.placeFrame();
    if (!S.pendingType) $("elInfo").innerHTML = S.xmlError ? `<span class="warn">\u26A0 Couldn't read this screen's elements \u2014 ${esc2(S.xmlError)} Taps here are recorded by position. \u27F3 to try again.</span>` : EL_PLACEHOLDER;
    updateRecUI();
  }
  function screenPackage(xml) {
    const m = xml && xml.match(/\spackage="([^"]+)"/);
    return m ? m[1] : null;
  }
  var IN_FLOW = /permissioncontroller|packageinstaller|^android$/;
  function outsideApp(pkg = S.screenPkg) {
    return !!(S.recApp && S.recApp !== "*" && pkg && pkg !== S.recApp && !IN_FLOW.test(pkg));
  }
  $("refreshBtn").onclick = () => guard(async () => {
    if (S.live && S.driver && S.driver.mirror) await restartLive();
    await refresh();
  });
  async function showShot() {
    if (S.live) return;
    const shot = await S.driver.screenshot();
    S.shot = shot;
    $("screen").src = shot.url;
  }
  S.follow = true;
  S.sync = { frames: -1, framesAt: 0, readFrames: -1, shotSize: 0, busy: false, lastShot: 0, lastXml: 0, liveRetry: 0, sig: null, prevSig: null, checkedAt: 0 };
  function setLive(on) {
    S.follow = on;
    $("live").checked = on;
    store.set("follow", on);
  }
  $("live").onchange = (e) => setLive(e.target.checked);
  setInterval(() => {
    followTick().catch(() => {
    });
  }, 400);
  var idleForSync = () => S.driver && !S.busy && !S.acting && !S.reading && !S.running && !S.checking && !S.pendingType && !S.sync.busy && document.visibilityState === "visible";
  async function followTick() {
    if (!idleForSync()) return;
    const d = S.driver, now = Date.now(), m = d.mirror;
    if (S.live && m && m.closed) {
      S.sync.busy = true;
      try {
        if (now - S.sync.liveRetry > 15e3) {
          S.sync.liveRetry = now;
          toast("Live view dropped \u2014 reconnecting\u2026");
          if (await restartLive(true)) return;
        }
        stopLiveUI();
        d.mirror = null;
        toast("Live view stopped \u2014 showing screenshots that refresh by themselves. Use \u27F3 to try live again.", true);
        await refresh();
      } finally {
        S.sync.busy = false;
      }
      return;
    }
    if (!S.follow) return;
    if (S.live && m && m.decoder) {
      const f = m.decoder.framesRendered;
      if (f === S.sync.readFrames || now - S.sync.checkedAt < 500) return;
      S.sync.checkedAt = now;
      S.sync.busy = true;
      let sig;
      try {
        sig = await screenSig();
      } finally {
        S.sync.busy = false;
      }
      if (!sig) {
        if (f !== S.sync.frames) {
          S.sync.frames = f;
          S.sync.framesAt = now;
          return;
        }
        if (now - S.sync.framesAt > 700) {
          S.sync.readFrames = f;
          await quietSync(false);
        }
        return;
      }
      if (!sigChanged(sig, S.sync.sig)) {
        S.sync.readFrames = f;
        S.sync.prevSig = null;
        return;
      }
      if (S.sync.prevSig && !sigChanged(sig, S.sync.prevSig)) {
        S.sync.readFrames = f;
        S.sync.prevSig = null;
        await quietSync(false, sig);
      } else S.sync.prevSig = sig;
      return;
    }
    if (!S.live && now - S.sync.lastShot > 1500) await quietSync(true);
  }
  function repinAfterChange() {
    const old = S.pinned;
    let idx = [];
    try {
      idx = locateIndexes(S.xml, old.locator, S.driver ? S.driver.platform : "android");
    } catch {
    }
    if (idx.length === 1) {
      const info = (0, import_source2.nodeInfo)(S.xml, idx[0]);
      if (S.pickLocFor === old) S.pickLocFor = info;
      S.pinned = info;
      if (S.view === "inspector") pinInspector(info);
      else placeBox("sel", info.element.bounds, "sel");
    } else {
      S.pinned = null;
      hideBox("sel");
      if (S.view === "inspector") $("inspDetails").innerHTML = '<p class="muted empty">The screen changed \u2014 select an element again.</p>';
    }
  }
  async function quietSync(withShot, sig) {
    const d = S.driver;
    S.sync.busy = true;
    try {
      let changed = !withShot;
      if (withShot) {
        S.sync.lastShot = Date.now();
        const shot = await withTimeout(d.screenshot(), 8e3, "screenshot timeout");
        if (S.driver !== d || !idleForSyncExceptBusy()) return;
        const size = await fetch(shot.url).then((r) => r.blob()).then((b) => b.size).catch(() => 0);
        changed = !size || size !== S.sync.shotSize || Date.now() - S.sync.lastXml > 1e4;
        S.sync.shotSize = size;
        S.shot = shot;
        $("screen").src = shot.url;
      }
      if (!changed) return;
      if (S.live && !sig) sig = await screenSig();
      const xml = await withTimeout(d.source(), 2e4, "layout timeout");
      if (S.driver !== d || !idleForSyncExceptBusy()) return;
      S.sync.lastXml = Date.now();
      if (sig) S.sync.sig = sig;
      if (xml === S.xml) return;
      S.xml = xml;
      S.xmlError = null;
      S.screenPkg = screenPackage(xml);
      if (S.pinned && S.pinned.element) repinAfterChange();
      if (S.view === "inspector") renderTree();
      updateRecUI();
    } catch {
    } finally {
      S.sync.busy = false;
    }
  }
  async function ensureFreshLayout() {
    for (let i = 0; i < 150 && S.sync.busy; i++) await sleep(50);
    const m = S.driver && S.driver.mirror;
    if (!S.live || !m || !m.decoder || m.closed) return;
    const f = m.decoder.framesRendered;
    if (f === S.sync.readFrames) return;
    const sig = await screenSig();
    S.sync.readFrames = f;
    if (sig && S.sync.sig && !sigChanged(sig, S.sync.sig)) return;
    if (!S.pendingType) $("elInfo").innerHTML = '<span class="muted">\u23F3 The screen changed \u2014 reading it\u2026</span>';
    S.sync.frames = f;
    await quietSync(false, sig);
  }
  async function screenSig() {
    const m = S.driver && S.driver.mirror;
    if (!m || m.closed) return null;
    try {
      let src = null, bmp = null;
      if (m.decoder && typeof m.decoder.snapshot === "function") {
        const blob = await m.decoder.snapshot();
        if (!blob) return null;
        src = bmp = await createImageBitmap(blob, { resizeWidth: 36, resizeHeight: 64, resizeQuality: "low" });
      } else if (m.canvas) src = m.canvas;
      if (!src) return null;
      const c = new OffscreenCanvas(36, 64), g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(src, 0, 0, 36, 64);
      if (bmp) bmp.close();
      const d = g.getImageData(0, 0, 36, 64).data, out = new Uint8Array(36 * 64);
      for (let i = 0; i < out.length; i++) out[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
      return out;
    } catch {
      return null;
    }
  }
  function sigChanged(a, b) {
    if (!a || !b || a.length !== b.length) return true;
    let n = 0;
    for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14 && ++n > 3) return true;
    return false;
  }
  var idleForSyncExceptBusy = () => S.driver && !S.busy && !S.acting && !S.running && !S.pendingType;
  function coordSpace() {
    if (S.xml && S.xmlSpace && S.xmlSpace.xml === S.xml) return S.xmlSpace;
    let space = null;
    if (S.xml) {
      try {
        const rows = (0, import_source2.treeRows)(S.xml, 6);
        const root = rows.find((r) => r.bounds && r.bounds.x === 0 && r.bounds.y === 0 && r.bounds.w > 100 && r.bounds.h > 100);
        if (root) space = { xml: S.xml, width: root.bounds.w, height: root.bounds.h };
      } catch {
      }
    }
    if (space && S.shot && S.shot.width) {
      const a = space.width / space.height, b = S.shot.width / S.shot.height;
      if (Math.abs(a - b) / b > 0.04) space = null;
    }
    S.xmlSpace = space || (S.xml ? { xml: S.xml, width: S.shot && S.shot.width, height: S.shot && S.shot.height } : null);
    return S.xmlSpace && S.xmlSpace.width ? S.xmlSpace : S.shot;
  }
  function screenGeom() {
    const sp = coordSpace();
    const el = screenEl();
    if (!sp || !sp.width || !el) return null;
    const r = el.getBoundingClientRect(), host = $("phone").getBoundingClientRect();
    const cs = getComputedStyle($("phone"));
    return {
      left: r.left - host.left - parseFloat(cs.borderLeftWidth || 0),
      top: r.top - host.top - parseFloat(cs.borderTopWidth || 0),
      kx: r.width / sp.width,
      ky: r.height / sp.height,
      rect: r,
      sp
    };
  }
  function devicePoint(ev) {
    const g = screenGeom();
    if (!g) return null;
    const fx = (ev.clientX - g.rect.left) / g.rect.width, fy = (ev.clientY - g.rect.top) / g.rect.height;
    if (fx < 0 || fy < 0 || fx > 1 || fy > 1) return null;
    return { x: Math.round(fx * g.sp.width), y: Math.round(fy * g.sp.height) };
  }
  function placeBox(id, b, cls) {
    const el = $(id);
    const g = b && screenGeom();
    if (!g) return el.classList.add("hidden");
    Object.assign(el.style, { left: `${g.left + b.x * g.kx}px`, top: `${g.top + b.y * g.ky}px`, width: `${b.w * g.kx}px`, height: `${b.h * g.ky}px` });
    el.className = "box" + (cls ? " " + cls : "");
    if (!cls || !cls.includes("typing")) el.textContent = "";
  }
  function hideBox(id) {
    $(id).classList.add("hidden");
    $(id).textContent = "";
  }
  function shortLoc(v, max = 64) {
    v = String(v);
    return v.length <= max ? v : `${v.slice(0, 22)}\u2026${v.slice(-(max - 23))}`;
  }
  var EL_PLACEHOLDER = '<span class="muted">Hover over the screen to see each element and its locator.</span>';
  function hideCursorPos() {
    const el = $("cursorPos");
    if (el) el.classList.add("hidden");
  }
  function showCursorPos(ev, p) {
    const el = $("cursorPos");
    const g = screenGeom();
    const phone = $("phone");
    if (!el || !g || !p || !phone) return hideCursorPos();
    const host = phone.getBoundingClientRect();
    const gap = 12;
    el.textContent = `x: ${p.x}, y: ${p.y}`;
    el.classList.remove("hidden");
    const w = el.offsetWidth, h = el.offsetHeight;
    const px = ev.clientX - host.left, py = ev.clientY - host.top;
    const right = px + gap, below = py + gap;
    const left = px - w - gap, above = py - h - gap;
    const x = right + w <= host.width - 4 ? right : left;
    const y = below + h <= host.height - 4 ? below : above;
    el.style.left = `${Math.min(Math.max(4, x), host.width - w - 4)}px`;
    el.style.top = `${Math.min(Math.max(4, y), host.height - h - 4)}px`;
  }
  $("phone").addEventListener("mousemove", (ev) => {
    const p = devicePoint(ev);
    showCursorPos(ev, p);
    if (!p || !S.xml || S.pendingType) return;
    const info = (0, import_source.analyze)(S.xml, p.x, p.y);
    if (!info.element) {
      hideBox("hover");
      $("elInfo").innerHTML = EL_PLACEHOLDER;
      return;
    }
    placeBox("hover", info.element.bounds);
    const what = S.view === "inspector" ? S.inspTool === "use" ? "\u{1F446} click to tap (not recorded)" : "\u{1F50D} click to see its locators" : { interact: isEditable(info) ? "\u2328 click to type" : "\u{1F446} click to tap", type: "\u2328 click to enter text", assertVisible: "\u2714 click to check it is visible", assertText: "\u{1F524} click to check its text", inspect: "\u{1F50D} click to see all locators" }[S.mode];
    const L = info.locator;
    $("elInfo").innerHTML = `<span class="nm">${esc2(info.name)}</span> <span class="hint">\xB7 ${what}</span>
    <div class="loc1" title="${esc2(`${L.strategy}: ${L.value}`)}">${esc2(L.strategy)}: ${esc2(shortLoc(L.value))}${L.unique ? "" : ' <span style="color:var(--warn)">(not unique)</span>'}</div>`;
  });
  $("phone").addEventListener("mouseleave", () => {
    hideCursorPos();
    hideBox("hover");
    if (!S.pendingType) $("elInfo").innerHTML = EL_PLACEHOLDER;
  });
  var MODE_KEYS = { 1: "interact", 2: "assertVisible", 3: "assertText", 4: "inspect" };
  function setMode(m) {
    S.mode = m;
    document.querySelectorAll("#modes button").forEach((b) => b.classList.toggle("active", b.dataset.mode === m));
    updateCursor();
  }
  function updateCursor() {
    const inspect = S.view === "inspector" ? S.inspTool !== "use" : S.mode !== "interact";
    document.body.classList.toggle("cursor-inspect", inspect);
  }
  document.querySelectorAll("#modes button").forEach((b) => b.onclick = () => setMode(b.dataset.mode));
  document.addEventListener("keydown", (e) => {
    if (S.pendingType) return;
    if (e.target.matches("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey) return;
    if (MODE_KEYS[e.key] && S.driver) setMode(MODE_KEYS[e.key]);
    if (e.key.toLowerCase() === "r" && S.driver) refresh();
  });
  var isEditable = (info) => !!(info && info.element && /EditText|TextField|SecureTextField|XCUIElementTypeTextView|AutoCompleteTextView|SearchField|^(input|textarea|contenteditable)$/.test(info.element.class));
  function fmtTime(ms) {
    const s = Math.floor(ms / 1e3);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function recElapsed() {
    return S.recAccum + (S.rec === "recording" ? Date.now() - S.recSince : 0);
  }
  var BASE_ICON = "icons/icon32.png";
  var iconImg = null;
  var lastIdentity = "";
  function updateTabIdentity() {
    const rec = S.rec === "recording" ? "rec" : S.rec === "paused" ? "paused" : S.running ? "run" : "";
    const dev = S.driver && !$("studioView").classList.contains("hidden") ? S.driver.name : "";
    const title = (rec === "rec" ? "\u{1F534} Recording \xB7 " : rec === "paused" ? "\u23F8 Paused \xB7 " : rec === "run" ? "\u25B6 Running \xB7 " : "") + (S.view === "inspector" && dev && !rec ? "\u{1F50D} Inspector \xB7 " : "") + "APP UI Recorder" + (dev ? ` \u2014 ${dev}` : "");
    if (document.title !== title) document.title = title;
    if (rec === lastIdentity) return;
    lastIdentity = rec;
    const link = document.querySelector('link[rel="icon"]');
    if (!rec) {
      link.href = BASE_ICON;
      return;
    }
    const draw = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 32;
      const g = c.getContext("2d");
      g.drawImage(iconImg, 0, 0, 32, 32);
      g.beginPath();
      g.arc(24, 24, 7.5, 0, Math.PI * 2);
      g.fillStyle = rec === "run" ? "#16a34a" : rec === "paused" ? "#d97706" : "#ef4444";
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = "#fff";
      g.stroke();
      link.href = c.toDataURL("image/png");
    };
    if (iconImg && iconImg.complete) draw();
    else {
      iconImg = new Image();
      iconImg.onload = draw;
      iconImg.src = BASE_ICON;
    }
  }
  setInterval(updateTabIdentity, 1e3);
  function updateRecUI() {
    updateTabIdentity();
    const r = S.rec, n = S.steps.length;
    $("recStart").classList.toggle("hidden", r !== "idle");
    $("recPause").classList.toggle("hidden", r !== "recording");
    $("recResume").classList.toggle("hidden", r !== "paused");
    $("recStop").classList.toggle("hidden", r === "idle");
    $("recFreshWrap").classList.toggle("hidden", r !== "idle");
    $("recbar").className = "recbar" + (r === "recording" ? " on" : r === "paused" ? " paused" : "");
    $("phone").classList.toggle("recording", r === "recording");
    const acts = `${n} action${n === 1 ? "" : "s"}`;
    $("recStatus").innerHTML = r === "recording" ? `<span class="recdot"></span><b>REC ${fmtTime(recElapsed())}</b> \xB7 ${acts}` : r === "paused" ? `<span class="recdot paused"></span><b>Paused ${fmtTime(recElapsed())}</b> \xB7 ${acts}` : n ? `<span class="muted">${acts}${S.currentTest ? ` in \u201C${esc2(S.currentTest)}\u201D` : ""}${S.dirty ? " \xB7 not saved" : ""}</span>` : '<span class="muted">Ready to record</span>';
    const rib = $("recRibbon");
    const out = r === "recording" && outsideApp();
    const appTxt = S.recApp && S.recApp !== "*" ? ` ${S.recApp}` : "";
    rib.className = "ribbon " + (out ? "outside" : r === "recording" ? "on" : r === "paused" ? "paused" : "idle");
    rib.textContent = out ? `\u26A0 You're outside${appTxt} (${S.screenPkg}) \u2014 nothing here is recorded. Go back to the app.` : r === "recording" ? `\u25CF Recording${appTxt} \u2014 your actions are being recorded` : r === "paused" ? "\u23F8 Paused \u2014 clicks only control the phone until you resume" : "Not recording \u2014 clicks only control the phone";
  }
  $("recStart").onclick = () => {
    if (!S.driver) return toast("Connect a device first.", true);
    if (!$("appSelect").value) {
      $("appSelect").classList.add("need");
      $("appSelect").focus();
      return toast("Choose the app you are testing (above the phone), then press Start recording.", true);
    }
    if (S.steps.length) {
      $("recChoice").classList.remove("hidden");
      return;
    }
    guard(() => beginRecording(true));
  };
  $("recNew").onclick = () => {
    if (S.dirty && !confirm("Discard the unsaved actions and start a new recording?")) return;
    $("recChoice").classList.add("hidden");
    guard(() => beginRecording(true));
  };
  $("recAppend").onclick = () => {
    $("recChoice").classList.add("hidden");
    guard(() => beginRecording(false));
  };
  $("recChoiceCancel").onclick = () => $("recChoice").classList.add("hidden");
  async function beginRecording(fresh) {
    if (S.running) throw new Error("A test is running. Stop it first.");
    if (fresh) {
      S.steps = [];
      S.nextId = 1;
      S.currentTest = null;
      S.savedCtx = null;
      S.testCase = null;
      $("testName").value = "";
      setDirty(false);
      renderSteps();
    }
    setMode("interact");
    S.recApp = $("appSelect").value || "*";
    S.rec = "recording";
    S.recAccum = 0;
    S.recSince = Date.now();
    clearInterval(S.recTimer);
    S.recTimer = setInterval(updateRecUI, 500);
    updateRecUI();
    showTab("recorder");
    const app = S.recApp;
    if (fresh && $("recFresh").checked && app !== "*") await recordAndDo("launch", null, null, { appId: app });
    else if (outsideApp()) toast(`Open ${app} on the phone \u2014 only actions inside it are recorded.`);
  }
  $("recPause").onclick = () => {
    S.recAccum = recElapsed();
    S.rec = "paused";
    updateRecUI();
  };
  $("recResume").onclick = () => {
    S.recSince = Date.now();
    S.rec = "recording";
    updateRecUI();
  };
  $("recStop").onclick = () => stopRecording();
  function stopRecording(silent) {
    S.recAccum = recElapsed();
    S.rec = "idle";
    clearInterval(S.recTimer);
    if (S.pendingType) finishTyping();
    if (S.pendingTextInput) cancelTextInput();
    updateRecUI();
    if (silent) return;
    if (S.steps.length) {
      toast(`\u23F9 Stopped \u2014 ${S.steps.length} action(s). Add checks with \u2714 Assert visible / \u{1F524} Assert text if you like, then name the test and save it.`);
      if (!$("testName").value.trim()) $("testName").focus();
    } else toast("\u23F9 Stopped \u2014 nothing was recorded.");
  }
  function setDirty(v) {
    S.dirty = v;
    $("dirtyNote").classList.toggle("hidden", !v || !S.steps.length);
    updateRecUI();
  }
  $("phone").addEventListener("click", (ev) => {
    if (ev.target.closest(".busy-badge")) return;
    onScreenClick(ev).catch((e) => toast(e.message, true));
  });
  async function onScreenClick(ev) {
    if (!S.driver) return;
    if (S.pendingTextInput) cancelTextInput();
    if (S.pendingType) {
      const q = devicePoint(ev), b = S.pendingType.info.element.bounds;
      if (q && q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h) return;
      await finishTyping();
    }
    if (S.running) return toast("A test is running \u2014 stop it first.", true);
    if (S.acting || S.busy) return toast("One moment \u2014 the last action is still running on the phone.", true);
    const p = devicePoint(ev);
    if (!p) return;
    if (S.reading) {
      $("elInfo").innerHTML = '<span class="muted">\u23F3 Reading the screen\u2026 your click runs in a moment.</span>';
      await S.reading;
    }
    const inspectOnly = ev.altKey || S.view === "inspector" && S.inspTool !== "use" || S.view !== "inspector" && S.mode === "inspect";
    if (inspectOnly && S.xml) {
      pin((0, import_source.analyze)(S.xml, p.x, p.y));
      const before = S.xml;
      ensureFreshLayout().then(() => {
        if (S.xml !== before && S.pinned) pin((0, import_source.analyze)(S.xml, p.x, p.y));
      }).catch(() => {
      });
      return;
    }
    await ensureFreshLayout();
    const info = S.xml ? (0, import_source.analyze)(S.xml, p.x, p.y) : { element: null };
    const mode = ev.altKey || S.view === "inspector" && S.inspTool !== "use" ? "inspect" : S.view === "inspector" ? "interact" : S.mode;
    if (mode === "inspect") return pin(info);
    if (mode === "assertVisible" || mode === "assertText") {
      if (!info.element) return toast(S.xml ? "No element at that spot." : "Still reading the screen layout, try again in a moment.", true);
      if (mode === "assertVisible") return guard(() => recordAndDo("assertVisible", info, p));
      const el = info.element;
      const text = el.text || el.label || el.value || el.desc || el.name;
      if (!text) return toast("This element has no text. Use \u2714 Assert visible instead.", true);
      return guard(() => recordAndDo("assertText", info, p, { text }));
    }
    if (mode === "type") return startTextInput(info, p);
    if (isEditable(info)) return startTyping(info, p);
    await guard(() => recordAndDo("tap", info, p));
  }
  async function startTextInput(info, p) {
    if (!info.element) return toast(S.xml ? "No element at that spot." : "Still reading the screen layout, try again in a moment.", true);
    if (S.pendingTextInput) cancelTextInput();
    S.pendingTextInput = { info, p };
    $("textInputTarget").textContent = info.name || info.element.class || "element";
    $("textInputValue").value = "";
    $("textInputStatus").textContent = "";
    $("textInputPanel").classList.remove("hidden");
    placeBox("sel", info.element.bounds, "sel typing");
    $("textInputValue").focus();
  }
  async function finishTextInput() {
    const t = S.pendingTextInput;
    if (!t) return;
    const text = $("textInputValue").value;
    if (!text) return toast("请输入要发送的文本。", true);
    S.pendingTextInput = null;
    $("textInputPanel").classList.add("hidden");
    hideBox("sel");
    await guard(() => recordAndDo("type", t.info, t.p, { text }));
  }
  function cancelTextInput() {
    S.pendingTextInput = null;
    $("textInputPanel").classList.add("hidden");
    $("textInputStatus").textContent = "";
    hideBox("sel");
  }
  $("textInputDone").onclick = () => finishTextInput();
  $("textInputCancel").onclick = () => cancelTextInput();
  $("textInputValue").addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); cancelTextInput(); }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); finishTextInput(); }
  });
  async function startTyping(info, p) {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    const live = !!S.driver.liveTyping;
    const current = info.element && info.element.text || "";
    const placeholder = info.element && (info.element.hint || "");
    S.pendingType = { info, p, text: "", live, chain: Promise.resolve(), cleared: false, currentLen: current && current !== placeholder ? current.length : 0 };
    $("typeTarget").innerHTML = `\u2328 <b>Typing into ${esc2(info.name)}</b> \u2014 just type on your keyboard. <span class="muted">Enter = done \xB7 Esc = cancel${S.rec === "recording" ? "" : " \xB7 not recorded (start recording to record it)"}</span>`;
    $("typeEcho").textContent = "";
    $("elInfo").classList.add("hidden");
    $("typePop").classList.remove("hidden");
    $("elbar").classList.add("typing");
    hideBox("hover");
    placeBox("sel", info.element.bounds, "sel typing");
    S.pendingType.chain = S.pendingType.chain.then(() => S.driver.tap(p.x, p.y)).catch((e) => toast(e.message, true));
  }
  function typingShow() {
    const t = S.pendingType;
    if (!t) return;
    const pw = t.info.element && t.info.element.password;
    const shown = pw ? "\u2022".repeat(t.text.length) : t.text;
    $("typeEcho").textContent = shown;
    if (!t.live) $("sel").textContent = shown;
  }
  function typingSend(fn) {
    const t = S.pendingType;
    if (!t || !t.live) return;
    t.chain = t.chain.then(async () => {
      if (!t.cleared) {
        t.cleared = true;
        if (t.currentLen) await S.driver.clearText(t.currentLen + 2);
      }
      await fn();
    }).catch((e) => toast(e.message, true));
  }
  function typingAdd(str) {
    const t = S.pendingType;
    if (!t || !str) return;
    t.text += str;
    typingShow();
    typingSend(() => S.driver.inputText(str));
  }
  function typingBackspace() {
    const t = S.pendingType;
    if (!t || !t.text) return;
    t.text = t.text.slice(0, -1);
    typingShow();
    typingSend(() => S.driver.clearText(1));
  }
  async function finishTyping() {
    const t = S.pendingType;
    if (!t) return;
    S.pendingType = null;
    closeTypeBar();
    await t.chain;
    if (!t.text) {
      return guard(() => recordAndDo("tap", t.info, t.p, { done: true }));
    }
    return guard(() => recordAndDo("type", t.info, t.p, { text: t.text, done: t.live }));
  }
  function cancelTyping() {
    const t = S.pendingType;
    if (!t) return;
    S.pendingType = null;
    closeTypeBar();
    if (t.live && t.text) toast("Cancelled \u2014 the text already typed on the phone stays there (nothing was recorded).");
  }
  function closeTypeBar() {
    $("typePop").classList.add("hidden");
    $("elInfo").classList.remove("hidden");
    $("elInfo").innerHTML = EL_PLACEHOLDER;
    $("elbar").classList.remove("typing");
    hideBox("sel");
  }
  var closeTypePop = cancelTyping;
  document.addEventListener("keydown", (e) => {
    if (!S.pendingType || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.matches && e.target.matches("input, textarea, select, [contenteditable]")) return;
    const k = e.key;
    if (k === "Enter" || k === "Tab") {
      e.preventDefault();
      finishTyping();
      return;
    }
    if (k === "Escape") {
      e.preventDefault();
      cancelTyping();
      return;
    }
    if (k === "Backspace") {
      e.preventDefault();
      typingBackspace();
      return;
    }
    if (k.length === 1) {
      e.preventDefault();
      typingAdd(k);
    }
  }, true);
  document.addEventListener("paste", (e) => {
    if (!S.pendingType || e.target.matches && e.target.matches("input, textarea")) return;
    e.preventDefault();
    typingAdd((e.clipboardData.getData("text") || "").replace(/[\r\n]+/g, " "));
  });
  document.addEventListener("mousedown", (e) => {
    if (S.pendingTextInput) {
      if (!e.target.closest("#textInputPanel, #phone")) cancelTextInput();
    }
    if (S.pendingType && !e.target.closest("#phone, #elbar")) finishTyping();
  }, true);
  $("typeDone").onclick = () => finishTyping();
  $("typeCancel").onclick = () => cancelTyping();
  function labelFor(action, info, extra) {
    const n = info && info.name ? info.name : "screen";
    switch (action) {
      case "launch":
        return /^https?:/.test(extra.appId || "") ? `Open ${extra.appId} (fresh start)` : `Launch app ${extra.appId} (fresh start)`;
      case "tap":
        return info && info.element ? `Tap ${n}` : `Tap at (${extra.x}, ${extra.y})`;
      case "type":
        return `Type "${extra.text}" into ${n}`;
      case "assertVisible":
        return `Verify ${n} is visible`;
      case "assertText":
        return `Verify ${n} contains "${extra.text}"`;
      case "swipe":
        return `Swipe ${extra.direction}`;
      case "back":
        return "Press Back";
      case "wait":
        return `Wait ${extra.ms} ms`;
      default:
        return action;
    }
  }
  async function recordAndDo(action, info, p, extra = {}) {
    const outside = action !== "launch" && outsideApp();
    const isCheck = action === "assertVisible" || action === "assertText";
    const recording = S.rec === "recording" && !outside || !!S.agent || isCheck;
    const done = !!extra.done;
    delete extra.done;
    if (S.rec === "recording" && outside) toast(`Not recorded \u2014 you're outside ${S.recApp}. Go back to the app to keep recording.`);
    const el = info && info.element;
    if (el) placeBox("sel", el.bounds, "flash");
    S.acting = true;
    setBusy(true);
    try {
      if (!done) switch (action) {
        case "launch":
          await S.driver.launch(extra.appId);
          await sleep(1200);
          break;
        case "tap":
          await S.driver.tap(p.x, p.y);
          break;
        case "type":
          if (S.driver.typeAt && p) await S.driver.typeAt(p.x, p.y, extra.text, (el && el.text || "").length);
          else await S.driver.typeEl(info.locator, extra.text);
          break;
        case "swipe":
          await S.driver.swipe(extra.direction);
          break;
        case "back":
          await S.driver.back();
          break;
        default:
          break;
      }
    } catch (e) {
      S.acting = false;
      setBusy(false);
      throw e;
    }
    if (recording) {
      S.steps.push({
        id: S.nextId++,
        action,
        label: labelFor(action, info, { ...extra, ...p || {} }),
        locator: el ? info.locator : null,
        alternatives: el ? info.alternatives : [],
        element: el || null,
        css: info && info.raw && info.raw.attrs && info.raw.attrs.css || void 0,
        // websites: the element's CSS selector
        x: p ? p.x : void 0,
        y: p ? p.y : void 0,
        ...extra
      });
      setDirty(true);
      renderSteps({}, true);
      if (!S.agent) showTab("recorder");
      if (isCheck && S.rec !== "recording") toast(`\u2714 Check added to the test (step ${S.steps.length}). Save the test to keep it.`);
    }
    setTimeout(() => hideBox("sel"), 500);
    if (["launch", "tap", "type", "swipe", "back"].includes(action)) {
      await sleep(done ? 300 : 600);
      S.acting = false;
      await refresh();
    } else {
      S.acting = false;
      setBusy(false);
    }
  }
  document.querySelectorAll("[data-swipe]").forEach((b) => b.onclick = () => guard(() => recordAndDo("swipe", null, null, { direction: b.dataset.swipe })));
  document.querySelector('[data-act="back"]').onclick = () => guard(() => recordAndDo("back", null, null));
  document.querySelector('[data-act="wait"]').onclick = () => {
    if (S.rec !== "recording") return toast("Start recording first \u2014 a wait is a recorded step.", true);
    guard(() => recordAndDo("wait", null, null, { ms: 1e3 }));
  };
  var ICONS = { launch: "\u{1F680}", tap: "\u{1F446}", type: "\u2328", assertVisible: "\u2714", assertText: "\u{1F524}", swipe: "\u2195", back: "\u25C0", wait: "\u23F1" };
  function relabel(s) {
    const name = s.element ? (s.label.match(/(".*?"\s\S+|\S+)$/) || [])[0] : "";
    if (s.action === "type") s.label = s.label.replace(/^Type ".*" into /, `Type "${s.text}" into `);
    if (s.action === "assertText") s.label = s.label.replace(/contains ".*"$/, `contains "${s.text}"`);
    if (s.action === "wait") s.label = `Wait ${s.ms} ms`;
    return name;
  }
  function renderSteps(status = {}, highlightLast = false) {
    const ol = $("steps");
    ol.innerHTML = "";
    $("stepCount").textContent = S.steps.length ? `(${S.steps.length})` : "";
    $("noSteps").classList.toggle("hidden", S.steps.length > 0);
    $("stepsActions").classList.toggle("hidden", !S.steps.length);
    $("saveTest").disabled = !S.steps.length;
    S.steps.forEach((s, i) => {
      const li = document.createElement("li");
      const st = status[s.id];
      li.className = (st ? st.state : "") + (highlightLast && i === S.steps.length - 1 ? " new" : "");
      li.innerHTML = `<div class="top"><span class="ico">${ICONS[s.action] || "\u2022"}</span><span class="lbl"></span><span class="ctl">
      <button data-a="up" title="Move up">\u2191</button><button data-a="down" title="Move down">\u2193</button><button data-a="del" title="Delete">\u2715</button></span></div>`;
      li.querySelector(".lbl").textContent = s.label;
      const field2 = s.action === "type" ? ["text", "Text to type"] : s.action === "assertText" ? ["text", "Expected text"] : s.action === "wait" ? ["ms", "Milliseconds"] : null;
      if (field2) {
        const inp = document.createElement("input");
        inp.className = "val";
        inp.value = s[field2[0]];
        inp.title = field2[1];
        inp.onchange = () => {
          s[field2[0]] = field2[0] === "ms" ? Math.max(0, Number(inp.value) || 0) : inp.value;
          relabel(s);
          setDirty(true);
          renderSteps();
        };
        li.appendChild(inp);
      }
      if (st && st.error) {
        const d = document.createElement("div");
        d.className = "err";
        d.textContent = st.error;
        li.appendChild(d);
      }
      if (st && st.note) {
        const d = document.createElement("div");
        d.className = "healed";
        d.textContent = st.note;
        li.appendChild(d);
      }
      if (s.alternatives && s.alternatives.length > 1) {
        const sel = document.createElement("select");
        s.alternatives.forEach((l, j) => {
          const o = new Option(`${l.strategy}: ${shortLoc(l.value, 90)}${l.unique ? "" : "  (not unique)"}`, j);
          o.title = l.value;
          if (s.locator && l.strategy === s.locator.strategy && l.value === s.locator.value) o.selected = true;
          sel.appendChild(o);
        });
        sel.title = s.locator ? s.locator.value : "";
        sel.onchange = () => {
          s.locator = s.alternatives[sel.value];
          sel.title = s.locator.value;
          setDirty(true);
          updatePreview();
        };
        li.appendChild(sel);
      }
      li.querySelector(".ctl").onclick = (ev) => {
        const a = ev.target.dataset.a;
        if (!a) return;
        if (a === "del") S.steps.splice(i, 1);
        if (a === "up" && i > 0) [S.steps[i - 1], S.steps[i]] = [S.steps[i], S.steps[i - 1]];
        if (a === "down" && i < S.steps.length - 1) [S.steps[i + 1], S.steps[i]] = [S.steps[i], S.steps[i + 1]];
        setDirty(true);
        renderSteps();
      };
      ol.appendChild(li);
    });
    if (highlightLast) ol.lastElementChild && ol.lastElementChild.scrollIntoView({ block: "nearest" });
    updatePreview();
    updateRecUI();
  }
  $("clearSteps").onclick = () => {
    if (!S.steps.length) return;
    if (S.dirty && !confirm("Clear all recorded actions?")) return;
    S.steps = [];
    setDirty(false);
    renderSteps();
    toast("Actions cleared");
  };
  function fillPreviewFrameworks() {
    const sel = $("previewFw");
    for (const [id, f] of Object.entries(import_frameworks.default)) if (f.template) sel.appendChild(new Option(f.name, id));
    sel.onchange = updatePreview;
    sel.onclick = (e) => e.stopPropagation();
    $("codePreviewBox").addEventListener("toggle", updatePreview);
  }
  function updatePreview() {
    if (!$("codePreviewBox").open) return;
    if (!S.steps.length) {
      $("codePreview").textContent = "// Record some actions to see the code.";
      return;
    }
    try {
      $("codePreview").textContent = import_generators.generators[$("previewFw").value](S.steps, codeCtx());
    } catch (e) {
      $("codePreview").textContent = `// ${e.message}`;
    }
  }
  function testAppId(doc) {
    const l = (doc.steps || []).find((s) => s.action === "launch" && s.appId);
    const c = doc.capabilities || {};
    return doc.appId || l && l.appId || c["appium:appPackage"] || c["appium:bundleId"] || null;
  }
  function testDoc() {
    const d = S.driver;
    const chosen = S.recApp && S.recApp !== "*" ? S.recApp : $("appSelect").value && $("appSelect").value !== "*" ? $("appSelect").value : null;
    return {
      appId: chosen || S.savedCtx && S.savedCtx.appId || void 0,
      schema: "mobile-stud/test@1",
      name: $("testName").value.trim() || S.currentTest || "Recorded flow",
      updated: (/* @__PURE__ */ new Date()).toISOString(),
      platform: d ? d.platform : S.savedCtx && S.savedCtx.platform,
      capabilities: d ? d.caps() : S.savedCtx && S.savedCtx.caps,
      screen: S.shot ? { width: S.shot.width, height: S.shot.height } : S.savedCtx && S.savedCtx.screen,
      steps: S.steps,
      testCase: S.testCase || void 0
    };
  }
  function applyDoc(doc) {
    if (!Array.isArray(doc.steps)) throw new Error("Not a APP UI Recorder test file.");
    S.steps = JSON.parse(JSON.stringify(doc.steps));
    S.nextId = Math.max(0, ...S.steps.map((s) => s.id || 0)) + 1;
    S.savedCtx = { platform: doc.platform, caps: doc.capabilities, screen: doc.screen, appId: testAppId(doc) };
    S.currentTest = doc.name;
    $("testName").value = doc.name || "";
    S.testCase = doc.testCase || null;
    setDirty(false);
    renderSteps();
    if (typeof renderTestCase === "function") renderTestCase();
  }
  async function libLoad() {
    return await store.get("tests") || {};
  }
  async function libSave(doc) {
    const tests = await libLoad();
    tests[doc.name] = doc;
    await store.set("tests", tests);
    if (S.helper) await S.helper.api("POST", "/tests", { doc }).catch(() => {
    });
  }
  async function libDelete(name) {
    const tests = await libLoad();
    delete tests[name];
    await store.set("tests", tests);
    if (S.helper) await S.helper.api("POST", "/tests/delete", { name }).catch(() => {
    });
  }
  async function libAll() {
    const tests = await libLoad();
    if (S.helper) {
      const remote = await S.helper.api("GET", "/tests").then((r) => r.tests).catch(() => []);
      for (const t of remote) {
        if (tests[t.name] && (tests[t.name].updated || "") >= (t.updated || "")) continue;
        const doc = await S.helper.api("GET", `/test?name=${encodeURIComponent(t.name)}`).catch(() => null);
        if (doc) {
          tests[t.name] = { ...doc, lastRun: tests[t.name] && tests[t.name].lastRun };
        }
      }
    }
    return tests;
  }
  $("saveTest").onclick = (e) => guard(async () => {
    if (!S.steps.length) throw new Error("Nothing to save yet.");
    if (S.rec !== "idle") stopRecording(true);
    const name = $("testName").value.trim();
    if (!name) {
      $("testName").focus();
      throw new Error("Give the test a name first.");
    }
    const tests = await libLoad();
    if (tests[name] && name !== S.currentTest && !confirm(`A test named \u201C${name}\u201D already exists. Replace it?`)) return;
    const doc = testDoc();
    const prev = tests[name];
    if (prev && JSON.stringify(prev.steps) === JSON.stringify(doc.steps)) doc.lastRun = prev.lastRun;
    await libSave(doc);
    S.currentTest = name;
    setDirty(false);
    await renderLibrary();
    toast(`\u{1F4BE} Saved \u201C${name}\u201D to the Library`);
  }, e.target);
  $("testName").oninput = () => setDirty(true);
  function ago(iso) {
    if (!iso) return "";
    const s = (Date.now() - new Date(iso).getTime()) / 1e3;
    return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(iso).toLocaleDateString();
  }
  async function renderLibrary() {
    const tests = await libAll();
    const all = Object.values(tests);
    $("libCount").textContent = all.length ? `(${all.length})` : "";
    $("stTotal").textContent = all.length;
    $("stPass").textContent = all.filter((t) => t.lastRun && t.lastRun.status === "passed").length;
    $("stFail").textContent = all.filter((t) => t.lastRun && t.lastRun.status === "failed").length;
    $("stNot").textContent = all.filter((t) => !t.lastRun).length;
    const q = $("libSearch").value.trim().toLowerCase();
    const list = all.filter((t) => !q || t.name.toLowerCase().includes(q)).sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
    const box = $("libList");
    box.innerHTML = list.length ? "" : `<div class="empty-state"><div class="big">\u{1F4DA}</div><p>${all.length ? "No tests match your search." : "No saved tests yet. Record a test and click \u{1F4BE} Save to Library."}</p></div>`;
    for (const t of list) {
      const lr = t.lastRun;
      const card = document.createElement("div");
      card.className = "tcard" + (t.name === S.currentTest ? " current" : "");
      card.innerHTML = `<div class="info"><div class="name"></div>
        <div class="meta">${t.platform === "ios" ? "" : "\u{1F916} "}${esc2(t.platform || "")} \xB7 ${t.steps.length} step${t.steps.length === 1 ? "" : "s"} \xB7 saved ${esc2(ago(t.updated))}</div>
        ${lr && lr.devices && lr.devices.length > 1 ? `<div class="meta">${lr.devices.map((d) => `${d.status === "passed" ? "\u2713" : "\u2717"} ${esc2(d.device)}`).join(" \xB7 ")}</div>` : ""}</div>
      <span class="st ${lr ? lr.status : ""}" title="${lr ? esc2(`${lr.passed}/${lr.total} steps \xB7 ${(lr.duration / 1e3).toFixed(1)} s${lr.error ? " \xB7 " + lr.error : ""}`) : ""}">${lr ? `${lr.status === "passed" ? "\u2713 Passed" : "\u2717 Failed"} \xB7 ${esc2(ago(lr.at))}` : "Not run"}</span>
      <div class="btns">
        <button class="primary small" data-a="run" title="Run on the connected device">\u25B6 Run</button>
        <button class="small" data-a="open" title="Open in the Recorder to view or edit">\u270F Open</button>
        <button class="small" data-a="code" title="Download code in the framework chosen on the Export tab">&lt;/&gt;</button>
        <button class="small" data-a="json" title="Download the test as JSON">\u2B07</button>
        <button class="ghost small danger" data-a="del" title="Delete">\u{1F5D1}</button>
      </div>`;
      card.querySelector(".name").textContent = t.name;
      card.querySelector(".btns").onclick = (ev) => {
        const a = ev.target.dataset.a;
        if (!a) return;
        if (a === "run") guard(() => runTests([t]));
        if (a === "open") {
          if (S.dirty && S.steps.length && !confirm("Discard the unsaved actions in the Recorder?")) return;
          if (S.rec !== "idle") stopRecording(true);
          applyDoc(t);
          showTab("recorder");
          renderLibrary();
        }
        if (a === "code") guard(() => downloadCode(t));
        if (a === "json") download(`${(0, import_generators.slug)(t.name)}.json`, JSON.stringify(t, null, 2));
        if (a === "del") guard(async () => {
          if (!confirm(`Delete \u201C${t.name}\u201D?`)) return;
          await libDelete(t.name);
          if (S.currentTest === t.name) {
            S.currentTest = null;
            setDirty(true);
          }
          renderLibrary();
        });
      };
      box.appendChild(card);
    }
  }
  $("libSearch").oninput = () => renderLibrary();
  $("runAll").onclick = (e) => guard(async () => {
    const q = $("libSearch").value.trim().toLowerCase();
    const list = Object.values(await libAll()).filter((t) => !q || t.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) throw new Error("No tests to run.");
    await runTests(list);
  }, e.target);
  $("importFile").onchange = (e) => guard(async () => {
    const f = e.target.files[0];
    if (!f) return;
    const doc = JSON.parse(await f.text());
    if (!Array.isArray(doc.steps)) throw new Error("Not a APP UI Recorder test file.");
    const tests = await libLoad();
    let name = doc.name || f.name.replace(/\.json$/, ""), n = 2;
    while (tests[name]) name = `${doc.name} (${n++})`;
    await libSave({ ...doc, name, updated: (/* @__PURE__ */ new Date()).toISOString(), lastRun: void 0 });
    e.target.value = "";
    await renderLibrary();
    toast(`Imported \u201C${name}\u201D`);
  });
  function downloadCode(doc) {
    const fw = $("framework").value;
    const f = import_frameworks.default[fw];
    if (!f.template) throw new Error(`${f.name} needs AI. Pick a template framework on the Export tab.`);
    const ctx = { platform: doc.platform, caps: doc.capabilities || {}, screen: doc.screen, appiumUrl: S.settings.appiumUrl || "http://127.0.0.1:4723", testName: doc.name };
    const code = import_generators.generators[fw](doc.steps, ctx);
    download(fw === "java" ? `${(0, import_generators.className)(doc.name)}.java` : `${f.prefix || ""}${(0, import_generators.slug)(doc.name)}${f.ext}`, code);
  }
  var SPEED = { slow: 1500, normal: 500, fast: 0 };
  S.extraDrivers = [];
  S.targetChecks = /* @__PURE__ */ new Set(["current"]);
  S.targetList = [];
  function runLog(line) {
    const l = $("runLog");
    l.textContent += line + "\n";
    l.scrollTop = l.scrollHeight;
  }
  async function refreshTargets() {
    const list = [];
    const taken = /* @__PURE__ */ new Set();
    if (S.driver) {
      list.push({ key: "current", label: `${S.driver.name} (this phone)`, kind: S.driver.kind, platform: S.driver.platform, driver: S.driver, ok: true });
      taken.add(S.driver.serial);
    }
    for (const d of S.extraDrivers) {
      list.push({ key: `x:${d.serial}`, label: d.name, kind: d.kind, platform: d.platform, driver: d, ok: true, removable: true });
      taken.add(d.serial);
    }
    if (S.helper) {
      const devices = await S.helper.api("GET", "/devices").then((r) => r.devices).catch(() => []);
      for (const d of devices) {
        if (taken.has(d.udid)) continue;
        const kind = d.platform === "ios" ? d.simulator ? "iOS simulator" : "iPhone" : d.emulator ? "emulator" : "Android phone";
        list.push({ key: `h:${d.udid}`, label: `${d.name} (${kind})`, kind: "helper", platform: d.platform, device: d, ok: d.state === "device" || d.state === "booted", state: d.state, off: d.state === "off" });
      }
    }
    S.targetList = list;
    renderTargets();
  }
  function renderTargets(platform) {
    const box = $("targetList");
    box.innerHTML = "";
    const testPlatform = platform || S.driver && S.driver.platform || S.savedCtx && S.savedCtx.platform;
    if (!S.helper) {
      const el = document.createElement("div");
      el.className = "target off-note";
      el.innerHTML = '<span>\u{1F5A5} Android emulators, iOS simulators and iPhones need the desktop helper.</span> <button class="small">Get the helper</button>';
      el.querySelector("button").onclick = () => {
        renderDownloads();
        $("helperDlg").showModal();
      };
      box.appendChild(el);
    }
    for (const t of S.targetList) {
      const compatible = !testPlatform || t.platform === testPlatform;
      if (t.off) {
        const el2 = document.createElement("div");
        el2.className = "target stopped" + (compatible ? "" : " off");
        el2.innerHTML = `<span>${t.platform === "ios" ? "" : "\u{1F916} "}${esc2(t.label)}</span> <span class="muted small-text">not running</span> <button class="small" ${compatible ? "" : "disabled"}>\u25B6 Start</button>`;
        el2.querySelector("button").onclick = (e) => guard(async () => {
          e.target.textContent = "Starting\u2026 (up to a few minutes)";
          const r = await S.helper.api("POST", "/devices/start", { udid: t.device.udid });
          S.targetChecks.add(`h:${r.udid}`);
          await refreshTargets();
          toast(`${t.label} is running`);
        }, e.target);
        box.appendChild(el2);
        continue;
      }
      const usable = t.ok && compatible;
      const el = document.createElement("label");
      el.className = "target" + (usable && S.targetChecks.has(t.key) ? " on" : "") + (usable ? "" : " off");
      el.title = !t.ok ? `Device is ${t.state}` : !compatible ? `This test was recorded on ${testPlatform}` : "";
      el.innerHTML = `<input type="checkbox" ${usable && S.targetChecks.has(t.key) ? "checked" : ""} ${usable ? "" : "disabled"} />
      <span>${t.platform === "ios" ? "" : "\u{1F916} "}${esc2(t.label)}</span>${t.removable ? '<button class="x" title="Disconnect">\u2715</button>' : ""}`;
      el.querySelector("input").onchange = (e) => {
        if (e.target.checked) S.targetChecks.add(t.key);
        else S.targetChecks.delete(t.key);
        renderTargets(platform);
      };
      const x = el.querySelector(".x");
      if (x) x.onclick = (e) => {
        e.preventDefault();
        S.extraDrivers = S.extraDrivers.filter((d) => d !== t.driver);
        t.driver.disconnect();
        S.targetChecks.delete(t.key);
        refreshTargets();
      };
      box.appendChild(el);
    }
    $("targetHint").textContent = S.helper ? "Tick every device to run on \u2014 they run at the same time. The app must be installed on each one." : "Tick every device to run on \u2014 they run at the same time. Install the desktop helper to also run on emulators, iOS simulators and iPhones.";
    $("addDemoTarget").classList.toggle("hidden", !(S.driver && S.driver.kind === "demo"));
  }
  $("refreshTargets").onclick = () => refreshTargets();
  $("addUsbTarget").onclick = (e) => guard(async () => {
    if (!UsbDriver.supported) throw new Error("This browser has no WebUSB. Use Chrome or Edge, or the desktop helper.");
    toast("Pick the phone, then tap \u201CAllow\u201D on it.");
    const d = await UsbDriver.connect({});
    if ([S.driver, ...S.extraDrivers].some((x) => x && x.serial === d.serial)) {
      toast("That phone is already connected.");
      return;
    }
    S.extraDrivers.push(d);
    S.targetChecks.add(`x:${d.serial}`);
    await refreshTargets();
    toast(`Added ${d.name}`);
  }, e.target);
  $("addDemoTarget").onclick = () => {
    const d = new DemoDriver(S.extraDrivers.length + 2);
    S.extraDrivers.push(d);
    S.targetChecks.add(`x:${d.serial}`);
    refreshTargets();
  };
  function renderRunSteps(steps, status) {
    const ol = $("runSteps");
    ol.innerHTML = "";
    steps.forEach((s) => {
      const li = document.createElement("li");
      const st = status[s.id] || {};
      li.className = st.state || "";
      li.innerHTML = `<div class="top"><span class="ico">${ICONS[s.action] || "\u2022"}</span><span class="lbl"></span></div>`;
      li.querySelector(".lbl").textContent = s.label;
      if (st.error) {
        const d = document.createElement("div");
        d.className = "err";
        d.textContent = st.error;
        li.appendChild(d);
      }
      if (st.note) {
        const d = document.createElement("div");
        d.className = "healed";
        d.textContent = st.note;
        li.appendChild(d);
      }
      ol.appendChild(li);
    });
    const cur = ol.querySelector("li.run");
    if (cur) cur.scrollIntoView({ block: "nearest" });
  }
  function setRunBar(state, text) {
    $("runBar").className = `runbar ${state}`;
    $("runText").textContent = text;
    $("runStop").disabled = state !== "running";
  }
  function renderLanes() {
    const lanes = S.running ? S.running.lanes : S.lastLanes || [];
    const box = $("lanes");
    box.classList.toggle("hidden", lanes.length < 2);
    box.innerHTML = "";
    lanes.forEach((ln, i) => {
      const el = document.createElement("div");
      el.className = `lane ${ln.state || ""}${i === S.viewLane ? " sel" : ""}`;
      el.innerHTML = `${ln.thumb ? `<img src="${ln.thumb}" alt="" />` : '<img alt="" />'}<div><div class="ln"></div><div class="ls"></div></div>`;
      el.querySelector(".ln").textContent = ln.label;
      el.querySelector(".ls").textContent = ln.text || "";
      el.onclick = () => {
        S.viewLane = i;
        renderLanes();
        if (ln.view) renderRunSteps(ln.view.steps, ln.view.status);
      };
      box.appendChild(el);
    });
  }
  async function runTests(docs) {
    if (S.running) throw new Error("A run is already in progress.");
    if (!S.targetList.length) await refreshTargets();
    const platform = docs[0] && docs[0].platform;
    const targets = S.targetList.filter((t) => S.targetChecks.has(t.key) && t.ok && (!platform || t.platform === platform));
    if (!targets.length) {
      if (!S.driver) throw new Error("Connect a device to run tests.");
      targets.push(S.targetList.find((t) => t.key === "current"));
    }
    if (S.rec !== "idle") {
      stopRecording(true);
      toast("Recording stopped to run the test.");
    }
    closeTypePop();
    showTab("run");
    renderTargets(platform);
    $("runLog").textContent = "";
    $("applyHealed").classList.add("hidden");
    const lanes = targets.map((t) => ({ t, label: t.label.replace(/ \(this phone\)$/, ""), driver: t.driver, results: [], state: "running", text: "Waiting\u2026" }));
    S.running = { stop: false, lanes };
    S.lastHealed = null;
    S.viewLane = 0;
    const multi = lanes.length > 1;
    renderLanes();
    setRunBar("running", `Running ${docs.length} test${docs.length === 1 ? "" : "s"} on ${lanes.length} device${lanes.length === 1 ? "" : "s"}\u2026`);
    try {
      await Promise.all(lanes.map((lane) => runLane(lane, docs, multi)));
    } finally {
      await Promise.all(lanes.map((ln) => ln.shooting)).catch(() => {
      });
      for (const ln of lanes) if (ln.started) await ln.driver.disconnect().catch(() => {
      });
      S.lastLanes = lanes;
      S.running = null;
      await saveResults(docs, lanes);
      const all = lanes.flatMap((ln) => ln.results);
      const p = all.filter((r) => r.status === "passed").length;
      const ok = all.length && p === all.length;
      setRunBar(ok ? "passed" : "failed", multi || docs.length > 1 ? `Finished: ${p} passed, ${all.length - p} failed${multi ? ` across ${lanes.length} devices` : ""}.` : `\u201C${docs[0].name}\u201D ${ok ? "passed" : "failed"} \u2014 ${all[0] ? `${all[0].passed}/${all[0].total} steps in ${(all[0].duration / 1e3).toFixed(1)} s` : ""}`);
      renderLanes();
      await renderLibrary();
      renderHistory();
      refresh();
    }
  }
  async function runLane(lane, docs, multi) {
    const tag = multi ? `[${lane.label}] ` : "";
    const update = (state, text) => {
      lane.state = state;
      lane.text = text;
      renderLanes();
    };
    try {
      if (!lane.driver) {
        update("running", "Starting session\u2026");
        runLog(`${tag}Starting a session on ${lane.label}\u2026`);
        const d = lane.t.device;
        lane.driver = await HelperDriver.start(S.helper, { platform: d.platform, udid: d.udid, simulator: !!d.simulator, remoteServerUrl: S.settings.sessionServerUrl || void 0 }, d, `run-${d.udid}`);
        lane.started = true;
      }
      if (!lane.driver.lastSize) await lane.driver.screenshot().catch(() => {
      });
    } catch (e) {
      runLog(`${tag}\u2717 Could not start ${lane.label}: ${e.message}`);
      for (const doc of docs) lane.results.push({ name: doc.name, status: "failed", passed: 0, total: doc.steps.length, duration: 0, at: (/* @__PURE__ */ new Date()).toISOString(), error: `Device: ${e.message}` });
      update("failed", "Could not start");
      return;
    }
    for (const [k, doc] of docs.entries()) {
      if (S.running.stop) break;
      update("running", `${docs.length > 1 ? `(${k + 1}/${docs.length}) ` : ""}${doc.name}`);
      lane.results.push(await runOne(doc, lane, tag, docs.length > 1 ? `(${k + 1}/${docs.length}) ` : ""));
    }
    const failed = lane.results.filter((r) => r.status !== "passed").length;
    update(failed ? "failed" : "passed", `${lane.results.length - failed} passed, ${failed} failed`);
  }
  function adaptSteps(steps, from, to) {
    if (!from || !to || from.width === to.width && from.height === to.height) return steps;
    const kx = to.width / from.width, ky = to.height / from.height;
    return steps.map((s) => s.locator || s.x == null ? s : { ...s, x: Math.round(s.x * kx), y: Math.round(s.y * ky) });
  }
  async function runOne(doc, lane, tag, prefix) {
    const d = lane.driver;
    const steps = adaptSteps(doc.steps, doc.screen, d.lastSize);
    const appId = testAppId(doc);
    if ($("runFresh").checked && appId && d.launch && !(steps[0] && steps[0].action === "launch")) {
      steps.unshift({ id: `fresh-${Date.now()}`, action: "launch", appId, label: `Launch app ${appId} (fresh start)`, auto: true });
    }
    const status = {};
    const healed = {};
    const started = Date.now();
    let passed = 0, error = "";
    lane.view = { steps, status };
    const isView = () => S.running && S.running.lanes.indexOf(lane) === S.viewLane;
    runLog(`${tag}${prefix}\u25B6 ${doc.name} \u2014 ${steps.length} step(s)`);
    if (isView()) renderRunSteps(steps, status);
    const launch = steps.find((s) => s.action === "launch");
    if (launch && d.isInstalled) {
      const inst = await d.isInstalled(launch.appId).catch(() => null);
      if (inst === false) error = `The app ${launch.appId} is not installed on ${lane.label}.`;
    }
    for (const [i, s] of steps.entries()) {
      if (error) break;
      if (S.running.stop) {
        error = "Stopped by you";
        break;
      }
      lane.text = `${prefix}${doc.name} \u2014 step ${i + 1}/${steps.length}`;
      renderLanes();
      status[s.id] = { state: "run" };
      if (isView()) renderRunSteps(steps, status);
      runLog(`${tag}  ${i + 1}. ${s.label}`);
      try {
        const r = await (0, import_heal.runStepResilient)(d, s, (l) => runLog(`${tag}  ${l}`));
        status[s.id] = { state: "pass" };
        if (r.healed) {
          healed[s.id] = r;
          status[s.id].note = `\u21BB healed (${r.how}): ${r.locator.strategy} = ${r.locator.value}`;
        }
        passed++;
        runLog(`${tag}     \u2713 passed`);
        const speed = $("runSpeed").value;
        if (speed !== "fast") {
          if (d === S.driver && !S.live) {
            await showShot().catch(() => {
            });
            lane.thumb = S.shot && S.shot.url;
          } else {
            const sh = await d.screenshot().catch(() => null);
            if (sh) lane.thumb = sh.url;
          }
          renderLanes();
        } else if (d !== S.driver && !lane.shooting) {
          lane.shooting = d.screenshot().then((sh) => {
            if (sh) {
              lane.thumb = sh.url;
              renderLanes();
            }
          }).catch(() => {
          }).finally(() => {
            lane.shooting = null;
          });
        }
        await sleep(SPEED[speed] ?? 500);
      } catch (e) {
        status[s.id] = { state: "fail", error: e.message };
        error = e.message;
        runLog(`${tag}     \u2717 ${e.message}`);
      }
    }
    steps.forEach((s) => {
      if (!status[s.id]) status[s.id] = { state: "skip" };
    });
    if (isView()) renderRunSteps(steps, status);
    const result = { name: doc.name, device: lane.label, status: passed === steps.length ? "passed" : "failed", passed, total: steps.length, duration: Date.now() - started, at: (/* @__PURE__ */ new Date()).toISOString(), error: error || void 0 };
    runLog(`${tag}${result.status === "passed" ? "\u2705 PASSED" : "\u274C FAILED"} \u2014 ${doc.name}: ${passed}/${steps.length} steps in ${(result.duration / 1e3).toFixed(1)} s${error && !passed ? ` (${error})` : ""}
`);
    if (Object.keys(healed).length && !S.lastHealed) {
      S.lastHealed = { name: doc.name, healed };
      $("applyHealed").classList.remove("hidden");
      runLog(`${tag}\u21BB ${Object.keys(healed).length} locator(s) healed \u2014 click \u201CSave healed locators to the test\u201D to keep them.`);
    }
    return result;
  }
  async function saveResults(docs, lanes) {
    const tests = await libLoad();
    const runs = await store.get("runs") || [];
    for (const doc of docs) {
      const res = lanes.map((ln) => ln.results.find((r) => r.name === doc.name)).filter(Boolean);
      if (!res.length) continue;
      const allPass = res.every((r) => r.status === "passed");
      const first = res.find((r) => r.status !== "passed") || res[0];
      if (tests[doc.name]) {
        tests[doc.name].lastRun = { status: allPass ? "passed" : "failed", passed: first.passed, total: first.total, duration: Math.max(...res.map((r) => r.duration)), at: (/* @__PURE__ */ new Date()).toISOString(), error: first.error, devices: res.map((r) => ({ device: r.device, status: r.status, passed: r.passed, total: r.total, error: r.error })) };
      }
      runs.unshift(...res);
    }
    await store.set("tests", tests);
    await store.set("runs", runs.slice(0, 50));
  }
  $("runStop").onclick = () => {
    if (S.running) {
      S.running.stop = true;
      setRunBar("running", "Stopping after the current step\u2026");
    }
  };
  $("runCurrent").onclick = (e) => guard(() => runTests([{ ...testDoc(), name: $("testName").value.trim() || S.currentTest || "Unsaved recording" }]), e.target);
  $("applyHealed").onclick = () => guard(async () => {
    const { name, healed } = S.lastHealed || {};
    if (!name) return;
    const fix = (steps) => steps.forEach((s) => {
      const h = healed[s.id];
      if (!h) return;
      const loc = { ...h.locator, unique: true };
      s.alternatives = [loc, ...(s.alternatives || []).filter((a) => !(a.strategy === loc.strategy && a.value === loc.value))];
      s.locator = loc;
    });
    const tests = await libLoad();
    if (tests[name]) {
      fix(tests[name].steps);
      tests[name].updated = (/* @__PURE__ */ new Date()).toISOString();
      await libSave(tests[name]);
    }
    if (S.currentTest === name || !S.currentTest && name === "Unsaved recording") {
      fix(S.steps);
      renderSteps();
      setDirty(!tests[name]);
    }
    $("applyHealed").classList.add("hidden");
    S.lastHealed = null;
    toast("Healed locators saved.");
    renderLibrary();
  });
  async function renderHistory() {
    const runs = await store.get("runs") || [];
    $("runHistory").innerHTML = runs.length ? runs.slice(0, 12).map((r) => `<tr><td>${esc2(r.name)}${r.device ? `<div class="muted small-text">${esc2(r.device)}</div>` : ""}</td><td><span class="st ${r.status}">${r.status === "passed" ? "\u2713 Passed" : "\u2717 Failed"}</span></td><td>${r.passed}/${r.total}</td><td>${(r.duration / 1e3).toFixed(1)} s</td><td>${esc2(ago(r.at))}</td></tr>`).join("") : '<tr><td colspan="5" class="muted">No runs yet.</td></tr>';
  }
  function pin(info, { stayOnTab = false } = {}) {
    S.pinned = info;
    if (S.view === "inspector") return pinInspector(info);
    const inInspector = false;
    if (!stayOnTab) showTab("locators");
    const box = inInspector ? $("inspDetails") : $("inspector");
    if (inInspector) selectTreeRow(info && info.index);
    if (!info || !info.element) {
      box.innerHTML = '<p class="muted empty">No element at that spot.</p>';
      hideBox("sel");
      return;
    }
    placeBox("sel", info.element.bounds, "sel");
    const el = info.element;
    const fw = (inInspector ? $("inspFw").value : $("framework").value) || "wdio";
    const rows = Object.entries(el).filter(([k, v]) => v && k !== "bounds").map(([k, v]) => `<tr><td>${esc2(k)}</td><td>${esc2(v)}</td></tr>`).join("");
    const b = el.bounds;
    const locs = info.alternatives.map((l, i) => {
      const best = l.strategy === info.locator.strategy && l.value === info.locator.value;
      return `<div class="loc${best ? " best" : ""}">
      <div class="head"><span><b>${esc2(l.strategy)}</b> ${best ? '<span class="tag ok">recommended</span>' : ""} <span class="tag ${l.unique ? "ok" : "bad"}">${l.unique ? "unique" : "not unique"}</span></span>
      <span><button class="ghost small" data-copy="${i}">Copy</button><button class="ghost small" data-snip="${i}">Copy code</button></span></div>
      <div class="val">${esc2(l.value)}</div>
      <pre>${esc2((0, import_generators.snippet)(fw, l, el, S.driver ? S.driver.platform : "android"))}</pre></div>`;
    }).join("");
    box.innerHTML = `<div class="insp"><h2>${esc2(info.name)}</h2>
    <span class="muted">Snippets for ${esc2(import_frameworks.default[fw] ? import_frameworks.default[fw].name : fw)} \u2014 change it on the Export tab.</span>
    <table>${rows}<tr><td>bounds</td><td>${b ? `x ${b.x}, y ${b.y}, ${b.w}\xD7${b.h}` : ""}</td></tr></table>
    <h3>Locators</h3>${locs}
    <div class="row gap"><button class="small" id="pinTap">\u{1F446} Tap it</button>${inInspector ? "" : '<button class="small" id="pinVisible">\u2714 Add \u201Cvisible\u201D check</button>'}</div></div>`;
    box.querySelectorAll("[data-copy]").forEach((btn) => btn.onclick = () => copy(info.alternatives[btn.dataset.copy].value));
    box.querySelectorAll("[data-snip]").forEach((btn) => btn.onclick = () => copy((0, import_generators.snippet)(fw, info.alternatives[btn.dataset.snip], el, S.driver.platform)));
    const c = { x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) };
    $("pinTap").onclick = () => guard(() => recordAndDo("tap", info, c));
    if ($("pinVisible")) $("pinVisible").onclick = () => {
      if (S.rec !== "recording") return toast("Start recording first \u2014 checks are added to the recording.", true);
      guard(() => recordAndDo("assertVisible", info, c));
    };
  }
  async function copy(t) {
    await navigator.clipboard.writeText(t).then(() => toast("Copied"), () => toast("Copy failed", true));
  }
  function fillFrameworks() {
    const sel = $("framework");
    for (const [id, f] of Object.entries(import_frameworks.default)) {
      if (!f.template && !AI_FEATURES) continue;
      sel.appendChild(new Option(f.name + (f.template ? "" : "  \xB7 AI"), id));
    }
    sel.onchange = frameworkUI;
    frameworkUI();
  }
  function frameworkUI() {
    const f = import_frameworks.default[$("framework").value];
    $("customFramework").classList.toggle("hidden", $("framework").value !== "custom");
    $("useAI").disabled = !f.template;
    if (!f.template) $("useAI").checked = true;
    if (S.pinned) pin(S.pinned, { stayOnTab: true });
  }
  function codeCtx() {
    const d = S.driver;
    const base = d ? { platform: d.platform, caps: d.caps(), screen: S.shot ? { width: S.shot.width, height: S.shot.height } : d.lastSize } : S.savedCtx;
    if (!base) throw new Error("Connect a device or open a saved test first.");
    return { ...base, appiumUrl: S.settings.appiumUrl || "http://127.0.0.1:4723", testName: $("testName").value.trim() || "Recorded flow" };
  }
  $("generateBtn").onclick = (e) => guard(async () => {
    if (!S.steps.length) throw new Error("Record at least one step first.");
    const framework = $("framework").value, fw = import_frameworks.default[framework];
    const ctx = codeCtx();
    const baseline = fw.template ? import_generators.generators[framework](S.steps, ctx) : null;
    if (!$("useAI").checked && baseline) {
      $("code").value = baseline;
      $("genInfo").textContent = "Generated from template.";
      return;
    }
    if (framework === "custom" && !$("customFramework").value.trim()) throw new Error("Describe the framework you want.");
    $("genInfo").textContent = "Asking AI\u2026";
    try {
      $("code").value = await (0, import_ai.generateWithAI)({
        framework,
        frameworkName: fw.name,
        customFramework: $("customFramework").value.trim(),
        pageObjects: $("pageObjects").checked,
        notes: $("aiNotes").value.trim(),
        ctx,
        steps: S.steps,
        baseline
      }, { provider: S.settings.aiProvider, model: S.settings.aiModel, baseUrl: S.settings.aiBaseUrl, apiKey: S.settings.aiKey });
      $("genInfo").textContent = "Generated with AI \u2014 review before running.";
    } catch (err) {
      $("genInfo").textContent = "";
      throw err;
    }
  }, e.target);
  $("copyCode").onclick = () => copy($("code").value);
  $("downloadCode").onclick = () => {
    const fw = $("framework").value, f = import_frameworks.default[fw];
    const name = $("testName").value.trim() || "Recorded flow";
    const m = fw === "java" && $("code").value.match(/public\s+class\s+(\w+)/);
    download(m ? `${m[1]}.java` : fw === "java" ? `${(0, import_generators.className)(name)}.java` : `${f.prefix || ""}${(0, import_generators.slug)(name)}${f.ext}`, $("code").value);
  };
  $("runScript").onclick = (e) => guard(async () => {
    const code = $("code").value.trim();
    if (!code) throw new Error("Generate code first.");
    if (!S.helper) S.helper = await HelperClient.launch();
    if (!S.helper) {
      renderDownloads();
      $("helperDlg").showModal();
      return;
    }
    const framework = $("framework").value;
    const cmd = $("runCommand").value.trim();
    if (!import_frameworks.default[framework].run && !cmd) throw new Error(`${import_frameworks.default[framework].name} runs inside its own app project. Download the file, or enter a run command.`);
    if (S.driver && (S.driver.kind === "usb" || S.driver.kind === "wireless")) {
      toast(`Releasing the ${S.driver.kind === "wireless" ? "wireless" : "USB"} connection so Appium can use the phone. Reconnect after the run.`);
      await S.driver.disconnect();
      S.driver = null;
      $("screenMsg").textContent = "Device released for the script run. Click Disconnect, then Connect again to keep recording.";
      $("screenMsg").classList.remove("hidden");
    }
    const r = await S.helper.api("POST", "/run", {
      framework,
      code: code + "\n",
      testName: $("testName").value.trim() || "Recorded flow",
      command: cmd || void 0,
      custom: cmd ? { command: cmd, ext: guessExt(framework) } : void 0,
      appiumUrl: S.settings.appiumUrl || "http://127.0.0.1:4723"
    });
    watchRun(r.runId);
  }, e.target);
  function guessExt(fw) {
    if (fw !== "custom") return import_frameworks.default[fw].ext;
    const c = $("customFramework").value.toLowerCase();
    if (c.includes("robot")) return ".robot";
    if (c.includes("python") || c.includes("pytest")) return ".py";
    if (c.includes("js") || c.includes("detox") || c.includes("javascript")) return ".js";
    return ".txt";
  }
  function openLog(title) {
    $("logPanel").classList.remove("hidden");
    $("log").textContent = "";
    logTitle(`${title} \xB7 running`);
  }
  function logTitle(t) {
    $("logTitle").textContent = t;
  }
  function log(line) {
    const l = $("log");
    l.textContent += line + "\n";
    l.scrollTop = l.scrollHeight;
  }
  async function watchRun(id) {
    S.runId = id;
    openLog("Script run");
    let since = 0;
    while (S.runId === id) {
      try {
        const r = await S.helper.api("GET", `/run?id=${id}&since=${since}`);
        since = r.total;
        r.logs.forEach((x) => log(x.line));
        if (r.status !== "running") {
          logTitle(`Script run \xB7 ${r.status}`);
          break;
        }
      } catch (e) {
        log(e.message);
        break;
      }
      await sleep(500);
    }
  }
  $("stopRun").onclick = () => S.runId && S.helper && S.helper.api("POST", "/run/stop", { id: S.runId }).catch(() => {
  });
  $("closeLog").onclick = () => {
    $("logPanel").classList.add("hidden");
    S.runId = null;
  };
  function aiSettings() {
    const st = { provider: S.settings.aiProvider, model: S.settings.aiModel, baseUrl: S.settings.aiBaseUrl, apiKey: S.settings.aiKey };
    if ((st.provider || "anthropic") === "anthropic" && !st.apiKey) {
      throw new Error("Add your AI API key in \u2699 Settings first (Anthropic, an OpenAI-compatible server, or local Ollama).");
    }
    return st;
  }
  async function aiImage() {
    if (!S.shot) return void 0;
    const img = new Image();
    img.src = S.live ? (await S.driver.screenshot()).url : S.shot.url;
    await img.decode();
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return { mediaType: "image/jpeg", data: c.toDataURL("image/jpeg", 0.8).split(",")[1] };
  }
  var appName = () => S.driver && S.driver.app && S.driver.app.appPackage || "";
  async function ensureScreen() {
    if (!S.driver) throw new Error("Connect a device first.");
    if (!S.xml || !S.shot) await refresh();
    if (!S.xml) throw new Error("Could not read the screen. Click \u27F3 and try again.");
  }
  $("aiSuggest").onclick = (e) => guard(async () => {
    const settings = aiSettings();
    await ensureScreen();
    const box = $("aiSuggestions");
    box.innerHTML = '<p class="muted">Looking at the screen\u2026</p>';
    try {
      const r = await (0, import_agent.suggestTestCases)(settings, { xml: S.xml, image: await aiImage(), focus: $("aiGoal").value.trim(), app: appName() });
      renderSuggestions(r);
    } catch (err) {
      box.innerHTML = "";
      throw err;
    }
  }, e.target);
  function renderSuggestions(r) {
    const box = $("aiSuggestions");
    const cases = r.testCases || [];
    box.innerHTML = `<h3>${esc2(r.screen || "This screen")} \u2014 ${cases.length} suggested test case${cases.length === 1 ? "" : "s"}</h3>`;
    cases.forEach((tc) => {
      const card = document.createElement("div");
      card.className = "tc-card";
      card.innerHTML = `<h4>${esc2(tc.title)}</h4>
      <span class="badge-s ${esc2(tc.type)}">${esc2(tc.type || "test")}</span><span class="badge-s ${esc2(tc.priority)}">${esc2(tc.priority || "")}</span>
      ${tc.preconditions ? `<div class="muted small-text" style="margin-top:6px">Preconditions: ${esc2(tc.preconditions)}</div>` : ""}
      <ol>${(tc.steps || []).map((st) => `<li>${esc2(st.action)}${st.expected ? ` <span>\u2192 ${esc2(st.expected)}</span>` : ""}</li>`).join("")}</ol>
      <div class="row gap wrap"><button class="primary small" data-a="run">\u25B6 Run &amp; record</button><button class="small" data-a="use">Use as test case</button><button class="ghost small" data-a="copy">Copy</button></div>`;
      card.querySelector('[data-a="run"]').onclick = () => {
        $("aiGoal").value = `${tc.title}
${(tc.steps || []).map((st, i) => `${i + 1}. ${st.action}${st.expected ? ` \u2014 expect: ${st.expected}` : ""}`).join("\n")}`;
        $("aiRun").click();
      };
      card.querySelector('[data-a="use"]').onclick = () => {
        S.testCase = { title: tc.title, objective: "", preconditions: tc.preconditions || "", testData: "", steps: tc.steps || [], tags: [tc.type, tc.priority].filter(Boolean) };
        renderTestCase();
        showTab("testcase");
      };
      card.querySelector('[data-a="copy"]').onclick = () => copy((0, import_agent.toMarkdown)({ title: tc.title, preconditions: tc.preconditions, steps: tc.steps }));
      box.appendChild(card);
    });
  }
  function aiLive(html) {
    const b = $("aiLive");
    b.classList.remove("hidden");
    b.innerHTML = html;
  }
  function aiLog(line) {
    S.agent.log.push(line);
    const l = $("aiLive").querySelector(".log");
    if (l) {
      l.textContent = S.agent.log.join("\n");
      l.scrollTop = l.scrollHeight;
    }
  }
  function aiPanel(now, thought) {
    aiLive(`<div class="row"><b>\u2728 AI is running the test</b><button id="aiStop" class="ghost small danger">\u25A0 Stop</button></div>
    <div class="now">${esc2(now)}</div>${thought ? `<div class="thought">${esc2(thought)}</div>` : ""}
    <div id="aiConfirmBox"></div><div class="log"></div>`);
    $("aiStop").onclick = () => {
      if (S.agent) S.agent.stop = true;
    };
    const l = $("aiLive").querySelector(".log");
    l.textContent = S.agent.log.join("\n");
    l.scrollTop = l.scrollHeight;
  }
  function askApproval(label) {
    return new Promise((resolve) => {
      $("aiConfirmBox").innerHTML = `<div class="confirm"><button class="primary small" data-v="run">Run: ${esc2(label)}</button><button class="small" data-v="skip">Skip</button><button class="ghost small danger" data-v="stop">Stop</button></div>`;
      $("aiConfirmBox").querySelectorAll("button").forEach((b) => b.onclick = () => {
        $("aiConfirmBox").innerHTML = "";
        resolve(b.dataset.v);
      });
    });
  }
  var needsRef = (a) => ["tap", "type", "assertVisible", "assertText"].includes(a);
  $("aiRun").onclick = (e) => guard(async () => {
    const goal = $("aiGoal").value.trim();
    if (!goal) throw new Error("Describe the test first, or click \u201CSuggest test cases for this screen\u201D.");
    if (S.agent) throw new Error("The AI is already running.");
    const settings = aiSettings();
    await ensureScreen();
    const max = Math.max(1, Math.min(60, Number($("aiMax").value) || 20));
    const startIndex = S.steps.length;
    if (!$("testName").value.trim()) $("testName").value = goal.split("\n")[0].slice(0, 80);
    S.agent = { stop: false, log: [] };
    const history = [];
    let outcome = "stopped", reason = "";
    let bad = 0;
    try {
      for (let i = 0; i < max; i++) {
        if (S.agent.stop) {
          outcome = "stopped";
          break;
        }
        aiPanel(`Step ${i + 1}: looking at the screen\u2026`);
        const xml = S.xml;
        const a = await (0, import_agent.nextAction)(settings, { goal, history, xml, image: await aiImage(), app: appName() });
        if (S.agent.stop) {
          outcome = "stopped";
          break;
        }
        if (a.action === "done") {
          outcome = "done";
          S.testCase = a.testCase && a.testCase.steps ? a.testCase : (0, import_agent.templateTestCase)(S.steps.slice(startIndex), $("testName").value, appName());
          aiLog(`\u2713 Done: ${a.thought || "goal completed"}`);
          break;
        }
        if (a.action === "fail") {
          outcome = "failed";
          reason = a.reason || a.thought || "The AI could not complete the goal.";
          aiLog(`\u2717 ${reason}`);
          break;
        }
        const info = a.ref ? (0, import_source2.refInfo)(xml, a.ref) : null;
        if (needsRef(a.action) && !info) {
          history.push({ label: `${a.action} ${a.ref || ""}`, result: `invalid ref ${a.ref}; choose one from the current list` });
          aiLog(`\u2026 AI picked an unknown element (${a.ref}), asking again`);
          if (++bad >= 3) {
            outcome = "failed";
            reason = "The AI kept choosing elements that are not on the screen.";
            break;
          }
          continue;
        }
        const b = info && info.element.bounds;
        const p = b ? { x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) } : null;
        const extra = a.action === "type" ? { text: String(a.text ?? "") } : a.action === "swipe" ? { direction: ["up", "down", "left", "right"].includes(a.direction) ? a.direction : "up" } : a.action === "wait" ? { ms: Math.min(Number(a.ms) || 1e3, 1e4) } : {};
        const label = labelFor(a.action, info, { ...extra, text: a.action === "assertText" ? a.text : extra.text, ...p || {} });
        aiPanel(`Step ${i + 1}: ${label}`, a.thought);
        if (b) placeBox("sel", b, "sel");
        if ($("aiConfirm").checked) {
          const v = await askApproval(label);
          if (v === "stop") {
            outcome = "stopped";
            break;
          }
          if (v === "skip") {
            history.push({ label, result: "skipped by the user \u2014 choose a different action" });
            aiLog(`\u21B7 skipped: ${label}`);
            continue;
          }
        }
        if (a.action === "assertVisible") {
          await recordAndDo("assertVisible", info, p);
        } else if (a.action === "assertText") {
          const actual = info.element.text || info.element.label || info.element.value || info.element.desc || info.element.name || "";
          const want = String(a.text || actual);
          if (!actual.includes(want)) {
            outcome = "failed";
            reason = `Check failed: expected ${info.name} to contain "${want}" but it shows "${actual}".`;
            aiLog(`\u2717 ${reason}`);
            break;
          }
          await recordAndDo("assertText", info, p, { text: want });
        } else {
          await recordAndDo(a.action, info, p, extra);
        }
        history.push({ label, result: "ok" });
        aiLog(`\u2713 ${label}`);
        bad = 0;
        const last = history.slice(-3).map((h) => h.label);
        if (last.length === 3 && last.every((l) => l === last[0]) && !/^Verify|^Wait|^Swipe/.test(last[0])) {
          outcome = "failed";
          reason = "The AI repeated the same action three times without progress.";
          break;
        }
        if (i === max - 1) {
          outcome = "failed";
          reason = `Reached the limit of ${max} steps.`;
        }
      }
    } finally {
      const n = S.steps.length - startIndex;
      hideBox("sel");
      const msgs = {
        done: `\u2705 Done \u2014 recorded ${n} step${n === 1 ? "" : "s"} and wrote the test case.`,
        failed: `\u26A0 Stopped after ${n} recorded step${n === 1 ? "" : "s"}: ${reason}`,
        stopped: `\u25A0 Stopped by you after ${n} recorded step${n === 1 ? "" : "s"}.`
      };
      aiLive(`<b>${esc2(msgs[outcome] || "")}</b>
      <div class="row gap wrap" style="margin-top:8px"><button class="small" id="aiSeeSteps">See steps</button>
      ${S.testCase ? '<button class="small" id="aiSeeTc">See test case</button>' : '<button class="small" id="aiMakeTc">Create test case</button>'}
      <button class="small" id="aiSeeCode">Generate code \u2192</button><button class="small" id="aiReplay">\u25B6 Replay</button></div>
      <div class="log"></div>`);
      const liveLog = $("aiLive")?.querySelector(".log");
      if (liveLog && S.agent) liveLog.textContent = S.agent.log.join("\n");
      S.agent = null;
      $("aiSeeSteps").onclick = () => showTab("recorder");
      if ($("aiSeeTc")) $("aiSeeTc").onclick = () => showTab("testcase");
      if ($("aiMakeTc")) $("aiMakeTc").onclick = () => {
        showTab("testcase");
        $("tcCreate").click();
      };
      $("aiSeeCode").onclick = () => {
        showTab("code");
        $("generateBtn").click();
      };
      $("aiReplay").onclick = () => {
        showTab("recorder");
        $("runCurrent").click();
      };
      renderTestCase();
    }
  }, e.target);
  $("stepsToTestCase").onclick = () => {
    showTab("testcase");
    $("tcCreate").click();
  };
  $("tcCreate").onclick = (e) => guard(async () => {
    if (!S.steps.length) throw new Error("Record some steps first.");
    const name = $("testName").value.trim() || "Recorded flow";
    if ($("tcUseAI").checked) {
      const settings = aiSettings();
      $("tcView").innerHTML = '<p class="muted">Writing the test case\u2026</p>';
      try {
        const image = S.driver && S.shot ? await aiImage() : void 0;
        S.testCase = await (0, import_agent.writeTestCase)(settings, { steps: S.steps, name, app: appName(), image, xml: S.driver ? S.xml : null });
      } catch (err) {
        renderTestCase();
        throw err;
      }
    } else {
      S.testCase = (0, import_agent.templateTestCase)(S.steps, name, appName());
    }
    renderTestCase();
  }, e.target);
  function renderTestCase() {
    const tc = S.testCase;
    $("tcActions").classList.toggle("hidden", !tc);
    if (!tc) return;
    const meta = (k, label) => `<div class="meta"><b>${label}:</b> <span contenteditable="true" data-k="${k}">${esc2(tc[k] || "")}</span></div>`;
    $("tcView").innerHTML = `<div class="tcdoc">
    <h2 contenteditable="true" data-k="title">${esc2(tc.title || "Test case")}</h2>
    ${meta("objective", "Objective")}${meta("preconditions", "Preconditions")}${meta("testData", "Test data")}
    <table><thead><tr><th style="width:36px">#</th><th>Action</th><th>Expected result</th><th style="width:30px"></th></tr></thead><tbody>
    ${(tc.steps || []).map((st, i) => `<tr><td>${i + 1}</td><td contenteditable="true" data-i="${i}" data-f="action">${esc2(st.action)}</td><td contenteditable="true" data-i="${i}" data-f="expected">${esc2(st.expected)}</td><td><button class="ghost small" data-del="${i}" title="Remove">\u2715</button></td></tr>`).join("")}
    </tbody></table>
    <button class="ghost small" id="tcAddRow">+ Add step</button>
    ${meta("postconditions", "Postconditions")}
    <div class="meta"><b>Tags:</b> <span contenteditable="true" data-k="tags">${esc2((tc.tags || []).join(", "))}</span></div></div>`;
    $("tcView").querySelectorAll("[data-k]").forEach((el) => el.onblur = () => {
      tc[el.dataset.k] = el.dataset.k === "tags" ? el.textContent.split(",").map((t) => t.trim()).filter(Boolean) : el.textContent.trim();
    });
    $("tcView").querySelectorAll("[data-f]").forEach((el) => el.onblur = () => {
      tc.steps[el.dataset.i][el.dataset.f] = el.textContent.trim();
    });
    $("tcView").querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      tc.steps.splice(Number(b.dataset.del), 1);
      renderTestCase();
    });
    $("tcAddRow").onclick = () => {
      tc.steps.push({ action: "", expected: "" });
      renderTestCase();
    };
  }
  var tcFile = () => (0, import_generators.slug)(S.testCase && S.testCase.title || $("testName").value || "test_case");
  $("tcCopyMd").onclick = () => copy((0, import_agent.toMarkdown)(S.testCase));
  $("tcDownloadMd").onclick = () => download(`${tcFile()}.md`, (0, import_agent.toMarkdown)(S.testCase));
  $("tcDownloadCsv").onclick = () => download(`${tcFile()}.csv`, (0, import_agent.toCSV)(S.testCase));
  $("tcToCode").onclick = () => {
    showTab("code");
    if (S.steps.length) $("generateBtn").click();
  };
  S.view = "recorder";
  S.inspTool = "select";
  function setView(v) {
    if (v === S.view) return;
    if (v === "inspector" && S.rec !== "idle") return toast("Stop recording before switching to the Inspector.", true);
    if (v === "inspector" && S.running) return toast("Wait for the run to finish.", true);
    S.view = v;
    document.body.classList.toggle("view-inspector", v === "inspector");
    updateCursor();
    document.querySelectorAll("#viewSwitch button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    if (v === "inspector") {
      document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === "tab-inspector"));
      renderTree();
      if (S.pinned) pin(S.pinned);
    } else {
      showTab("recorder");
    }
    store.set("view", v);
  }
  document.querySelectorAll("#viewSwitch button").forEach((b) => b.onclick = () => setView(b.dataset.view));
  function setInspTool(t) {
    S.inspTool = t;
    updateCursor();
    document.querySelectorAll("#inspModes button").forEach((x) => x.classList.toggle("active", x.dataset.tool === t));
    document.querySelectorAll("#iTools button").forEach((x) => x.classList.toggle("active", x.dataset.itool === t));
  }
  document.querySelectorAll("#inspModes button").forEach((b) => b.onclick = () => setInspTool(b.dataset.tool));
  document.querySelectorAll("#iTools button").forEach((b) => b.onclick = () => setInspTool(b.dataset.itool));
  $("iBack").onclick = () => guard(() => recordAndDo("back", null, null));
  $("iRefresh").onclick = () => $("refreshBtn").click();
  S.collapsed = /* @__PURE__ */ new Set();
  S.treeXml = null;
  function renderTree() {
    const box = $("tree");
    if (!S.xml) {
      box.innerHTML = `<div class="tr muted">${S.reading ? "Reading the screen\u2026" : "No screen layout yet."}</div>`;
      $("treeCount").textContent = "";
      return;
    }
    if (S.treeXml !== S.xml) {
      const n = (0, import_source2.treeRows)(S.xml).length;
      if (S.treeLen !== n) S.collapsed = /* @__PURE__ */ new Set();
      S.treeXml = S.xml;
      S.treeLen = n;
    }
    const q = $("treeSearch").value.trim().toLowerCase();
    const rows = (0, import_source2.treeRows)(S.xml);
    const tagHtml = (r) => `<span class="br">&lt;</span><span class="tg">${esc2(r.tag)}</span>${r.keys.map(([k, v]) => ` <span class="an">${esc2(k)}</span>=<span class="av">"${esc2(v.length > 60 ? v.slice(0, 57) + "\u2026" : v)}"</span>`).join("")}<span class="br">&gt;</span>`;
    let html = "";
    let shown = 0;
    if (q) {
      for (const r of rows) if (r.search.includes(q)) {
        shown++;
        if (shown <= 1500) html += `<div class="tr" data-i="${r.index}" style="padding-left:6px"><span class="tw"></span>${tagHtml(r)}</div>`;
      }
      $("treeCount").textContent = `(${shown} of ${rows.length})`;
    } else {
      let hideBelow = Infinity;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r.depth > hideBelow) continue;
        hideBelow = Infinity;
        const kids = rows[i + 1] && rows[i + 1].depth > r.depth;
        const closed2 = S.collapsed.has(r.index);
        if (closed2) hideBelow = r.depth;
        shown++;
        if (shown <= 2500) html += `<div class="tr" data-i="${r.index}" style="padding-left:${4 + r.depth * 14}px"><span class="tw" ${kids ? `data-tw="${r.index}"` : ""}>${kids ? closed2 ? "\u25B8" : "\u25BE" : ""}</span>${tagHtml(r)}</div>`;
      }
      $("treeCount").textContent = `(${rows.length})`;
    }
    box.innerHTML = html || '<div class="tr muted">No matching elements.</div>';
    if (S.pinned && S.pinned.index != null) selectTreeRow(S.pinned.index, false, false);
  }
  function revealInTree(index) {
    if (!S.xml || index == null) return;
    const rows = (0, import_source2.treeRows)(S.xml);
    let d = rows[index] ? rows[index].depth : 0;
    for (let i = index - 1; i >= 0 && d > 0; i--) if (rows[i].depth < d) {
      S.collapsed.delete(rows[i].index);
      d = rows[i].depth;
    }
  }
  function selectTreeRow(index, scroll = true, reveal = true) {
    document.querySelectorAll("#tree .tr.sel").forEach((r) => r.classList.remove("sel"));
    if (index == null) return;
    let row = document.querySelector(`#tree .tr[data-i="${index}"]`);
    if (!row && reveal && !$("treeSearch").value.trim()) {
      revealInTree(index);
      renderTree();
      row = document.querySelector(`#tree .tr[data-i="${index}"]`);
    }
    if (row) {
      row.classList.add("sel");
      if (scroll) row.scrollIntoView({ block: "nearest" });
    }
  }
  $("tree").addEventListener("mouseover", (e) => {
    const r = e.target.closest(".tr[data-i]");
    if (!r || !S.xml) return;
    const row = (0, import_source2.treeRows)(S.xml)[Number(r.dataset.i)];
    if (row && row.bounds) placeBox("hover", row.bounds);
  });
  $("tree").addEventListener("mouseleave", () => hideBox("hover"));
  $("tree").addEventListener("click", (e) => {
    const tw = e.target.closest("[data-tw]");
    if (tw) {
      const i = Number(tw.dataset.tw);
      S.collapsed.has(i) ? S.collapsed.delete(i) : S.collapsed.add(i);
      renderTree();
      return;
    }
    const r = e.target.closest(".tr[data-i]");
    if (!r || !S.xml) return;
    pin((0, import_source2.nodeInfo)(S.xml, Number(r.dataset.i)));
  });
  $("treeExpand").onclick = () => {
    S.collapsed = /* @__PURE__ */ new Set();
    renderTree();
  };
  $("treeCollapse").onclick = () => {
    if (!S.xml) return;
    const rows = (0, import_source2.treeRows)(S.xml);
    S.collapsed = new Set(rows.filter((r, i) => r.depth >= 1 && rows[i + 1] && rows[i + 1].depth > r.depth).map((r) => r.index));
    renderTree();
  };
  $("treeSearch").oninput = () => renderTree();
  function pinInspector(info) {
    const box = $("inspDetails");
    if (!info || !info.element) {
      box.innerHTML = '<p class="muted empty">No element at that spot.</p>';
      hideBox("sel");
      selectTreeRow(null);
      return;
    }
    selectTreeRow(info.index);
    placeBox("sel", info.element.bounds, "sel");
    const el = info.element;
    const platform = S.driver ? S.driver.platform : info.platform;
    const fw = $("inspFw").value || "wdio";
    const b = el.bounds;
    const c = b ? { x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) } : null;
    if (S.pickLoc == null || S.pickLocFor !== info) {
      S.pickLoc = 0;
      S.pickLocFor = info;
    }
    const alts = info.alternatives;
    const findRows = alts.map((l, i) => {
      const best = l.strategy === info.locator.strategy && l.value === info.locator.value;
      return `<tr class="pick${i === S.pickLoc ? " on" : ""}" data-loc="${i}"><td>${esc2(l.strategy)}<br>${best ? '<span class="tag ok">recommended</span>' : ""}<span class="tag ${l.unique ? "ok" : "bad"}">${l.unique ? "unique" : "not unique"}</span></td>
      <td><button class="ghost ai-copy" data-copy="${i}" title="Copy selector">Copy</button>${esc2(l.value)}</td></tr>`;
    }).join("");
    const raw = info.raw ? info.raw.attrs : {};
    const attrRows = Object.entries(raw).map(([k, v]) => `<tr><td>${esc2(k)}</td><td>${esc2(v)}</td></tr>`).join("");
    const sel = alts[S.pickLoc] || info.locator;
    const code = (0, import_generators.snippet)(fw, sel, el, platform);
    const editable = isEditable(info);
    box.innerHTML = `
    <div class="ai-title">&lt;${esc2(info.raw ? info.raw.tag : el.class)}&gt;</div>
    <div class="ai-actions">
      <button class="small" id="aTap" title="Tap the element on the phone">\u{1F446} Tap</button>
      <input id="aKeys" placeholder="${editable ? "Text to send" : "Text to send (for text fields)"}" />
      <button class="small" id="aSend" title="Type the text into the element">\u2328 Send Keys</button>
      <button class="small" id="aClear" title="Clear the element's text">\u232B Clear</button>
      <button class="ghost small" id="aCopyAttrs" title="Copy all attributes as JSON">\u{1F4CB} Copy Attributes</button>
    </div>
    <div class="ai-sub"><span>Find By</span></div>
    <table class="ai-table"><thead><tr><th>Find By</th><th>Selector</th></tr></thead><tbody>${findRows}</tbody></table>
    <div class="ai-sub"><span>Code \xB7 ${esc2(import_frameworks.default[fw] ? import_frameworks.default[fw].name : fw)}</span><button class="ghost small" id="aCopyCode">Copy</button></div>
    <div class="ai-code"><pre>${esc2(code)}</pre></div>
    <div class="ai-sub"><span>Attributes</span></div>
    <table class="ai-table"><thead><tr><th>Attribute</th><th>Value</th></tr></thead><tbody>${attrRows}</tbody></table>`;
    box.querySelectorAll("[data-copy]").forEach((btn) => btn.onclick = (e) => {
      e.stopPropagation();
      copy(alts[btn.dataset.copy].value);
    });
    box.querySelectorAll("tr[data-loc]").forEach((tr) => tr.onclick = () => {
      S.pickLoc = Number(tr.dataset.loc);
      pinInspector(info);
    });
    $("aCopyCode").onclick = () => copy(code);
    $("aCopyAttrs").onclick = () => copy(JSON.stringify(raw, null, 2));
    $("aTap").onclick = () => c && guard(() => recordAndDo("tap", info, c));
    const send = () => {
      const t = $("aKeys").value;
      if (!t) return toast("Type the text to send first.", true);
      if (c) guard(() => recordAndDo("type", info, c, { text: t }));
    };
    $("aSend").onclick = send;
    $("aKeys").onkeydown = (e) => {
      if (e.key === "Enter") send();
    };
    $("aClear").onclick = () => c && guard(async () => {
      const len = ((el.text || "") === (el.hint || "") ? 0 : (el.text || "").length) + 2;
      setBusy(true);
      try {
        await S.driver.tap(c.x, c.y);
        await sleep(250);
        if (S.driver.clearText) await S.driver.clearText(len);
        else await S.driver.typeEl(info.locator, "");
      } finally {
        setBusy(false);
      }
      await refresh();
    });
  }
  $("iSearch").onclick = () => {
    if (!S.xml) return toast("No page source yet.", true);
    $("sStrategy").value = S.driver && S.driver.platform === "ios" ? "accessibility id" : "id";
    $("sResults").innerHTML = "";
    $("searchDlg").showModal();
    $("sSelector").focus();
  };
  $("sGo").onclick = () => {
    const loc = { strategy: $("sStrategy").value, value: $("sSelector").value.trim() };
    const out = $("sResults");
    if (!loc.value) return;
    let idx;
    try {
      idx = locateIndexes(S.xml, loc, S.driver ? S.driver.platform : "android");
    } catch (e) {
      out.innerHTML = `<div class="warn">${esc2(e.message)}</div>`;
      return;
    }
    const rows = (0, import_source2.treeRows)(S.xml);
    out.innerHTML = `<div class="muted">${idx.length} element${idx.length === 1 ? "" : "s"} found</div>` + idx.slice(0, 200).map((i) => {
      const r = rows[i];
      return `<div class="res" data-i="${i}">&lt;${esc2(r.tag)}${r.keys.map(([k, v]) => ` ${esc2(k)}="${esc2(v.slice(0, 40))}"`).join("")}&gt;</div>`;
    }).join("");
    out.querySelectorAll(".res").forEach((d) => {
      d.onmouseenter = () => {
        const r = rows[d.dataset.i];
        if (r.bounds) placeBox("hover", r.bounds);
      };
      d.onclick = () => {
        $("searchDlg").close();
        pin((0, import_source2.nodeInfo)(S.xml, Number(d.dataset.i)));
      S.xmlSelected = Number(d.dataset.i);
      selectXmlRow(S.xmlSelected);
      };
    });
  };
  $("sSelector").onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      $("sGo").click();
    }
  };
  $("inspFw").onchange = () => {
    $("framework").value = $("inspFw").value;
    store.set("inspFw", $("inspFw").value);
    if (S.pinned) pin(S.pinned);
  };
  $("copyXml").onclick = () => {
    if (!S.xml) return toast("No page source yet.", true);
    copy(S.xml);
  };
  S.xmlCollapsed = /* @__PURE__ */ new Set();
  function renderXmlTree() {
    const box = $("xmlSource");
    if (!box) return;
    if (!S.xml) {
      box.innerHTML = `<div class="tr muted">${S.reading ? "Reading the screen…" : "No page layout yet."}</div>`;
      return;
    }
    const doc = new DOMParser().parseFromString(S.xml, "application/xml");
    if (doc.querySelector("parsererror")) {
      box.textContent = S.xml;
      return;
    }
    const order = { value: 0 };
    const render = (node, depth, path) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return "";
      const index = order.value++;
      const children = [...node.children];
      const hasChildren = children.length > 0;
      const attrs = [...node.attributes].map((a) => ` <span class="an">${esc2(a.name)}</span>=<span class="av">&quot;${esc2(a.value)}&quot;</span>`).join("");
      const key = path.join(".");
      const closed = S.xmlCollapsed.has(key);
      const open = `<div class="tr xml-tr" data-i="${index}" data-xml-path="${esc2(key)}" style="padding-left:${4 + depth * 14}px"><span class="tw" ${hasChildren ? `data-xml-toggle="${esc2(key)}"` : ""}>${hasChildren ? closed ? "▶" : "▼" : ""}</span><span class="br">&lt;</span><span class="tg">${esc2(node.tagName)}</span>${attrs}${hasChildren || node.textContent.trim() ? "&gt;" : " /&gt;"}</div>`;
      if (closed) return open;
      const body = children.map((child, childIndex) => render(child, depth + 1, path.concat(childIndex))).join("");
      return open + body + (hasChildren || node.textContent.trim() ? `<div class="tr xml-close" style="padding-left:${4 + depth * 14}px"><span class="tw"></span><span class="br">&lt;/${esc2(node.tagName)}&gt;</span></div>` : "");
    };
    box.innerHTML = render(doc.documentElement, 0, [0]);
    if (S.xmlSelected != null) selectXmlRow(S.xmlSelected, false);
  }
  function selectXmlRow(index, scroll = true) {
    document.querySelectorAll("#xmlSource .xml-tr.sel").forEach((r) => r.classList.remove("sel"));
    if (index == null) return;
    const row = $("xmlSource").querySelector(`.xml-tr[data-i="${index}"]`);
    if (row) {
      row.classList.add("sel");
      if (scroll) row.scrollIntoView({ block: "nearest" });
    }
  }
  function expandXmlAll() {
    S.xmlCollapsed = /* @__PURE__ */ new Set();
  }
  function collapseXmlAll() {
    if (!S.xml) return;
    const doc = new DOMParser().parseFromString(S.xml, "application/xml");
    S.xmlCollapsed = new Set([...doc.querySelectorAll("*")].filter((node) => node.children.length).map((node) => {
      const path = [];
      let current = node;
      while (current && current.parentElement) {
        path.unshift([...current.parentElement.children].indexOf(current));
        current = current.parentElement;
      }
      return [0, ...path].join(".");
    }));
  }
  $("xmlSource").addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-xml-toggle]");
    if (toggle) {
      const key = toggle.dataset.xmlToggle;
      S.xmlCollapsed.has(key) ? S.xmlCollapsed.delete(key) : S.xmlCollapsed.add(key);
      renderXmlTree();
      return;
    }
    const row = e.target.closest(".xml-tr[data-i]");
    if (row && S.xml) {
      const index = Number(row.dataset.i);
      S.xmlSelected = index;
      pin((0, import_source2.nodeInfo)(S.xml, index));
      selectTreeRow(index, true, true);
      selectXmlRow(index);
    }
  });
  $("xmlSource").addEventListener("mouseover", (e) => {
    const row = e.target.closest(".xml-tr[data-i]");
    if (!row || !S.xml) return;
    const info = (0, import_source2.nodeInfo)(S.xml, Number(row.dataset.i));
    if (info?.element?.bounds) placeBox("hover", info.element.bounds);
  });
  $("treeExpand").onclick = () => {
    expandXmlAll();
    S.collapsed = /* @__PURE__ */ new Set();
    renderTree();
    if (!$("xmlSource")) return;
    if (!$("xmlSource").classList.contains("hidden")) renderXmlTree();
  };
  $("treeCollapse").onclick = () => {
    collapseXmlAll();
    if (S.xml) {
      const rows = (0, import_source2.treeRows)(S.xml);
      S.collapsed = new Set(rows.filter((r, i) => r.depth >= 1 && rows[i + 1] && rows[i + 1].depth > r.depth).map((r) => r.index));
    }
    renderTree();
    if (!$("xmlSource")) return;
    if (!$("xmlSource").classList.contains("hidden")) renderXmlTree();
  };
  $("xmlSource").addEventListener("mouseleave", () => hideBox("hover"));
  $("showXml").onclick = () => {
    const source = $("xmlSource");
    if (!source) return;
    const showing = source.classList.toggle("hidden");
    $("tree").classList.toggle("hidden", !showing);
    $("showXml").setAttribute("aria-expanded", String(showing));
    $("showXml").textContent = showing ? "Tree" : "XML";
    if (showing) {
      renderXmlTree();
    }
  };
  $("saveShot").onclick = () => guard(async () => {
    const shot = await S.driver.screenshot();
    const a = document.createElement("a");
    a.href = shot.url;
    a.download = `screen-${(/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-")}.png`;
    a.click();
  });
  function showTab(name) {
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.id === `tab-${name}`));
    if (name === "library") renderLibrary();
    if (name === "run") {
      renderHistory();
      refreshTargets();
    }
    if (name === "devcheck") SIM.renderCheckHeader();
    if (name === "clipboard") updateClipboardUI();
    if (name === "terminal") {
      termSyncModes();
      termRefreshDevices();
    }
  }
  document.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => showTab(b.dataset.tab));
  var SIM = initSimulator({
    $,
    S,
    toast,
    guard,
    esc: esc2,
    sleep,
    store,
    restartLive,
    startLive,
    refresh,
    enterStudio,
    connectUsb,
    makeDemo: () => new DemoDriver(),
    screenGeom,
    showTab,
    HelperDriver
  });
  var PSIM = initPhoneSim({ $, S, toast, guard, esc: esc2, store, enterStudio, connectUsb, SIM, HelperDriver, loadApps });

  // ===== shell terminal =====
  var TERM = {
    mode: "adb",
    transport: null,
    session: "term",
    open: false,
    chunks: [],
    size: 0,
    hist: [],
    at: 0,
    localAck: false,
    usbWarned: false
  };
  var TERM_MAX_CHARS = 30e4;
  function termOut(text) {
    if (!text) return;
    const pre = $("termOut");
    TERM.chunks.push(text);
    TERM.size += text.length;
    let trimmed = false;
    while (TERM.size > TERM_MAX_CHARS && TERM.chunks.length) {
      const over = TERM.size - TERM_MAX_CHARS;
      const first = TERM.chunks[0];
      if (first.length <= over) {
        TERM.chunks.shift();
        TERM.size -= first.length;
      } else {
        TERM.chunks[0] = first.slice(over);
        TERM.size -= over;
      }
      trimmed = true;
    }
    if (trimmed) pre.textContent = TERM.chunks.join("");
    else pre.appendChild(document.createTextNode(text));
    pre.scrollTop = pre.scrollHeight;
  }
  function termStatus(text, cls = "") {
    msg("termStatus", text, cls);
  }
  class TermNativeTransport {
    constructor(mode) {
      this.mode = mode;
      this.client = null;
      this.owns = false;
      this.listening = null;
      this.opened = false;
      this.echo = false;
      this.onData = null;
      this.onExit = null;
    }
    async connect() {
      if (this.client && this.client._closed) {
        this.client = null;
        this.owns = false;
        this.listening = null;
      }
      if (this.client) return this.client;
      if (this.mode === "hdc") {
        const hdc = await hdcEnsureClient();
        if (!hdc) throw new Error("hdc 桥不可用：安装 DevEco Studio 或设置 HDC_PATH，并注册 companion/hdc_bridge.json。");
        this.client = hdc;
      } else if (S.driver && S.driver.kind === "adb" && S.driver.client) {
        this.client = S.driver.client;
      } else {
        const adb = await AdbClient.connect();
        if (!adb) {
          throw new Error(this.mode === "local"
            ? "本机命令需要注册 Native Messaging 桥（companion/adb_bridge.json），只需 Python，无需安装 adb。"
            : "adb 桥不可用：安装 platform-tools，注册 companion/adb_bridge.json 后重新加载扩展。");
        }
        this.client = adb;
        this.owns = true;
      }
      this.listen();
      return this.client;
    }
    listen() {
      if (this.listening === this.client) return;
      this.listening = this.client;
      const client = this.client;
      client.port.onMessage.addListener((m) => {
        if (!m || !m.event || m.id !== TERM.session) return;
        if (m.event === "out") {
          if (this.onData) this.onData(m.text || "");
        } else if (m.event === "exit") {
          this.opened = false;
          TERM.open = false;
          if (TERM.transport === this) TERM.transport = null;
          if (this.onExit) this.onExit(m.code);
        } else if (m.event === "error") {
          if (this.onData) this.onData(`\n[错误] ${m.error || ""}\n`);
        }
      });
      client.port.onDisconnect.addListener(() => {
        if (this.client !== client) return;
        this.client = null;
        this.owns = false;
        this.listening = null;
        this.opened = false;
        if (TERM.transport === this) {
          TERM.transport = null;
          TERM.open = false;
        }
        termStatus("Native 桥已断开，重新输入命令会自动重连。", "err");
      });
    }
    async open(args) {
      const client = await this.connect();
      await client.call("shell_open", args);
      this.opened = true;
    }
    write(text) {
      return this.client.call("shell_write", { id: TERM.session, text });
    }
    async stop() {
      if (this.client && this.opened) await this.client.call("shell_stop", { id: TERM.session }).catch(() => {
      });
      this.opened = false;
    }
    dispose() {
      if (this.client && this.owns) {
        try {
          this.client.close();
        } catch {
        }
      }
      this.client = null;
      this.owns = false;
      this.listening = null;
      this.opened = false;
    }
  }
  class TermUsbTransport {
    constructor(driver) {
      this.driver = driver;
      this.pty = null;
      this.writer = null;
      this.opened = false;
      this.echo = true;
      this.onData = null;
      this.onExit = null;
    }
    async open() {
      const adb = this.driver && this.driver.adb;
      if (!adb) throw new Error("WebUSB 设备未连接：请先在连接页连接手机。");
      this.pty = await adb.subprocess.noneProtocol.pty();
      this.writer = this.pty.input.getWriter();
      this.opened = true;
      this.pty.exited.then(() => {
        this.opened = false;
        if (TERM.transport === this) {
          TERM.transport = null;
          TERM.open = false;
        }
        if (this.onExit) this.onExit(0);
      }).catch(() => {
      });
      this.read();
    }
    async read() {
      const reader = this.pty.output.pipeThrough(new TextDecoderStream()).getReader();
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value && this.onData) this.onData(value);
        }
      } catch {
      }
    }
    write(text) {
      return this.writer.write(new TextEncoder().encode(text));
    }
    sigint() {
      return this.pty ? this.pty.sigint() : Promise.resolve();
    }
    async stop() {
      if (!this.pty) return;
      try {
        await this.pty.kill();
      } catch {
      }
      this.opened = false;
      this.pty = null;
      this.writer = null;
    }
    dispose() {
      this.stop();
    }
  }
  function termModeLabel(mode) {
    if (mode === "usb") return "设备 shell（WebUSB 直连）";
    if (mode === "local") return "本机命令";
    if (mode === "hdc") return "hdc shell";
    return "adb shell";
  }
  function termSyncModes() {
    const sel = $("termMode");
    const usb = S.driver && S.driver.kind === "usb" ? S.driver : null;
    const existing = sel.querySelector('option[value="usb"]');
    if (usb) {
      const label = `设备 shell（WebUSB 直连 · ${usb.serial || "USB"}）`;
      if (existing) existing.textContent = label;
      else sel.insertBefore(new Option(label, "usb"), sel.firstChild);
      if (TERM.mode === "adb" || TERM.mode === "hdc") TERM.mode = "usb";
    } else {
      if (existing) existing.remove();
      if (TERM.mode === "usb") TERM.mode = "adb";
    }
    sel.value = TERM.mode;
  }
  function termMakeTransport() {
    if (TERM.mode === "usb") {
      if (!S.driver || S.driver.kind !== "usb") throw new Error("当前没有 WebUSB 设备连接：请先在连接页连接手机。");
      return new TermUsbTransport(S.driver);
    }
    return new TermNativeTransport(TERM.mode);
  }
  async function termRefreshDevices(force) {
    const sel = $("termDevice");
    const local = TERM.mode === "local";
    const usb = TERM.mode === "usb";
    sel.classList.toggle("hidden", local || usb);
    $("termCwd").classList.toggle("hidden", !local);
    if (local || usb) return;
    if (!force && !(S.driver && S.driver.client)) {
      sel.innerHTML = '<option value="">— 点“连接”加载设备 —</option>';
      return;
    }
    try {
      let client = S.driver && S.driver.client;
      if (!client) client = TERM.mode === "hdc" ? await hdcEnsureClient() : await AdbClient.connect();
      if (!client) throw new Error("桥不可用：请先注册 Native Messaging 桥。");
      const devices = await client.call("list").catch(() => []);
      const keep = sel.value;
      sel.innerHTML = '<option value="">— 默认设备 —</option>';
      devices.forEach((d) => sel.appendChild(new Option(`${d.serial} (${d.state})`, d.serial)));
      const cur = keep || (S.driver && (S.driver.serial || S.driver.udid)) || "";
      if (cur && devices.some((d) => d.serial === cur)) sel.value = cur;
      else if (devices.length === 1) sel.value = devices[0].serial;
    } catch (e) {
      termStatus(e.message, "err");
    }
  }
  async function termOpen() {
    if (TERM.open && TERM.transport) return true;
    if (TERM.mode === "local" && !TERM.localAck) {
      if (!confirm("本机命令会直接在你的电脑上执行，可能修改或删除文件。确定继续？")) return false;
      TERM.localAck = true;
    }
    const transport = termMakeTransport();
    transport.onData = (text) => termOut(text);
    transport.onExit = () => termOut("\n[会话已结束]\n");
    const args = { id: TERM.session, mode: TERM.mode };
    if (TERM.mode === "local") {
      const cwd = $("termCwd").value.trim();
      if (cwd) args.cwd = cwd;
      store.set("termCwd", cwd).catch(() => {
      });
    } else if (TERM.mode !== "usb") {
      const target = $("termDevice").value;
      if (target) args.target = target;
    }
    await transport.open(args);
    TERM.transport = transport;
    TERM.open = true;
    const label = TERM.mode === "usb" ? `${termModeLabel("usb")} · ${S.driver.serial || ""}`.trim() : TERM.mode === "local" ? termModeLabel("local") : `${termModeLabel(TERM.mode)} · ${args.target || "默认设备"}`;
    termStatus(`已连接：${label}`, "ok");
    return true;
  }
  async function termRun(cmd) {
    if (!await termOpen()) return;
    const transport = TERM.transport;
    if (!transport.echo) termOut(`\n${TERM.mode === "local" ? ">" : "$"} ${cmd}\n`);
    if (TERM.mode === "local" && /^adb(\s|$)/i.test(cmd) && S.driver && S.driver.kind === "usb" && !TERM.usbWarned) {
      TERM.usbWarned = true;
      termOut("[提示] 当前手机被 WebUSB 独占，adb 命令可能看不到设备；需要时先在左侧 Disconnect。\n");
    }
    await transport.write(cmd + (TERM.mode === "local" ? "\r\n" : "\n"));
  }
  async function termStopSession() {
    if (TERM.transport) await TERM.transport.stop().catch(() => {
    });
    TERM.open = false;
  }
  function termDisposeTransport() {
    if (TERM.transport) {
      try {
        TERM.transport.dispose();
      } catch {
      }
    }
    TERM.transport = null;
    TERM.open = false;
    TERM.usbWarned = false;
  }
  $("termConnect").onclick = () => guard(async () => {
    termSyncModes();
    await termStopSession();
    await termRefreshDevices(true);
    await termOpen();
  }, $("termConnect"));
  $("termStop").onclick = () => guard(async () => {
    await termStopSession();
    termOut("\n[已停止]\n");
  }, $("termStop"));
  $("termClear").onclick = () => {
    TERM.chunks = [];
    TERM.size = 0;
    $("termOut").textContent = "";
  };
  $("termMode").onchange = () => {
    (async () => {
      await termStopSession().catch(() => {
      });
      termDisposeTransport();
      TERM.mode = $("termMode").value;
      TERM.chunks = [];
      TERM.size = 0;
      $("termOut").textContent = "";
      store.set("termMode", TERM.mode).catch(() => {
      });
      termStatus(TERM.mode === "local" ? "本机命令会在你的电脑上直接执行。" : TERM.mode === "usb" ? "已选择 WebUSB 直连设备，输入命令即可执行。" : "选择设备后点“连接”。");
      await termRefreshDevices();
    })();
  };
  $("termInput").addEventListener("keydown", async (e) => {
    if (e.ctrlKey && (e.key === "c" || e.key === "C") && TERM.mode === "usb" && TERM.transport && TERM.transport.sigint) {
      e.preventDefault();
      await TERM.transport.sigint().catch(() => {
      });
      return;
    }
    if (e.key === "Enter") {
      const cmd = $("termInput").value.trim();
      if (!cmd) return;
      $("termInput").value = "";
      TERM.hist.push(cmd);
      if (TERM.hist.length > 200) TERM.hist.shift();
      TERM.at = TERM.hist.length;
      store.set("termHistory", TERM.hist).catch(() => {
      });
      try {
        await termRun(cmd);
      } catch (err) {
        termStatus(err.message, "err");
      }
      return;
    }
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    if (!TERM.hist.length) return;
    TERM.at = e.key === "ArrowUp" ? Math.max(0, TERM.at - 1) : Math.min(TERM.hist.length, TERM.at + 1);
    $("termInput").value = TERM.hist[TERM.at] || "";
  });
  (async () => {
    TERM.hist = await store.get("termHistory") || [];
    TERM.at = TERM.hist.length;
    const mode = await store.get("termMode");
    if (mode && $("termMode").querySelector(`option[value="${mode}"]`)) {
      TERM.mode = mode;
      $("termMode").value = mode;
    }
    $("termCwd").value = await store.get("termCwd") || "";
    termSyncModes();
    await termRefreshDevices();
  })();
  // ===== end shell terminal =====

  $("exportJson").onclick = () => {
    if (!S.steps.length) return toast("Nothing recorded yet.", true);
    const d = testDoc();
    download(`${(0, import_generators.slug)(d.name)}.json`, JSON.stringify(d, null, 2));
  };
  if (!AI_FEATURES) {
    $("aiSettings").remove();
    S.settings.aiEnabled = false;
  }
  function applyAiVisibility() {
    if (!AI_FEATURES) S.settings.aiEnabled = false;
    const on = !!S.settings.aiEnabled;
    document.querySelectorAll(".ai-only").forEach((el) => el.classList.toggle("hidden", !on));
    if (!on) {
      $("useAI").checked = false;
      if (["ai", "testcase"].some((t) => $(`tab-${t}`).classList.contains("active"))) showTab("recorder");
    }
    frameworkUI();
  }
  var SETTINGS = ["aiProvider", "aiModel", "aiBaseUrl", "aiKey", "appiumUrl", "sessionServerUrl", "helperUrl", "helperToken"];
  $("settingsBtn").onclick = () => {
    SETTINGS.filter((k) => $(k)).forEach((k) => $(k).value = S.settings[k] || "");
    if (AI_FEATURES) $("aiEnabled").checked = !!S.settings.aiEnabled;
    $("darkTheme").checked = !!S.settings.dark;
    const url = S.helper && S.helper.mcpUrl;
    $("claudeBox").classList.toggle("hidden", !url);
    if (url) $("claudeCmd").textContent = `claude mcp add --transport http mobile-stud ${url}`;
    if (S.helper) S.helper.api("GET", "/health").then((h) => {
      if (h.mcpStdio) $("claudeDesktop").textContent = JSON.stringify({ mcpServers: { "mobile-stud": h.mcpStdio } }, null, 2);
    }).catch(() => {
    });
    $("settingsDlg").showModal();
  };
  $("langBtn").onclick = () => {
    setLang(LANG === "zh" ? "en" : "zh");
  };
  $("copyClaude").onclick = (e) => {
    e.preventDefault();
    copy($("claudeCmd").textContent);
  };
  $("copyClaudeDesktop").onclick = (e) => {
    e.preventDefault();
    copy($("claudeDesktop").textContent);
  };
  function applyTheme(dark) {
    document.body.classList.toggle("dark", !!dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
    }
  }
  $("darkTheme").onchange = (e) => applyTheme(e.target.checked);
  $("settingsDlg").addEventListener("close", async () => {
    if ($("settingsDlg").returnValue !== "save") {
      applyTheme(S.settings.dark);
      return;
    }
    SETTINGS.filter((k) => $(k)).forEach((k) => S.settings[k] = $(k).value.trim());
    S.settings.aiEnabled = AI_FEATURES && $("aiEnabled").checked;
    S.settings.dark = $("darkTheme").checked;
    await store.set("settings", S.settings);
    applyAiVisibility();
    toast("Settings saved");
    if (!S.helper && S.settings.helperUrl) initHelper();
  });
  window.addEventListener("beforeunload", (e) => {
    if (S.dirty && S.steps.length) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  try {
    if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");
  } catch {
  }
  (async () => {
    setLang(LANG);
    Object.assign(S.settings, await store.get("settings") || {});
    applyTheme(S.settings.dark);
    fillFrameworks();
    fillPreviewFrameworks();
    for (const [id, f] of Object.entries(import_frameworks.default)) if (f.template) $("inspFw").appendChild(new Option(f.name, id));
    {
      const f = await store.get("inspFw");
      if (f && import_frameworks.default[f]) $("inspFw").value = f;
    }
    if (await store.get("view") === "inspector") setView("inspector");
    setLive(await store.get("follow") !== false);
    setHomePlatform(await store.get("homePlatform") || "android");
    updateCursor();
    applyAiVisibility();
    renderSteps();
    updateRecUI();
    renderHistory();
    await initHelper();
    renderLibrary();
    autoConnectUsb();
    if (new URLSearchParams(location.search).has("demo")) enterStudio(new DemoDriver());
  })();
  window.__mstud = S;
})();
/*! Bundled license information:

yuv-canvas/src/depower.js:
  (**
   * Convert a ratio into a bit-shift count; for instance a ratio of 2
   * becomes a bit-shift of 1, while a ratio of 1 is a bit-shift of 0.
   *
   * @author Brooke Vibber <bvibber@pobox.com>
   * @copyright 2016-2024
   * @license MIT-style
   *
   * @param {number} ratio - the integer ratio to convert.
   * @returns {number} - number of bits to shift to multiply/divide by the ratio.
   * @throws exception if given a non-power-of-two
   *)

yuv-canvas/src/YCbCr.js:
  (**
   * Basic YCbCr->RGB conversion
   *
   * @author Brooke Vibber <bvibber@pobox.com>
   * @copyright 2014-2024
   * @license MIT-style
   *
   * @param {YUVFrame} buffer - input frame buffer
   * @param {Uint8ClampedArray} output - array to draw RGBA into
   * Assumes that the output array already has alpha channel set to opaque.
   *)
*/
