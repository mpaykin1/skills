"""One pristine (no query flags) trial of a diagnostic copy; emits compact JSONL for diagnosis, never grabs screenshots."""
import argparse,time,json,pathlib,sys
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument("html",type=pathlib.Path);p.add_argument("--chromium",type=pathlib.Path);p.add_argument("--software",action="store_true");p.add_argument("--timeout",type=int,default=240);p.add_argument("--width",type=int,default=844);p.add_argument("--height",type=int,default=390);a=p.parse_args()
start=time.monotonic()
def log(k,v):print(json.dumps({"kind":k,"wallSec":round(time.monotonic()-start,3),"data":v},ensure_ascii=False),flush=True)
path=a.html.resolve()
if path.name!="R19-Probe.html" or not path.exists():sys.exit("point directly to the generated diagnostic copy R19-Probe.html")
def onlog(msg):
 s=msg.text
 if s.startswith("A02_BOOT "):log("probe",json.loads(s[9:]))
 elif msg.type in ("warning","error"):log(msg.type,s[:400])
found=False
try:
 with sync_playwright() as pw:
  args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"] if a.software else []
  br=pw.chromium.launch(headless=True,executable_path=str(a.chromium) if a.chromium else None,args=args)
  try:
   page=br.new_page(viewport={"width":a.width,"height":a.height},device_scale_factor=1)
   page.on("console",onlog);page.on("pageerror",lambda err:log("pageError",str(err)));page.on("requestfailed",lambda req:log("requestFailed",{"url":req.url[:128],"failure":req.failure}));page.on("crash",lambda _:log("crash","page crashed"));log("start",{"size":path.stat().st_size,"browser":br.version,"softwareRequested":a.software,"width":a.width,"height":a.height})
   page.goto(path.as_uri(),wait_until="commit",timeout=30000)
   page.wait_for_function("!!(window.__A02boot && window.__A02boot.firstNonempty)",polling=250,timeout=a.timeout*1000)
   q=page.evaluate("window.__A02boot.firstNonempty");found=bool(q and q["nonempty"]);log("result",{"observed":found,"proof":q,"scope":"nonflat native default framebuffer; not a screenshot, compositor or art approval"})
  finally:br.close()
except Exception as e:log("error",str(e))
sys.exit(0 if found else 2)

