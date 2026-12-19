# 桌面 Helper 设计方案（helper v2）

> 版本：0.1（设计稿） · 适用：APP UI Recorder 扩展 0.6.x / helper API v2
> 关联文档：[READEME.md](file:///c:/Users/duxu/Desktop/app_ui_recorder/READEME.md)（扩展代码导读） · [manifest.json](file:///c:/Users/duxu/Desktop/app_ui_recorder/manifest.json)
> 目标读者：本项目的实现者与维护者

---

## 1. 目标与非目标

### 1.1 目标

在现有桌面 helper（Appium MCP 引擎）基础上，新增/强化四项能力，同时保持扩展侧已有调用方式不破坏：

| 编号 | 能力 | 说明 |
| --- | --- | --- |
| G1 | 电脑端无窗口 scrcpy | helper 在 PC 上以**无窗口**方式启动 scrcpy（用户口中的 `scrcpy --no-windows`），把 Android 画面推给浏览器，并把触摸/按键/文本注入回手机 |
| G2 | 剪贴板双向同步 | 电脑复制 → 手机可粘贴；手机复制（如短信验证码）→ 电脑可直接粘贴；不依赖浏览器窗口存在 |
| G3 | adb 无线连接 | 支持 Android 11+ 无线调试配对（配对码/二维码）、传统 `adb tcpip`、断电重连与多设备管理 |
| G4 | 对齐 README 全部 helper 功能 | 设备枚举、会话、读屏/元素、应用列表与安装、改分辨率、冷启动计时、脚本运行、用例库同步、iOS 向导、`/mcp`（Claude） |

### 1.2 非目标

- 不重写浏览器端录制/回放/导出逻辑；扩展仅做「新增入口 + 少量 UI」。
- 不实现 iOS 剪贴板同步（WebDriverAgent 无通用剪贴板通道；仅 iOS 模拟器可用 `simctl pbcopy/pbpaste`，作为可选降级项）。
- 不做云端账号、不做远程穿透（helper 只绑定 `127.0.0.1`）。
- Android USB 连接默认优先由扩展通过 Native Messaging 调用本机 `adb`；仅在 adb 桥不可用、未安装 adb 或没有可用设备时，才回退 WebUSB + 纯 JS ADB。桌面 helper 仍负责需要常驻服务的 Appium/iOS/Android 会话，并与 WebUSB 通道保持互斥。

### 1.3 约束（来自现有工程）

- 离线可用优先：无外网、无 API Key 也必须能完成投屏 + 剪贴板 + 无线连接（见用户画像）。
- 扩展 `AI_FEATURES = false`，helper 不得依赖任何在线服务。
- 扩展已有 USB 直连通道（WebUSB + 纯 JS ADB + scrcpy）会**独占 USB 接口**，helper 必须与其互斥并可被 `/adb/release` 释放（见 [HelperDriver](file:///c:/Users/duxu/Desktop/app_ui_recorder/dist/recorder.js#L14570-L14705) 与 [UsbDriver 连接处](file:///c:/Users/duxu/Desktop/app_ui_recorder/dist/recorder.js#L16346-L16380)）。

---

## 2. 现状：扩展侧的既有契约

helper 不是从零开始，它必须兼容扩展当前已经调用的接口。关键点（源码见 [drivers/helper.js](file:///c:/Users/duxu/Desktop/app_ui_recorder/dist/recorder.js#L14491-L14568)）：

### 2.1 唤起与握手

```
chrome.runtime.connectNative("com.aiqeacademy.mobilestud")
   → helper 回 { type:"ready", port, token, engine, engineNote, mcpUrl, version }
   → 之后所有请求走 http://127.0.0.1:<port>，头 x-stud-token: <token>
```

手工模式（helper 自行启动、用户填地址 + 配对码）：

```
GET  /tests          // 验证地址与 token
GET  /health         // { engine, engineNote, mcpUrl, version, mcpStdio }
```

### 2.2 会话内接口（HelperDriver 已调用）

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| POST | `/session` | 创建会话，返回 `{ ctx }`（caps、screen、mjpegPort…） |
| DELETE | `/session` | 销毁会话 |
| GET | `/screen` | `{ image(base64 png), rect }` |
| GET | `/source` | `{ xml }`（与 `uiautomator dump` 同构） |
| POST | `/tap` `/swipe` `/back` | 动作 |
| POST | `/element` | `op: wait/click/type/text/scroll`，可带 `id` 复用已定位元素 |
| POST | `/alert` | `op: text/accept` |
| POST | `/app` | `{ op:"restart", id }` |
| GET | `/apps` `/installed` | 应用列表 / 是否安装 |
| POST | `/android/install` | 上传 APK（octet-stream） |
| POST | `/android/display` | `op: get/set/restore`，返回 `wm size/density` 原始输出 |
| POST | `/android/cold-launch` | `am start -W -S`，返回含 `TotalTime` 的原始输出 |
| POST | `/adb/release` | 释放被 helper 占用的 USB 设备，让给扩展 WebUSB |
| GET | `/devices` `/devices/start` | 设备列表 / 启动模拟器 |
| GET | `/mjpeg` | iOS WebDriverAgent 实时流 |
| GET/POST | `/tests` `/tests/delete` | 用例库同步 |
| POST/GET | `/run` `/run?id=&since=` `/run/stop` | 脚本运行与增量日志 |
| POST | `/ios/*` | 签名向导、免费账号安装 WDA、配对、模拟器 |

### 2.3 版本与兼容策略

- `/health` 新增 `helperApi` 与 `capabilities`；扩展侧以「字段存在与否」判能力，不判版本号。
- 所有既有路径、请求体、响应字段**不得改动**；新增能力只加路径与可选字段。
- 旧版 helper（无 `helperApi`）仍可被扩展当作「基础模式」使用。

---

## 3. 总体架构

```
┌──────────────── Chrome / Edge（扩展） ────────────────┐
│ recorder.html + dist/recorder.js                       │
│   HelperClient ──nativeMessaging──┐                    │
│   HelperDriver ──HTTP/WS──────────┼──┐                 │
│   (新增) MirrorView ← binary WS ──┘  │                 │
└──────────────────────────────────────┼─────────────────┘
                                       │ 127.0.0.1:<port>
┌──────────────── helper（Node 主进程）▼─────────────────┐
│ server.js   REST + WebSocket（token / Origin 校验）     │
│ ├ adb.js      adb server 管理、pair/connect、forward    │
│ ├ scrcpy.js   scrcpy-server.jar 生命周期 + 套接字桥接    │
│ ├ clip.js     剪贴板双向同步（设备/PC 两端，去抖+去回声）│
│ ├ session.js  Android/iOS 会话、Appium/UIA 驱动封装      │
│ ├ runner.js   脚本运行、日志流、用例库同步               │
│ ├ ios.js      WDA MJPEG、签名向导、simctl                │
│ └ mcp.js      Appium MCP（HTTP + stdio）                │
│ 原生依赖：adb 可执行文件、可选 scrcpy CLI、剪贴板工具     │
└─────────────────────────────────────────────────────────┘
        │                    │                      │
   adb server(5037/自定义)  scrcpy 服务端(手机端)   系统剪贴板
        │                    │
   USB 手机 / Wi-Fi 手机 / 模拟器
```

设计取舍：

- **helper 拥有设备会话与 scrcpy 控制通道**，扩展只发语义化动作（tap/key/text/clipboard）。这样剪贴板同步在浏览器关闭时依然工作，且不同 scrcpy 版本的包格式差异被收敛在 helper 一处。
- **视频流保持字节透明**：helper 只做 socket → WebSocket 转发，扩展复用现有 WebCodecs/YUV 解码与渲染（[yuv-* / ScrcpyMirror](file:///c:/Users/duxu/Desktop/app_ui_recorder/dist/recorder.js#L1313-L2182)），避免二次解码成本。

---

## 4. 进程模型与模块划分

```
helper/
  package.json
  bin/helper.js            入口：参数解析、单实例锁、spawn 子进程
  src/
    config.js              %APPDATA%/MobileStud/helper.json（端口、adb 路径、scrcpy 参数）
    nm-host.js             nativeMessaging stdio 协议（长度前缀 JSON）
    server.js              HTTP/WS 路由、鉴权、错误包装
    adb.js                 adb server 生命周期、devices/pair/connect/forward/release
    scrcpy.js              jar 推送、app_process 启动、forward、socket 桥、控制包编码
    clipboard/
      index.js             同步状态机、去重、回声抑制
      device.js            经 scrcpy 控制通道读写设备剪贴板
      host-win.js          轮询 Get-Clipboard/Set-Clipboard（可选原生监听）
      host-mac.js          pbpaste/pbcopy
      host-linux.js        wl-paste/xclip
    session.js             Android(adb+uiautomator / Appium) + iOS(WDA) 会话
    ios.js                 MJPEG、免费签名向导、simctl
    runner.js              /run 执行、日志增量、用例库
    mcp.js                 MCP over HTTP + stdio
    log.js                 滚动日志 + 脱敏
  vendor/scrcpy-server-v3.3.3.jar
```

进程策略：

- 单一 helper 进程常驻；adb / scrcpy 均为其子进程，退出时级联清理（`taskkill /T`、`kill -9` 兜底）。
- 单实例：命名互斥（Windows Mutex / Unix `flock`），重复启动时读旧端口直接复用，避免多份 helper 抢 adb。
- 端口：默认 `0`（系统分配），写入 `%LOCALAPPDATA%/MobileStud/runtime.json`，供手工模式读取。

---

## 5. 启动、握手与鉴权

### 5.1 nativeMessaging 握手（扩展自动唤起）

```jsonc
// helper → 扩展
{
  "type": "ready",
  "port": 51837,
  "token": "b64:....",            // 32 字节随机，进程级
  "engine": "appium+uiautomator2",
  "engineNote": "Appium not found; adb/uiautomator fallback",
  "mcpUrl": "http://127.0.0.1:51837/mcp",
  "mcpStdio": { "command": "...", "args": ["--mcp-stdio"] },
  "version": "2.0.0",
  "helperApi": 2,
  "capabilities": {
    "scrcpyHeadless": true,
    "clipboard": true,
    "adbWireless": true,
    "ios": true,
    "runner": true,
    "mcp": true
  }
}
```

### 5.2 鉴权

- 所有 HTTP/WS 请求必须带 `x-stud-token`（WS 用查询参数 `?token=`）。
- `Origin` 白名单：`chrome-extension://<本扩展 ID>`、`http://127.0.0.1:<port>`（本页面）、`null`（手工模式）。其余 403。
- 绑定地址固定 `127.0.0.1`，不监听 `0.0.0.0`。
- 日志只记录 token 前 6 字符；配对码**永不落日志**。

---

## 6. API 规格

### 6.1 总览

状态列：`沿用`＝现有扩展已在调用，不得破坏；`新增`＝本设计引入。

| 方法 | 路径 | 用途 | 状态 |
| --- | --- | --- | --- |
| GET | `/health` | 健康与能力 | 沿用+扩展字段 |
| GET | `/devices` | 设备列表（含无线/模拟器） | 沿用+扩展字段 |
| POST | `/devices/start` | 启动模拟器 | 沿用 |
| POST | `/session` | 建立会话 | 沿用 |
| DELETE | `/session` | 结束会话 | 沿用 |
| GET | `/screen` `/source` | 截图 / 界面树 | 沿用 |
| POST | `/tap` `/swipe` `/back` `/element` `/alert` `/app` | 交互 | 沿用 |
| GET | `/apps` `/installed` | 应用 | 沿用 |
| POST | `/android/install` `/android/display` `/android/cold-launch` | Android 维护 | 沿用 |
| POST | `/adb/release` | 让出 USB | 沿用 |
| GET | `/adb/devices` | `adb devices -l` 结构化 | 新增 |
| GET | `/adb/mdns` | 无线调试服务发现 | 新增 |
| POST | `/adb/pair` | `adb pair` | 新增 |
| POST | `/adb/connect` | `adb connect/disconnect` | 新增 |
| POST | `/adb/wireless/enable` | `adb tcpip` + 自动 connect | 新增 |
| POST | `/mirror/start` | 启动无窗口 scrcpy 会话 | 新增 |
| POST | `/mirror/stop` | 停止并清理 | 新增 |
| GET | `/mirror/status` | 会话状态/指标 | 新增 |
| WS | `/ws/mirror?sid=&token=` | 二进制视频流 + JSON 事件 | 新增 |
| POST | `/mirror/input` | touch/key/text/scroll | 新增 |
| GET/PUT | `/clipboard` | 读取状态 / 写入 PC→设备 | 新增 |
| POST | `/clipboard/config` | 开关与方向 | 新增 |
| WS | `/ws/clipboard?token=` | 双向剪贴板事件 | 新增 |
| GET | `/tests` POST `/tests` POST `/tests/delete` | 用例库 | 沿用 |
| POST | `/run` GET `/run` POST `/run/stop` | 脚本执行 | 沿用 |
| GET | `/mjpeg` | iOS 画面 | 沿用 |
| POST | `/ios/*` | iOS 向导 | 沿用 |

### 6.2 `/health`（扩展字段）

```jsonc
{
  "engine": "appium+uiautomator2",
  "engineNote": "",
  "version": "2.0.0",
  "helperApi": 2,
  "mcpUrl": "http://127.0.0.1:51837/mcp",
  "mcpStdio": { "command": "helper", "args": ["--mcp-stdio"] },
  "adb": { "path": "C:/.../adb.exe", "version": "35.0.2", "serverPort": 5037 },
  "scrcpy": { "cli": "C:/.../scrcpy.exe", "cliVersion": "3.3.3", "jar": "vendor/scrcpy-server-v3.3.3.jar" },
  "clipboard": { "backend": "powershell", "watching": true },
  "capabilities": { "scrcpyHeadless": true, "clipboard": true, "adbWireless": true, "ios": true, "runner": true, "mcp": true }
}
```

### 6.3 `/devices`（扩展字段）

```jsonc
{
  "devices": [
    {
      "udid": "10.0.0.23:37041",
      "name": "Pixel 9",
      "platform": "android",
      "kind": "wireless",            // usb | wireless | emulator | simulator
      "state": "device",             // device | offline | unauthorized
      "model": "Pixel 9",
      "osVersion": "15",
      "api": 35,
      "screen": { "width": 1080, "height": 2424, "density": 420 },
      "wireless": { "host": "10.0.0.23", "port": 37041, "paired": true, "rssiHint": null }
    },
    { "udid": "emulator-5554", "platform": "android", "kind": "emulator", "state": "device" }
  ],
  "notes": ["Wireless debugging is on for 1 device"]
}
```

Android 无线调试由扩展通过 Native Messaging 调用本机 `adb pair` / `adb connect`；不再使用 Chrome Apps 专用的 `chrome.sockets.tcp`。

```http
GET /adb/mdns
→ { "services": [
     { "type": "_adb-tls-pairing._tcp", "name": "adb-XXXX", "host": "10.0.0.23", "port": 39211 },
     { "type": "_adb-tls-connect._tcp", "name": "adb-XXXX", "host": "10.0.0.23", "port": 37041 } ] }

POST /adb/pair      { "host": "10.0.0.23", "port": 39211, "code": "123456" }
                    → { "ok": true, "serial": "10.0.0.23:37041" }   // 配对成功后自动 connect

POST /adb/connect   { "host": "10.0.0.23", "port": 37041 }
                    → { "ok": true, "serial": "10.0.0.23:37041" }

POST /adb/wireless/enable
                    { "udid": "MN1TANB00", "port": 5555 }   // 需先 USB 连接
                    → { "ok": true, "serial": "10.0.0.23:5555", "host": "10.0.0.23" }

POST /adb/connect   { "serial": "10.0.0.23:37041", "disconnect": true }
                    → { "ok": true }
```

二维码配对（扩展生成、helper 解析）：

- 手机「无线调试 → 使用二维码配对」显示的二维码内容是 `WIFI:T:ADB;S:<service>;P:<password>;;`。
- 扩展用前端库渲染二维码供 helper 之外使用；helper 侧接收 `{ qr: "<原始文本>" }`，按 mdns 找 `_adb-tls-pairing._tcp` 端口后调用 `/adb/pair`。
- 若系统无 mDNS（部分内网），回退：让用户手输 `IP:端口` + 6 位配对码。

### 6.5 投屏（无窗口 scrcpy）

```http
POST /mirror/start
{
  "sid": "main",                 // 与 /session 的 sid 一致，便于复用生命周期
  "udid": "10.0.0.23:37041",
  "mode": "auto",                // auto | jar | cli
  "maxSize": 1024,
  "bitRate": 8000000,
  "maxFps": 30,
  "clipboardSync": true,
  "extraArgs": ["--no-windows"]  // 用户显式参数，见 §7.1
}
→ {
  "sid": "main",
  "mode": "jar",
  "ws": "ws://127.0.0.1:51837/ws/mirror?sid=main&token=...",
  "codec": "h264",
  "size": { "width": 1080, "height": 2424 },
  "forwardPort": 27183,
  "scrcpy": { "serverVersion": "3.3.3", "pid": 23112 }
}
```

```http
POST /mirror/input
{ "sid": "main", "op": "touch", "action": "down", "x": 540, "y": 1200,
  "pointerId": 0, "pressure": 1.0, "buttons": 1 }
{ "sid": "main", "op": "key", "action": "down", "keycode": 4, "metaState": 0 }
{ "sid": "main", "op": "text", "text": "你好" }
{ "sid": "main", "op": "scroll", "x": 540, "y": 1200, "dx": 0, "dy": -300 }
{ "sid": "main", "op": "clipboard", "text": "验证码 934211", "paste": false }
→ { "ok": true }
```

```http
GET /mirror/status?sid=main
→ { "running": true, "frames": 10421, "bytesIn": 82312345, "fps": 29.8,
    "clientConnected": true, "lastError": null }
```

WS 消息约定（`/ws/mirror`）：

| 方向 | 类型 | 内容 |
| --- | --- | --- |
| helper→扩展 | binary | scrcpy 视频字节流（**原样**，含 codec id/帧头），扩展现有解复用器直接消费 |
| helper→扩展 | text JSON | `{"t":"meta","size":{...},"codec":"h264"}` / `{"t":"clipboard","from":"device","text":"…"}` / `{"t":"error","message":"…"}` |
| 扩展→helper | text JSON | `{"t":"ping"}`（保活）/ `{"t":"input", ...}`（可选：高频滑动走 WS，低频点击走 REST） |

### 6.6 剪贴板

```http
GET /clipboard
→ {
  "enabled": true,
  "direction": "both",              // both | toDevice | fromDevice | off
  "device": { "seq": 88, "text": "934211", "at": "2026-12-13T10:02:11Z" },
  "host":   { "hash": "sha1:...", "chars": 6, "at": "2026-12-13T10:02:11Z" },
  "stats":  { "toDevice": 12, "fromDevice": 9, "skipped": 3, "lastError": null }
}

PUT /clipboard
{ "text": "粘贴到手机的中文内容", "paste": false }
→ { "ok": true, "deviceSeq": 89 }

POST /clipboard/config
{ "enabled": true, "direction": "both", "maxChars": 262144, "debounceMs": 250 }
→ { "ok": true }
```

WS `/ws/clipboard` 事件：

```jsonc
{ "t": "clipboard", "from": "host",   "text": "…", "at": "…" }
{ "t": "clipboard", "from": "device", "text": "…", "at": "…" }
{ "t": "state", "enabled": true, "direction": "both" }
{ "t": "error", "message": "device clipboard unavailable while screen is locked" }
```

### 6.7 扩展现行 Native Messaging 双向复制旁路

本项目当前扩展中的 Android Native Messaging adb 双向复制，不走 helper 的 `/mirror/*` 设计接口，而是走独立的 `com.mobiletestrecorder.adb` Native Messaging host：

```text
双向复制 Tab
  → AdbClient.call("scrcpy", { action, target })
  → companion/adb-bridge.py
  → macOS: Terminal.app + osascript
  → Windows: cmd.exe
  → scrcpy -s "设备号" --no-window
  → adb / Android 设备
```

- `target` 是当前 Native adb driver 的设备序列号，例如 `47a380ac` 或无线设备的 `IP:端口`。
- `SCRCPY_PATH` 可显式指定 scrcpy 路径；未设置时 bridge 查找 Native Messaging 进程的 PATH 和 macOS 常见路径。
- macOS 通过临时 PID 文件记录 Terminal 中的 scrcpy shell PID；Windows 使用 `taskkill /T /F` 终止终端进程树。重复启动会先清理旧进程，断开设备或 Native host EOF 时也会清理。
- WebUSB / 纯 JS ADB 的 `driver.kind === "usb"` 不调用该命令，避免没有 Native host 管理能力时启动本地进程。
- hdc 设备不启动 scrcpy。HarmonyOS 使用 `com.mobiletestrecorder.hdc` 的 `clipboard_get` / `clipboard_set`，分别映射到 `hdc shell testhelper get-pastedata` 和 `hdc shell testhelper set-pastedata <text>`。
- 粘贴板文本作为参数数组传给子进程，禁止拼接 shell 命令；日志不得记录粘贴板正文。

### 6.8 Native adb 多屏截图兼容

Native adb 的截图与元素树是独立操作：元素树通过 `uiautomator dump`，截图通过 `adb exec-out screencap -p`。部分多屏 Android 设备会在 PNG 前输出 `Multiple displays were found, but no display id was specified!` 警告，导致页面收到的 Base64 不是以 PNG 文件头开始。

`companion/adb-bridge.py` 在 `cmd_screenshot()` 中调用 `normalize_png()`：定位 PNG 签名、删除前置警告、校验 PNG 后才返回 Base64；因此 Tree 正常但截图异常时，优先检查设备截图 stdout 是否包含前置警告、PNG 是否以 `89 50 4e 47 0d 0a 1a 0a` 开头。

---



### 7.1 参数归一化：`--no-windows` 不是合法参数

scrcpy 官方参数是单数 `--no-window`，且随版本变化：

| scrcpy 版本 | 无窗口参数 | 备注 |
| --- | --- | --- |
| ≥ 3.0 | `--no-window` | 推荐 |
| 2.4 – 2.6 | `--no-display` | 旧名 |
| 任意版本（兜底） | `--no-playback` + `--no-audio-playback` | 等价于不创建播放窗口 |
| 更老版本 | 无 | 只能走 JAR 模式 |

helper 的处理：

1. 启动时执行 `scrcpy --version`，缓存 `{major, minor, flags}`。
2. 对用户传入的 `extraArgs` 做别名表归一化：

```js
const ALIASES = {
  "--no-windows": "no-window",   // 用户习惯写法
  "--nowindow":   "no-window",
  "--no-window":  "no-window",
  "--no-display": "no-window",
};
```

3. 按版本把 `no-window` 映射为实际可用参数；若目标版本不支持任何无窗口写法，则**不报错**，自动降级到 JAR 模式并在 `/mirror/status.lastError` 说明原因。
4. 所有参数以数组形式传给 `child_process.spawn`，`shell: false`，禁止拼接字符串（防注入）。

### 7.2 两种运行模式

| 模式 | 谁启动 scrcpy | 视频来源 | 优点 | 缺点 |
| --- | --- | --- | --- | --- |
| `jar`（默认） | helper 自己 | 直连 scrcpy 服务端 socket | 不要求本机装 scrcpy；可拿到控制通道做输入与剪贴板；延迟最低 | 需实现/维护控制协议 |
| `cli` | 本机 scrcpy 可执行文件 | CLI 输出（录制文件 / 平台 sink） | 复用用户熟悉的 scrcpy 行为与参数 | 无稳定可接入的实时帧管道；主要适合「录制到文件」 |

`auto` 策略：`extraArgs` 里出现 CLI 专属参数（如 `--record`、`--window-title`、`--v4l2-sink`）→ `cli`；否则 → `jar`。

> CLI 模式若目标版本支持把原始 H.264 写到标准输出/分片文件（`--record` 指向 `.h264` 且可追加），helper 可用「文件尾随 + NAL 边界切分」转发；不支持时 CLI 只用于录制，画面仍由 `jar` 模式提供。是否启用由能力探测决定，探测失败即禁用该路径，避免误导。

### 7.3 JAR 模式启动时序

```
扩展                 helper                      adb server            手机
 │ POST /mirror/start  │                            │                   │
 ├────────────────────▶│ adb push scrcpy-server.jar │                   │
 │                     ├───────────────────────────▶│──────────────────▶│
 │                     │ adb shell app_process ...  │                   │
 │                     ├───────────────────────────▶│ 启动 scrcpy 服务端 │
 │                     │ adb forward tcp:0 → localabstract:scrcpy_<scid> │
 │                     ├───────────────────────────▶│                   │
 │                     │ connect(video) / connect(control)               │
 │◀── ws url ──────────┤                            │                   │
 │ ══ binary WS ═══════▶│ 透传视频字节                │                   │
 │ POST /mirror/input  │ 编码控制包 ────────────────▶│──────────────────▶│
 │◀── {"t":"clipboard"}│ 读设备剪贴板（GET_CLIPBOARD）│                   │
```

关键命令（scrcpy 3.3.3 服务端参数为扁平 `key=value`）：

```bash
adb -s <serial> push vendor/scrcpy-server-v3.3.3.jar /data/local/tmp/mstud-scrcpy-server.jar
adb -s <serial> shell CLASSPATH=/data/local/tmp/mstud-scrcpy-server.jar \
  app_process / com.genymobile.scrcpy.Server 3.3.3 \
  scid=1a2b3c4d tunnel_forward=true audio=false control=true \
  max_size=1024 video_bit_rate=8000000 max_fps=30 \
  clipboard_autosync=false power_on=true cleanup=true
adb -s <serial> forward tcp:0 localabstract:scrcpy_1a2b3c4d
```

要点：

- `tunnel_forward=true` + `adb forward` 才能让 helper 用本地 TCP 连入；`forward tcp:0` 由 adb 返回空闲端口，避免冲突。
- 视频 socket 与 control socket 是**两条独立连接**；helper 把视频连接转为 WS 二进制帧，control 连接由 helper 独占写入，并负责读取设备侧消息。
- 控制包编码沿用 scrcpy 3.3.3 control 协议（keycode / text / touch / scroll / set-clipboard / get-clipboard），与扩展现有 [ScrcpyMirror](file:///c:/Users/duxu/Desktop/app_ui_recorder/dist/recorder.js#L13604-L13731) 的包构造保持一致，避免两端行为分叉。
- 会话结束必须：停 WS → 关 socket → `adb forward --remove` → 结束 app_process（`cleanup=true` 会由服务端自停）→ 删除临时 jar（可选，复用命中则保留）。

### 7.4 背压与断线

- 视频转发使用「有界队列 + 丢弃最旧帧组」策略：WS 缓冲超过 2 MB 或积压超过 120 ms 时丢弃到下一个关键帧边界，保证画面不越拖越久。
- 手机侧 socket 断开 → 向扩展发 `{"t":"error"}` 并自动重试 1 次（重新 forward + 重连），仍失败则 `/mirror/status` 标记 `running:false`，UI 提示「用 USB 重连或检查 adb 状态」。
- 扩展侧（`HelperDriver.startMirror`）在 `helperApi >= 2 && capabilities.scrcpyHeadless` 时优先使用新通道，失败回落到「每次动作后截图」的旧行为。

---

## 8. 剪贴板双向同步（G2）

### 8.1 状态机

```
            ┌────────── off ──────────┐
            │                         │
       enable│                  disable│
            ▼                         │
      ┌───────────┐   device→host  ┌──┴────────┐
      │  idle     │───────────────▶│ comparing │
      └───────────┘◀───────────────└───────────┘
            │   host→device（debounce 250ms）  │
            ▼                                  │
      ┌───────────┐   写回成功并记 lastWrite   │
      │  syncing  │────────────────────────────┘
      └───────────┘
```

同步规则：

| 项 | 规则 |
| --- | --- |
| 触发 | 设备端：轮询 `GET_CLIPBOARD`（默认 500 ms，可在 scrcpy 支持主动事件时改为订阅）；PC 端：轮询系统剪贴板（默认 300 ms）或原生变更监听 |
| 去重 | 文本 → `sha1`；与 `lastSeen[from]` 相同则跳过 |
| 回声抑制 | 每次同步记录 `{hash, at, origin}`；来自另一端但 hash 相同且 `at` 在 2 s 内 → 丢弃。设备侧写入时带递增 `seq`，scrcpy 服务端会忽略自身回灌 |
| 方向 | `both` / `toDevice` / `fromDevice`（UI 可切） |
| 内容 | 仅纯文本（`text/plain`）；富文本降级为纯文本；图片/文件不同步（v2 不做） |
| 长度 | 超过 `maxChars`（默认 256 KiB）截断并记 `skipped`，不静默丢 |
| 空值 | 空字符串不同步（避免清空另一端） |
| 锁屏/后台 | 读取失败按错误计，退避 5 s，不刷屏 |
| 多设备 | 仅「当前活动会话的 udid」参与同步，避免互相覆盖 |

### 8.2 PC 端后端

| 平台 | 读取 | 写入 | 变更检测 |
| --- | --- | --- | --- |
| Windows | `powershell -NoProfile -Command "Get-Clipboard -Raw"` | `Set-Clipboard -Value`（经 stdin 传参避免转义问题） | 轮询 + hash（可选原生 `AddClipboardFormatListener` 模块） |
| macOS | `pbpaste` | `pbcopy` | 轮询 + hash（可选 `NSPasteboard.changeCount`） |
| Linux | `wl-paste --no-newline` / `xclip -selection clipboard -o` | `wl-copy` / `xclip -selection clipboard -i` | 轮询 + hash |

- 后端选择顺序：原生模块（若随包提供）→ 系统命令 → 禁用并在 `/health.clipboard.backend` 说明。
- Windows 上 PowerShell 启动成本约 100–200 ms，因此**只在检测到变化时才调用**，并用常驻子进程（`-NoExit` 模式或 `powershell -Command -` 交互式）降低开销；不可用时退回「每次冷启动」。
- 所有文本以 UTF-8 传输；Windows 侧显式设置 `$OutputEncoding`/`chcp 65001`，避免中文乱码。

### 8.3 设备端

- 读取：control 通道 `GET_CLIPBOARD`（Android 7+；scrcpy 服务端以 shell 身份运行，可读）。
- 写入：`SET_CLIPBOARD(text, paste=false)`；`paste=true` 仅在用户点「粘贴到手机」时使用（相当于在焦点输入框粘贴）。
- 设置 `clipboard_autosync=false`，由 helper 自主控制，避免与 scrcpy 自带同步重复触发。
- 中文/emoji：剪贴板通道天然支持 UTF-8，这是相对 `adb shell input text`（仅 ASCII）的**关键收益**，应在 UI 上明确提示「中文请用剪贴板同步或投屏输入」。

### 8.4 与录制功能的关系

- 剪贴板同步**不产生录制步骤**；若用户在投屏里用「粘贴」完成输入，扩展可将其记为 `type` 步骤（文本取剪贴板内容），由扩展侧决定，helper 只提供 `paste` 结果。
- 录制过程中的剪贴板内容含密码/验证码时，`/clipboard` 返回的 `text` 在 UI 中默认打码，仅在用户展开时显示。

---

## 9. adb 无线连接（G3）

### 9.1 三条接入路径

| 路径 | 适用 | 步骤 |
| --- | --- | --- |
| A. Android 11+ 无线调试配对码 | 无 USB 线 | 手机开启「无线调试」→ 显示 `IP:端口` 与 6 位配对码 → 扩展输入 → helper `adb pair` → 自动 `adb connect` |
| B. 二维码配对 | 同上，少输入 | 手机「使用二维码配对」→ 扩展展示/扫描二维码 → helper 解析 service 名与密码，经 mDNS 定位端口 → `pair` |
| C. 传统 `adb tcpip 5555` | Android 10 及以下 / 配对失败 | USB 连接下 `adb tcpip 5555` → 读手机 IP → 拔线 → `adb connect IP:5555` |

实现细节：

```bash
adb mdns check                     # 确认 mDNS 可用
adb mdns services                  # 拿 _adb-tls-pairing._tcp / _adb-tls-connect._tcp
adb pair 10.0.0.23:39211 123456    # 成功后设备会出现在 _adb-tls-connect._tcp
adb connect 10.0.0.23:37041
adb -s 10.0.0.23:37041 get-state
```

- 手机 IP 获取：`adb shell ip route` → 取 `wlan0` 默认路由的 `src`；无结果再试 `ip -f inet addr show wlan0`。
- mDNS 不可用（企业内网常见）时：路径 A/C 仍可用，UI 需明确「自动发现不可用，请手输 IP 与端口」。
- 配对成功后把 `{host, port, name, model}` 存入 `wirelessDevices`，下次启动自动 `adb connect`（指数退避：2/4/8/16 s，最多 5 次）。
- 断线检测：`adb track-devices` 长连接；状态变化通过 `/ws/clipboard` 之外的统一事件通道（新增 `WS /ws/events`，见 §9.2）推送给扩展，避免扩展轮询 `/devices`。

### 9.2 统一事件通道（建议新增）

```jsonc
// WS /ws/events?token=...
{ "t": "devices", "added": ["10.0.0.23:37041"], "removed": [], "snapshot": [ ... ] }
{ "t": "mirror", "sid": "main", "state": "running|stopped|error", "message": "…" }
{ "t": "clipboard", "from": "device", "text": "…" }
```

扩展可逐步从「定时 `/devices` 轮询」迁移到事件驱动，旧轮询保留作为兜底。

### 9.3 多设备与互斥

- 同一时间只允许 **1 个活动剪贴板目标**（当前投屏设备）；其余设备仅保持连接。
- 同一设备不允许同时存在 USB（扩展 WebUSB）与 helper scrcpy 会话：`/mirror/start` 前若检测到该 serial 已被 WebUSB 占用（adb server 报 `no permissions`/`device busy`），返回 `409` 并提示「先在扩展里 Disconnect USB」。
- `/adb/release` 语义扩展为：停止 helper 对该设备的 scrcpy/forward/独占，必要时 `adb disconnect`，并返回释放后的 serial 列表。

---

## 10. 对齐 README 功能矩阵

| README 能力 | helper 负责部分 | 接口 | 本次是否改动 |
| --- | --- | --- | --- |
| 设备列表 / 启动模拟器 | 枚举、`emulator -avd` 启动 | `/devices` `/devices/start` | 增加 wireless/kind 字段 |
| 会话建立（Android/iOS） | Appium 或 adb+uiautomator/WDA | `/session` | 无 |
| 截图 / 界面树 | `screencap`、`uiautomator dump`、WDA source | `/screen` `/source` | 无 |
| 点击/滑动/返回/输入 | `input`、Appium、WDA | `/tap` `/swipe` `/back` `/element` | 无 |
| 元素等待/文本/滚动 | XPath/UiSelector/WDA predicate | `/element` | 无 |
| 系统弹窗 | alert 接受 | `/alert` | 无 |
| 应用列表 / 是否安装 | `pm list packages -3` / `simctl` | `/apps` `/installed` | 无 |
| 安装 APK | `pm install -r -t -g` | `/android/install` | 无 |
| 改分辨率密度（Device check） | `wm size/density` | `/android/display` | 无 |
| 冷启动计时 | `am start -W -S` | `/android/cold-launch` | 无 |
| 实时画面（Android） | **无窗口 scrcpy + WS 转发** | `/mirror/*` `/ws/mirror` | 新增 |
| 实时画面（iOS） | WDA MJPEG | `/mjpeg` | 无 |
| 脚本运行 | spawn + 日志增量 | `/run*` | 无 |
| 用例库 | JSON 存取 | `/tests*` | 无 |
| iOS 签名向导 | WDA 安装/描述文件/免费账号 | `/ios/*` | 无 |
| Claude 复用会话 | MCP HTTP + stdio | `/mcp` | 无 |
| USB 让位 | 释放设备 | `/adb/release` | 语义扩展 |
| **剪贴板同步** | 设备↔PC | `/clipboard` `/ws/clipboard` | 新增 |
| **无线连接** | pair/connect/mdns | `/adb/*` | 新增 |

---

## 11. 扩展侧改动清单

| 位置 | 改动 | 说明 |
| --- | --- | --- |
| `drivers/helper.js`（源码）/ `dist/recorder.js` | `HelperDriver.startMirror()` 支持 `capabilities.scrcpyHeadless`：建立 WS、交给现有解复用/解码管线 | 失败回落截图模式 |
| 新增 `drivers/helper-mirror.js` | 复用 `MjpegMirror` 的帧计数/缩略图签名思路，但数据源为 WS 二进制 | 触摸走 `/mirror/input`，或复用现有 `injectTouch` 语义 |
| Home 页 | 「无线连接」卡片：自动发现列表、配对码输入、二维码、记住设备 | 依赖 `/adb/mdns` `/adb/pair` `/adb/connect` |
| Studio 页 | 剪贴板 chip：方向、开关、最近一次同步、「立即同步」；投屏来源标识（USB / helper-scrcpy / MJPEG） | 依赖 `/clipboard*` |
| Settings | helper 剪贴板方向、scrcpy 参数（码率/最大尺寸/自定义 args，含 `--no-windows` 提示）、adb 路径 | 写入 `chrome.storage.local.settings` |
| `initHelper()` | `ready` 消息新字段解析、能力探测、旧版兼容提示 | 见 §5.1 |

扩展侧必须遵守的兼容原则：**只按能力字段分支**，不按版本号分支；新 UI 在旧 helper 上隐藏而非报错。

---

## 12. 配置与环境

`%APPDATA%/MobileStud/helper.json`（macOS：`~/Library/Application Support/MobileStud/`；Linux：`~/.config/mobile-stud/`）：

```jsonc
{
  "adbPath": "",                       // 空 = 自动查找 PATH / 内置
  "adbServerPort": 5037,
  "scrcpyPath": "",
  "scrcpyMode": "auto",                // auto | jar | cli
  "scrcpyArgs": ["--no-windows"],      // 用户显式参数（会做别名归一化）
  "maxSize": 1024,
  "bitRate": 8000000,
  "maxFps": 30,
  "clipboard": {
    "enabled": true,
    "direction": "both",
    "pollDeviceMs": 500,
    "pollHostMs": 300,
    "maxChars": 262144,
    "debounceMs": 250
  },
  "wireless": {
    "autoReconnect": true,
    "remember": []
  },
  "logLevel": "info",
  "telemetry": false
}
```

环境变量覆盖（便于自动化）：`MSTUD_ADB`、`MSTUD_SCRCPY`、`MSTUD_LOG_LEVEL`、`ANDROID_ADB_SERVER_PORT`。

---

## 13. 日志、诊断与离线

- 日志：`%LOCALAPPDATA%/MobileStud/logs/helper-YYYYMMDD.log`，单文件 10 MB × 5 滚动；命令执行记录**参数数组**而非拼接串。
- 脱敏：token、配对码、剪贴板正文（只记长度与前 16 字符 hash）。
- 诊断页：`GET /diagnose` 汇总 adb 版本、设备权限、scrcpy 版本与参数归一化结果、剪贴板后端、端口占用、native messaging manifest 路径。
- 离线：所有能力不依赖外网；`/health.telemetry=false` 时不做任何出网请求。

---

## 14. 安全与合规

| 风险 | 对策 |
| --- | --- |
| 本机其他程序调用 helper | 随机 token + Origin 白名单 + 仅 127.0.0.1 |
| 命令注入 | `spawn(cmd, args[])`，`shell:false`；设备命令白名单；序列号/包名做字符集校验 |
| 上传路径穿越 | `/android/install` 只写临时目录、固定文件名、校验 APK 魔数 |
| 剪贴板泄密 | 默认只同步文本；UI 打码；可一键暂停；不写盘 |
| 无线 adb 被滥用 | 需用户显式配对；记住设备需确认；提示「仅在可信网络使用」 |
| USB 抢占 | 与 WebUSB 互斥，`/adb/release` 可让位 |
| 日志泄密 | token/配对码/剪贴板正文脱敏 |

---

## 15. 非功能指标

| 项 | 目标 |
| --- | --- |
| 投屏端到端延迟（USB） | ≤ 120 ms（1080p / 8 Mbps / 30 fps） |
| 投屏端到端延迟（Wi-Fi 5） | ≤ 250 ms（建议 720p / 4 Mbps） |
| 冷启动 | helper 进程 < 1.5 s；`/mirror/start` 首次 < 4 s（含 push jar） |
| 剪贴板同步延迟 | 设备→PC ≤ 800 ms；PC→设备 ≤ 600 ms |
| 内存 | 常驻 < 150 MB（不含 Appium）；视频缓冲上限 2 MB |
| 稳定性 | 48 h 连续投屏无泄漏；断网重连 ≤ 3 次尝试内恢复 |
| 兼容 | Windows 10/11、macOS 12+、Ubuntu 22.04+；Android 7–15 |

---

## 16. 失败模式与降级

| 场景 | 表现 | 降级 |
| --- | --- | --- |
| 本机无 scrcpy CLI | CLI 模式不可用 | 自动用内置 JAR（`mode=jar`），UI 不报错 |
| scrcpy 版本过老（无无窗口参数） | CLI 无窗口失败 | 归一化失败 → 走 JAR |
| adb server 被 Android Studio 占用 | `/adb/*` 超时 | 复用 5037；版本不兼容则启 5038 并在 `/health` 标注 |
| 设备锁屏 | 剪贴板读取失败 | 事件通道提示解锁；退避重试；投屏仍可用 |
| 无线网络抖动 | 画面卡顿 / 掉线 | 降码率/降分辨率重连；仍失败提示改 USB |
| WebUSB 已占用设备 | 409 | 提示先在扩展断开 USB，或调用 `/adb/release` |
| 剪贴板后端缺失（Linux 无 wl-clipboard） | 禁用剪贴板 | `/health.clipboard.backend=null`，UI 隐藏开关 |
| WS 客户端断开 | 无观众 | 保留会话 30 s 后自动停止 scrcpy，释放资源 |

---

## 17. 测试与验收

### 17.1 单元测试

- 参数归一化表：`--no-windows`/`--no-display`/版本矩阵。
- control 包编码：keycode / text（含中文）/ touch / scroll / set-clipboard 的字节长度与字段。
- 剪贴板去重：同文本回灌、时间窗、方向过滤、长度截断。
- 路径与参数校验：非法 serial、包名、上传文件名。

### 17.2 集成测试（真机）

| 用例 | 通过标准 |
| --- | --- |
| USB 连接 → `/mirror/start` | 3 s 内出画面；点击位置与手机偏差 < 2 px |
| 无线配对（A11 配对码） | `pair` + `connect` 成功，`/devices.kind=wireless` |
| 二维码配对 | 解析成功并连接，无需手输端口 |
| `adb tcpip` 路径 | 拔线后仍可投屏与操作 |
| 电脑复制中文 → 手机粘贴 | 文本一致，无乱码，延迟 < 600 ms |
| 手机复制验证码 → 电脑粘贴 | 文本一致，不重复触发回灌 |
| 断网 10 s | 自动重连成功，`/mirror/status.clientConnected` 恢复 |
| 与扩展 USB 直连互斥 | 返回 409 并给出可操作提示 |
| Device check（改分辨率 + 冷启动） | 与旧版 helper 输出一致 |
| 脚本运行 / 用例库 / MCP | 与旧版行为一致 |

### 17.3 验收清单

1. `/health.helperApi >= 2` 且 `capabilities` 四项全为 `true`。
2. 旧扩展（不认新字段）连接新 helper：全部既有功能不回归。
3. 浏览器关闭后，剪贴板双向同步仍工作。
4. 所有新增接口在 `Origin` 非法时返回 403，无 token 时 401。
5. 日志中不出现 token、配对码、剪贴板正文。

---

## 18. 实施计划（阶段与出口条件）

| 阶段 | 内容 | 出口条件 |
| --- | --- | --- |
| P0 骨架 | native messaging、server、鉴权、`/health`、日志/配置、单实例 | 扩展显示 `Helper: connected`，`/health.helperApi=2` |
| P1 无线 adb | `/adb/mdns` `/adb/pair` `/adb/connect` `/adb/wireless/enable`、重连 | 三条接入路径全部通过；设备出现在 `/devices` |
| P2 无窗口投屏 | JAR 启动、forward、视频 WS、`/mirror/input`、参数归一化与 CLI 探测 | 真机出画面并可操作；WS 断开自动清理 |
| P3 剪贴板 | 三平台后端、去重/回声抑制、`/clipboard*`、`/ws/clipboard` | 中文双向同步通过；浏览器关闭仍工作 |
| P4 功能对齐 | 既有 `/session` 等路径回归、iOS、runner、MCP、`/adb/release` 新语义 | README 功能矩阵逐项验收通过 |
| P5 扩展联调 | `HelperDriver.startMirror` 新通道、Home/Studio/Settings UI、事件通道 | 旧 helper 不回归，新能力可用 |
| P6 打包发布 | 单文件二进制、native messaging manifest 注册（Win 注册表 / mac / Linux）、安装脚本、诊断包导出 | 三平台安装包可离线安装并自动被扩展唤起 |

> 顺序约束：P2 依赖 P1（无线设备也要能投屏）；P3 依赖 P2（复用 control 通道）；P5 依赖 P0–P4 的接口冻结。

---

## 19. 风险与开放问题

| 风险/问题 | 影响 | 处理建议 |
| --- | --- | --- |
| 自研 JAR 控制协议与 scrcpy 升级不同步 | 输入/剪贴板失效 | 协议版本与 jar 版本绑定（bundled 3.3.3），升级时跑回归；控制包编码单测覆盖 |
| Windows 剪贴板无原生监听，轮询耗电/延迟 | 体验 | 可选原生模块；默认 300 ms；变化才调用 PowerShell |
| Android 10+ 后台读剪贴板限制 | 设备→PC 失败 | 以 scrcpy 服务端（shell 身份）读取；失败降级提示解锁/前台 |
| iOS 无剪贴板通道 | 能力不一致 | 文档声明不支持；模拟器可选 `simctl pbcopy/pbpaste` |
| `--no-windows` 是用户习惯写法，非官方参数 | 用户困惑 | `/health.scrcpy` 与 Settings 中显示归一化结果，日志说明映射到哪个真实参数 |
| 是否内置 adb 可执行文件 | 包体积/许可证 | 建议：优先用系统 adb；缺失时引导安装，包内不预置（Android SDK 许可证限制） |
| 是否需要「adb server 直通 WS」方案（扩展直接跑现有 JS scrcpy 客户端） | 复用度 vs 安全面 | 作为可选实验项；默认不开放，避免扩展获得任意 adb 能力 |
| 事件通道是否替代轮询 | 改动面 | 先新增 `/ws/events`，扩展保留轮询兜底，后续再切换 |

---

## 20. 与当前工作区代码的实现边界

本文件主要是桌面 Helper v2 的设计方案；以下内容补充当前扩展已经实际使用的 Native Messaging、WebUSB + 纯 JS ADB、scrcpy 和文本输入流程，设计稿中未落地的 HTTP/WS helper 接口仍不能按已实现功能使用。

### 20.1 当前扩展的 Android Native Messaging 与 WebUSB 流程

#### Native Messaging adb

```text
recorder.js AdbClient
  → chrome.runtime.connectNative("com.mobiletestrecorder.adb")
  → companion/adb-bridge.py
  → 本机 adb
  → Android 设备
```

Native Messaging 使用 4 字节长度前缀 JSON；扩展发送结构化参数，bridge 将 `list`、`device_info`、`size`、`screenshot`、`dump`、`tap`、`swipe`、`key`、`type`、`launch`、`apps`、`pair`、`connect` 映射到 adb。stdout 只输出协议响应，stderr 用于诊断。截图和 UI XML 等大响应在 bridge 端分片，扩展按 `reqId` 重组。

Native 的双向复制是独立的 scrcpy CLI 旁路：点击“双向复制”后，扩展发送 `scrcpy { action: "start"|"stop", target }`，bridge 在 macOS Terminal.app 或 Windows cmd.exe 启动本机 `scrcpy -s <serial> --no-window`。scrcpy CLI 负责设备与电脑剪贴板同步；macOS 用 PID 文件跟踪真实 scrcpy 进程。该独立窗口不会自动嵌入 Chrome 左侧，左侧仍由 Native adb screenshot 刷新。

Native `type` 当前底层是 `adb shell input text`，对中文、emoji 和部分符号存在限制。后续若要求完整 Unicode，应改为通过项目内 `vendor/scrcpy-server-v3.3.3` 建立 control channel，ASCII 使用 `injectText`，非 ASCII 使用 clipboard + paste。

#### WebUSB + 纯 JS ADB

```text
recorder.js UsbDriver
  → @yume-chan/adb + adb-daemon-webusb
  → ADB over WebUSB
  → adb shell/sync
  → vendor/scrcpy-server-v3.3.3
  → WebCodecs/YUV canvas + scrcpy control channel
  → Android
```

WebUSB 直接占用 USB 调试接口，不经过本机 adb executable 和 Native Messaging。`UsbDriver` 负责截图、UI dump、点击、滑动、返回和应用操作；`ScrcpyMirror.start()` 将内置 scrcpy server 推送到设备，实时视频帧显示在左侧 canvas，触摸/按键/文本通过 control channel 发送。

WebUSB 文本输入会按字符集选择发送方式：ASCII 使用 scrcpy `injectText`；中文、emoji 和其他非 ASCII 使用 `setClipboard(..., paste: true)`。因此 WebUSB 路径可以绕过 `adb shell input text` 的 ASCII 限制。Native adb 和 WebUSB 不应同时控制同一设备。

#### 统一录制的“文本输入”功能

开始录制后点击“⌨ 文本输入”，再点击左侧手机元素，右侧生成目标元素信息和文本框。输入数字、字母、中文、符号或多行文本后点击“完成并发送”，页面先执行输入，再将动作保存为包含 locator、元素属性、bounds、坐标和 text 的 `type` 步骤。Android WebUSB 使用 scrcpy control channel；Native adb 当前仍受 `adb shell input text` 的 Unicode 限制；HarmonyOS 使用 hdc `uiInput inputText`。

#### HarmonyOS hdc

```text
recorder.js HdcClient
  → chrome.runtime.connectNative("com.mobiletestrecorder.hdc")
  → companion/hdc-bridge.py
  → hdc shell uitest uiInput inputText
  → HarmonyOS
```

华为设备不使用 Android scrcpy；文本输入通过 hdc `uiInput inputText`，剪贴板通过 hdc testhelper 接口读写。

### 20.2 当前实现与后续边界

- 已实现：Native adb 连接、截图/XML、Native scrcpy CLI 双向复制、WebUSB + JS ADB 实时 scrcpy、文本输入录制 UI、HarmonyOS hdc 文本输入、Shell 终端（adb / hdc / 本机命令）。
- 尚未实现：Native adb 的 scrcpy 视频流直接嵌入 Chrome 左侧；Native adb 文本输入通过内置 scrcpy server 发送完整 Unicode。
- 推荐演进：先用 Native screenshot + XML 轮询支持录制和元素检查，再增加本地视频代理/WS；Native 文本输入复用 WebUSB 的 scrcpy control packet 编码。

### 已实际实现

- Android Native Messaging host：`com.mobiletestrecorder.adb`，桥脚本为 `companion/adb-bridge.py`。
- adb 桥命令：`list`、`device_info`、`size`、`shell`、`screenshot`、`dump`、`tap`、`swipe`、`key`、`type`、`launch`、`apps`、`pair`、`connect`、`shell_open`、`shell_write`、`shell_stop`。
- Android USB 和 Wi‑Fi 连接都通过同一个 Native Messaging adb 桥；Wi‑Fi 配对使用 `adb pair`，连接使用 `adb connect`。
- 大截图/UI XML 响应在桥端按小于 Native Messaging 单帧限制的大小分片，扩展端按 `reqId` 收齐后重组。
- HarmonyOS/OpenHarmony 使用独立的 `com.mobiletestrecorder.hdc` host 和 `companion/hdc-bridge.py`；对应清单为 `companion/hdc_bridge.json`。
- 扩展端驱动在 `dist/recorder.js` 中实现 `AdbClient`、`AdbNativeDriver`、`HdcClient` 和 `HdcDriver`，复用截图、UI 树、点击、滑动、返回、输入、启动应用和应用列表流程。
- Native Messaging 连接失败、超时或断开时，扩展端会拒绝未完成请求并清理 pending 请求；连接初始化失败时会主动关闭失效端口。
- Inspector 手机屏幕支持悬停坐标提示：页面端根据截图/XML 坐标空间和预览缩放比例显示设备像素 `x/y`；提示层不接收鼠标事件，因此不会影响点击、元素悬停高亮或定位。
- Android 四方向滑动和返回动作统一由当前 driver 执行。滑动前检查设备尺寸并计算起止点；Native bridge 接收完整坐标时执行 `adb shell input swipe`，缺少坐标但有 `direction` 时按设备尺寸兜底计算。返回使用 Android `KEYCODE_BACK`（4）。
- adb 截图响应从 PNG 头部返回实际 `width/height`，用于坐标换算和滑动参数生成；bridge 会校验坐标、速度范围并返回明确错误，避免无效参数进入 adb。

### 当前未实现或仅为设计项

以下章节中的内容目前没有对应的桌面 Helper 服务代码或已验证 HTTP 接口：

- `http://127.0.0.1:<port>` Helper server、随机 token、`/health`、`/session`、`/mirror/*`、`/ws/mirror`。
- 无窗口 scrcpy 常驻会话、Android/iOS 剪贴板双向同步、`/ws/clipboard` 和 `/ws/events`。
- mDNS 自动发现、二维码无线配对、指数退避自动重连、`adb track-devices` 常驻跟踪。
- `/adb/release` 的 Helper HTTP 语义、设备互斥锁和多设备后台保持连接。
- iOS WDA 签名向导、免费账号安装 WDA、Appium 会话以及 Claude MCP HTTP/stdio 服务。
- 设计稿中的 helper API v2 能力字段和 `helperApi >= 2` 验收条件。

### 当前 Native Messaging 配置

| 平台 | Host 名称 | Manifest | Bridge | 当前用途 |
| --- | --- | --- | --- | --- |
| Android | `com.mobiletestrecorder.adb` | `companion/adb_bridge.json` | `companion/adb-bridge.py` | USB、Wi‑Fi adb、Shell 终端 |
| HarmonyOS/OpenHarmony | `com.mobiletestrecorder.hdc` | `companion/hdc_bridge.json` | `companion/hdc-bridge.py` | USB、hdc 无线连接、Shell 终端 |

Native Messaging manifest 中的 `allowed_origins` 必须与当前扩展 ID 完全一致。当前固定 key 对应的扩展 ID 为 `jngkegodjfpeidjdiicpopdbadilehka`。修改 manifest 或 bridge 后，需要重新加载扩展并关闭旧 recorder 页面，避免复用失效的 Native Messaging port。

### 与扩展的互斥关系

- 当前 Android Native adb 与 WebUSB 是两条替代连接路径，不应同时控制同一设备。
- 若 Native Messaging adb 已连接，应先断开它，再尝试 WebUSB；反过来也一样。
- 当前代码没有实现本设计中的 HTTP `/adb/release` 协调接口，因此设备被另一 adb 客户端占用时，需要手动断开其他客户端或重启 adb 连接。

### 当前验证建议

```bash
python3 -m py_compile companion/adb-bridge.py companion/hdc-bridge.py
node --check dist/recorder.js
python3 -m json.tool companion/adb_bridge.json >/dev/null
python3 -m json.tool companion/hdc_bridge.json >/dev/null
```

Native Messaging 调试时应使用 stderr 记录诊断信息，stdout 只能输出带 4 字节长度前缀的 JSON 消息；截图和 UI XML 必须验证大响应分片与扩展端重组。
