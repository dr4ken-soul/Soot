"""Capture a hydrated page with CDP, waiting for real content before the shot.

Usage: python3 scripts/cdp-capture.py <url> <out.png> <w> <h> <dpr> <expect_text> <timeout>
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
dpr = int(sys.argv[5]) if len(sys.argv) > 5 else 2
expect = sys.argv[6] if len(sys.argv) > 6 else ''
timeout = float(sys.argv[7]) if len(sys.argv) > 7 else 60.0

CHROME = '/home/ssm-user/.hermes/tools/chromium-1248/chrome-linux64/chrome'
PORT = 9341
PROFILE = '/tmp/cdp-prof-%d' % int(time.time())

proc = subprocess.Popen([
    CHROME, '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--hide-scrollbars', '--mute-audio',
    f'--user-data-dir={PROFILE}',
    f'--remote-debugging-port={PORT}',
    'about:blank',
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

try:
    target = None
    for _ in range(80):
        try:
            tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json', timeout=2))
            target = next((t for t in tabs if t.get('type') == 'page'), None)
            if target:
                break
        except Exception:
            pass
        time.sleep(0.5)
    if not target:
        raise SystemExit('no devtools page target')

    ws = websocket.create_connection(target['webSocketDebuggerUrl'], timeout=90)
    msg_id = 0

    def send(method, **params):
        global msg_id
        msg_id += 1
        ws.send(json.dumps({'id': msg_id, 'method': method, 'params': params}))
        deadline = time.time() + 90
        while time.time() < deadline:
            data = json.loads(ws.recv())
            if data.get('id') == msg_id:
                if 'error' in data:
                    raise RuntimeError('%s: %s' % (method, data['error']))
                return data.get('result', {})
        raise TimeoutError(method)

    def body_text():
        r = send('Runtime.evaluate',
                 expression="document.body ? document.body.innerText : ''",
                 returnByValue=True)
        return r.get('result', {}).get('value') or ''

    send('Page.enable')
    send('Emulation.setDeviceMetricsOverride', width=width, height=height,
         deviceScaleFactor=dpr, mobile=False)
    send('Page.navigate', url=url)

    started = time.time()
    found = not expect
    while time.time() - started < timeout:
        time.sleep(1.5)
        try:
            body = body_text()
        except Exception:
            continue
        if expect and expect in body:
            found = True
            break
    print('content_found:', found, 'elapsed:', round(time.time() - started, 1))

    time.sleep(2.0)
    shot = send('Page.captureScreenshot', format='png', captureBeyondViewport=False)
    with open(out, 'wb') as f:
        f.write(base64.b64decode(shot['data']))
    print('wrote', out)
    ws.close()
finally:
    proc.terminate()
    try:
        proc.wait(timeout=10)
    except Exception:
        proc.kill()
