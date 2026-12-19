#!/usr/bin/env python3
"""
hdc-bridge — Chrome Native Messaging host for the Mobile Test Recorder.

Bridges the Chrome extension to the Huawei hdc command-line tool so the
extension can inspect, record and replay HarmonyOS / OpenHarmony devices.

Protocol (Chrome Native Messaging):
  stdin:  4-byte little-endian uint32 length + JSON body (UTF-8)
  stdout: same framing

Request:
  { "cmd": "...", "args": {...} }

Response:
  { "ok": true, "data": ... }  or  { "ok": false, "error": "..." }
"""
import sys
import os
import base64
import codecs
import json
import locale
import signal
import struct
import subprocess
import tempfile
import threading

# ---------------------------------------------------------------------------
# Locate hdc
# ---------------------------------------------------------------------------
def find_hdc():
    """Return the hdc executable path, or None if not found."""
    # 1) explicit override
    env = os.environ.get("HDC_PATH")
    if env and os.path.isfile(env):
        return env
    # 2) PATH
    for name in ("hdc", "hdc.exe"):
        for d in os.environ.get("PATH", "").split(os.pathsep):
            p = os.path.join(d, name)
            if os.path.isfile(p):
                return p
    # 3) common DevEco install locations
    candidates = []
    if sys.platform == "win32":
        base = os.environ.get("LOCALAPPDATA", "")
        if base:
            candidates.append(os.path.join(base, "Huawei", "DevEcoStudio", "sdk", "default", "openharmony", "toolchains", "hdc.exe"))
        for drive in ("C:", "D:"):
            candidates.append(os.path.join(drive, os.sep, "Program Files", "Huawei", "DevEco Studio", "sdk", "default", "openharmony", "toolchains", "hdc.exe"))
    else:
        home = os.path.expanduser("~")
        candidates.append(os.path.join(home, "Applications", "DevEco-Studio.app", "Contents", "tools", "openharmony", "toolchains", "hdc"))
        candidates.append(os.path.join(home, ".local", "share", "huawei", "sdk", "default", "openharmony", "toolchains", "hdc"))
        candidates.append("/opt/DevEco-Studio/sdk/default/openharmony/toolchains/hdc")
    for c in candidates:
        if os.path.isfile(c):
            return c
    return None


HDC = find_hdc()
_req_id = None

# Shell sessions (terminal) — keyed by the id the page sends.
_sessions = {}
_sessions_lock = threading.Lock()
_write_lock = threading.Lock()
CREATE_NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0


def run_hdc(args, timeout=60, binary=False):
    """Run an hdc command. Returns (returncode, stdout_bytes_or_str, stderr_str)."""
    if not HDC:
        raise RuntimeError("hdc not found. Install DevEco Studio or set HDC_PATH.")
    cmd = [HDC] + args
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise RuntimeError("hdc timed out after %ss" % timeout)
    except OSError as e:
        raise RuntimeError("Failed to run hdc: %s" % e)
    out = r.stdout if binary else r.stdout.decode("utf-8", errors="replace")
    err = r.stderr.decode("utf-8", errors="replace")
    return r.returncode, out, err


# ---------------------------------------------------------------------------
# Native messaging frame helpers
# ---------------------------------------------------------------------------
def read_msg():
    raw = sys.stdin.buffer.read(4)
    if not raw or len(raw) < 4:
        raise EOFError
    n = struct.unpack("<I", raw)[0]
    body = sys.stdin.buffer.read(n)
    return json.loads(body.decode("utf-8"))


def send_msg(obj):
    b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    with _write_lock:
        sys.stdout.buffer.write(struct.pack("<I", len(b)) + b)
        sys.stdout.buffer.flush()


def send_event(req_id, event, session_id, **fields):
    message = {"ok": True, "reqId": req_id, "event": event, "id": session_id}
    message.update(fields)
    try:
        send_msg(message)
    except (BrokenPipeError, OSError, ValueError):
        pass


def ok(data=None):
    msg = {"ok": True, "data": data}
    if _req_id is not None:
        msg["reqId"] = _req_id
    send_msg(msg)


def fail(err):
    msg = {"ok": False, "error": str(err)}
    if _req_id is not None:
        msg["reqId"] = _req_id
    send_msg(msg)


# ---------------------------------------------------------------------------
# Command handlers
# ---------------------------------------------------------------------------
def cmd_list(args):
    code, out, err = run_hdc(["list", "targets", "-v"])
    if code != 0:
        raise RuntimeError(err or out or "hdc list targets failed")
    devices = []
    for line in out.splitlines():
        line = line.strip()
        if not line:
            continue
        # hdc list targets -v output: "<serial>\t<state>" or with extra fields
        parts = line.split()
        if not parts:
            continue
        serial = parts[0]
        state = parts[1] if len(parts) > 1 else "Connected"
        devices.append({"serial": serial, "state": state})
    ok(devices)


def cmd_shell(args):
    """Run an arbitrary shell command on the device."""
    target = args.get("target")
    cmd = args.get("cmd", "")
    if not cmd:
        raise ValueError("cmd is required")
    argv = (["-t", target] if target else []) + ["shell", cmd]
    code, out, err = run_hdc(argv)
    ok({"code": code, "out": out, "err": err})


def cmd_clipboard_get(args):
    target = args.get("target")
    argv = (["-t", target] if target else []) + ["shell", "testhelper", "get-pastedata"]
    code, out, err = run_hdc(argv, timeout=20)
    if code != 0:
        raise RuntimeError(err or out or "get-pastedata failed")
    ok({"text": out})


def cmd_clipboard_set(args):
    target = args.get("target")
    text = str(args.get("text", ""))
    argv = (["-t", target] if target else []) + ["shell", "testhelper", "set-pastedata", text]
    code, out, err = run_hdc(argv, timeout=20)
    if code != 0:
        raise RuntimeError(err or out or "set-pastedata failed")
    ok(True)


def cmd_dump(args):
    """Dump the current screen layout as JSON (hdc uitest dumpLayout)."""
    target = args.get("target")
    remote = "/data/local/tmp/mtr_layout.json"
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "uitest", "dumpLayout", "-p", remote]
    code, out, err = run_hdc(argv, timeout=30)
    if code != 0:
        raise RuntimeError(err or out or "dumpLayout failed")
    # read the file from the device
    argv2 = []
    if target:
        argv2 += ["-t", target]
    argv2 += ["shell", "cat", remote]
    code2, out2, err2 = run_hdc(argv2, timeout=30)
    if code2 != 0 or not out2.strip():
        raise RuntimeError(err2 or "Could not read layout from device")
    try:
        data = json.loads(out2)
    except json.JSONDecodeError:
        # Some versions return the JSON with extra text; try to extract it
        s = out2
        start = s.find("{")
        end = s.rfind("}")
        if start >= 0 and end > start:
            data = json.loads(s[start:end + 1])
        else:
            raise RuntimeError("Layout output is not valid JSON")
    ok(data)


def cmd_screenshot(args):
    """Take a screenshot and return it as a base64 PNG."""
    target = args.get("target")
    remote = "/data/local/tmp/mtr_screen.png"
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "snapshot_display", "-f", remote]
    code, out, err = run_hdc(argv, timeout=30)
    if code != 0:
        # fallback to screencap if available
        argv = []
        if target:
            argv += ["-t", target]
        argv += ["shell", "screencap", "-p", remote]
        code, out, err = run_hdc(argv, timeout=30)
        if code != 0:
            raise RuntimeError(err or out or "screenshot failed")
    # pull the file to a temp location, then read + base64
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        local = tf.name
    try:
        argv2 = []
        if target:
            argv2 += ["-t", target]
        argv2 += ["file", "recv", remote, local]
        code2, out2, err2 = run_hdc(argv2, timeout=60)
        if code2 != 0:
            raise RuntimeError(err2 or "file recv failed")
        with open(local, "rb") as f:
            png = f.read()
    finally:
        try:
            os.unlink(local)
        except OSError:
            pass
    # also try to get screen size
    argv3 = []
    if target:
        argv3 += ["-t", target]
    argv3 += ["shell", "param", "get", "const.product.display.width", ";", "param", "get", "const.product.display.height"]
    code3, out3, _ = run_hdc(argv3, timeout=10)
    width = height = None
    if code3 == 0:
        lines = out3.strip().splitlines()
        if len(lines) >= 2:
            try:
                width = int(lines[0].strip())
                height = int(lines[1].strip())
            except ValueError:
                pass
    ok({"png": base64.b64encode(png).decode("ascii"), "width": width, "height": height})


def cmd_tap(args):
    target = args.get("target")
    x = int(args["x"])
    y = int(args["y"])
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "uitest", "uiInput", "click", str(x), str(y)]
    code, out, err = run_hdc(argv, timeout=15)
    if code != 0:
        raise RuntimeError(err or out or "tap failed")
    ok(True)


def cmd_swipe(args):
    target = args.get("target")
    x1 = int(args["x1"])
    y1 = int(args["y1"])
    x2 = int(args["x2"])
    y2 = int(args["y2"])
    speed = int(args.get("speed", 600))
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "uitest", "uiInput", "swipe", str(x1), str(y1), str(x2), str(y2), str(speed)]
    code, out, err = run_hdc(argv, timeout=30)
    if code != 0:
        raise RuntimeError(err or out or "swipe failed")
    ok(True)


def cmd_type(args):
    target = args.get("target")
    text = args.get("text", "")
    argv = []
    if target:
        argv += ["-t", target]
    # uiInput inputText takes a single string; escape spaces as needed
    argv += ["shell", "uitest", "uiInput", "inputText", text]
    code, out, err = run_hdc(argv, timeout=30)
    if code != 0:
        raise RuntimeError(err or out or "inputText failed")
    ok(True)


def cmd_key(args):
    target = args.get("target")
    key = str(args.get("key", "BACK"))
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "uitest", "uiInput", "keyEvent", key]
    code, out, err = run_hdc(argv, timeout=15)
    if code != 0:
        raise RuntimeError(err or out or "keyEvent failed")
    ok(True)


def cmd_launch(args):
    target = args.get("target")
    bundle = args.get("bundleName")
    ability = args.get("abilityName", "")
    module = args.get("moduleName", "")
    if not bundle:
        raise ValueError("bundleName is required")
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "aa", "start", "-b", bundle]
    if module:
        argv += ["-m", module]
    if ability:
        argv += ["-a", ability]
    code, out, err = run_hdc(argv, timeout=30)
    ok({"code": code, "out": out, "err": err})


def cmd_apps(args):
    """List installed (non-system) apps: bundle names."""
    target = args.get("target")
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "bm", "dump", "-a"]
    code, out, err = run_hdc(argv, timeout=30)
    if code != 0:
        raise RuntimeError(err or out or "bm dump failed")
    # Parse bundle names from output; format varies, extract lines that look like bundle names
    names = []
    for line in out.splitlines():
        line = line.strip()
        # bundle names usually look like com.example.app
        if line and not line.startswith("[") and not line.startswith("{"):
            if "." in line and len(line) < 200 and not line.startswith("-"):
                names.append(line)
    ok(names)


def cmd_size(args):
    """Get the device screen size."""
    target = args.get("target")
    argv = []
    if target:
        argv += ["-t", target]
    argv += ["shell", "param", "get", "const.product.display.width"]
    code, out, _ = run_hdc(argv, timeout=10)
    w = None
    if code == 0:
        try:
            w = int(out.strip())
        except ValueError:
            pass
    argv2 = []
    if target:
        argv2 += ["-t", target]
    argv2 += ["shell", "param", "get", "const.product.display.height"]
    code2, out2, _ = run_hdc(argv2, timeout=10)
    h = None
    if code2 == 0:
        try:
            h = int(out2.strip())
        except ValueError:
            pass
    if not w or not h:
        # fallback: try wm size equivalent or display params
        argv3 = []
        if target:
            argv3 += ["-t", target]
        argv3 += ["shell", "hidumper", "-s", "DisplayManagerService"]
        code3, out3, _ = run_hdc(argv3, timeout=15)
        if code3 == 0:
            m = None
            import re
            m = re.search(r"(\d+)\s*[xX*]\s*(\d+)", out3)
            if m:
                w, h = int(m.group(1)), int(m.group(2))
    ok({"width": w, "height": h})


def cmd_device_info(args):
    """Get device model and system version."""
    target = args.get("target")
    info = {}
    for key, prop in [("model", "const.product.model"), ("version", "const.ohos.apiversion")]:
        argv = []
        if target:
            argv += ["-t", target]
        argv += ["shell", "param", "get", prop]
        code, out, _ = run_hdc(argv, timeout=10)
        if code == 0:
            info[key] = out.strip()
    ok(info)


def shell_argv(mode, target):
    if mode == "hdc":
        if not HDC:
            raise RuntimeError("hdc not found. Install DevEco Studio or set HDC_PATH.")
        argv = [HDC]
        if target:
            argv += ["-t", target]
        return argv + ["shell"]
    if mode == "local":
        if sys.platform == "win32":
            return [os.environ.get("COMSPEC") or "cmd.exe", "/Q", "/K"]
        return [os.environ.get("SHELL") or "/bin/sh", "-i"]
    raise ValueError("Unsupported shell mode: %s (use hdc or local)" % mode)


def shell_encoding(mode):
    if mode == "local":
        return locale.getpreferredencoding(False) or "utf-8"
    return "utf-8"


def _stream_reader(session, req_id, stream, name):
    decoder = codecs.getincrementaldecoder(shell_encoding(session["mode"]))(errors="replace")
    try:
        while True:
            chunk = stream.read(4096)
            if not chunk:
                break
            text = decoder.decode(chunk)
            if text:
                send_event(req_id, "out", session["id"], stream=name, text=text)
    except (OSError, ValueError):
        pass


def _exit_waiter(session, req_id):
    code = session["proc"].wait()
    with _sessions_lock:
        if _sessions.get(session["id"]) is session:
            _sessions.pop(session["id"], None)
    send_event(req_id, "exit", session["id"], code=code)


def stop_session(session):
    proc = session.get("proc")
    if not proc or proc.poll() is not None:
        return
    if sys.platform == "win32":
        subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
    else:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except (ProcessLookupError, PermissionError, OSError):
            proc.terminate()
    try:
        proc.wait(timeout=3)
    except subprocess.TimeoutExpired:
        proc.kill()


def stop_all_sessions():
    with _sessions_lock:
        sessions = list(_sessions.values())
        _sessions.clear()
    for session in sessions:
        stop_session(session)


def cmd_shell_open(args):
    session_id = str(args.get("id") or "main")
    mode = str(args.get("mode") or "hdc").lower()
    target = args.get("target") or None
    cwd = None
    if mode == "local":
        raw_cwd = str(args.get("cwd") or "").strip()
        if raw_cwd:
            if not os.path.isdir(raw_cwd):
                raise ValueError("Working directory not found: %s" % raw_cwd)
            cwd = raw_cwd
    argv = shell_argv(mode, target)
    with _sessions_lock:
        previous = _sessions.pop(session_id, None)
    if previous:
        stop_session(previous)
    kwargs = {
        "stdin": subprocess.PIPE,
        "stdout": subprocess.PIPE,
        "stderr": subprocess.PIPE,
        "bufsize": 0,
    }
    if cwd:
        kwargs["cwd"] = cwd
    if sys.platform == "win32":
        kwargs["creationflags"] = CREATE_NO_WINDOW
    else:
        kwargs["start_new_session"] = True
    try:
        proc = subprocess.Popen(argv, **kwargs)
    except OSError as exc:
        raise RuntimeError("Failed to start shell: %s" % exc)
    session = {"id": session_id, "mode": mode, "proc": proc}
    with _sessions_lock:
        _sessions[session_id] = session
    req_id = _req_id
    threading.Thread(target=_stream_reader, args=(session, req_id, proc.stdout, "stdout"), daemon=True).start()
    threading.Thread(target=_stream_reader, args=(session, req_id, proc.stderr, "stderr"), daemon=True).start()
    threading.Thread(target=_exit_waiter, args=(session, req_id), daemon=True).start()
    ok({"id": session_id, "mode": mode, "target": target, "pid": proc.pid})


def cmd_shell_write(args):
    session_id = str(args.get("id") or "main")
    text = str(args.get("text", ""))
    with _sessions_lock:
        session = _sessions.get(session_id)
    if not session:
        raise RuntimeError("Shell session is not open: %s" % session_id)
    stdin = session["proc"].stdin
    if stdin is None:
        raise RuntimeError("Shell session is not writable")
    try:
        stdin.write(text.encode(shell_encoding(session["mode"]), errors="replace"))
        stdin.flush()
    except (OSError, ValueError) as exc:
        raise RuntimeError("Could not write to the shell: %s" % exc)
    ok(True)


def cmd_shell_stop(args):
    session_id = str(args.get("id") or "main")
    with _sessions_lock:
        session = _sessions.pop(session_id, None)
    if session:
        stop_session(session)
    ok({"running": False})


HANDLERS = {
    "list": cmd_list,
    "shell": cmd_shell,
    "dump": cmd_dump,
    "screenshot": cmd_screenshot,
    "tap": cmd_tap,
    "swipe": cmd_swipe,
    "type": cmd_type,
    "key": cmd_key,
    "launch": cmd_launch,
    "apps": cmd_apps,
    "size": cmd_size,
    "device_info": cmd_device_info,
    "clipboard_get": cmd_clipboard_get,
    "clipboard_set": cmd_clipboard_set,
    "shell_open": cmd_shell_open,
    "shell_write": cmd_shell_write,
    "shell_stop": cmd_shell_stop,
}


def main():
    global _req_id
    while True:
        try:
            msg = read_msg()
        except Exception:
            stop_all_sessions()
            break
        cmd = msg.get("cmd")
        args = msg.get("args") or {}
        _req_id = msg.get("reqId")
        handler = HANDLERS.get(cmd)
        if not handler:
            fail("Unknown command: %s" % cmd)
            continue
        try:
            handler(args)
        except Exception as e:
            fail(e)


if __name__ == "__main__":
    main()
