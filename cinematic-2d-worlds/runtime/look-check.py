#!/usr/bin/env python3
"""LOOK CHECK — проверка кадров cinematic.html по приёмам видео-эталона.

Запуск:  python3 runtime/look-check.py [путь_к_html] [папка_для_кадров]
По умолчанию: cinematic.html рядом, кадры в look-frames/.
WebGL без видеокарты: Chromium с SwiftShader (флаги ниже). Нужен: pip install playwright numpy pillow && playwright install chromium
Выход: кадры PNG, коллаж look-frames/collage.png, таблица метрик в консоли и look-frames/report.json.
Код выхода 1 — есть ошибки консоли, внешние запросы или нет движения.
"""
import asyncio, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
HTML = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "cinematic.html"
OUT = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "look-frames"
SIZES = [(844, 390), (390, 844)]
SHOTS, GAP_MS = 6, 1500
FLAGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def lum(img):
    a = np.asarray(img.convert("RGB"), dtype=np.float32) / 255
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def sharp(l):  # дисперсия лапласиана: больше = резче
    k = 4 * l[1:-1, 1:-1] - l[:-2, 1:-1] - l[2:, 1:-1] - l[1:-1, :-2] - l[1:-1, 2:]
    return float(k.var() * 1e4)


def metrics(path):
    l = lum(Image.open(path))
    h, w = l.shape
    rows = l.mean(axis=1)
    top = int(np.argmax(rows > 0.01)) if (rows > 0.01).any() else h
    bottom = int(np.argmax(rows[::-1] > 0.01)) if (rows > 0.01).any() else h
    inner = l[top:h - bottom] if h - bottom > top else l
    return {
        "dark_share": round(float((inner < 0.08).mean()), 3),       # цель 0.60–0.75
        "bright_share": round(float((inner > 0.7).mean()), 4),      # островки света, цель 0.005–0.05
        "letterbox_px": [top, bottom],                              # цель > 0 на ландшафте
        "sharp_top": round(sharp(inner[: len(inner) // 4]), 2),     # дальний план — мягче
        "sharp_mid": round(sharp(inner[len(inner) // 3: 2 * len(inner) // 3]), 2),
        "mean": round(float(inner.mean()), 3),
    }


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report, ok = {"html": str(HTML), "sizes": {}}, True
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=FLAGS)
        for w, h in SIZES:
            page = await browser.new_page(viewport={"width": w, "height": h})
            errors, external = [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: m.type == "error" and errors.append(m.text))
            page.on("request", lambda r: r.url.startswith(("http:", "https:")) and external.append(r.url))
            await page.goto(HTML.as_uri())
            await page.wait_for_timeout(4000)
            frames = []
            for i in range(SHOTS):
                f = OUT / f"{w}x{h}-{i}.png"
                await page.screenshot(path=str(f))
                frames.append(f)
                await page.wait_for_timeout(GAP_MS)
            info = await page.evaluate("() => ({look: document.querySelector('#view')?.dataset.look || '', frame: document.querySelector('#view')?.dataset.frame || '', fallback: !!document.querySelector('iframe')})")
            arrs = [np.asarray(Image.open(f).convert("L"), dtype=np.int16) for f in frames]
            moving = any(np.abs(arrs[i] - arrs[i + 1]).mean() > 0.3 for i in range(len(arrs) - 1))
            m = [metrics(f) for f in frames]
            report["sizes"][f"{w}x{h}"] = {"errors": errors[:10], "external": external[:10], "moving": moving, "page": info, "frames": m}
            ok &= not errors and not external and moving and not info["fallback"]
            await page.close()
        await browser.close()
    tiles = sorted(OUT.glob("*-[0-9].png"))
    if tiles:
        thumbs = [Image.open(t).resize((422, int(422 * Image.open(t).height / Image.open(t).width))) for t in tiles]
        W, H = 422 * SHOTS, sum(max(t.height for t in thumbs[i:i + SHOTS]) for i in range(0, len(thumbs), SHOTS))
        col, y = Image.new("RGB", (W, H)), 0
        for i in range(0, len(thumbs), SHOTS):
            row = thumbs[i:i + SHOTS]
            for j, t in enumerate(row):
                col.paste(t, (j * 422, y))
            y += max(t.height for t in row)
        col.save(OUT / "collage.png")
    (OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    for size, r in report["sizes"].items():
        d = [f["dark_share"] for f in r["frames"]]
        print(f"{size}: ошибки={len(r['errors'])} внешние={len(r['external'])} движение={r['moving']} резерв={r['page']['fallback']} LOOK=[{r['page']['look']}]")
        print(f"   тёмное={min(d)}..{max(d)} (цель 0.60–0.75)  полосы={r['frames'][0]['letterbox_px']}  резкость верх/середина={r['frames'][0]['sharp_top']}/{r['frames'][0]['sharp_mid']}")
        for e in r["errors"][:3]:
            print("   ошибка:", e)
    print("ИТОГ:", "OK" if ok else "ПРОВАЛ", "· коллаж:", OUT / "collage.png")
    sys.exit(0 if ok else 1)

asyncio.run(main())
