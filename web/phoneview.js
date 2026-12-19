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
      function screenOf2(device, modeId = "main") {
        const m = modeId && modeId !== "main" && (device.modes || []).find((x) => x.id === modeId) || { dp: device.dp, dpr: device.dpr, px: device.px };
        const width = m.px ? m.px[0] : Math.round(m.dp[0] * m.dpr), height = m.px ? m.px[1] : Math.round(m.dp[1] * m.dpr);
        const hinge = m.hingePx != null ? m.hingePx : m.hinge ? Math.round(m.hinge * m.dpr) : 0;
        return { width, height, density: Math.round(160 * m.dpr), dp: m.dp, dpr: m.dpr, hinge, mode: modeId || "main", label: m.label || "Default screen" };
      }
      function describeScreen(device, modeId) {
        const s = screenOf2(device, modeId);
        return `${s.width}\xD7${s.height} px \xB7 ${s.dp[0]}\xD7${s.dp[1]} ${device.platform === "ios" ? "pt" : "dp"} \xB7 @${+s.dpr.toFixed(3)}x${device.inches ? ` \xB7 ${device.inches}\u2033` : ""}`;
      }
      function findDevice2(id) {
        return DEVICES2.find((d) => d.id === id) || null;
      }
      var QUICK_SET = ["google-pixel-9", "samsung-galaxy-s24", "samsung-galaxy-a15", "samsung-galaxy-z-fold6", "microsoft-surface-duo-2", "generic-small-android-360-640"];
      module.exports = { DEVICES: DEVICES2, screenOf: screenOf2, describeScreen, findDevice: findDevice2, QUICK_SET };
    }
  });

  // extension/src/phoneview.js
  var import_devices = __toESM(require_devices());
  (() => {
    const api = globalThis.browser || globalThis.chrome;
    if (window.top !== window) return;
    if (window.__mtrPhoneView) {
      window.__mtrPhoneView.toggle();
      return;
    }
    const BRANDS = ["Apple", "Google", "Samsung", "Microsoft", "OnePlus", "Xiaomi", "Motorola", "Nothing", "Sony", "Oppo", "Vivo", "Realme", "Huawei", "Generic"];
    const state = { id: "apple-iphone-16", mode: "main", landscape: false, zoom: "fit", url: location.href, open: false };
    let host, root, frame, els = {};
    const devName = (d, m) => `${d.name}${d.modes ? ` \xB7 ${m === "main" ? d.form === "dual" ? "one screen" : "folded" : m === "inner" ? "open" : m}` : ""}`;
    const isIOS = (d) => d.platform === "ios";
    function layout() {
      const d = (0, import_devices.findDevice)(state.id) || (0, import_devices.findDevice)("apple-iphone-16");
      const s = (0, import_devices.screenOf)(d, state.mode);
      let [w, h] = s.dp;
      if (state.landscape) [w, h] = [h, w];
      const ios = isIOS(d), tablet = d.form === "tablet";
      const status = state.landscape && !tablet ? 0 : ios ? d.cutout === "island" ? 54 : d.cutout === "notch" ? 47 : 20 : 28;
      const home = ios && d.cutout !== "none" ? state.landscape ? 21 : 34 : 0;
      const topBar = ios ? tablet ? 50 : 0 : 56;
      const bottomBar = ios && !tablet ? 50 : 0;
      const navBar = !ios ? 16 : 0;
      return { d, s, w, h, ios, tablet, status, home, topBar, bottomBar, navBar, vw: w, vh: h - status - topBar - bottomBar - home - navBar };
    }
    function ua(d) {
      if (isIOS(d)) return d.form === "tablet" ? "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" : "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
      const model = d.generic ? "Mobile" : d.name.replace(/^Galaxy /, "SM-").replace(/[()]/g, "");
      return `Mozilla/5.0 (Linux; Android 15; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 ${d.form === "tablet" ? "" : "Mobile "}Safari/537.36`;
    }
    function options() {
      let html = "";
      for (const b of BRANDS) {
        const list = import_devices.DEVICES.filter((d) => d.brand === b);
        if (!list.length) continue;
        html += `<optgroup label="${b === "Generic" ? "Common sizes" : b}">`;
        for (const d of list) for (const m of ["main", ...(d.modes || []).map((x) => x.id)]) {
          html += `<option value="${d.id}|${m}">${devName(d, m)}</option>`;
        }
        html += "</optgroup>";
      }
      return html;
    }
    const CSS = `
    :host{all:initial}
    .ov{position:fixed;inset:0;background:radial-gradient(circle at 50% 30%,#2a3142,#0f131b 70%);z-index:2147483647;display:flex;flex-direction:column;align-items:center;font:13px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#e8ebf2}
    .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;padding:10px 14px;width:100%;box-sizing:border-box}
    .bar .brand{font-weight:700;color:#5eead4;margin-right:6px}
    select,button{font:13px system-ui,sans-serif;border:1px solid #3a4357;background:#1b2130;color:#e8ebf2;border-radius:8px;padding:6px 10px;cursor:pointer}
    button:hover,select:hover{border-color:#5eead4}
    button.primary{background:#0f9488;border-color:#0f9488;color:#fff;font-weight:600}
    .spec{color:#8c95aa;font-size:12px}
    .stage{flex:1;display:flex;align-items:center;justify-content:center;width:100%;overflow:auto;padding:4px 0 18px}
    .phone{position:relative;background:#0b0c10;box-shadow:0 0 0 2px #3b404d,0 30px 80px rgba(0,0,0,.6);transform-origin:top center;flex:none}
    .screen{position:absolute;overflow:hidden;background:#fff;display:flex;flex-direction:column}
    .status{flex:none;display:flex;justify-content:space-between;align-items:center;padding:0 26px;font-weight:600;color:#111;background:#fff}
    .status .ic{display:flex;gap:5px;align-items:center}
    .tbar{flex:none;display:flex;align-items:center;gap:8px;padding:0 12px;background:#fff;border-bottom:1px solid #e3e3e3}
    .bbar{flex:none;display:flex;align-items:center;justify-content:center;padding:0 14px;background:#f2f2f6;border-top:1px solid #dcdce2}
    .url{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:#eef0f3;border-radius:22px;height:36px;color:#222;font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 12px}
    .tbar .url{justify-content:flex-start;background:#f1f3f4;border-radius:20px;height:38px}
    .page{flex:none;border:0;background:#fff;display:block}
    .home{flex:none;display:flex;align-items:center;justify-content:center;background:#fff}
    .home i{display:block;width:134px;height:5px;border-radius:3px;background:#111}
    .cut{position:absolute;background:#000;z-index:3;pointer-events:none}
    .hinge{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(90deg,#1c212b 0 3px,#2a3140 3px 6px);z-index:3;pointer-events:none}
    .note{color:#8c95aa;font-size:12px;margin-top:-8px;margin-bottom:8px}
  `;
    function build() {
      host = document.createElement("div");
      host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;";
      root = host.attachShadow({ mode: "closed" });
      root.innerHTML = `<style>${CSS}</style>
      <div class="ov">
        <div class="bar">
          <span class="brand">\u{1F4F1} Phone view</span>
          <select id="dev" title="Phone">${options()}</select>
          <button id="rot" title="Rotate">\u27F3 Rotate</button>
          <select id="zoom" title="Size on screen"><option value="fit">Fit</option><option value="1">100%</option><option value="0.75">75%</option><option value="0.5">50%</option></select>
          <button id="reload" title="Reload the page in the phone">\u21BB Reload</button>
          <span class="spec" id="spec"></span>
          <button id="rec" class="primary" title="Open this page in APP UI Recorder's Phone Simulator to record and run tests">\u23FA Record &amp; run tests</button>
          <button id="close" title="Back to the normal page (Esc)">\u2715 Close</button>
        </div>
        <div class="note" id="note"></div>
        <div class="stage" id="stage"><div class="phone" id="phone"><div class="screen" id="screen"></div><div class="cut" id="cut"></div><div class="hinge" id="hinge"></div></div></div>
      </div>`;
      for (const id of ["dev", "rot", "zoom", "reload", "spec", "rec", "close", "stage", "phone", "screen", "cut", "hinge", "note"]) els[id] = root.getElementById(id);
      const remember = () => {
        try {
          const h = frame && frame.contentWindow.location.href;
          if (h && h.startsWith("http")) state.lastUrl = h;
        } catch {
        }
      };
      els.dev.onchange = () => {
        remember();
        [state.id, state.mode] = els.dev.value.split("|");
        save();
        render(true);
      };
      els.rot.onclick = () => {
        remember();
        state.landscape = !state.landscape;
        render(true);
      };
      els.zoom.onchange = () => {
        state.zoom = els.zoom.value;
        fit();
      };
      els.reload.onclick = () => {
        try {
          frame.contentWindow.location.reload();
        } catch {
          frame.src = frame.src;
        }
      };
      els.close.onclick = () => toggle(false);
      els.rec.onclick = () => {
        let url = state.url;
        try {
          url = frame.contentWindow.location.href;
        } catch {
        }
        api.runtime.sendMessage({ type: "mtr-open-site", url, device: { id: state.id, mode: state.mode } });
      };
      window.addEventListener("resize", fit);
      window.addEventListener("keydown", onKey, true);
    }
    function showNote(t) {
      if (els.note) els.note.textContent = t;
    }
    function onKey(e) {
      if (e.key === "Escape" && state.open) {
        e.preventDefault();
        toggle(false);
      }
    }
    const save = () => api.storage.local.set({ phoneView: { id: state.id, mode: state.mode } }).catch(() => {
    });
    function render(reload) {
      const L = layout(), { d } = L;
      els.dev.value = `${state.id}|${state.mode}`;
      if (els.dev.value !== `${state.id}|${state.mode}`) els.dev.selectedIndex = 0;
      const bez = d.form === "tablet" ? 22 : d.cutout === "none" && d.home ? 14 : 12;
      const topBez = d.home && !state.landscape ? 70 : bez, botBez = d.home && !state.landscape ? 70 : bez;
      const radius = d.form === "tablet" ? 30 : isIOS(d) ? d.home ? 40 : 55 : 42;
      const [sw, sh] = [L.w, L.h];
      Object.assign(els.phone.style, { width: `${sw + bez * 2}px`, height: `${sh + topBez + botBez}px`, borderRadius: `${radius + bez}px` });
      Object.assign(els.screen.style, { left: `${bez}px`, top: `${topBez}px`, width: `${sw}px`, height: `${sh}px`, borderRadius: d.home ? "4px" : `${radius}px` });
      let host2 = "";
      try {
        host2 = new URL(state.url).host.replace(/^www\./, "");
      } catch {
      }
      const sb = L.status ? `<div class="status" style="height:${L.status}px;font-size:${L.ios ? 15 : 13}px;${L.ios && d.cutout === "island" ? "padding:0 32px" : ""}"><span>9:41</span><span class="ic">${L.ios ? "\u25AE\u25AE\u25AE \u25E0 \u25AD" : "\u25BE \u25E2 \u25AE"}</span></div>` : "";
      const top = L.topBar ? `<div class="tbar" style="height:${L.topBar}px">${L.ios ? "" : '<span style="font-size:18px;color:#555">\u2302</span>'}<div class="url">\u{1F512} ${host2}</div>${L.ios ? "" : '<span style="font-size:16px;color:#555">\u22EE</span>'}</div>` : "";
      const bottom = L.bottomBar ? `<div class="bbar" style="height:${L.bottomBar}px"><div class="url">\u{1F512} ${host2}</div></div>` : "";
      const homeEl = L.home ? `<div class="home" style="height:${L.home}px;background:${L.bottomBar ? "#f2f2f6" : "#fff"}"><i></i></div>` : "";
      const nav = L.navBar ? `<div class="home" style="height:${L.navBar}px"><i style="width:108px;height:4px;background:#444"></i></div>` : "";
      const keep = !reload && frame;
      els.screen.innerHTML = `${sb}${top}<div id="slot"></div>${bottom}${homeEl}${nav}`;
      if (!keep) {
        frame = document.createElement("iframe");
        frame.className = "page";
        frame.name = "mtr:" + JSON.stringify({ ua: ua(d), ios: L.ios, dpr: L.s.dpr, model: d.name, view: true });
        frame.setAttribute("allow", "clipboard-read; clipboard-write; fullscreen; geolocation; camera; microphone; focus-without-user-activation");
      }
      Object.assign(frame.style, { width: `${L.vw}px`, height: `${L.vh}px` });
      els.screen.querySelector("#slot").replaceWith(frame);
      const cut = els.cut, k = { island: [124, 36, 11], notch: [160, 30, 0], punch: [12, 12, 10] }[!state.landscape && state.mode === "main" ? d.cutout : "none"];
      if (k) {
        const [cw, ch, ct] = k;
        Object.assign(cut.style, { display: "block", left: `${bez + (sw - cw) / 2}px`, top: `${topBez + ct}px`, width: `${cw}px`, height: `${ch}px`, borderRadius: d.cutout === "notch" ? "0 0 18px 18px" : "999px" });
      } else cut.style.display = "none";
      const hinge = L.s.hinge && !state.landscape ? L.s.hinge / L.s.dpr : 0;
      Object.assign(els.hinge.style, hinge ? { display: "block", left: `${bez + (sw - hinge) / 2}px`, width: `${hinge}px`, top: `${topBez}px`, bottom: `${botBez}px` } : { display: "none" });
      els.spec.textContent = `${L.vw}\xD7${L.vh} ${L.ios ? "pt" : "dp"} page \xB7 ${L.s.width}\xD7${L.s.height} px screen \xB7 @${+L.s.dpr.toFixed(2)}x`;
      if (reload) {
        let url = state.url;
        try {
          if (state.lastUrl) url = state.lastUrl;
        } catch {
        }
        const f = frame;
        api.runtime.sendMessage({ type: "mtr-phoneview-rules", ua: ua(d), ios: L.ios, mobile: d.form !== "tablet" }).then((r) => {
          if (r && !r.ok) showNote(`Couldn't set the phone's browser for this page (${r.error}).`);
        }).catch(() => {
        }).finally(() => {
          if (f === frame) f.src = url;
        });
      }
      fit();
    }
    function fit() {
      if (!els.phone) return;
      const r = els.phone.getBoundingClientRect(), w = els.phone.offsetWidth, h = els.phone.offsetHeight;
      void r;
      const availH = window.innerHeight - 90, availW = window.innerWidth - 40;
      const z = state.zoom === "fit" ? Math.min(1, availH / h, availW / w) : +state.zoom;
      els.phone.style.transform = `scale(${z})`;
      els.phone.style.marginBottom = `${(z - 1) * h}px`;
    }
    async function toggle(on = !state.open) {
      if (on === state.open) return;
      state.open = on;
      if (on) {
        const saved = (await api.storage.local.get("phoneView").catch(() => ({}))).phoneView;
        if (saved && (0, import_devices.findDevice)(saved.id)) Object.assign(state, saved);
        state.url = location.href;
        state.lastUrl = null;
        if (!host) build();
        document.documentElement.appendChild(host);
        document.documentElement.style.setProperty("overflow", "hidden", "important");
        try {
          const prev = JSON.parse(sessionStorage.getItem("mtrPhoneView") || "null");
          sessionStorage.setItem("mtrPhoneView", JSON.stringify({ since: Date.now(), bounces: prev ? prev.bounces || 0 : 0 }));
        } catch {
        }
        render(true);
      } else {
        try {
          sessionStorage.removeItem("mtrPhoneView");
        } catch {
        }
        api.runtime.sendMessage({ type: "mtr-phoneview-close" }).catch(() => {
        });
        host.remove();
        document.documentElement.style.removeProperty("overflow");
        frame = null;
      }
    }
    window.__mtrPhoneView = { toggle };
    toggle(true);
  })();
})();
