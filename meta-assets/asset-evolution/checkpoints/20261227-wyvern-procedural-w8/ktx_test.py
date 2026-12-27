import subprocess,os,json,pathlib,concurrent.futures
root=pathlib.Path(__file__).resolve().parent;K=root/'tools/KTX-Software-4.4.2-Linux-x86_64/bin/toktx'
def task(i):
 c='srgb' if i%3==1 else 'linear'
 args=[str(K),'--t2','--assign_oetf',c,'--genmipmap','--threads','2']
 if i%3==1:args+=['--encode','etc1s','--qlevel','255','--clevel','2']
 else:args+=['--encode','uastc','--uastc_quality','2','--uastc_rdo_l','0.25','--zcmp','12']
 src=root/'ktx-test/input'/f'{i}.png';dest=root/'ktx-test/textures'/f'{i}.ktx2'
 proc=subprocess.run(args+[str(dest),str(src)],capture_output=True,text=True)
 return {'i':i,'code':proc.returncode,'bytes':dest.stat().st_size if dest.exists() else 0,'error':proc.stderr[-300:]}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
 r=list(ex.map(task,range(12)))
print(r);(root/'ktx-test/receipt.json').write_text(json.dumps(r,indent=2))
