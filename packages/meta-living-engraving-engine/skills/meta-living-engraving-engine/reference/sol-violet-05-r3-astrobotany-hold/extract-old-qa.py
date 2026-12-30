from pathlib import Path
v=Path('original/verify.cjs').read_text();a=v.index('function measure()');b=v.index('\n(async()=>',a)
Path('measure-original.js').write_text(v[a:b])
v=Path('original/audit.cjs').read_text();a=v.index('function audit(d)');b=v.index('\nasync function motion',a)
Path('audit-original.js').write_text(v[a:b])

v=Path('original/audit.cjs').read_text();a=v.index('const all=await page.evaluate(()=>{')+len('const all=await page.evaluate(');b=v.index('\n  });',a)+len('\n  }');Path('motion-original.js').write_text(v[a:b])
