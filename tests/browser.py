from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
 revision=False
 def do_GET(self):
  if self.path=='/sw.js' and Handler.revision:
   from pathlib import Path
   self.send_response(200)
   self.send_header('Content-Type','application/javascript')
   self.end_headers()
   self.wfile.write(Path('sw.js').read_bytes().replace(b'10.1.0',b'10.1.1'))
  else:super().do_GET()
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(locale='id-ID',viewport={'width':1280,'height':900})
 p.set_default_timeout(2500)
 p.on('pageerror',lambda e:print('ERROR',e))
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:'+str(server.server_port))
 def button(t):p.get_by_role('button',name=t,exact=True).first.click()
 def state():return p.evaluate("JSON.parse(localStorage.getItem('finora.data'))")
 button('Investasi')
 button('+ Tambah investasi')
 d=p.get_by_role('dialog')
 def field(t):return d.locator('label').filter(has_text=t).first.locator('input,select')
 def fill(t,v):field(t).fill(v)
 def submit():
  button('Simpan' if p.locator('html').get_attribute('lang')=='id-ID' else 'Save')
  if d.count():raise AssertionError(d.inner_text()[-300:])
 for i,cat in enumerate(['RDPU','ETF global','Saham Indonesia','Saham AS','Emas']):
  if i:button('+ Tambah investasi')
  fill('Nama akun','Fund '+str(i))
  field('Kategori').select_option(cat)
  val=field('Nilai saat')
  assert val.get_attribute('inputmode')=='decimal'
  val.press_sequentially('07650000')
  assert val.input_value()=='7.650.000',val.input_value()
  field('Mode').select_option('advanced')
  if i==4:
   fill('Saldo awal','0.005')
   fill('Harga jual','1200000')
  else:
   field('Mode').select_option('simple')
   assert val.input_value()=='7.650.000'
   if not i:fill('Total modal','7500000')
  submit()
 assert state()['accounts'][-1]['open']==0.005
 assert p.evaluate("()=>{let s=loadLedger(),x=investmentStats(s,s.accounts[0]);return x.roi===2&&x.unrealized===150000&&investmentStats(s,s.accounts[1]).basis===null}")
 p.locator('.fund-card').last.get_by_text('Arsipkan').click()
 assert state()['accounts'][-1]['archived']
 p.once('dialog',lambda x:x.accept())
 p.locator('.fund-card').last.get_by_text('Hapus',exact=True).click()
 assert len(state()['accounts'])==4
 button('Akun')
 button('Tambah akun')
 fill('Nama akun','Bank')
 fill('Saldo awal','1000000')
 submit()
 button('Investasi')
 for action,t in [('+ Beli / top up','Nilai pembelian'),('Jual / cairkan','Hasil penjualan')]:
  p.locator('.fund-card').first.get_by_text(action).click()
  fill(t,'100000')
  submit()
 p.locator('.fund-card').first.get_by_text('Hapus',exact=True).click()
 assert len(state()['tx'])==2 and len(state()['accounts'])==5
 assert p.evaluate("()=>{let s=loadLedger();return calc(s,TODAY.slice(0,7)).net===23956000&&investmentStats(s,s.accounts[0]).realized===null}")
 button('+ Tambah investasi')
 fill('Nama akun','Fractional')
 field('Kategori').select_option('Saham AS')
 field('Mode').select_option('advanced')
 field('Mata uang harga').select_option('USD')
 fill('Saldo awal','0.125')
 fill('Harga pasar','100')
 fill('Kurs USD','16000')
 fill('Total modal','200000')
 submit()
 for action,t in [('+ Beli / top up','Nilai pembelian'),('Jual / cairkan','Hasil penjualan')]:
  p.locator('.fund-card').last.get_by_text(action).click()
  fill('Jumlah saham','0.005')
  fill(t,'8000' if action.startswith('+') else '9000')
  submit()
 assert p.evaluate("()=>{const s=loadLedger(),x=investmentStats(s,s.accounts.at(-1));return x.qty===0.125&&x.realized===1000&&x.basis===200000}")
 # A hidden price draft cannot revalue an existing unit position.
 old=state()['accounts'][-1]
 p.locator('.fund-card').last.get_by_text('Ubah instrumen').click()
 field('Mode').select_option('advanced')
 fill('Harga pasar','')
 field('Mode').select_option('simple')
 fill('Platform','Broker')
 submit()
 assert state()['accounts'][-1]==dict(old,platform='Broker')
 button('Ringkasan')
 p.locator('.hero[role=button]').click()
 p.wait_for_selector('.worth-row')
 button('Sembunyikan nominal')
 assert '•••' in p.locator('.worth-row').first.inner_text()
 button('Tampilkan nominal')
 p.locator('header select').first.select_option('dark')
 assert p.evaluate("document.documentElement.dataset.theme")=='dark'
 for w in [1280,768,390]:
  p.set_viewport_size({'width':w,'height':844})
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 p.set_viewport_size({'width':1280,'height':900})
 button('Pengaturan')
 before=state()
 with p.expect_download() as saving:button('Ekspor backup JSON')
 p.once('dialog',lambda x:x.accept())
 p.locator('input[type=file]').set_input_files(saving.value.path())
 p.get_by_text('Backup berhasil',exact=False).first.wait_for()
 assert state()==before
 p.locator('.settings-v10 select').first.select_option('en')
 p.wait_for_selector('html[lang=en-US]')
 assert state()==before
 button('Investments')
 button('+ Add investment')
 fill('Account / instrument','Investasi')
 field('Instrument currency').select_option('USD')
 button('Save')
 assert d.get_by_role('alert').is_visible()
 fill('Current value','500000')
 fill('Opening cost','400000')
 submit()
 p.locator('.fund-card').last.get_by_text('Update value').click()
 assert d.locator('[inputmode=decimal]').count()==1
 fill('Total market value','0')
 submit()
 assert p.evaluate("()=>{const s=loadLedger(),x=investmentStats(s,s.accounts.at(-1));return x.basis===400000&&x.roi===-100}")
 p.locator('.fund-card').last.get_by_text('Update value').click()
 fill('Total market value','500000')
 submit()
 prior=state()
 p.locator('.fund-card').last.get_by_text('Enable units').click()
 d.locator('[inputmode=decimal]').nth(0).fill('2')
 d.locator('[inputmode=decimal]').nth(1).fill('250000')
 d.locator('select').last.select_option('yes')
 button('Save')
 assert p.evaluate("JSON.parse(localStorage.getItem('finora.recovery'))")==prior
 assert state()['accounts'][-1]['units']
 before=state()
 assert p.evaluate("()=>{const s=loadLedger(),csv=reportCSV(s,reportData(s,TODAY.slice(0,7)));return csv.includes('Actual income')&&csv.includes('Investasi')}")
 button('+ Add investment')
 v=field('Current value')
 v.press_sequentially('1250000.50')
 assert v.input_value()=='1,250,000.50',v.input_value()
 p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 p.context.grant_permissions(['clipboard-read','clipboard-write'])
 p.evaluate("navigator.clipboard.writeText('1,234,567,890.25')")
 v.select_text()
 v.press('Control+v')
 assert v.input_value()=='1,234,567,890.25',v.input_value()
 v.evaluate('el=>el.setSelectionRange(2,2)')
 v.press('Backspace')
 assert v.input_value()=='234,567,890.25'
 v.fill('0')
 d.locator('input').first.focus()
 v.focus()
 assert v.evaluate('e=>e.selectionStart===0&&e.selectionEnd===1')
 v.press_sequentially('25')
 assert v.input_value()=='25'
 v.fill('')
 assert v.input_value()==''
 v.press_sequentially('234567890.25')
 p.evaluate("caches.open('unrelated-cache').then(()=>true)")
 Handler.revision=True
 p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)")
 p.evaluate('new Promise(resolve=>{if(window.finoraPwa.update)resolve(true);else window.addEventListener("finora-pwa",()=>resolve(true),{once:true})})')
 assert d.is_visible() and v.input_value()=='234,567,890.25'
 button('Cancel')
 with p.expect_navigation():button('Update available · Reload after saving')
 assert p.evaluate("caches.keys().then(ks=>ks.some(k=>k.endsWith('10.1.1-r2'))&&!ks.some(k=>k.endsWith('10.1.0-r2')))")
 assert p.evaluate("caches.has('unrelated-cache')")
 p.context.set_offline(True)
 p.reload()
 button('Investments')
 assert state()==before
 p.goto(p.url+'?installed=1')
 button('Investments')
 assert state()==before
 # Render every navigation destination in both languages from the offline shell.
 for language in ['id','en']:
  p.evaluate("language=>{localStorage.setItem('finora.language',JSON.stringify(language));localStorage.setItem(DATA_KEY,JSON.stringify(seed()))}",language)
  p.reload()
  p.wait_for_selector('aside nav button')
  for w in [1280,768,390]:
   p.set_viewport_size({'width':w,'height':844})
   for i in range(15):
    p.evaluate("i=>document.querySelectorAll('aside nav button')[i].click()",i)
    p.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
    assert p.locator('main h1').inner_text()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(language,w,i)
  p.set_viewport_size({'width':1280,'height':900})
 assert not errors,errors
 print('PASS')
