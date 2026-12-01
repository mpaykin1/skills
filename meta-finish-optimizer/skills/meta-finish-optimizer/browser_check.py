"""Offline Chromium smoke for the optimizer demo; never implies game acceptance."""
import argparse
import json
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--demo', type=Path, default=Path(__file__).with_name('demo.html'))
    p.add_argument('--ledger', type=Path)
    p.add_argument('--imports', type=Path, nargs='*', default=[])
    a = p.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or None, headless=True, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width':390,'height':844})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('http**://**/*', lambda route: route.abort())
        page.set_content(a.demo.read_text(encoding='utf-8'))
        assert 'Задач: 5' in page.locator('#info').inner_text()
        if a.ledger:
            total = len(json.loads(a.ledger.read_text())['tasks'])
            page.locator('#file').set_input_files(str(a.ledger.resolve()))
            page.wait_for_function('(n)=>document.querySelector("#info").textContent.includes("Задач: "+n)', arg=total)
        if a.imports:
            page.locator('#imports').set_input_files([str(f.resolve()) for f in a.imports])
            page.wait_for_function('(n)=>document.querySelector("#reconcile").textContent.includes("Файлы импорта: "+n)', arg=len(a.imports))
        assert not errors, 'Browser script error'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Horizontal overflow'
        print(json.dumps({'chromium': 'pass', 'viewport': '390x844', 'javascript_errors': len(errors), 'reconciliation': page.locator('#reconcile').inner_text()}, ensure_ascii=False))
        browser.close()


if __name__ == '__main__':
    main()
