"""Interact with the installed trial on a fresh CI emulator only."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=30)


def find(label, shot):
    for _ in range(12):
        time.sleep(1)
        try:
            result = adb("shell", "uiautomator", "dump", "/sdcard/circuitbuilder.xml")
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            continue
        if b"dumped" not in result:
            continue
        xml = adb("exec-out", "cat", "/sdcard/circuitbuilder.xml")
        with open(shot, "wb") as output:
            output.write(adb("exec-out", "screencap", "-p"))
        if not xml.startswith(b"<?xml"):
            continue
        root = ET.fromstring(xml)
        print("UI", [n.get("text", "")[:24] for n in root.iter("node") if n.get("text")][:24])
        # The stock launcher can stall during first boot on a busy CI host.
        # Only dismiss the two stock launcher dialogs, never an app ANR.
        if any(n.get("text") in ("Pixel Launcher isn't responding", "Quickstep isn't responding") for n in root.iter("node")):
            dismiss = next(n for n in root.iter("node") if n.get("text") == "Close app")
            tap(list(map(int, re.findall(r"\d+", dismiss.get("bounds")))))
            continue
        for node in root.iter("node"):
            if label.casefold() in (node.get("text", "").casefold(), node.get("content-desc", "").casefold()):
                bounds = list(map(int, re.findall(r"\d+", node.get("bounds"))))
                if (bounds[2] > bounds[0] and bounds[3] > bounds[1]):
                    return bounds
    raise RuntimeError("Expected circuitbuilder control not visible: " + label)


def tap(bounds):
    x, y, right, bottom = bounds
    adb("shell", "input", "tap", str((x+right)//2), str((y+bottom)//2))


time.sleep(12)
tap(find("見本を見る ・ 7ステップ", "home.png"))
tap(find("次", "practice.png"))
time.sleep(2)
tap(find("終了", "edit.png"))
package = "io.github.tkwebse.circuitbuilder.trial"
adb("shell", "am", "force-stop", package)
adb("shell", "am", "start", "-W", "-n", package + "/.MainActivity")
tap(find("クエスト", "saved.png"))
tap(find("見本の続き ・ 2/7", "reopened.png"))
tap(find("終了", "resume.png"))
tap(find("保存・読込", "bench.png"))
tap(find("上書き保存", "save.png"))
tap(find("保存・読込", "backup.png"))
tap(find("書き出し", "backup.png"))
tap(find("Save", "picker.png"))
time.sleep(3)
tap(find("読み込み", "read.png"))
tap(find("circuit.json", "files.png"))
tap(find("OK", "confirm.png"))
find("クエスト", "restored.png")
