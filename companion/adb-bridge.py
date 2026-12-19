#!/usr/bin/env python3
"""Chrome Native Messaging bridge for the Android Debug Bridge (adb)."""
import base64
import codecs
import json
import locale
import os
import re
import shlex
import signal
import struct
import tempfile
import subprocess
import sys
import tempfile
import threading
import time


def find_adb():
    env = os.environ.get("ADB_PATH")
    if env and os.path.isfile(env):
        return env
    names = ("adb", "adb.exe")
    for directory in os.environ.get("PATH", "").split(os.pathsep):
        for name in names:
            path = os.path.join(directory, name)
            if os.path.isfile(path):
                return path
    home = os.path.expanduser("~")
    candidates = [
        os.path.join(home, "Library", "Android", "sdk", "platform-tools", "adb"),
        os.path.join(home, "AppData", "Local", "Android", "Sdk", "platform-tools", "adb.exe"),
        os.path.join(home, "Android", "Sdk", "platform-tools", "adb"),
    ]
    return next((path for path in candidates if os.path.isfile(path)), None)


def find_scrcpy():
    env = os.environ.get("SCRCPY_PATH")
    if env and os.path.isfile(env):
        return env
    for directory in os.environ.get("PATH", "").split(os.pathsep):
        for name in ("scrcpy", "scrcpy.exe"):
            path = os.path.join(directory, name)
            if os.path.isfile(path) and os.access(path, os.X_OK):
                return path
    candidates = [
        "/usr/local/bin/scrcpy",
        "/opt/homebrew/bin/scrcpy",
        os.path.join(os.path.expanduser("~"), ".local", "bin", "scrcpy"),
    ]
    return next((path for path in candidates if os.path.isfile(path) and os.access(path, os.X_OK)), None)


ADB = find_adb()
SCRCPY = find_scrcpy()
_req_id = None
_scrcpy_process = None
_scrcpy_pid_file = None

# Shell sessions (terminal) — keyed by the id the page sends.
_sessions = {}
_sessions_lock = threading.Lock()
_write_lock = threading.Lock()
CREATE_NO_WINDOW = 0x08000000 if sys.platform == "win32" else 0


def terminal_command(target, pid_file=None):
    command = [SCRCPY, "-s", target]
    if sys.platform == "darwin":
        quoted_command = " ".join(shlex.quote(part) for part in command)
        terminal_script = "printf '%%s\\n' \"$$\" > %s; exec %s" % (
            shlex.quote(pid_file),
            quoted_command,
        )
        script = "tell application \"Terminal\" to do script %s" % json.dumps(terminal_script)
        return ["osascript", "-e", script]
    if sys.platform == "win32":
        return command
    raise RuntimeError("Opening a system terminal is only supported on macOS and Windows")


def scrcpy_pid():
    if not _scrcpy_pid_file:
        return None
    try:
        with open(_scrcpy_pid_file, "r", encoding="utf-8") as pid_file:
            pid = int(pid_file.read().strip())
        return pid if pid > 0 else None
    except (FileNotFoundError, ValueError, OSError):
        return None


def process_alive(pid):
    if not pid:
        return False
    try:
        os.kill(pid, 0)
        return True
    except (ProcessLookupError, PermissionError, OSError):
        return False


def stop_scrcpy():
    global _scrcpy_process, _scrcpy_pid_file
    pid = scrcpy_pid()
    if sys.platform == "win32" and _scrcpy_process is not None and _scrcpy_process.poll() is None:
        subprocess.run(["taskkill", "/PID", str(_scrcpy_process.pid), "/T", "/F"], capture_output=True)
    elif sys.platform == "darwin" and pid:
        try:
            os.kill(pid, signal.SIGTERM)
        except (ProcessLookupError, PermissionError, OSError):
            pass
    if _scrcpy_process is not None and _scrcpy_process.poll() is None:
        _scrcpy_process.terminate()
        try:
            _scrcpy_process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            _scrcpy_process.kill()
    if _scrcpy_pid_file:
        try:
            os.unlink(_scrcpy_pid_file)
        except OSError:
            pass
    _scrcpy_process = None
    _scrcpy_pid_file = None


def run_adb(args, timeout=60, binary=False):
    if not ADB:
        raise RuntimeError("adb not found. Install Android platform-tools or set ADB_PATH.")
    try:
        result = subprocess.run([ADB, *args], capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise RuntimeError("adb timed out after %ss" % timeout)
    except OSError as exc:
        raise RuntimeError("Failed to run adb: %s" % exc)
    output = result.stdout if binary else result.stdout.decode("utf-8", errors="replace")
    error = result.stderr.decode("utf-8", errors="replace")
    return result.returncode, output, error


def target_args(target):
    return ["-s", target] if target else []


def read_msg():
    raw = sys.stdin.buffer.read(4)
    if not raw or len(raw) < 4:
        raise EOFError
    length = struct.unpack("<I", raw)[0]
    return json.loads(sys.stdin.buffer.read(length).decode("utf-8"))


MAX_MESSAGE_BYTES = 1000_000


def send_msg(value):
    body = json.dumps(value, ensure_ascii=False).encode("utf-8")
    with _write_lock:
        if len(body) <= MAX_MESSAGE_BYTES:
            sys.stdout.buffer.write(struct.pack("<I", len(body)) + body)
            sys.stdout.buffer.flush()
            return
        data = value.get("data")
        if data is None:
            raise RuntimeError("Native Messaging response is too large")
        serialized = json.dumps(data, ensure_ascii=False)
        total = (len(serialized) + MAX_MESSAGE_BYTES - 1) // MAX_MESSAGE_BYTES
        for index in range(total):
            chunk = {
                "ok": bool(value.get("ok")),
                "reqId": value.get("reqId"),
                "chunk": {"index": index, "total": total},
                "data": serialized[index * MAX_MESSAGE_BYTES:(index + 1) * MAX_MESSAGE_BYTES]
            }
            chunk_body = json.dumps(chunk, ensure_ascii=False).encode("utf-8")
            sys.stdout.buffer.write(struct.pack("<I", len(chunk_body)) + chunk_body)
        sys.stdout.buffer.flush()


def send_event(req_id, event, session_id, **fields):
    message = {"ok": True, "reqId": req_id, "event": event, "id": session_id}
    message.update(fields)
    try:
        send_msg(message)
    except (BrokenPipeError, OSError, ValueError):
        pass


def ok(data=None):
    response = {"ok": True, "data": data}
    if _req_id is not None:
        response["reqId"] = _req_id
    send_msg(response)


def fail(error):
    response = {"ok": False, "error": str(error)}
    if _req_id is not None:
        response["reqId"] = _req_id
    send_msg(response)


def shell(target, command, timeout=60):
    if not command:
        raise ValueError("cmd is required")
    code, out, err = run_adb(target_args(target) + ["shell", command], timeout=timeout)
    return {"code": code, "out": out, "err": err}


def cmd_list(_args):
    code, out, err = run_adb(["devices", "-l"], timeout=15)
    if code != 0:
        raise RuntimeError(err or out or "adb devices failed")
    devices = []
    for line in out.splitlines()[1:]:
        parts = line.split()
        if not parts or parts[0].startswith("*"):
            continue
        serial, state = parts[0], parts[1] if len(parts) > 1 else "unknown"
        model = next((part.split(":", 1)[1] for part in parts[2:] if part.startswith("model:")), "")
        devices.append({"serial": serial, "state": state, "model": model})
    ok(devices)


def cmd_device_info(args):
    target = args.get("target")
    model = shell(target, "getprop ro.product.model", 10)["out"].strip()
    release = shell(target, "getprop ro.build.version.release", 10)["out"].strip()
    ok({"model": model, "version": release})


def device_size(target):
    out = shell(target, "wm size", 10)["out"]
    match = re.search(r"(?:Override|Physical) size:\s*(\d+)x(\d+)", out)
    return {"width": int(match.group(1)), "height": int(match.group(2))} if match else {}


def cmd_size(args):
    ok(device_size(args.get("target")))


def cmd_shell(args):
    ok(shell(args.get("target"), args.get("cmd", "")))


def png_dimensions(data):
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n" or data[12:16] != b"IHDR":
        return {}
    width, height = struct.unpack(">II", data[16:24])
    return {"width": width, "height": height}


def normalize_png(data):
    signature = b"\x89PNG\r\n\x1a\n"
    start = data.find(signature)
    if start < 0:
        return data
    return data[start:]


def cmd_screenshot(args):
    target = args.get("target")
    code, data, err = run_adb(target_args(target) + ["exec-out", "screencap", "-p"], timeout=30, binary=True)
    data = normalize_png(data)
    if code != 0 or not data or not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise RuntimeError(err or "screenshot failed: device did not return PNG data")
    ok({"png": base64.b64encode(data).decode("ascii"), **png_dimensions(data)})


def cmd_dump(args):
    target = args.get("target")
    remote = "/sdcard/app_ui.xml"
    result = shell(target, "uiautomator dump %s >/dev/null 2>&1" % remote, 30)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or result["out"] or "uiautomator dump failed")
    with tempfile.NamedTemporaryFile(prefix="mtr-ui-", suffix=".xml", delete=False) as tmp:
        local = tmp.name
    try:
        code, data, err = run_adb(target_args(target) + ["pull", remote, local], timeout=30)
        if code != 0:
            raise RuntimeError(err or data or "adb pull failed")
        with open(local, "r", encoding="utf-8", errors="replace") as source_file:
            xml = source_file.read()
    finally:
        try:
            os.unlink(local)
        except OSError:
            pass
        shell(target, "rm -f %s" % remote, 10)
    start = xml.find("<?xml")
    if start < 0:
        start = xml.find("<hierarchy")
    if start < 0:
        raise RuntimeError("Could not read the screen layout")
    end = xml.rfind("</hierarchy>")
    if end < 0:
        raise RuntimeError("Invalid uiautomator layout")
    ok({"xml": xml[start:end + len("</hierarchy>")]})


def cmd_tap(args):
    result = shell(args.get("target"), "input tap %d %d" % (int(args["x"]), int(args["y"])), 15)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or "tap failed")
    ok(True)


def cmd_swipe(args):
    direction = str(args.get("direction", "")).lower()
    missing = any(args.get(key) is None for key in ("x1", "y1", "x2", "y2"))
    if missing and direction in {"up", "down", "left", "right"}:
        size = device_size(args.get("target"))
        w, h = size.get("width"), size.get("height")
        if not w or not h:
            raise ValueError("Could not determine device size for swipe")
        margin_x = max(60, round(w * 0.4))
        margin_y = max(150, round(h * 0.4))
        cx, cy = w / 2, h / 2
        args = {**args, "x1": {"up": cx, "down": cx, "left": w - margin_x, "right": margin_x}[direction], "y1": {"up": h - margin_y, "down": margin_y, "left": cy, "right": cy}[direction], "x2": {"up": cx, "down": cx, "left": margin_x, "right": w - margin_x}[direction], "y2": {"up": margin_y, "down": h - margin_y, "left": cy, "right": cy}[direction]}
    try:
        values = [int(args[key]) for key in ("x1", "y1", "x2", "y2")]
        speed = max(100, min(int(args.get("speed", 450)), 5000))
    except (KeyError, TypeError, ValueError) as exc:
        raise ValueError("Swipe requires numeric x1, y1, x2, y2 and speed") from exc
    if min(values) < 0:
        raise ValueError("Swipe coordinates cannot be negative")
    result = shell(args.get("target"), "input swipe %d %d %d %d %d" % (*values, speed), 20)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or result["out"] or "swipe failed")
    ok(True)


def cmd_key(args):
    raw_key = str(args.get("key", "BACK")).upper()
    key = {"BACK": "4", "DEL": "67", "HOME": "3", "ENTER": "66"}.get(raw_key)
    if key is None:
        if not raw_key.isdigit():
            raise ValueError("Unsupported Android key: %s" % raw_key)
        key = raw_key
    result = shell(args.get("target"), "input keyevent %s" % key, 15)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or result["out"] or "key event failed")
    ok(True)


def cmd_type(args):
    text = str(args.get("text", ""))
    if any(ord(char) > 127 for char in text):
        raise RuntimeError("Native adb input supports ASCII text only; use the desktop helper for other characters.")
    escaped = text.replace("%", "%25").replace(" ", "%s").replace("&", "%26").replace("|", "%7C")
    result = shell(args.get("target"), "input text %s" % escaped, 30)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or "input text failed")
    ok(True)


def cmd_launch(args):
    package = args.get("pkg") or args.get("package")
    if not re.fullmatch(r"[A-Za-z][\w.]*", str(package or "")):
        raise ValueError("Invalid package name")
    result = shell(args.get("target"), "monkey -p %s -c android.intent.category.LAUNCHER 1" % package, 30)
    if result["code"] != 0:
        raise RuntimeError(result["err"] or result["out"] or "launch failed")
    ok(result)


def cmd_apps(args):
    result = shell(args.get("target"), "cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER", 30)
    packages = sorted(set(re.findall(r"^\s*([A-Za-z][\w.]*)/", result["out"], re.M)))
    if not packages:
        packages = sorted(set(re.findall(r"^package:([A-Za-z][\w.]*)", shell(args.get("target"), "pm list packages -3", 20)["out"], re.M)))
    ok(packages)


def cmd_pair(args):
    host = str(args.get("host", "")).strip()
    port = int(args.get("port", 0))
    code = str(args.get("code", "")).strip()
    if not re.fullmatch(r"(?:[A-Za-z0-9.-]+|\[[0-9A-Fa-f:]+\])", host) or not 1 <= port <= 65535:
        raise ValueError("Invalid pairing host or port")
    if not re.fullmatch(r"\d{6}", code):
        raise ValueError("Pairing code must be six digits")
    result = run_adb(["pair", "%s:%d" % (host, port), code], timeout=30)
    output = (result[1] + "\n" + result[2]).strip()
    if result[0] != 0 or not re.search(r"successfully paired|success", output, re.I):
        raise RuntimeError(output or "adb pair failed")
    ok({"host": host, "port": port, "output": output})


def cmd_scrcpy(args):
    global _scrcpy_process, _scrcpy_pid_file
    action = str(args.get("action", "start")).lower()
    if action == "stop":
        stop_scrcpy()
        ok({"running": False})
        return
    if action != "start":
        raise ValueError("scrcpy action must be start or stop")
    stop_scrcpy()
    target = str(args.get("target", "")).strip()
    if not target:
        raise ValueError("Android device serial is required")
    if not SCRCPY:
        raise RuntimeError("scrcpy not found. Install scrcpy or set SCRCPY_PATH.")
    try:
        _scrcpy_pid_file = os.path.join(tempfile.gettempdir(), "mtr-scrcpy-%s.pid" % os.getpid())
        popen_kwargs = {
            "stdout": subprocess.DEVNULL,
            "stderr": subprocess.DEVNULL,
            "stdin": subprocess.DEVNULL,
            "start_new_session": True,
        }
        if sys.platform == "win32":
            popen_kwargs["creationflags"] = subprocess.CREATE_NEW_CONSOLE
        _scrcpy_process = subprocess.Popen(terminal_command(target, _scrcpy_pid_file), **popen_kwargs)
    except OSError as exc:
        raise RuntimeError("Failed to open scrcpy: %s" % exc)
    if sys.platform == "darwin":
        deadline = time.time() + 5
        pid = None
        while time.time() < deadline:
            pid = scrcpy_pid()
            if pid:
                break
            time.sleep(0.1)
        if not process_alive(pid):
            stop_scrcpy()
            raise RuntimeError("scrcpy exited before starting")
    elif _scrcpy_process.poll() is not None:
        stop_scrcpy()
        raise RuntimeError("scrcpy exited before starting")
    ok({"running": True})


def cmd_connect(args):
    host = str(args.get("host", "")).strip()
    port = int(args.get("port", 0))
    if not re.fullmatch(r"(?:[A-Za-z0-9.-]+|\[[0-9A-Fa-f:]+\])", host) or not 1 <= port <= 65535:
        raise ValueError("Invalid wireless host or port")
    serial = "%s:%d" % (host, port)
    code, out, err = run_adb(["connect", serial], timeout=30)
    output = (out + "\n" + err).strip()
    if code != 0 or not re.search(r"connected to|already connected", output, re.I):
        raise RuntimeError(output or "adb connect failed")
    ok({"serial": serial, "output": output})


def shell_argv(mode, target):
    if mode == "adb":
        if not ADB:
            raise RuntimeError("adb not found. Install Android platform-tools or set ADB_PATH.")
        return [ADB] + target_args(target) + ["shell"]
    if mode == "local":
        if sys.platform == "win32":
            return [os.environ.get("COMSPEC") or "cmd.exe", "/Q", "/K"]
        return [os.environ.get("SHELL") or "/bin/sh", "-i"]
    raise ValueError("Unsupported shell mode: %s (use adb or local)" % mode)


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
    mode = str(args.get("mode") or "adb").lower()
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
    "device_info": cmd_device_info,
    "size": cmd_size,
    "shell": cmd_shell,
    "screenshot": cmd_screenshot,
    "dump": cmd_dump,
    "tap": cmd_tap,
    "swipe": cmd_swipe,
    "key": cmd_key,
    "type": cmd_type,
    "launch": cmd_launch,
    "apps": cmd_apps,
    "pair": cmd_pair,
    "connect": cmd_connect,
    "scrcpy": cmd_scrcpy,
    "shell_open": cmd_shell_open,
    "shell_write": cmd_shell_write,
    "shell_stop": cmd_shell_stop,
}


def main():
    global _req_id
    while True:
        try:
            message = read_msg()
        except (EOFError, json.JSONDecodeError):
            stop_scrcpy()
            stop_all_sessions()
            return
        _req_id = message.get("reqId")
        handler = HANDLERS.get(message.get("cmd"))
        if not handler:
            fail("Unknown command: %s" % message.get("cmd"))
            continue
        try:
            handler(message.get("args") or {})
        except Exception as exc:
            fail(exc)


if __name__ == "__main__":
    main()
