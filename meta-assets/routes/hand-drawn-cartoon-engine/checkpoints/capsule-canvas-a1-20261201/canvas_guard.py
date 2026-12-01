"""Runtime guard for the Canvas capsule; requires local Playwright browsers."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

def inspect(page, url):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
      window.__domWrites = 0;
      const watched = ['setAttribute','appendChild','removeChild'];
      for (const key of watched) {
        const owner = key === 'setAttribute' ? Element.prototype : Node.prototype;
        const old = owner[key];
        owner[key] = function(...args) {
          if (window.__cartoonSample) window.__domWrites++;
          return old.apply(this, args);
        };
      }
      for (const name of ['createElement','createElementNS']) {
        const old = Document.prototype[name];
        Document.prototype[name] = function(...args) {
          if (window.__cartoonSample) window.__domWrites++;
          return old.apply(this, args);
        };
      }
      const inner = Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
      Object.defineProperty(Element.prototype,'innerHTML',{...inner,set(value){
        if(window.__cartoonSample)window.__domWrites++;
        inner.set.call(this,value);
      }});
    """)
    page.goto(url)
    page.wait_for_function("window.__cartoonSample && window.__cartoonSample.time > .3")
    first = page.evaluate("window.__cartoonSample")
    page.wait_for_timeout(900)
    second = page.evaluate("window.__cartoonSample")
    assert not errors, errors
    assert page.evaluate("window.__domWrites") == 0
    assert second["time"] > first["time"]
    assert first["arms"] != second["arms"] and first["legs"] != second["legs"]
    assert page.locator("canvas").count() == 1
    assert page.locator("svg").count() == 0

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("html", type=Path)
    parser.add_argument("--browser", choices=["chromium","webkit"], default="chromium")
    parser.add_argument("--executable")
    args = parser.parse_args()
    with sync_playwright() as p:
        options = {"headless": True}
        if args.executable:
            options["executable_path"] = args.executable
        browser = getattr(p,args.browser).launch(**options)
        for width,height in [(390,844),(844,390)]:
            page = browser.new_page(viewport={"width":width,"height":height})
            inspect(page,args.html.resolve().as_uri())
            page.close()
        browser.close()
    print("PASS: live Canvas; no instrumented DOM writes; animated IK")
