路线一：Chrome Native Messaging（唯一官方姿势）
架构就三层：
Chrome 扩展 (popup/inspector UI)
      ↕ stdin/stdout  JSON
Native Host  ← 你写的一个小程序，负责 spawn hdc
      ↕
hdc server (localhost:8710)  →  手机
1. 扩展侧（manifest.json，MV3）
{
  "manifest_version": 3,
  "name": "HDC Inspector",
  "version": "0.1",
  "permissions": ["nativeMessaging"],
  "action": { "default_popup": "popup.html" }
}
background.js：
const port = chrome.runtime.connectNative('com.huawei.hdc.bridge');

port.onMessage.addListener(msg => console.log('hdc 返回:', msg));

// 点一下"dump 元素"
async function dumpLayout() {
  port.postMessage({ cmd: 'shell', args: ['uitest', 'dumpLayout', '-p', '/data/local/tmp/l.json'] });
}
// 拉文件
port.postMessage({ cmd: 'file recv', args: ['/data/local/tmp/l.json', './l.json'] });
注意：nativeMessaging 不能在 content script 里用，只能放 Service Worker / 扩展页面，内容脚本要转发过来。
2. Native Host 清单文件（Windows 举例）
hdc_bridge.json：
{
  "name": "com.huawei.hdc.bridge",
  "description": "Chrome ↔ hdc bridge",
  "path": "C:\\hdc-bridge\\bridge.exe",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://你的扩展ID/"]
}
注册给 Chrome 看（这步就是"安装插件"里唯一不优雅的地方）：
Windows Registry Editor Version 5.00
[HKEY_CURRENT_USER\Software\Google\Chrome\NativeMessagingHosts\com.huawei.hdc.bridge]
@="C:\\hdc-bridge\\hdc_bridge.json"
macOS 放 ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/，Linux 放 ~/.config/google-chrome/NativeMessagingHosts/。
3. Host 本体（Python 20 行就能跑通）
import sys, json, struct, subprocess

HDC = r"C:\Program Files\Huawei\DevEco Studio\sdk\default\openharmony\toolchains\hdc.exe"

def read_msg():
    raw = sys.stdin.buffer.read(4)
    if not raw: sys.exit(0)
    n = struct.unpack('<I', raw)[0]
    return json.loads(sys.stdin.buffer.read(n))

def send_msg(obj):
    b = json.dumps(obj).encode()
    sys.stdout.buffer.write(struct.pack('<I', len(b)) + b)
    sys.stdout.buffer.flush()

while True:
    m = read_msg()
    r = subprocess.run([HDC, m['cmd']] + m['args'],
                       capture_output=True, text=True, timeout=30)
    send_msg({"code": r.returncode, "out": r.stdout, "err": r.stderr})
跑起来之后，你的扩展就是一个带 UI 的 hdc 元素查看器：dump 出来的 JSON 丢进一棵树渲染，点节点拿 bounds 算中心点，再 postMessage 回去 uitest uiInput click X Y——录制/回放无非是把消息序列存成 JSON 数组再重放。
这条路的两个硬限制
上不了 Chrome 网上应用店做"一键装"：native host 必须用户本地注册注册表/配置文件，商店扩展只能引导下载一个 .exe/.sh 辅助安装器（VS Code、1Password 都是这么干的）。
hdc 得在 PATH 或写死路径，且手机要开 USB 调试、点过授权弹窗。

主机：hdc client/server
  │
  ├─ hdc list targets -v       发现设备
  ├─ hdc shell aa start ...    启动目标 Ability（可选）
  ├─ hdc shell uitest uiRecord record
  │       用户在谷歌浏览器直接操作手机；点击结束录制按钮
  ├─ hdc shell uitest uiRecord read
  │       读取设备端 /data/local/tmp/record.csv
  ├─ hdc file recv ...          拉取 CSV 到主机
  └─ CsvParser → ScriptGenerator → uiInput / Python

- 通过 `hdc list targets -v` 发现设备，绑定明确的 target，支持 USB/TCP 连接和多设备选择。
- 通过 `hdc shell uitest uiRecord record` 开始录制，Ctrl+C 结束；不在主机侧模拟录制状态，不建立 GUI 事件拦截层。
- 通过 `hdc shell uitest uiRecord read` 查看设备端 CSV，并通过 `hdc file recv` 保存原始录制文件。
- 解析 CSV 中的 `OP_TYPE`、坐标、时间/持续时间、`fingerList` 控件属性快照；解析器允许字段顺序和附加字段随系统版本变化。
- 将标准事件转换为 `hdc shell uitest uiInput` 命令、可执行 Python subprocess 脚本，或保存为内部 JSON/YAML DSL。
- 支持 `hdc shell uitest uiRecord replay` 作为设备端原生回放能力；平台侧回放器用于逐步日志、失败截图和选择器校验。
- hdc shell uitest dumpLayout -p /data/local/tmp/layout.json 元素检查（Inspector）


### CSV 解析与内部事件模型

`uiRecord read` 的原始输出和拉取到的 `/data/local/tmp/record.csv` 都应保存。解析器按表头识别字段，不依赖固定列号；未知列原样放入 `raw`。重点字段如下：

| 字段 | 处理方式 |
| --- | --- |
| `OP_TYPE` | 映射为 `tap`、`double_tap`、`long_press`、`swipe`、`drag`、`input`、`key_event` 等内部动作 |
| 坐标字段 | 保留原始坐标；滑动/拖动保存起点、终点、持续时间和方向 |
| `fingerList` | 解析为控件属性快照数组，保留原始 JSON/字符串及规范化后的 `type`、`text`、`description`、`rect`、`index` 等字段 |
| 时间/序号 | 生成稳定的 `step_id`，保留原始时间戳或行号 |
| 其他字段 | 写入 `raw`，不因新增字段导致整条录制失败 |

由于不同系统版本的 CSV 可能使用转义 JSON、嵌套逗号或不同列名，必须使用标准 CSV 解析器，不能按逗号简单切分。`fingerList` 解析失败时仍保留动作坐标，并将 `selector_quality` 标记为 `snapshot_unparsed`。

归一化后的事件示例：

```json
{
  "step_id": 1,
  "platform": "HarmonyOS",
  "source": "hdc-uiRecord",
  "action": "tap",
  "point": { "x": 540, "y": 960 },
  "fingerList": [
    {
      "type": "Button",
      "text": "登录",
      "rect": { "x": 420, "y": 900, "width": 240, "height": 100 },
      "index": 0
    }
  ],
  "selector": { "type": "text", "value": "登录", "index": 0 },
  "selector_quality": "recorded_snapshot",
  "raw": { "op_type": "click", "csv_row": 2 }
}
```

属性选择顺序为：快照中稳定的 `id` / `key`（若存在）→ `text` → `description` / 无障碍属性 → `type` + `index` → `rect` → 坐标。这里的属性只用于生成可读脚本和回放前检查，不替代 `uiRecord` 已记录的坐标。

### 脚本生成

脚本生成器从同一份归一化事件生成三种结果：

1. **hdc 命令脚本**：每一步直接转换为 `hdc shell uitest uiInput`，适合无 GUI、CI 和故障复现。
2. **Python subprocess 脚本**：调用本机 `hdc` 可执行文件，统一处理 target、超时、退出码和日志。
3. **内部 JSON/YAML DSL**：保存平台无关动作、原始 CSV 行、坐标、fingerList 快照和生成策略。

命令映射示例：

| `OP_TYPE` | 生成的 uiInput 能力 |
| --- | --- |
| `click` | `uiInput click x y` |
| `doubleClick` | `uiInput doubleClick x y` |
| `longClick` | `uiInput longClick x y` |
| `swipe` | `uiInput swipe ...`，保留起点、终点和时长 |
| `drag` | `uiInput drag ...`，保留完整轨迹参数 |
| `inputText` | `uiInput inputText <text>`，脚本中对文本进行安全转义 |
| `keyEvent` | `uiInput keyEvent <key-code>` |

生成器必须根据实际 `uitest uiInput --help` 或版本能力探测确认参数顺序；不支持的动作不得静默转换成错误命令，应保留原始 CSV 并报告“需人工处理”。非幂等操作默认不自动重试。

Python 代码使用 `subprocess.run([...])` 的参数数组，而不是 shell 字符串；密码、Token 等输入默认脱敏或从环境变量读取。每一步可选地先执行 `uiRecord replay` 做整段快速回放，或者由平台回放器逐步执行生成的 uiInput 命令并收集退出码、stdout、stderr 和截图。

### 设备连接与录制生命周期

1. 扫描：执行 `hdc list targets -v`，解析设备 ID、连接方式和状态；仅允许 `Ready` / `Connected` 设备进入录制。
2. 校验：执行 `hdc version` 和 `hdc -t <target> shell uitest --version`，保存工具版本、系统版本、设备型号和屏幕尺寸。
3. 选择：用户选择目标设备、平台类型 `HarmonyOS`，并可填写 `bundleName`、`moduleName`、`abilityName`。
4. 启动应用：可选执行 `hdc -t <target> shell aa start -b <bundleName> -m <moduleName> -a <abilityName>`；启动失败与录制失败分开报告。
5. 开始录制：启动长连接子进程 `hdc -t <target> shell uitest uiRecord record`，用户直接操作手机。
6. 停止录制：向该子进程发送 Ctrl+C，等待设备端正常结束并生成 `/data/local/tmp/record.csv`。
7. 读取与拉取：执行 `hdc -t <target> shell uitest uiRecord read` 查看数据，再执行 `hdc -t <target> file recv /data/local/tmp/record.csv <local-path>` 保存原始 CSV。
8. 归一化：解析 CSV，保留每行原始数据和 `fingerList` 快照，生成内部事件模型和脚本。
9. 回放：整段回放可执行 `hdc -t <target> shell uitest uiRecord replay`；逐步回放则执行生成的 `uiInput` 命令。

录制结果不存在、为空或尾行不完整时标记为 `incomplete`，但不丢弃已解析事件。录制会话结束后释放设备锁；原始 CSV、stdout、stderr 和生成脚本都应作为可追溯产物保存。

### 回放与验证

提供两种互补模式：

- **设备端整段回放**：使用 `hdc shell uitest uiRecord replay` 快速验证原始录制是否可重复执行。该模式以设备端录制数据为准，适合冒烟测试。
- **主机端逐步回放**：使用生成的 `hdc shell uitest uiInput` 命令逐步执行，实时展示步骤、退出码、stdout/stderr，并在失败时收集截图和日志。该模式适合调试、编辑和 CI。

逐步回放前仅使用 `fingerList` 做控件属性校验或提示，不把快照当成必然存在的实时元素树；真正执行参数默认来自录制 CSV 的坐标和轨迹。若设备分辨率、方向或窗口区域发生变化，先进行坐标校准，无法校准时停止执行。

### 兼容性、权限与异常处理

- 设备未授权：提示用户在设备端确认调试授权；状态恢复为 `Ready` / `Connected` 后才允许开始录制。
- 工具版本差异：通过 `--help`、`--version` 能力探测确认 `uiRecord`、`uiInput` 和 `replay` 支持情况，不只依赖版本号。
- 多设备：所有 hdc 命令绑定 target，录制任务独占一个设备会话；设备断开时保留已拉取的 CSV 和已解析步骤。
- 坐标系：保存屏幕物理尺寸、方向、状态栏/导航栏信息；回放前检测变化并要求重新校准。
- 敏感输入：密码和 Token 默认在事件流与日志中脱敏；Python 脚本可改为从环境变量读取。
- 平台边界：不同 HarmonyOS / OpenHarmony 版本可能改变 CSV 列名、`fingerList` 格式和命令参数；解析器必须允许未知字段，命令生成器对不支持的动作明确报错，不静默猜测。

### 测试验收标准

- 录制链路：`record → Ctrl+C → read → file recv` 能生成可解析 CSV；异常终止时不破坏已有文件。
- 事件解析：覆盖 `click`、`doubleClick`、`longClick`、`swipe`、`drag`、`inputText`、`keyEvent`，并保留坐标、轨迹和 `fingerList`。
- 代码生成：生成的 uiInput 命令参数顺序经目标设备 `--help` 校验；Python 使用参数数组且能报告退出码。
- 回放：`uiRecord replay` 整段回放与逐步 uiInput 回放均有日志；失败步骤保存截图、原始 CSV 和 stderr。
- 兼容性：覆盖 HarmonyOS 真机、OpenHarmony 模拟器、USB/TCP、多设备、未授权和断连重连。
- 安全：命令参数不经过 shell 拼接，输入值脱敏，临时文件和设备锁按会话清理。

### 官方资料

- [华为开发者：hdc 指南与 API 参考](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/hdc/)
- [华为开发者：hdc 使用指导](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/hdc)
- [华为开发者：自动化测试框架使用指导（arkXTest）](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides-V13/arkxtest-guidelines-V13)
- [华为开发者：UI 测试框架使用指导](https://device.harmonyos.com/cn/docs/apiref/harmonyos-guides/uitest-guidelines)
- [华为开发者：aa 工具](https://developer.huawei.com/consumer/cn/doc/harmonyos-guides/aa-tool)
- [华为开发者：uinput](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/uinput)
- [OpenHarmony 文档：hdc](https://gitee.com/openharmony/docs/blob/master/zh-cn/application-dev/dfx/hdc.md)

华为 hdc（HarmonyOS / OpenHarmony）支持已完整实现。以下是交付内容：

## 1. 原生消息桥 `companion/`

| 文件 | 作用 |
| --- | --- |
| [hdc-bridge.py](file:///c:/Users/duxu/Desktop/app_ui_recorder/companion/hdc-bridge.py) | Chrome Native Messaging 主机，接收 JSON 请求并调用 `hdc` 子进程。自动定位 hdc（PATH / DevEco Studio 默认路径 / `HDC_PATH`），支持设备列表、dumpLayout（JSON）、截图、点击/滑动/输入/按键、启动应用、应用列表、屏幕尺寸。 |
| [hdc_bridge.json](file:///c:/Users/duxu/Desktop/app_ui_recorder/companion/hdc_bridge.json) | Native Messaging 主机清单（需把 `YOUR_EXTENSION_ID` 改成你的扩展 ID） |
| [hdc-bridge.bat](file:///c:/Users/duxu/Desktop/app_ui_recorder/companion/hdc-bridge.bat) | Windows 启动包装（`python -u hdc-bridge.py`） |
| [register-hdc-bridge.reg](file:///c:/Users/duxu/Desktop/app_ui_recorder/companion/register-hdc-bridge.reg) | 注册到 Chrome `NativeMessagingHosts` 注册表项 |

## 2. 扩展核心 `dist/recorder.js`

- **`harmonyJsonToXml` / `harmonyToXml`**：把 `hdc shell uitest dumpLayout` 输出的 JSON 树转换成与 Android `uiautomator dump` 同构的 XML（`resource-id` / `content-desc` / `text` / `class` / `bounds`），让现有 Inspector 和 `locate()` 定位器直接复用。
- **`HdcClient`**：通过 `chrome.runtime.connectNative("com.mobiletestrecorder.hdc")` 与桥通信，带 `reqId` 请求-响应匹配和超时。
- **`HdcDriver`（extends XmlDriver）**：实现 `source()`（JSON→XML）、`screenshot()`（`snapshot_display` + `file recv` → base64 PNG）、`tap` / `swipe` / `back` / `inputText` / `clearText` / `launch` / `listApps` / `caps`。`platform = "harmony"`，复用基类的 `clickEl` / `typeEl` / `waitFor`。
- **代码生成框架**：新增 `hdc_shell`（bash 脚本）和 `hdc_python`（subprocess 封装）两个导出框架，把录制步骤映射为 `hdc shell uitest uiInput click/swipe/inputText/keyEvent` 等命令。
- **UI 接线**：`hdcRefresh` / `connectHdc` 处理刷新设备列表和连接；设备芯片显示 🟠 HarmonyOS；连接时默认框架设为 `hdc_python`。
- **i18n**：中英文各新增 12 个键（`platHarmony`、`hdcTitle`、`hdcStep1-4`、`hdcRefresh`、`hdcConnect`、`hdcNote` 等）。

## 3. 界面 `recorder.html`

- 平台切换栏新增 **🟠 HarmonyOS** 标签
- 新增 HarmonyOS 连接卡片：设备下拉列表、刷新按钮、连接按钮、4 步设置说明

## 4. 文档 `READEME.md`

- 功能表新增 HarmonyOS 支持行
- 设备来源从 4 种扩展为 6 种（含 Wi-Fi Android、HarmonyOS）
- 新增 §2.1「鸿蒙 hdc 桥的安装」章节

## 使用步骤

1. 安装 DevEco Studio（自带 hdc），确保 `hdc` 在 PATH
2. 手机开启 USB 调试
3. 编辑 `companion/hdc_bridge.json` 填入扩展 ID，双击 `register-hdc-bridge.reg`
4. 重载扩展，切换到 **🟠 HarmonyOS** 标签 → **刷新** → **连接**

所有文件通过语法检查（`node --check` / `py_compile`）。