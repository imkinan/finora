"""Run from repository root with Playwright and WebKit installed."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.webkit.launch()
    page = browser.new_page(**pw.devices['iPhone 13'], locale='en-US')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:'+str(server.server_port))
    page.locator('.hero[role=button]').tap()
    page.locator('.worth-row').nth(1).tap()
    page.get_by_text('+ Add investment', exact=True).tap()
    form = page.get_by_role('dialog')
    form.locator('input').first.fill('Investasi')
    amount = form.locator('input[inputmode=decimal]').first
    amount.press_sequentially('01250000.50')
    assert amount.input_value() == '1,250,000.50', amount.input_value()
    form.get_by_text('Save', exact=True).tap()
    page.locator('.fund-card h2').wait_for()
    assert page.locator('.fund-card h2').inner_text() == 'Investasi'
    for size in [390,768]:
        page.set_viewport_size({'width':size,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors, errors
    print('WebKit PASS')
