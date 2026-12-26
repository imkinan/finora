"""Exercise a real old shell and ledger, including the old worker's waiting phase."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

BASE = '7d1ea104f7d80fab713df6681a8831cc1dac16ed'


class Handler(SimpleHTTPRequestHandler):
    released = False

    def translate_path(self, path):
        original = Path(super().translate_path(path.removeprefix('/finora')))
        return str(Path.cwd() / original.relative_to(self.directory)) if self.released else str(original)

    def do_GET(self):
        if self.path=='/observer':
            self.send_response(200)
            self.send_header('Content-Type','text/html')
            self.end_headers()
            self.wfile.write(b'<title>Outside application scope</title>')
            return
        # The historical fixture is written now, so its mtime cannot validate new files.
        if self.released:
            del self.headers["If-Modified-Since"]
        super().do_GET()

    def log_message(self, *args):
        pass


with TemporaryDirectory() as root, sync_playwright() as pw:
    for name in check_output(['git', 'ls-tree', '-r', '--name-only', BASE], text=True).splitlines():
        if name.startswith(('assets/', 'css/', 'js/')) or name in ('index.html', 'sw.js', 'manifest.webmanifest'):
            file = Path(root) / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(check_output(['git', 'show', BASE + ':' + name]))
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:' + str(server.server_port) + '/finora/'
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    ctx = browser.new_context(locale='id-ID')
    page = ctx.new_page()
    page.goto(url)
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    raw = page.evaluate("()=>{const raw=JSON.stringify(seed());localStorage.setItem(DATA_KEY,raw);return raw}")
    page.reload()
    net = page.evaluate("calc(loadLedger(),TODAY.slice(0,7)).net")
    assert 'V10.0' in page.locator('aside').inner_text()
    Handler.released = True
    page.evaluate('''async()=>{
      const reg=await navigator.serviceWorker.getRegistration();
      await reg.update();
      const w=reg.installing;
      if(w)await new Promise(resolve=>w.addEventListener('statechange',()=>{
        if(['installed','redundant'].includes(w.state))resolve();
      }));
      if(!reg.waiting)throw Error('Expected the new worker to wait');
    }''')
    assert page.evaluate("localStorage.getItem(DATA_KEY)") == raw
    # Observe from outside the application scope. Worker instances can restart on activation.
    observer = ctx.new_page()
    observer.goto(url.replace('/finora/', '/observer'))
    page.close()
    observer.wait_for_function('''async()=>{
      const reg=await navigator.serviceWorker.getRegistration('/finora/');
      return reg.active?.state==='activated'&&!reg.waiting&&
        (await caches.keys()).every(k=>!k.endsWith('10.0.0'));
    }''',timeout=10000)
    observer.close()
    ctx.set_offline(True)
    page = ctx.new_page()
    page.goto(url)
    assert 'V10.1.0' in page.locator('aside').inner_text()
    assert page.evaluate("localStorage.getItem(DATA_KEY)") == raw
    assert page.evaluate("calc(loadLedger(),TODAY.slice(0,7)).net") == net
    assert page.evaluate("caches.keys().then(keys=>keys.length===1&&keys[0].endsWith('10.1.0-r2'))")
    print('V10.0.0 to V10.1.0 offline upgrade PASS')
