"""Regenerate the README screenshots in docs/images/ from the running builder.

Drives a headless Chromium browser (Chrome, Brave, Edge or Chromium) over the DevTools protocol with a minimal
WebSocket client, so it needs nothing beyond Pillow. Start the builder first (python3 -m http.server 5178 from
the repo root), then:

usage: .venv/bin/python scripts/screenshots.py [hero] [detail] [list] [phone]
       CHROME=/path/to/browser to choose the browser.
"""
import base64, io, json, os, shutil, socket, struct, subprocess, sys, tempfile, time, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'images')
BASE = 'http://localhost:5178/web/'
PORT = 9333
BROWSERS = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
            'google-chrome', 'chromium', 'chromium-browser']

# The look shown in every shot (item ids, as in a share link), and the item whose "Sold at" map is shown.
LOOK = {'jason': 'a16f66bc.cbc90bf8.6e7f7bae.bc87e4ce.7394658e.614a7a58.46bbd13d',
        'lucia': '161fe7d1.d7e4213a.deea2f5c.a8a35568.887bdc26.058d22f6.6692140d.25ac7b5a'}   # owner's pick, 2026-11-30 (with hairstyles)
DETAIL = ('jason', '6e7f7bae')   # Crew Neck T-Shirt (Black), sold at 14 shops


class WebSocket:
    """Just enough of RFC 6455 for DevTools: masked text frames out, (possibly fragmented) text frames in."""
    def __init__(self, url):
        host, path = url[len('ws://'):].split('/', 1)
        name, port = host.split(':')
        self.sock = socket.create_connection((name, int(port)))
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall((f'GET /{path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                           f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        head = b''
        while b'\r\n\r\n' not in head: head += self.sock.recv(1)
        self.next_id = 0

    def _read(self, n):
        data = b''
        while len(data) < n:
            chunk = self.sock.recv(n - len(data))
            if not chunk: raise EOFError('browser closed the connection')
            data += chunk
        return data

    def send(self, obj):
        data, mask = json.dumps(obj).encode(), os.urandom(4)
        n = len(data)
        size = bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack('>H', n) if n < 65536 else bytes([0x80 | 127]) + struct.pack('>Q', n)
        self.sock.sendall(bytes([0x81]) + size + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def receive(self):
        message = b''
        while True:
            b0, b1 = self._read(2)
            n = b1 & 0x7f
            if n == 126: n = struct.unpack('>H', self._read(2))[0]
            elif n == 127: n = struct.unpack('>Q', self._read(8))[0]
            message += self._read(n)
            if b0 & 0x80: return json.loads(message)

    def call(self, method, **params):
        self.next_id += 1
        self.send({'id': self.next_id, 'method': method, 'params': params})
        while True:
            reply = self.receive()
            if reply.get('id') == self.next_id:
                if 'error' in reply: raise RuntimeError(reply['error'])
                return reply.get('result', {})


def run(ws, expression):
    r = ws.call('Runtime.evaluate', expression=expression, awaitPromise=True, returnByValue=True)
    if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description', r['exceptionDetails']))
    return r['result'].get('value')


def wait_for(ws, expression, timeout=20):
    end = time.time() + timeout
    while time.time() < end:
        try:
            if run(ws, expression): return
        except RuntimeError: pass
        time.sleep(.25)
    raise TimeoutError(expression)


def open_builder(ws, width, height, scale, mobile=False):
    ws.call('Emulation.setDeviceMetricsOverride', width=width, height=height, deviceScaleFactor=scale, mobile=mobile)
    nonce = str(int(time.time() * 1000))
    ws.call('Page.navigate', url=f'{BASE}?shot={nonce}')
    wait_for(ws, f"location.search === '?shot={nonce}' && typeof render === 'function' && jobs.length > 0")
    ids = {who: json.dumps(v.split('.')) for who, v in LOOK.items()}
    run(ws, "localStorage.setItem('fit-for-two-hinted', '1'); hideHint();"
            f"state.worn.jason = outfitFromIds('jason', {ids['jason']}); state.worn.lucia = outfitFromIds('lucia', {ids['lucia']});"
            "state.shadow = true; render(); true")
    settle(ws)


def settle(ws, extra=1.5):
    """Wait for the stage's new frame to finish its crossfade, then for map tiles and pins to load."""
    wait_for(ws, "[...document.querySelectorAll('.stage img')].every(i => i.complete) && !document.querySelector('.stage .leaving')")
    time.sleep(extra)


def save(ws, name):
    run(ws, "document.getElementById('toast').hidden = true; document.getElementById('hint').hidden = true; true")
    png = base64.b64decode(ws.call('Page.captureScreenshot', format='png')['data'])
    Image.open(io.BytesIO(png)).convert('RGB').save(os.path.join(OUT, f'{name}.webp'), 'WEBP', quality=90, method=6)
    print('saved', f'docs/images/{name}.webp')


def main():
    shots = sys.argv[1:] or ['hero', 'detail', 'list', 'phone']
    browser = os.environ.get('CHROME') or next((b for b in BROWSERS if os.path.exists(b) or shutil.which(b)), None)
    if not browser: sys.exit('No Chromium browser found; set CHROME=/path/to/browser')
    profile = tempfile.mkdtemp(prefix='fit-for-two-shots-')
    proc = subprocess.Popen([browser, '--headless=new', f'--remote-debugging-port={PORT}', f'--user-data-dir={profile}',
                             '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        targets = None
        for _ in range(40):
            try: targets = json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json/list')); break
            except OSError: time.sleep(.25)
        if targets is None: sys.exit('The browser did not start')
        ws = WebSocket(next(t for t in targets if t['type'] == 'page')['webSocketDebuggerUrl'])
        ws.call('Page.enable'); ws.call('Runtime.enable')
        if 'hero' in shots:
            open_builder(ws, 1440, 900, 2); save(ws, 'hero')
        if 'detail' in shots:
            open_builder(ws, 1440, 900, 2)
            run(ws, f"pick('{DETAIL[0]}'); openDetail(jobs.find(j => j.character === '{DETAIL[0]}' && j.item_id === '{DETAIL[1]}')); true")
            settle(ws, 6); save(ws, 'detail')
        if 'list' in shots:
            open_builder(ws, 1440, 900, 2); run(ws, "openList('both'); true"); settle(ws, 6); save(ws, 'shopping-list')
        if 'phone' in shots:
            open_builder(ws, 390, 844, 3, mobile=True); save(ws, 'phone')
    finally:
        proc.terminate()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == '__main__':
    main()
