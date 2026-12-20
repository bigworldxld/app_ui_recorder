# APP UI Recorder for Android / HarmonyOS / iOS（代码导读）

> 版本：0.6.6 · Manifest V3 · 作者 bigworldxld
> 本文档基于对已安装扩展目录的静态阅读整理，说明代码结构、运行流程、主要函数和使用方式。

---

## 1. 这是什么

一个 Chrome 扩展，用来在浏览器里**录制、检查、回放移动端（Android / HarmonyOS / iOS）UI 测试**，并能导出 Appium / WebdriverIO 等框架的自动化脚本。

能力分四块：

| 能力 | 说明 |
| --- | --- |
| 手机投屏 + 录制 | 把真机/模拟器/网页"手机化"后显示在页面里，点屏幕即录制动作 |
| 元素检查（Inspector） | 把界面解析成 XML 组件树，给出 id / accessibility id / xpath / uiautomator 定位器 |
| 回放与自愈 | 逐步骤回放，主定位器失败时按备选定位器、相似元素、滚动、系统弹窗自动兜底 |
| 代码导出 | 生成 WebdriverIO、pytest、Java+TestNG、Maestro、Playwright 脚本，可通过 helper 直接运行 |
| 多语言界面 | 内置中文 / English 切换，默认中文，偏好保存在 localStorage |
| HarmonyOS / OpenHarmony 支持 | 通过华为 `hdc` 工具连接鸿蒙设备，支持元素检查、录制、回放，并导出 hdc shell/Python 脚本 |
| 手机与电脑双向复制 | Android Native Messaging 模式通过后台 `scrcpy --no-window` 开启/关闭剪贴板同步；华为 hdc 模式可获取和发送手机粘贴板文本 |
| 录制文本输入 | 录制模式中点击“⌨ 文本输入”，选择元素后在右侧输入数字、字母、中文或符号，完成后发送并记录为 `type` 步骤 |
| Shell 终端 | 主界面新增「🖥 终端」页签，支持通过 Native Messaging 桥执行 `adb shell`、`hdc shell` 或本机系统命令，带流式输出、命令历史和常驻会话 |

六种"设备"来源，共用同一套录制/回放逻辑：

1. **USB 真机（Android）** —— 优先通过 Native Messaging 调用本机 `adb`，未安装 `adb` 时回退 WebUSB + 纯 JS 的 ADB 实现 + scrcpy 实时投屏，不装任何本地软件。
2. **Wi-Fi 真机（Android）** —— 通过 Native Messaging 调用本机 `adb pair` / `adb connect`，不依赖 Chrome Apps 专用的 `chrome.sockets.tcp`。手机和电脑需处于同一 Wi-Fi，并开启 Wireless debugging。Android 11+ 首次连接先填写配对端口和六位配对码，点击 Pair，再填写手机当前显示的 connect port 点击 Connect。
3. **HarmonyOS / OpenHarmony（华为 hdc）** —— 通过 `companion/hdc-bridge.py` 原生消息桥调用 `hdc`，支持元素检查、录制、回放。
4. **桌面 helper** —— 本地 Node 程序（Appium MCP 引擎），负责 iOS 真机/模拟器、Android 模拟器、脚本运行、Claude 连接。
5. **Demo 手机** —— 内置的假 App（登录页 + 列表），无需设备即可体验录制与代码生成。
6. **网页手机模拟器** —— 把任意 http(s) 网站上装进指定机型的屏幕尺寸里（含 UA、DPR、触屏），同样可录制。

---

## 2. 目录与文件职责

```
manifest.json          扩展清单（MV3、权限、后台 SW、内容脚本）
background.js          Service Worker：图标点击、右键菜单、手机视图的 DNR 规则
recorder.html          主界面（三块视图 + 全部 Tab + 弹窗）
recorder.css           主界面样式
dist/recorder.js       主界面逻辑（esbuild 打包产物，约 1.9 万行，内含依赖）
web/launcher.js        网页顶部"📱 View on phone"小条（内容脚本，仅在顶层框架）
web/emulate.js         把 iframe 伪装成手机（MAIN world，document_start，所有框架）
web/agent.js           网页版"驱动"：把 DOM 转成元素树、执行点击/输入/滚动
web/phoneview.js       整站"手机视图"覆盖层（由后台注入，非自动内容脚本）
vendor/scrcpy-server-v3.3.3   scrcpy 服务端 jar（USB 投屏时推送到手机）
companion/             本地原生消息桥：adb-bridge.py（Android adb 桥 + shell 终端）+ hdc-bridge.py（鸿蒙 hdc 桥 + shell 终端）+ 注册文件
icons/                 图标
```

`dist/recorder.js` 虽然是一个文件，但保留了源码模块注释，可以按下面的分界阅读：

| 模块 | 行范围 | 职责 |
| --- | --- | --- |
| `shared/source.js` | 32–320 | 解析 Android/iOS 界面 XML、命中测试、生成定位器、树视图数据 |
| `shared/generators.js` | 322–883 | 各框架代码模板生成（wdio / pytest / java / maestro / playwright） |
| `shared/ai.js` | 885–1044 | LLM 生成/改写代码、AI 测试代理（本构建被开关关闭） |
| `shared/frameworks.js` | 1046–1108 | 框架清单（名称、扩展名、运行命令、是否模板） |
| `shared/apk-label.js` | 1110–1311 | 直接读 APK 二进制，取应用名与包名 |
| `node_modules/yuv-*` | 1313–2182 | scrcpy 视频帧 YUV/WebGL 渲染 |
| `shared/heal.js` | 2184–2368 | 回放自愈：定位器回退、相似元素匹配、滚动、弹窗 |
| `shared/agent.js` | 2370–2499 | AI 逐步操作代理（AI 功能） |
| `shared/devices.js` | 2501–2741 | 机型库（iPhone/Pixel/Galaxy/折叠/双屏/平板等）与屏幕换算 |
| `shared/layout-check.js` | 2743–2829 | 布局检查规则（越界、截断、小点击区、重叠、铰链） |
| `drivers/display.js` | 2837–2867 | `wm size/density` 解析与冷启动计时命令封装 |
| `drivers/xml-driver.js` | 7796–7923 | 驱动基类：定位器→XPath、`waitFor/clickEl/typeEl/alert` |
| `drivers/usb.js` | 13733–14032 | WebUSB/ADB/scrcpy 真机驱动 |
| `drivers/mirror.js` | 13604–13731 | scrcpy 投屏封装（触摸/按键/输入/截图） |
| `drivers/demo.js` | 14034–14329 | Demo 假手机驱动 |
| `drivers/mjpeg.js` | 14331–14394 | iOS 的 MJPEG 实时画面封装 |
| `drivers/helper.js` | 14396–14610 | 桌面 helper 客户端 + helper 驱动（REST） |
| `store.js` | 14617–14629 | `chrome.storage.local` 薄封装（回退 localStorage） |
| `simulator.js` | 14631–15192 | 机型切换（改屏幕尺寸/密度）与"设备检查(Device check)" |
| `drivers/web.js` | 15198–15585 | 网页手机模拟器驱动（iframe + postMessage RPC） |
| `phonesim.js` | 15587–15876 | "Phone Simulator — Record & Run" 页面逻辑 |
| `recorder.js` | 15878–18821 | 主控制器：状态、连接、刷新、录制、库、回放、导出、Inspector |

> 注意：`dist/recorder.js` 是构建产物。要改逻辑应改源码（`extension/src`、`shared/`）后重新打包，直接改 dist 会在下次构建时丢失。

---

### 2.2 Windows 电脑配置 Google Chrome 原生消息桥

Windows 下，Chrome 通过注册表找到 Native Messaging host 的 manifest，再由 manifest 中的 Python 脚本调用 `adb` 或 `hdc`。Android 和 HarmonyOS 都需要分别完成一次配置。

1. **准备运行环境**：安装 Python，并确认在 PowerShell 中执行 `python --version` 可以正常返回版本号。安装对应的 `adb` 或 `hdc`，确保命令已加入 PATH；也可以稍后在系统环境变量中设置 `ADB_PATH` 或 `HDC_PATH` 指向对应的 `.exe` 文件。
2. **加载扩展并获取 ID**：打开 Chrome 的 `chrome://extensions`，开启右上角“开发者模式”，点击“加载已解压的扩展程序”，选择项目根目录 `app_ui_recorder`。复制该扩展显示的 ID，后面需要写入两个 manifest。
3. **修改 manifest**：分别打开 `companion/adb_bridge.json` 和 `companion/hdc_bridge.json`，将 `allowed_origins` 中的扩展 ID 替换为刚刚复制的 ID，并把 `path` 改为本机脚本的绝对路径。例如项目位于 `C:\Users\你的用户名\Desktop\app_ui_recorder` 时，JSON 中应使用双反斜杠：

   ```json
   "path": "C:\\Users\\你的用户名\\Desktop\\app_ui_recorder\\companion\\adb-bridge.py"
   ```

   `hdc_bridge.json` 对应填写 `hdc-bridge.py`。不要直接保留示例中的 `/Users/duxu/...` 路径；Chrome 无法使用该 macOS 路径。
4. **导入注册表**：用记事本确认 `companion/register-adb-bridge.reg` 或 `companion/register-hdc-bridge.reg` 中 `@=` 后面的路径也指向本机对应的 `.json` 文件。保存后双击 `.reg` 文件，并在 Windows 弹窗中确认导入。若项目路径含空格，注册表路径仍需使用双反斜杠。
5. **重载并验证**：回到 `chrome://extensions`，点击扩展的“重新加载”，然后打开扩展连接页。Android 选择 Android USB；鸿蒙切换到 **🟠 HarmonyOS**，点击“刷新”，确认能够看到设备并连接。

如果只使用一种设备，只需配置对应的桥。修改 manifest 或注册表后，需要重新导入 `.reg` 文件并重新加载扩展。

---

### 2.3 Android adb 原生桥与连接优先级

Android USB 连接会先尝试 Native Messaging：扩展通过 `companion/adb-bridge.py` 调用本机 `adb`，完成设备探测、截图、UI dump、点击、滑动、返回、输入和启动应用。只有桥不可用、没有安装 adb 或没有找到可用设备时，才回退到 Chrome/Edge WebUSB + 纯 JS ADB。

1. **安装 adb**：安装 Android SDK Platform-Tools，确保 `adb` 在 PATH 中；也可以设置 `ADB_PATH` 指向 `adb` 或 `adb.exe`。
2. **手机开启调试**：打开开发者选项和 USB 调试，并在手机上确认 RSA 授权。
3. **注册原生消息桥**：编辑 `companion/adb_bridge.json`，将 `allowed_origins` 中的 `YOUR_EXTENSION_ID` 替换为扩展 ID。Windows 双击 `companion/register-adb-bridge.reg`；macOS/Linux 将 manifest 放入`~/Library/Application Support/Google/Chrome/NativeMessagingHosts/`，并确保 `path` 指向可执行的 Python wrapper 或脚本。
4. **重载扩展并连接**：连接页点击 Android USB 连接。若 adb 桥未注册或 adb 不存在，页面自动使用 WebUSB 兜底。

---

### 2.4 鸿蒙 hdc 桥的安装（HarmonyOS / OpenHarmony）

要连接华为鸿蒙设备，需要安装一个本地原生消息桥，把扩展的请求转发给 `hdc` 命令行工具。

1. **安装 hdc**：随 DevEco Studio 一起安装，确保 `hdc` 在 PATH 中；或设置环境变量 `HDC_PATH` 指向 `hdc.exe`。
2. **手机开启调试**：设置 → 关于手机 → 连续点击"版本号"7 次 → 返回 → 开发者选项 → 打开"USB 调试"。
3. **注册原生消息桥**：编辑 `companion/hdc_bridge.json`，将 `allowed_origins` 中的 `YOUR_EXTENSION_ID` 替换为扩展 ID，并将 `path` 改为 Windows 下 `hdc-bridge.py` 的绝对路径。Windows 双击 `companion/register-hdc-bridge.reg` 导入注册表；macOS/Linux 需把 manifest 放到 `~/Library/Application Support/Google/Chrome/NativeMessagingHosts/`。
4. **重载扩展**，在连接页切换到 **🟠 HarmonyOS** 标签，点击 **刷新**，选择设备并 **连接**。

Wi-Fi 连接：在终端运行一次 `hdc tconn <手机IP>:5555`，设备即出现在列表中。

### 2.5 双向复制

连接设备后，工作区的 **双向复制** 标签会按当前连接模式显示对应能力：

- **Android Native Messaging adb**：点击“开启双向复制”后，扩展向 `com.mobiletestrecorder.adb` 发送 `scrcpy` 请求。`companion/adb-bridge.py` 会解析 `SCRCPY_PATH`、Native Messaging 的 `PATH` 和 macOS 常见安装路径，然后通过系统终端启动 `scrcpy -s "<设备号>" --no-window`；macOS 使用 Terminal.app，Windows 使用 `cmd.exe`。再次点击会终止该终端中的 scrcpy 进程，断开设备或 Native host 退出时也会清理进程。页面只允许 `driver.kind === "adb"` 的 Native adb 设备使用此功能。
- **Android WebUSB / 纯 JS ADB**：不提供此功能，页面会明确提示需要改用 Native Messaging adb 模式。
- **华为 HarmonyOS Native Messaging hdc**：点击“获取华为手机粘贴板”调用 `hdc shell testhelper get-pastedata` 并把结果写入文本框；编辑文本后点击“发送”，调用 `hdc shell testhelper set-pastedata "<文本>"`。

Native Messaging 请求和响应使用长度前缀 JSON。页面只传递结构化参数；华为粘贴板文本作为独立的 `subprocess` 参数传入，不经过 shell 字符串拼接。scrcpy 的启动状态由 bridge 返回 `{ "running": true/false }`，页面据此切换按钮和状态提示。

### 2.6 Native adb 截图与多屏设备

Native adb 的 Tree 和屏幕截图是两条独立链路：Tree 通过 `uiautomator dump` 获取 XML，屏幕通过 `adb exec-out screencap -p` 获取 PNG。因此 Tree 能获取不代表截图通道一定正常。

部分 Android 多屏设备会在截图字节流前输出警告，例如：

```text
Multiple displays were found, but no display id was specified!
```

`companion/adb-bridge.py` 的 `normalize_png()` 会定位 PNG 文件头 `89 50 4e 47 0d 0a 1a 0a`，移除文件头之前的设备警告，并在返回扩展前校验 PNG。没有合法 PNG 时，bridge 返回截图失败，而不是把无效数据交给页面渲染。

---

## 3. 整体架构

```
┌───────────────────────────── 浏览器 ─────────────────────────────┐
│ recorder.html  ──引用──▶ dist/recorder.js （录制器 UI / 控制中心）│
│      │                                                            │
│      ├─ 选择1: WebUSB ── ADB(TCP over USB) ── scrcpy ──▶ Android 真机
│      ├─ 选择2: HTTP/nativeMessaging ──▶ 桌面 helper(Appium MCP)
│      │                                   ├─▶ iOS 真机/模拟器
│      │                                   ├─▶ Android 模拟器
│      │                                   └─▶ 运行导出的脚本
│      ├─ 选择3: DemoDriver（纯前端假设备）
│      └─ 选择4: WebDriver ── <iframe name="mtr:{…}"> ──▶ 目标网站
│                                 ▲                 │
│                                 └── web/agent.js ┘（元素树/点击）
│                                 web/emulate.js（UA/DPR/触屏伪装）
│
│ background.js（SW）── 图标/右键菜单 / Phone view 的 DNR 会话规则
│ web/phoneview.js ── 覆盖层：把当前页装进某机型屏幕
└──────────────────────────────────────────────────────────────────┘
```

三个关键设计：

1. **统一"驱动接口"**。所有设备（USB / helper / demo / web）实现同一组方法，主控制器不关心底层：
   `screenshot()`、`source()`、`tap/swipe/back`、`clearText/inputText`、`launch()`、`caps()`、`disconnect()`，
   可选 `startMirror()`（实时画面）、`display/setDisplay/restoreDisplay`（改分辨率）、`coldLaunch()`（计时启动）。
2. **统一"元素模型"**。网页版 agent 把 DOM 序列化成 **与 Android `uiautomator dump` 同构的 XML**（`class/text/resource-id/content-desc/bounds`），
   因此命中测试、定位器生成、断言、回放、代码导出对网页和原生 App 完全复用。
3. **定位器是一组候选**。每个元素记录 `primary` + `alternatives`，回放时按顺序尝试，失败后还会做相似元素匹配。

---

## 4. 代码流程

### 4.1 扩展启动：点击工具栏图标（`background.js`）

`api.action.onClicked`（L48）分支：

- 当前页是 `chrome://`、新标签页、应用商店等扩展无权修改的页面 → `openRecorder()`。
- 其他 http(s) 页面 → `phoneView(tab)`：用 `chrome.scripting.executeScript` 注入 `web/phoneview.js`，即"把当前网页装进手机"。

`openRecorder()`（L7）会先查 `storage.session.recorderTabId`，已存在则聚焦该标签页，否则新建 `recorder.html`。

右键菜单（L91–116，安装/浏览器启动时创建）：

| 菜单项 | 行为 |
| --- | --- |
| Open APP UI Recorder | 打开主界面 |
| View this page on a phone | 对当前页注入 phoneview.js |
| Show the 📱 View on phone button | 解除该站点/全局隐藏并立即显示顶部小条 |
| Record this page in Phone Simulator | 记录 `openSite` 到 session 存储并打开主界面，直接进"网页手机模拟器" |

后台维护的手机视图规则（L26–42）：
`declarativeNetRequest.updateSessionRules` 按标签页加两条规则 ——
① 把所有子资源/请求的 `user-agent`、`sec-ch-ua-mobile`、`sec-ch-ua-platform` 改成目标机型；
② 对 `sub_frame` 移除 `x-frame-options`、`content-security-policy`，让页面能被 iframe 嵌套。
规则 id = `1000000 + tabId*2`，标签页关闭时清理（L57）。

后台消息（L59–75）：`mtr-phoneview-rules`（装规则后才回包，保证首次加载即生效）、`mtr-phoneview-close`、`mtr-phoneview-open`、`mtr-open-site`。

### 4.2 主界面启动序列（`dist/recorder.js` L18797 起）

```
读 settings（chrome.storage.local）→ 应用主题
fillFrameworks() / fillPreviewFrameworks()      填导出框架下拉
读 view / follow / homePlatform                 恢复上次视图、跟随开关、平台页签
applyAiVisibility()                             AI 开关（本构建关闭，见 §8）
renderSteps() / updateRecUI() / renderHistory()
await initHelper()                              尝试 nativeMessaging 唤起 helper
renderLibrary()
autoConnectUsb()                                若恰好一个已授权 USB 设备则自动连
location.search 含 demo → enterStudio(new DemoDriver())
```

`initHelper()`（L15979）：先 `HelperClient.launch()`（`chrome.runtime.connectNative("com.aiqeacademy.mobilestud")`，
helper 回 `{type:"ready", port, token, engine, mcpUrl, …}`），失败则用设置里的 helperUrl + 配对码走 `HelperClient.manual()`；
两者都失败则显示"下载 helper"卡片，并每 4s 轮询一次（`watchForHelper`）。

### 4.3 连接设备

四类入口分别对应：

| 入口 | 代码 | 说明 |
| --- | --- | --- |
| `#usbConnect` | `connectUsb()` L16346 | `UsbDriver.connect` → `device.connect()` → `AdbDaemonTransport.authenticate`（凭证存 IndexedDB，提示"允许 USB 调试"）→ `init()` |
| `#helperStart` | L16078 | `HelperDriver.start(helper, opts, device)` → `POST /session`（Android 传 appPackage/appActivity，iOS 传 bundleId） |
| `#demoConnect` | L16382 | `new DemoDriver()` |
| Phone Simulator 打开网站 | `phonesim.openSite()` L15676 | `WebDriver.open({device, screen, url})`，申请网站权限、注册内容脚本、装 DNR 规则 |

统一进入 `enterStudio(driver)`（L16383）：切换视图、显示设备芯片、`loadApps()` 读取应用列表、
`startLive(driver)` 起实时画面（scrcpy 画布 / iOS MJPEG / 网页 iframe 包装）、`refresh()` 首次读屏、
通知模拟器模块 `SIM.onConnect` 与 `PSIM.afterConnect`。

`UsbDriver.init()`（L13813）细节：读机型与 Android 版本、`pm list packages -3` 拿用户应用、
`wm size` 拿屏幕分辨率、`dumpsys window` 识别前台应用（只把"用户安装的 App"当作被测应用）。

### 4.4 读屏与"跟随手机"刷新

`refresh()`（L16611）：

1. 实时模式则直接使用投屏画面，否则 `driver.screenshot()`（USB 走 `screencap -p` 或投屏快照）并更新 `<img>`。
2. 异步 `driver.source()`（USB：`uiautomator dump` + 规范化；helper：`GET /source`；网页：agent 的 `dump` op），
   超时 25s；失败时记录 `S.xmlError`，此时仍可按坐标录制。
3. 更新 `S.screenPkg`（从 XML 的 `package=` 取），重绘元素框、Inspector 树、模拟器外框。

"Follow phone"（`followTick` L16692、`quietSync` L16769）在空闲时轮询：
有投屏则比较解码帧数 + 画面缩略图签名，无投屏则每 1.5s 截图比对大小；
变化后重新 dump 并保持已选元素选中（`repinAfterChange` 按定位器重新定位）。
`ensureFreshLayout()`（L16802）在点击前确保 XML 是当前帧的，避免布局过期导致点错。

坐标换算：`devicePoint(ev)`（L16876）把鼠标位置按画面缩放比例映射到设备像素；
`screenGeom()` 还会用 XML 根节点尺寸与截图宽高比做一致性校验（`coordSpace`）。

### 4.5 录制流程

```
点击 #phone → onScreenClick(ev) L17080
  ├─ 正在输入 → 若点在输入框外先 finishTyping()
  ├─ 视图/模式判定：
  │    Alt+点击 或 Inspector 视图或 inspect 模式 → pin(analyze(xml,x,y)) 只看不点
  │    assertVisible / assertText → 记录断言
  │    命中可编辑元素 → startTyping()（键盘输入条，边打边发到设备）
  │    其余 → recordAndDo("tap", …)
  └─ 每次动作前 ensureFreshLayout()，动作用 analyze() 取最小可交互节点
```

`analyze(xml, x, y)`（`shared/source.js` L237）：找出所有包含该点的节点，按面积升序，优先取"有信息量"的
（content-desc / resource-id / text / clickable），返回 `{element, locator, alternatives, name, index, raw}`。

`recordAndDo(action, info, p, extra)`（L17251）：

1. 判断是否需要录制：`S.rec === "recording"` 且不在被测应用之外（`outsideApp()`，权限弹窗除外）；
   断言即使未开始录制也会入列。
2. 在设备上执行动作（`launch` / `tap` / `type` / `swipe` / `back`）。
3. 推入步骤对象 `{id, action, label, locator, alternatives, element, css, x, y, text, direction, ms, appId}`。
4. `renderSteps()` 重绘、标脏、必要时切回 Recorder 页签，然后 `refresh()`。

开始录制 `beginRecording(fresh)`（L17023）：可清空旧步骤；默认勾选"Start from a fresh app launch"时会先插入一条 `launch` 步骤，
保证测试从 App 首屏开始。结束 `stopRecording()`（L17059）会结算计时并提示命名保存。

### 4.6 回放流程（含自愈）

`#runCurrent` / Library 的 `#runAll` → `runTests(docs)`（L17756）→ 为每个目标设备建 `lane` → `runLane()`（L17801）→ 逐步 `runStepResilient()`。

- `adaptSteps(steps, from, to)`：录制屏尺寸与当前设备不一致时按比例换算坐标。
- 勾选 "Fresh app start" 时在开头补一条 `launch`；若 App 未安装则整条用例直接报错。
- `runStepResilient(d, s, log)`（`shared/heal.js` L2308）执行单步：`tap/type/assertVisible/assertText/launch/swipe/back/wait`；
  遇到 `stale / timeout / ECONNRESET` 等瞬时错误自动重试一次。
- `resolveLocator(d, step, log)`（L2237）定位策略顺序：
  1. 主定位器（8s 超时）
  2. 记录的备选定位器（各 1.5s）→ 记为 `alternative` 自愈
  3. 相似元素匹配 `findSimilar`（class/文本/id/位置打分，阈值 6）→ `similar`
  4. 滚动 3 屏再试（helper 用 `scrollTo`，其他用 swipe）
  5. 若被系统权限弹窗遮挡且文案安全（allow/ok/notification…）→ 自动点允许后重试
- 结果写入 `runs`（最多 50 条）与用例的 `lastRun`（`saveResults` L17920）；
  发生自愈时可点 "Save healed locators to the test" 把新定位器写回用例（L17943）。
- Run 页支持多设备并行"lane"，每个 lane 显示进度与缩略图。

### 4.7 代码导出与脚本运行

`#generateBtn`（L18037）：

```
codeCtx() L18031  → {platform, caps, screen, appiumUrl, testName}
fw = frameworks[选择]
baseline = generators[fw](steps, ctx)        // 模板生成
若勾选 "Refine with AI" 或该框架无模板 → ai.generateWithAI(...)（本构建不可用）
```

`shared/frameworks.js` 中的框架：

| id | 名称 | 模板 | 运行命令 |
| --- | --- | --- | --- |
| `wdio` | WebdriverIO + Mocha | 是 | `npx mocha --timeout 180000 {file}` |
| `pytest` | Appium Python + pytest | 是 | `python3 -m pytest -s -q {file}` |
| `java` | Appium Java + TestNG | 是 | `mvn -q test -Dtest={class}` |
| `maestro` | Maestro YAML | 是 | `maestro test {file}` |
| `playwright` | Playwright（网页手机） | 是 | `npx playwright test {file}` |
| `uiautomator2` | Python + uiautomator2（仅 Android） | 是 | `python3 {file}` |
| `robot` / `espresso` / `xcuitest` / `detox` / `flutter` / `custom` | 非模板 | 否 | 需 AI（本构建隐藏） |

> `uiautomator2` 是**本目录已打补丁新增**的模板（非 Appium，直连 ATX agent），纯前端即可生成与下载；
> 映射规则、生成器源码与注意事项见 [§10](#10-附导出-python--uiautomator2-脚本)。
> `pytest` 仍是 Appium 版本；要跑 uiautomator2 需 `pip install uiautomator2`。

`#runScript`（L18073）：必须先有 helper；若当前用 USB 直连，会先断开 USB 把设备让给 Appium，
再 `POST /run {framework, code, testName, command, appiumUrl}`，用 `watchRun` 流式拉日志。
`#exportJson` 导出用例 JSON（schema `mobile-stud/test@1`）。

### 4.8 网页手机视图（Phone view）

1. `web/phoneview.js`（打包了 `shared/devices.js`）在顶层页面创建 fixed 覆盖层（关闭的 shadow root），
   内含机型下拉（按品牌分组）、旋转、缩放、重载、规格显示、"⏺ Record & run tests"。
2. iframe 的 `name` 是 `mtr:{"ua","ios","dpr","model","view":true}`；
   `web/emulate.js` 在**页面脚本执行前**读取它，覆写 `navigator.userAgent/appVersion/platform/maxTouchPoints/vendor/userAgentData`、
   `devicePixelRatio`、`ontouchstart`，并让 `(pointer: coarse)`、`(hover: none)` 匹配。
3. iframe 加载前先给后台发 `mtr-phoneview-rules`，后台装好 DNR 头规则后才回包，因此首屏请求就带手机 UA、且不受 X-Frame-Options 限制。
4. 关闭时发 `mtr-phoneview-close` 清规则；选择记到 `storage.local.phoneView`；
   刷新后若要继续留在手机视图，靠 `sessionStorage.mtrPhoneView` 自动重开，连续两次被页面"跳出"则放弃并提示。
5. 点"Record & run tests" → 后台 `mtr-open-site` → 主界面用 `WebDriver` 以同一机型打开该网站。

`web/launcher.js` 是网页顶部那条"📱 View on phone"：同样用关闭 shadow DOM 隔离样式，
可"本网站隐藏/全部隐藏"，被站点脚本删掉会自动挂回（MutationObserver + 2s 轮询），
可用右键菜单恢复；扩展重载后旧副本会自杀（检测 `api.runtime.id`）。

### 4.9 网页手机模拟器驱动（WebDriver）

`WebDriver`（L15284）把录制器当作"Appium"：

- `startMirror()` 建 `<iframe name="mtr:{token,…}">`，按机型 dp 尺寸渲染，再等比缩放进左侧手机框；外层加一层 `cover` 拦截滚轮转成页面滚动。
- `call(op, args)` 用 `postMessage({mtr: token, id, op, args})` 发 RPC；`web/agent.js` 校验来源/令牌后执行
  `dump | tap | type | clear | press | scroll | timing | back | url` 并回包。
- `source()` = `dump`（DOM → 与 Android 同构的 XML）；`screenshot()` = `chrome.tabs.captureVisibleTab` 后按窗口比例裁剪。
- agent 侧动作是**真实事件派发**（pointer/touch/mouse/keyboard + 原生 input value setter + `form.requestSubmit`），
  并用 `lastField` 记住"刚点过的输入框"，因为录制器自己持有键盘、输入框可能失焦。

### 4.10 USB 真机通道（WebUSB + 纯 JS ADB + scrcpy）

- 传输层：`@yume-chan/adb`（纯 JS ADB 协议，含 RSA 认证与 IndexedDB 凭证库）＋ `adb-daemon-webusb`。
  浏览器直接占用 Android USB 调试接口，因此必须避免 adb server、Android Studio、Appium 或其他 adb 客户端同时占用设备。
- 连接流程：`connectUsb()` 请求 WebUSB 设备 → 建立 ADB over WebUSB → 读取设备 serial、分辨率和 density → 创建 `UsbDriver` → 进入统一录制/Inspector 页面。
- 读屏流程：`source()` 通过 ADB shell 执行 `uiautomator dump`，`normalizeDump()` 将 Android hierarchy 规范化为统一 XML；`screenshot()` 通过 ADB 获取 PNG。图片和 XML 共同用于坐标换算、元素命中和定位器生成。
- 普通动作流程：点击、滑动、返回和应用启动通过纯 JS ADB 的 shell/同步接口执行；普通 `input text` 只适合 ASCII 文本。
- 实时投屏流程：首次需要实时画面时，`ScrcpyMirror.start()` 将项目内的 `vendor/scrcpy-server-v3.3.3` 推送到设备的 `/data/local/tmp/mobile-stud-scrcpy-server.jar`，启动 scrcpy server 并建立视频/control 通道；视频帧由 WebCodecs/YUV 渲染到左侧 canvas，触摸、按键和输入通过 control channel 发送。
- 文本输入流程：ASCII 使用 scrcpy `injectText`；中文、emoji 和其他非 ASCII 文本使用 scrcpy clipboard `setClipboard({ paste: true })`，由手机当前输入框完成粘贴。因此“⌨ 文本输入”模式在 WebUSB 路径下不依赖 `adb shell input text`。
- 断言和录制仍共用统一驱动：屏幕点击先按坐标解析 XML，再根据当前模式执行 tap、Assert visible、Assert text、Inspect 或 type。
- 装 App：`installApk()` 用 ADB sync 分块推送到 `/data/local/tmp/mtr-install.apk`，再执行 `pm install -r -t -g`。
- Shell 终端：连接后「🖥 终端」会自动出现 `设备 shell（WebUSB 直连）` 选项，通过 `adb.subprocess.noneProtocol.pty()` 打开 `shell:` 会话，与投屏共用同一条 ADB 传输，零安装、无额外进程。

### 4.11 设备检查（Device check）

`runCheck()`（L15038）：

```
for 每台目标机型:
  setDisplay({width,height,density})   // wm size / wm density
  重启投屏 → coldLaunch(pkg)            // am start -W -S，读 TotalTime
  按 0.5s/1s/2s/4s 截帧做加载电影条
  4s 后 dump → checkLayout()            // 越界/截断/贴边/铰链/小点击区/重叠
恢复原分辨率 → 生成可下载 HTML 报告
```

`checkLayout()`（`shared/layout-check.js` L2781）规则：元素越出屏幕（error）、文本以"…"结尾（截断）、
非可点击文本贴边、跨折叠屏铰链（error）、点击区小于 48dp/44pt、可点击元素互相重叠（>25%）。

---

### 4.11 Android Native Messaging adb 通道

Native Messaging 是 Chrome 扩展与本机程序之间的标准进程通信机制。扩展通过 `chrome.runtime.connectNative("com.mobiletestrecorder.adb")` 连接 `companion/adb_bridge.json` 指定的 `companion/adb-bridge.py`，请求和响应使用 4 字节长度前缀的 JSON 帧；stdout 只允许输出协议帧，诊断信息应写 stderr。

```text
recorder.js AdbClient
  → chrome.runtime.connectNative
  → com.mobiletestrecorder.adb
  → companion/adb-bridge.py
  → 本机 adb executable
  → Android 设备
```

桥端将 `list`、`device_info`、`size`、`screenshot`、`dump`、`tap`、`swipe`、`key`、`type`、`launch`、`apps`、`pair`、`connect` 等结构化命令映射到 adb。截图和 XML 等大响应会由 bridge 分片，扩展端按 `reqId` 重组，避免超过 Native Messaging 单帧限制。设备连接优先使用该通道；Native host 不可用、adb 未安装或没有可用设备时才回退 WebUSB + 纯 JS ADB。

Native adb 的读屏和元素检查流程为：`adb exec-out screencap -p` 获取 PNG，`adb shell uiautomator dump` 获取 XML，页面端根据截图尺寸和 XML bounds 做坐标换算和元素定位。多屏设备截图前可能带有 adb 警告，bridge 的 `normalize_png()` 会定位 PNG 签名并校验后再返回。

Native adb 的“双向复制”是独立的 scrcpy CLI 旁路：页面向 bridge 发送 `scrcpy { action: "start"|"stop", target }`，macOS 通过 Terminal.app、Windows 通过 cmd.exe 启动本机 `scrcpy -s <serial> --no-window`，scrcpy 负责设备与电脑剪贴板同步。macOS bridge 使用临时 PID 文件检查真实 scrcpy 进程，不能用 `osascript` 进程的退出状态判断 scrcpy 是否退出。该功能不会自动把 scrcpy 独立窗口画面嵌入插件左侧；插件左侧仍由 Native adb 截图刷新，后续如需高帧率投屏需增加视频代理通道。

Native adb 普通 `type` 命令底层是 `adb shell input text`，存在 ASCII/厂商兼容限制。新的“⌨ 文本输入”录制会记录元素 locator、bounds、坐标和文本为 `type` 步骤；WebUSB 路径可用内置 scrcpy control channel 发送中文，而 Native adb 如需完整 Unicode 支持，应扩展 bridge 使用内置 `vendor/scrcpy-server-v3.3.3` 的 control channel（ASCII `injectText`，非 ASCII clipboard + paste），不能只依赖 `adb shell input text`。

### 4.12 HarmonyOS hdc 通道

华为设备使用独立的 `com.mobiletestrecorder.hdc` Native Messaging host 和 `companion/hdc-bridge.py`。页面将截图、UI tree、点击、滑动、返回和文本作为结构化请求发送给 bridge，bridge 再调用 hdc。文本输入使用 `hdc shell uitest uiInput inputText <text>`；“⌨ 文本输入”完成后同步发送文本并记录 `type` 步骤。

### 4.13 Shell 终端

主界面新增「🖥 终端」页签，让用户直接在浏览器里执行设备侧 `shell` 或本机系统命令，无需打开系统终端。设备侧命令有两条通道：

```text
recorder.html 终端面板
  → dist/recorder.js 终端控制器（termOpen / termRun / termStopSession）
      ├─ WebUSB 直连（S.driver.kind === "usb"）
      │    → TermUsbTransport → adb.subprocess.noneProtocol.pty()（shell: 服务）
      │    → TextDecoderStream 增量解码 output；TextEncoder 写 input；sigint() 发 Ctrl+C
      └─ Native Messaging（adb / hdc / 本机）
           → chrome.runtime.connectNative（复用已有 AdbClient / HdcClient 端口）
           → companion/adb-bridge.py 或 hdc-bridge.py
           → 常驻子进程：adb shell / hdc shell / cmd.exe / Q / K
           → 读线程流式回传 stdout/stderr → 页面按 session.id 路由显示
```

两条通道用一个统一的传输接口（`open / write / stop / dispose`，以及 `onData / onExit` 回调）封装：`TermUsbTransport` 走 WebUSB pty，`TermNativeTransport` 走桥协议。UI 只需要维护一个输出区和下拉框，切换模式时释放旧传输。

协议在现有 Native Messaging 帧（`{cmd, args, reqId}`）上扩展：

| 命令 | 作用 |
| --- | --- |
| `shell_open` | 打开或重开一个 shell 会话；参数 `{id, mode: "adb"|"hdc"|"local", target?, cwd?}` |
| `shell_write` | 向会话写入一行命令（含换行）；参数 `{id, text}` |
| `shell_stop` | 终止会话并清理进程树；参数 `{id}` |

桥侧用读线程把子进程输出按事件帧发回：`{event: "open"|"out"|"exit"|"error", id, stream?, text?, code?}`。前端按 `session.id` 过滤事件，非事件帧仍走原来的 `AdbClient.call()` / `HdcClient.call()` 请求-响应模型，互不干扰。

关键实现细节：

- **常驻会话**：打开一次 `adb shell` 后持续写入命令，省掉每次 spawn adb 客户端的开销（Windows 上约 40–100 ms/次），且设备内 `cd`、环境变量可保留。
- **编码**：adb/hdc 输出按 UTF-8 增量解码；本机 `cmd.exe` 按系统代码页（如中文 Windows 的 GBK）解码，避免中文乱码。
- **进程清理**：停止会话或桥进程退出时，Windows 用 `taskkill /T /F` 杀整棵进程树，Unix 用 `killpg`。
- **输出裁剪**：前端输出缓冲上限 30 万字符，超出后从最旧处截断，防止 `logcat` 等长输出撑爆页面内存。
- **WebUSB pty**：`shell:` 服务自带回显和提示符，因此该模式不再由页面重复 echo；`Ctrl+C` 走 `pty.sigint()`，可以中断 `top`、`logcat`。
- **设备互斥**：当前设备若正被 WebUSB 独占，Native adb 终端会提示先 Disconnect；需要在本机命令里跑 `adb ...` 时也会给一次提示。
- **本机命令安全**：首次切换到「本机命令」会弹确认框；每次页面加载只确认一次。WebUSB 模式下本机命令仍走 Native 桥（只需 Python，不需要 adb）。

---

## 5. 主要函数速查

### 后台与内容脚本

| 函数 | 位置 | 作用 |
| --- | --- | --- |
| `openRecorder()` | background.js:7 | 复用/新建录制器标签页 |
| `phoneRules(tabId, ua, ios, mobile)` | background.js:26 | 为目标标签页装 UA / 解 frame 限制的会话规则 |
| `phoneView(tab)` | background.js:43 | 注入 `web/phoneview.js` |
| `launcherOnOpenTabs()` | background.js:78 | 安装/启动后给已打开的网页补注入顶部按钮 |
| `show()`（launcher） | web/launcher.js:34 | 创建顶部小条并保持挂载 |
| `dump()` / `tap()` / `type()` / `scroll()` | web/agent.js:58/121/158/187 | 网页元素树与交互 |
| `toggle(on)` | web/phoneview.js:475 | 打开/关闭整站手机视图 |

### 主控制器（dist/recorder.js）

| 函数 | 行 | 作用 |
| --- | --- | --- |
| `initHelper()` | 15979 | 建立 helper 连接、更新状态芯片、失败时轮询 |
| `loadHelperDevices()` | 16039 | `GET /devices` 列出模拟器/真机，点击可启动 |
| `iosCheck()` / `iosAction()` | 16134 / 16276 | iOS 免 Xcode 签名 WebDriverAgent 的分步向导 |
| `connectUsb()` | 16346 | WebUSB 连接与授权提示 |
| `enterStudio(driver)` | 16383 | 所有设备连接的统一入口 |
| `closeDevice()` / `goHome()` | 16414 / 16430 | 断开、回首页（保留连接可返回） |
| `loadApps()` / `onAppChosen()` | 16488 / 16539 | 枚举已安装应用、记忆每台设备的被测应用 |
| `startLive()` / `restartLive()` | 16563 / 16595 | 实时画面建立与恢复 |
| `refresh()` | 16611 | 截图 + 读屏 + 重绘（核心刷新） |
| `followTick()` / `quietSync()` | 16692 / 16769 | 跟随手机变化，静默更新 |
| `devicePoint()` / `placeBox()` | 16876 / 16883 | 鼠标坐标→设备坐标、元素框绘制 |
| `onScreenClick()` | 17080 | 点击分发（检查/断言/输入/录制） |
| `startTyping()` / `finishTyping()` | 17120 / 17168 | 键盘输入条与落库为 `type` 步骤 |
| `recordAndDo()` | 17251 | 执行动作并记录步骤 |
| `beginRecording()` / `stopRecording()` | 17023 / 17059 | 录制生命周期 |
| `renderSteps()` | 17332 | 步骤列表渲染 |
| `testDoc()` / `applyDoc()` | 17436 / 17451 | 用例 JSON 生成/载入 |
| `libLoad/libSave/libDelete/libAll` | 17463–17493 | 测试库读写（本地 + helper 同步） |
| `renderLibrary()` | 17519 | 库列表、统计、搜索、导入 |
| `runTests()` / `runLane()` / `runOne()` | 17756 / 17801 / 17837 | 回放编排与单设备执行 |
| `saveResults()` / `renderHistory()` | 17920 / 17969 | 结果落库与历史表 |
| `pin()` / `renderTree()` / `pinInspector()` | 17973 / 18466 / 18560 | 定位器面板与 Inspector 树 |
| `fillFrameworks()` / `frameworkUI()` | 18015 / 18024 | 导出框架选择 |
| `codeCtx()` / `#generateBtn` | 18031 / 18037 | 生成代码 |
| `showTab()` / `setView()` | 18695 / 18436 | 页签与 Recorder/Inspector 视图切换 |
| `termOpen()` / `termRun()` / `termStopSession()` | 20542 / 20567 / 20572 | 终端会话打开、执行命令、停止 |
| `termRefreshDevices()` / `termListen()` | 20518 / 20495 | 终端设备列表刷新与桥事件监听 |
| `termOut()` / `termStatus()` | 20444 / 20466 | 终端输出渲染（带缓冲裁剪）与状态提示 |

### 驱动

| 类/模块 | 位置 | 作用 |
| --- | --- | --- |
| `XmlDriver` | 7871 | 定位器→XPath、`waitFor/clickEl/typeEl/textOf/alertText/acceptAlert` |
| `UsbDriver` | 13758 | USB 真机：shell、uiautomator、input、scrcpy、装 APK、改分辨率、冷启动 |
| `ScrcpyMirror` | 13608 | scrcpy 推服务器、解码、触摸/按键/输入/截图 |
| `HelperDriver` | 14475 | helper REST：session/screen/source/element/alert/app/run |
| `HelperClient` | 14399 | nativeMessaging 唤起、`x-stud-token` 请求、文件上传 |
| `DemoDriver` | 14039 | 假 App 界面与交互模拟 |
| `MjpegMirror` | 14333 | iOS 画面流与帧计数 |
| `WebDriver` | 15284 | 网页 iframe 驱动 + DNR 规则 + postMessage |
| `AdbClient` / `HdcClient` | 14370 / 14574 | Native Messaging 客户端；`call()` 支持请求-响应，终端通过 `client.port.onMessage` 接收流式事件 |
| `runStepResilient / resolveLocator` | heal.js:2308 / 2237 | 回放自愈 |
| `analyze / buildLocators / treeRows` | source.js:237 / 141 / 262 | 命中测试与定位器生成 |

---

## 6. 关键数据结构

### 步骤（step）

```js
{
  id: 3,
  action: "tap" | "type" | "assertVisible" | "assertText" | "launch" | "swipe" | "back" | "wait",
  label: "Tap \"Sign in\" Button",
  locator: { strategy: "id", value: "com.example:id/login", unique: true },
  alternatives: [ { strategy: "xpath", value: "…", unique: true }, … ],
  element: { class, text, desc, resourceId, bounds: {x,y,w,h}, hint, nearLabel, password, checked, … },
  css: "form > button",        // 仅网页
  x: 540, y: 1080,             // 坐标兜底
  text: "hello",               // type / assertText
  direction: "up", ms: 1000,   // swipe / wait
  appId: "com.example"         // launch
}
```

### 用例（testDoc）

```js
{
  schema: "mobile-stud/test@1",
  name: "Login with valid user",
  appId: "com.example",
  platform: "android",
  capabilities: { platformName: "Android", "appium:automationId": …, "appium:appPackage": …, "appium:appActivity": …, "appium:noReset": true },
  screen: { width: 1080, height: 2340 },
  steps: [ … ],
  updated: "2026-…Z",
  lastRun: { status, passed, total, duration, at, error, devices: [ … ] },
  testCase: { … }              // 可选：AI/手工测试用例
}
```

定位器 `strategy` 取值：`id`、`accessibility id`、`xpath`、`-android uiautomator`、`-ios predicate string`、`class name`。

### 存储键（`chrome.storage.local`）

| 键 | 内容 |
| --- | --- |
| `settings` | AI 提供商/模型/Key、`appiumUrl`、`sessionServerUrl`、helper URL 与配对码、主题 |
| `tests` | 测试库 `{ 名称: testDoc }` |
| `runs` | 最近 50 次运行结果 |
| `appLabels` / `appByDevice` | 应用名缓存、每台设备上次选的被测应用 |
| `homePlatform` / `follow` / `view` / `inspFw` | 主页签（Android/iOS）、跟随开关、视图模式、Inspector 框架 |
| `dcList` | Device check 的机型列表 |
| `psPhone` / `psRecent` | 手机模拟器机型与最近网站 |
| `phoneView` / `launcherOff` / `launcherHidden` | 手机视图机型、顶部按钮全局/按站隐藏 |
| （session）`recorderTabId` / `openSite` / `openDevice` | 录制器标签页复用、从网页跳转过来的站点 |

---

## 7. 使用方式

### 7.1 安装

1. 从 Chrome 应用商店安装，或在本目录执行"加载已解压的扩展程序"（需 Chrome/Edge 114+）。
2. 需要 iOS、Android 模拟器、运行导出脚本时，再装桌面 helper：
   主界面 → "How to install the helper" → 按系统下载安装包 → 回到页面等待
   右上角变为 `Helper: connected`（helper 通过 native messaging 自动唤起，无需手填地址）。
   若提示"不允许这个扩展 ID"，按页面提示带 `--extension-id <你的ID>` 重跑安装脚本后重启浏览器。

### 7.2 连接设备（Home 页）

- **Android 真机（免安装）**：手机开启"开发者选项 → USB 调试"→ 插线 → 点 "Connect Android phone" →
  选择设备 → 手机上点"允许"。若提示被占用，关闭 Android Studio/Appium 或 `adb kill-server` 后重试。
- **iPhone**：Windows/Mac 都可用（Windows 需装 Apple Devices 或 iTunes），点 "Set up iPhone"，
  按向导用免费 Apple ID 给 WebDriverAgent 签名一次，之后插线即可连接。iOS 模拟器需要 Mac + Xcode。
- **模拟器 / 更多手机**：装 helper 后，"Emulators, more phones" 卡片会列出 Android 模拟器（▶ 点击启动）
  与 iOS 模拟器，选择后填包名（可选 Activity/bundle id）→ Start session。
- **Demo 手机**：点 "Open demo phone"，无需任何设备即可完整走一遍录制 → 回放 → 导出。
- **网页手机模拟器**：顶部 "📱 Phone Simulator" → 选机型 → 输入网址 → Open website；
  或直接点任意网页工具栏图标进入"手机视图"，在里面点 "⏺ Record & run tests" 转到录制器。

### 7.3 录制一条测试

1. 左侧 "App under test" 选择被测应用（只有该应用内的操作会被记录，权限弹窗除外）。
2. 点 `⏺ Start recording`（建议保留 "Start from a fresh app launch"，会自动插入一条启动步骤）。
3. 在左侧手机画面上操作：
   - 单击 = 点击（自动识别元素并生成定位器）
   - 点输入框 → 直接用键盘输入，`Enter` 完成、`Esc` 取消
   - 需要一次性输入任意文本时，切换到 `⌨ 文本输入`，点击手机元素，在右侧输入数字、字母、中文或其他符号，点 `完成并发送`；Android 使用 `vendor/scrcpy-server-v3.3.3`，HarmonyOS 使用 hdc `uiInput inputText`
   - 工具栏 `⇡⇣⇠⇢` 滑动、`◀ Back`、`⏱ Wait`（录制 1 秒等待）
4. 需要断言时切到 `✔ Assert visible` / `🔤 Assert text` 再点元素（未录制状态也能加）。
5. `⏹ Stop` → 填测试名 → `💾 Save to Library`。

小技巧：未录制时随便点屏幕只是"导航"到目标页面，不会产生步骤；`Alt+点击` 或 `🔍 Inspect` 只看定位器。

### 7.4 回放与自愈

- `▶ Run this test` 跑当前录制，或在 Library 里 `▶ Run all`。
- Run 页可 `+ Add USB phone` 追加设备形成多设备并行 lane；`Slow/Normal/Fast` 控制步骤间隔；
  `Fresh app start` 每条用例前重启 App。
- 失败步骤会显示自愈说明（用了备选定位器 / 相似元素 / 滚动），可点
  "↻ Save healed locators to the test" 把新定位器写回用例。
- 结果进入 "Recent runs" 表，并更新 Library 的通过/失败统计。

### 7.5 检查元素（Inspector / Locators）

- 右侧 `🔍 Locators` 页签：悬停看元素与定位器，点击固定。
- 顶部 `🔍 Inspector` 视图：左侧选择元素，右侧显示 App Source 树（可搜索、展开/折叠、复制 XML、保存截图），
  可切换 `Code` 框架预览对应代码片段，支持按策略搜索元素（id/xpath/accessibility id/class/uiautomator/predicate）。

### 7.6 导出与运行脚本

1. `</> Export` 页签选框架（默认 WebdriverIO；网页设备默认 Playwright）。
2. `Generate code` → 可编辑 → `Copy` / `Download`，或 `⬇ Test JSON` 导出用例。
3. `▶ Run script` 需要 helper（会临时释放 USB 连接给 Appium），日志实时显示在本页。

### 7.7 设备检查（Device check）

`📐 Device check` → 选择机型（`Popular set` 一键常用组合）→ `▶ Run device check`：
逐台切换分辨率密度启动 App，输出启动耗时、加载电影条和布局问题，可 `⬇ Download report` 导出 HTML 报告。

### 7.8 手机视图（网页）

点工具栏图标即可把当前页装进手机；顶栏可换机型、旋转、缩放、刷新、关闭（Esc）。
"✕ → Hide on …" 可对当前站或全部站点隐藏顶部小条，右键菜单可恢复。
注意：用 `X-Frame-Options`/CSP 严格限制且脚本无法绕过的站点可能拒绝被嵌套（页面会提示）。

### 7.9 在 Claude 中复用会话（需 helper）

helper 启动时同时暴露 Appium MCP（设置页 "Use with Claude" 会给出命令）：

```bash
claude mcp add --transport http mobile-stud http://127.0.0.1:<port>/mcp
```

之后可以让 Claude 重放已保存的测试、修复定位器、改写成其他框架。

### 7.10 Shell 终端

主界面「🖥 终端」页签提供三种模式：

- **设备 shell（WebUSB 直连）**：通过 WebUSB 连接 Android 手机后自动出现，固定使用当前连接设备，直接输入命令如 `getprop ro.product.model`、`ls /sdcard`、`top`；零安装，不需要 adb 桥。`Ctrl+C` 可中断长命令。
- **adb shell（Android）**：选择设备 → 连接 → 直接输入命令，如 `pm list packages -3`、`logcat`、`dumpsys window`。如果已通过 Native adb 连接设备，终端会复用同一个桥进程，不会额外占用资源。
- **hdc shell（HarmonyOS）**：选择设备 → 连接 → 输入 hdc 支持的 shell 命令。
- **本机命令**：直接执行电脑上的命令，如 `ipconfig`、`python --version`；WebUSB 模式下该模式同样可用，但需要注册 Native Messaging 桥（只需 Python）。首次使用会弹一次确认。

通用操作：

- 输入命令后按 **Enter** 执行；↑/↓ 翻历史（最近 200 条，保存在 `storage.local`）。
- 输出区自动滚动到底部，超过 30 万字符后从最旧处截断。
- 点击「⏹ 停止」终止当前会话；点击「清空」清空输出区。
- 切换模式会自动停止旧会话并清空输出。

注意：WebUSB 直连时设备被浏览器独占，本机命令里的 `adb ...` 通常看不到该设备（终端会给一次提示）；需要 adb 访问时先在左侧 Disconnect。

---

## 8. 权限、安全与实现约束

- `permissions`：`storage`、`unlimitedStorage`、`nativeMessaging`（唤起 helper）、`scripting`、`declarativeNetRequestWithHostAccess`、`contextMenus`、`activeTab`。
- `host_permissions`：`http://127.0.0.1/*`、`http://localhost/*`、`<all_urls>`（网页手机模拟器与手机视图需要）。
- helper 通信：native messaging host 名 **`com.aiqeacademy.mobilestud`**；本地 HTTP 用随机端口 + 随机 `x-stud-token` 头校验，
  脚本运行与测试库同步都经此通道；token 只存在当前 helper 连接对象里，不落盘。
- `dist/recorder.js` 第一行常量 `AI_FEATURES = false`（L15879）：**本版构建关闭了 AI 功能**
  （AI 页签、"Refine with AI"、AI 测试用例、非模板框架都不显示），设置里的 AI 区块被整体移除。
- USB 通道：需要 Chrome/Edge 的 WebUSB；独占接口，与其他 adb 客户端互斥；`input text` 仅支持 ASCII，
  非 ASCII（中文、emoji）需走 helper 或 scrcpy 文本注入（投屏模式下会自动用 scrcpy）。
- Shell 终端：`shell_open` / `shell_write` / `shell_stop` 复用已有 `nativeMessaging` 权限，不新增权限；
  本机命令模式在每次页面加载时首次确认，终端命令只从 recorder 页面发出，不接受内容脚本或网页传入。
- WebUSB 终端：设备 shell 直接复用页面已授权的 WebUSB ADB 连接（`shell:` pty），不新增任何权限，
  也不启动本地进程；设备仍处于浏览器独占状态，与 adb server 互斥。
- iOS：真机免 Xcode 但需免费 Apple ID 签名 WebDriverAgent；iOS 模拟器必须 Mac + Xcode。
- 网页模式：目标站若以 `frame-ancestors`/JS frame-busting 强制跳出，可能无法在手机框内展示；
  扩展会尝试自动重开，连续两次失败即放弃并提示。

---

## 9. 二次开发提示

1. 需要改逻辑时改源码模块（`extension/src/*.js`、`shared/*.js`），再重新打包为 `dist/recorder.js`；
   打包产物中每个模块前都有 `// 模块路径` 注释，便于对照。
2. 新增设备类型：实现第 3 节列出的驱动接口（至少 `screenshot/source/tap/swipe/back/launch/caps/disconnect`），
   在 `enterStudio()` 里注册入口即可复用录制、回放、导出全链路。
3. 新增导出框架：在 `shared/frameworks.js` 加条目；有模板则补 `shared/generators.js` 的生成函数，
   无模板则只能依赖 AI 生成。
4. 调整机型库：改 `shared/devices.js` 的 `DEVICES`（dp、dpr、px、折叠模式、铰链）。
5. 调试钩子：页面全局暴露 `window.__mstud`（主状态对象 `S`），可在控制台查看当前驱动、XML、步骤与运行状态。

---

## 10. 附：导出 Python + uiautomator2 脚本

### 10.1 为什么单独给一套

原有 5 个模板（wdio / pytest / java / maestro / playwright）都是 **Appium 体系**：脚本要连 Appium server、传 capabilities。
而 [uiautomator2](https://github.com/openatx/uiautomator2) 不经 Appium server，直接用 ATX agent 驱动 Android 手机/模拟器，
适合"只要 Android、内网不装 Appium、想用 Python 顺手写"的场景 —— 所以在本构建中新增为第 6 个模板。

> 实现位置：`dist/recorder.js` 中 `shared/frameworks.js` 的 `uiautomator2` 条目（约 L1094）
> 与 `shared/generators.js` 的 `u2Args / u2Find / u2Step / uiautomator2`（约 L875）。
> 当前是**直接修改打包产物**的补丁，应用商店更新会覆盖；从源码构建时请按 §10.3 同步到 `shared/` 两个文件后重新打包。

录制结果（§6 的 step）已经包含**元素定位器 + 元素属性 + 坐标**，所以转换只是把 step 动作映射到 uiautomator2 的 API，
不需要 capabilities，也不需要 session。

> 局限：uiautomator2 仅支持 **Android**；iOS 请继续用 `pytest`/`wdio` 模板或 helper。

### 10.2 映射规则

步骤动作 → uiautomator2 写法：

| step.action | 生成的 Python |
| --- | --- |
| `launch` | `d.app_start(app_id, stop=True)`（等价于 fresh 冷启动） |
| `tap`（有定位器） | `d(...).click()` |
| `tap`（无定位器，只有坐标） | `d.click(x, y)` |
| `type` | `d(...).set_text("…")` |
| `assertVisible` | `assert d(...).exists(timeout=WAIT), "…"`（`exists` 内部轮询，相当于隐式等待） |
| `assertText` | `assert "…" in d(...).get_text(), "…"` |
| `swipe` | `d.swipe_ext("up" / "down" / "left" / "right", scale=0.8)`（"up" = 手指上滑，内容下滚，与录制一致） |
| `back` | `d.press("back")` |
| `wait` | `time.sleep(ms / 1000)` |

定位器策略 → 选择器：

| step.locator.strategy | uiautomator2 选择器 |
| --- | --- |
| `id`（resource-id） | `d(resourceId="com.example:id/login")` |
| `accessibility id`（content-desc） | `d(description="login-button")` |
| `class name` | `d(className="android.widget.Button")` |
| `xpath` | `d.xpath('//android.widget.Button[@text="Sign in"]')` |
| `-android uiautomator` | 解析 `UiSelector`：`text=` / `textContains=` / `resourceId=` / `description=` / `descriptionContains=` / `className=`；`.instance(n)` → `[n]` |

### 10.3 生成器代码（源码同步用）

本目录的 `dist/recorder.js` 已经打好补丁、可直接使用。如果你从源码构建（或商店更新覆盖了 dist），
按下面两步把同样的实现加到源码里：

**第 1 步**：在 `shared/frameworks.js` 的导出对象里加一项（字段含义见该文件其它条目）：

```js
uiautomator2: {
  name: "Python + uiautomator2 (Android)",
  lang: "python",
  ext: ".py",
  template: true,
  dir: "uiautomator2",
  run: "python3 {file}"
},
```

**第 2 步**：在 `shared/generators.js` 追加下面的函数（签名与 `wdio`/`pytest` 一致：`(steps, ctx) => 字符串`，
可直接复用文件里已有的 `center(step)`、`q()`）：

```js
// ---- Python + uiautomator2（仅 Android）--------------------------------
var U2_KW = { id: "resourceId", "accessibility id": "description", "class name": "className" };

// UiSelector().text("x").instance(1)  →  text="x"（实例下标另外处理）
function u2Args(uiSelector) {
  const out = [];
  const re = /\.(text|textContains|resourceId|description|descriptionContains|className)\("((?:[^"\\]|\\.)*)"\)/g;
  let m;
  while ((m = re.exec(uiSelector))) {
    const v = m[2].replace(/\\(.)/g, "$1");
    if (m[1] === "textContains") out.push(`textContains=${q(v)}`);
    else if (m[1] === "descriptionContains") out.push(`descriptionContains=${q(v)}`);
    else out.push(`${m[1]}=${q(v)}`);
  }
  return out.join(", ") || 'className="android.view.View"';
}

// 一个定位器 → d(...) 表达式；没有定位器返回 null（调用方退回坐标点击）
function u2Find(loc) {
  if (!loc) return null;
  if (loc.strategy === "xpath") return `d.xpath(${q(loc.value)})`;
  if (loc.strategy === "-android uiautomator") {
    const i = (loc.value.match(/\.instance\((\d+)\)/) || [])[1];
    return `d(${u2Args(loc.value)})${i != null ? `[${i}]` : ""}`;
  }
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
      return [sel ? `${sel}.set_text(${q(s.text)})` : `# 缺少定位器：请手动补充输入目标`];
    case "assertVisible":
      return [sel ? `assert ${sel}.exists(timeout=WAIT), ${q(s.label)}` : `# 缺少定位器：请手动补充断言`];
    case "assertText":
      return [sel ? `assert ${q(s.text)} in ${sel}.get_text(), ${q(s.label)}` : `# 缺少定位器：请手动补充断言`];
    case "swipe":
      return [`d.swipe_ext(${q(s.direction)}, scale=0.8)`];
    case "back":
      return ['d.press("back")'];
    case "wait":
      return [`time.sleep(${s.ms / 1000})`];
    default:
      return [`# unsupported step: ${s.action}`];
  }
}

function uiautomator2(steps, ctx) {
  const launch = steps.find((s) => s.action === "launch" && s.appId);
  const appId = (launch && launch.appId) || ctx.appId || (ctx.caps && ctx.caps["appium:appPackage"]) || "";
  const serial = (ctx.caps && (ctx.caps["appium:udid"] || ctx.caps["appium:deviceName"])) || "";
  const body = steps
    .map((s, i) => [`    # ${i + 1}. ${s.label}`, ...u2Step(s, ctx).map((l) => "    " + l)].join("\n"))
    .join("\n\n");
  return `# ${ctx.testName} — exported for uiautomator2 (Android)
# Run:  python3 -m pip install uiautomator2
#       python3 -m uiautomator2 init        # 首次：给手机装 ATX agent
#       python3 ${slug(ctx.testName)}.py
import time

import uiautomator2 as u2

SERIAL = ${q(serial)}      # 留空字符串则连接唯一的设备
APP_ID = ${q(appId)}
WAIT = 10.0                # 元素等待秒数


def start_app(d, app_id):
    d.app_start(app_id, stop=True)      # 冷启动：先 stop 再 start
    time.sleep(1)


def main():
    d = u2.connect(SERIAL or None)
    d.settings["wait_timeout"] = WAIT

${body}

    print("PASSED — ${ctx.testName}")


if __name__ == "__main__":
    main()
`;
}
```

**第 3 步**：把新函数注册到 `shared/generators.js` 的导出里：

```js
module.exports = {
  generators: { wdio, pytest, java, maestro, playwright, uiautomator2 },   // ← 加 uiautomator2
  pom, slug, className, snippet
};
```

> 本目录 `dist/recorder.js` 里的实现与上面等价，差异只有两处：`slug` 在打包后名为 `slug2`，生成的 Python 注释为英文；
> 另外给 `snippet()` 增加了 `case "uiautomator2"` 分支（返回 `d(resourceId="…")` 这类单行定位器，供 Locators 面板与 Inspector 的 Code 预览使用）。

然后重新打包成 `dist/recorder.js`。

**本目录的当前状态**：以上改动已直接写入 `dist/recorder.js`，重新加载扩展（`chrome://extensions` → 刷新）后，
Export 页下拉里就有 **"Python + uiautomator2 (Android)"**：`Generate code` 出脚本、`Copy` / `Download` 得到 `<test_name>.py`、
`Run script` 用 `python3 {file}` 通过 helper 执行；Inspector 里的 `Code` 下拉和 Recorder 的代码预览也会带上它。

### 10.4 生成结果示例

录制"输入账号密码 → 登录 → 断言欢迎语 → 上滑 → 返回"后，导出的文件大致是：

```python
# Login with valid user — exported for uiautomator2 (Android)
# Run:  python3 -m pip install uiautomator2
#       python3 -m uiautomator2 init        # 首次：给手机装 ATX agent
#       python3 login_with_valid_user.py
import time

import uiautomator2 as u2

SERIAL = "MN1TANB00"      # 留空字符串则连接唯一的设备
APP_ID = "com.example.app"
WAIT = 10.0                # 元素等待秒数


def start_app(d, app_id):
    d.app_start(app_id, stop=True)      # 冷启动：先 stop 再 start
    time.sleep(1)


def main():
    d = u2.connect(SERIAL or None)
    d.settings["wait_timeout"] = WAIT

    # 1. Launch app com.example.app (fresh start)
    start_app(d, APP_ID)

    # 2. Tap "Username" EditText
    d(resourceId="com.example.app:id/username").click()

    # 3. Type "alice" into "Username" EditText
    d(resourceId="com.example.app:id/username").set_text("alice")

    # 4. Type "••••••" into "Password" EditText
    d(resourceId="com.example.app:id/password").set_text("secret123")

    # 5. Tap "Sign in" Button
    d(resourceId="com.example.app:id/login").click()

    # 6. Verify "Welcome, alice" TextView is visible
    assert d(resourceId="com.example.app:id/welcome").exists(timeout=WAIT), 'Verify "Welcome, alice" TextView is visible'

    # 7. Verify "Home" Tab contains "Home"
    assert "Home" in d(description="home-tab").get_text(), 'Verify "Home" Tab contains "Home"'

    # 8. Swipe up
    d.swipe_ext("up", scale=0.8)

    # 9. Press Back
    d.press("back")

    print("PASSED — Login with valid user")


if __name__ == "__main__":
    main()
```

### 10.5 运行方式

```bash
python3 -m pip install uiautomator2            # 客户端（纯 Python）
python3 -m uiautomator2 init                   # 首次：向手机安装 ATX agent（离线环境用 --apk 指定本地 apk）
adb devices                                    # 看序列号，填到 SERIAL；只有一台时可留空
python3 login_with_valid_user.py
```

- 设备没连上时用 `u2.connect("http://<手机IP>:7912")` 走 WiFi。
- 想看到每一步的执行细节，把 `d.settings["wait_timeout"]` 调小、或在关键步骤间加 `d.screenshot("step.png")`。

### 10.6 注意点与常见坑

| 问题 | 说明 / 处理 |
| --- | --- |
| 只支持 Android | uiautomator2 没有 iOS 实现；iOS 请用 `pytest`/`wdio` 模板 |
| 中文与 emoji 输入 | 普通 `set_text` 依赖输入法，中文可能丢字；先 `d.set_fastinput_ime(True)` 再 `send_keys("中文")` |
| 定位器脆弱 | 优先用录制出来的 `id`（resourceId）；以 `/hierarchy...` 开头的绝对 `xpath` 最容易碎，建议回放自愈后点 "Save healed locators to the test" 固化 |
| 断言取不到文本 | WebView / Canvas / 自定义绘制控件 `get_text()` 可能为空，此时改用 `exists()` 或截图对比 |
| 设备独占 | uiautomator2 会占用 adb（ATX agent），与录制器的 USB 直连、Appium 互斥；先 `Disconnect` 再跑脚本 |
| 弹窗干扰 | uiautomator2 不会像扩展的回放那样自动点"允许"，权限弹窗要单独录一条点击步骤 |
| 坐标点击 | `tap` 步骤只有在没有定位器时才会用 `d.click(x, y)`；分辨率变化后坐标会失效，尽量保证录到定位器 |

### 10.7 不改扩展的替代做法

不想重新打包时，可以：录制 → Export 页 `⬇ Test JSON` 导出用例 JSON → 用 §10.2 的映射规则写个十几行的转换脚本，
或用 Export 页 `custom` + `Run command override` 把已有脚本交给 helper 执行。JSON 结构见 §6 的 `testDoc` / `step`。

### Android 方向手势与返回按钮实现

Inspector/Recorder 中的“上滑、下滑、左滑、右滑、返回”按钮统一调用当前设备 driver，而不是直接操作浏览器页面：

| 按钮 | 统一动作 | Native Messaging adb | WebUSB/JS ADB 或镜像驱动 |
| --- | --- | --- | --- |
| 上滑 | `swipe("up")` | `adb shell input swipe x1 y1 x2 y2 450` | 通过当前 driver 的手势注入接口发送同样的起止坐标 |
| 下滑 | `swipe("down")` | `adb shell input swipe x1 y1 x2 y2 450` | 同上 |
| 左滑 | `swipe("left")` | `adb shell input swipe x1 y1 x2 y2 450` | 同上 |
| 右滑 | `swipe("right")` | `adb shell input swipe x1 y1 x2 y2 450` | 同上 |
| 返回 | `back()` | `adb shell input keyevent 4`，Android `KEYCODE_BACK` | 通过当前 driver 的返回/按键接口发送 Back |

手势坐标根据设备实际截图尺寸计算：横向从屏幕宽度约 20% 边距开始，纵向从屏幕高度约 20% 边距开始，避免从系统状态栏、导航栏或屏幕边缘触发；滑动时长固定为 `450ms`，Native bridge 端会将时长限制在 `100–5000ms`。

Native bridge 的实现位置是 [adb-bridge.py](file:///Users/duxu/Desktop/app_ui_recorder/companion/adb-bridge.py#L186-L210)。页面端 Native driver、WebUSB fallback 和镜像 driver 都统一在 [recorder.js](file:///Users/duxu/Desktop/app_ui_recorder/dist/recorder.js) 中转换为 `swipe`/`key` 动作。

常见报错及排查：

- `Unsupported swipe direction`：页面传入了不是 `up/down/left/right` 的方向值；
- `Swipe requires numeric...`：坐标或速度参数不是数字；
- `Swipe coordinates cannot be negative`：设备尺寸未正确读取或坐标换算异常；
- `adb timed out`：设备断开、Native Messaging host 已退出，或设备正在处理上一条命令；
- 返回无效：确认 Android 设备已连接并且当前 driver 不是已关闭的旧连接，重新连接后再操作。

---



以下内容以当前工作区代码为准；`helper.md` 中标记为“建议新增”“实施计划”或 `/health`、HTTP helper API 的内容属于桌面 Helper 设计，不代表本扩展当前已经提供这些接口。

### 已实现的扩展功能

- Chrome/Edge Manifest V3 扩展，入口为 `recorder.html`，后台脚本为 `background.js`。
- Android Native Messaging：优先使用 `companion/adb-bridge.py` 调用本机 adb，支持设备枚举、截图、UI hierarchy、录制动作、回放动作和无线 adb；双向复制另通过 scrcpy CLI 进程实现。
- Android WebUSB + 纯 JS ADB：浏览器直接与设备通信，使用内置 `vendor/scrcpy-server-v3.3.3` 实时投屏和 control channel 输入；中文/符号输入走 clipboard + paste。
- “⌨ 文本输入”模式：开始录制后点击模式按钮，再点手机元素，在右侧输入文本并点击完成；文本支持数字、字母、中文、符号和多行内容，最终记录为 `type` 步骤。
- HarmonyOS：通过 hdc bridge 执行 `uiInput inputText`，并记录相同的 `type` 步骤。
- 测试执行：步骤回放、实时日志、停止执行、失败步骤处理和结果展示。
- 测试用例：步骤管理、测试用例生成、JSON 导出/导入及代码导出模板。
- 网页手机模拟器：通过 `background.js`、`web/launcher.js`、`web/emulate.js` 和 `web/phoneview.js` 对网页进行手机视图模拟；支持页面内打开/关闭手机视图。
- 国际化：中文/英文切换，保留带 `data-i18n` 元素的输入框、下拉框和其他子元素。
- Native adb 连接异常时会主动清理失效端口，保留 Chrome 提供的真实断开错误，并避免旧连接状态继续复用。
- Android 手机屏幕悬停时会显示设备坐标 `x/y`；坐标通过 `devicePoint()` 按截图/XML 坐标空间和预览缩放比例换算，离开屏幕后自动隐藏。坐标提示使用 `pointer-events: none`，不会拦截点击，也不影响元素 hover 高亮和 Inspector 定位。
- 滑动按钮在执行前校验设备宽高，并统一计算四方向起止坐标；Native bridge 支持缺少坐标时按 `direction` 兜底计算，校验坐标和速度后执行 `input swipe`。截图响应会携带 PNG 实际 `width/height`，避免因尺寸缺失导致 `Swipe requires numeric x1, y1, x2, y2 and speed`。
- `manifest.json` 已使用 MV3 可用权限，不包含不支持普通 MV3 扩展的 `sockets` 权限。
- Shell 终端：`recorder.html` 新增「🖥 终端」页签，`dist/recorder.js` 实现终端控制器（`termOpen/termRun/termStopSession/termSyncModes/termRefreshDevices`），支持 WebUSB 设备 shell、Native adb、hdc 和本机命令四种模式；WebUSB 走 `shell:` pty（`TermUsbTransport`），Native 走桥的 `shell_open` / `shell_write` / `shell_stop`（`TermNativeTransport`，常驻子进程 + 读线程流式回传，Windows 下 `taskkill /T /F` 清理进程树）；前端输出缓冲上限 30 万字符，命令历史保存到 `storage.local.termHistory`。

### 当前未实现或不应按现状宣称的功能

- `helper.md` 中的本地 HTTP Helper、`/session`、`/mirror/*`、scrcpy 无窗口 WS、剪贴板双向同步、`/ws/events`、iOS WDA 签名服务、MCP HTTP 服务等，不属于当前工作区已验证的实现。
- Android Native Messaging 当前直接通过 Chrome `runtime.connectNative` 调用桥脚本，不使用 `com.aiqeacademy.mobilestud` 或本地 helper HTTP token 握手。
- 无线 adb 当前由扩展将配对/连接请求发送给 `adb-bridge.py`；不会自动实现设计稿中描述的 mDNS 自动发现、指数退避重连和后台常驻设备跟踪。
- README 中关于 `AI_FEATURES = false` 的描述需以当前 `dist/recorder.js` 实际构建为准；如果构建中包含 AI 页面和 AI 执行代码，不应继续称为“整体移除”。

### Native Messaging 安装要点

1. 确保 `adb`、`hdc`（按需）在 PATH 中，或配置对应路径。
2. 将 `companion/adb_bridge.json` 或 `companion/hdc_bridge.json` 放入当前浏览器对应的 Native Messaging Hosts 目录。
3. `allowed_origins` 必须包含当前扩展 ID；当前 `manifest.json` 的固定 key 对应扩展 ID `jngkegodjfpeidjdiicpopdbadilehka`。
4. 确保 Python bridge 可执行，修改宿主清单或脚本后重新加载扩展并关闭旧的 recorder 页面。
5. 如果出现 `Specified native messaging host not found`，先检查浏览器 Profile、宿主清单路径、`allowed_origins` 和脚本执行权限；如果出现通信错误，优先检查桥端响应是否为合法 Native Messaging JSON 帧。
