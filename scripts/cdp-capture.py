"""Capture a page after it has fully hydrated, using the Chrome DevTools Protocol.

Usage: python3 scripts/cdp-capture.py <url> <out.png> <width> <height> <wait_seconds>
"""
import base64
import json
import subprocess
import sys
import time
import urllib.request

import websocket

url = sys.argv[1]
out = sys.argv[2]
width = int(sys.argv[3]) if len(sys.argv) > 3 else 1440
height = int(sys.argv[4]) if len(sys.argv) > 4 else 900
wait_s = float(sys.argv[5]) if len(sys.argv) > 5 else 9.0

CHROME = '/home/ssm-user/.hermes/tools/chromium-1248/chrome-linux64/chrome'
PORT = 9333

proc = subprocess.Popen([
    CHROME, '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--hide-scrollbars', f'--remote-debugging-port={PORT}',
    f'--window-size={width},{height}', '--force-device-scale-factor=1',
    'about:blank',
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

try:
    # Wait for the DevTools endpoint.
    target = None
    for _ in range(60):
        try:
            tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json', timeout=2))
            page = next((t for t in tabs if t.get('type') == 'page'), None)
            if page:
                target = page
                break
        except Exception:
            pass
        time.sleep(0.5)
    if not target:
        raise SystemExit('no devtools page target')

    ws = websocket.create_connection(target['webSocketDebuggerUrl'], timeout=120)
    msg_id = 0

    def send(method, **params):
        global msg_id
        msg_id += 1
        ws.send(json.dumps({'id': msg_id, 'method': method, 'params': params}))
        while True:
            data = json.loads(ws.recv())
            if data.get('id') == msg_id:
                return data.get('result', {})

    send('Page.enable')
    send('Emulation.setDeviceMetricsOverride', width=width, height=height,
         deviceScaleFactor=2, mobile=False)
    send('Page.navigate', url=url)
    time.sleep(wait_s)

    # Confirm the app actually hydrated.
    state = send('Runtime.evaluate', expression=(
        "JSON.stringify({title: document.title, "
        "panel: (document.body.innerText||'').slice(0,120)})"
    ), returnByValue=True)
    print('state:', str(state.get('result', {}).get('value'))[:300])

    shot = send('Page.captureScreenshot', format='png')
    open(out, 'wb').write(base64.b64decode(shot['data']))
    print('wrote', out)
    ws.close()
finally:
    proc.terminate()
    try:
        proc.wait(timeout=10)
    except Exception:
        proc.kill()
