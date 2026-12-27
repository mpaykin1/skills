import pathlib as p,struct,zlib,base64
root=p.Path(__file__).resolve().parent;src=root/'vessels.bin'
out=bytearray()
for idx,ax,ay,bx,by,r,w in struct.iter_unpack('<B6f',src.read_bytes()):
 vals=[round(v*16) for v in (ax,ay,bx,by)]+[round(r*1024),round(w*32767)]
 if not all(-32768<=v<=32767 for v in vals):raise ValueError('coordinate out of range')
 out.extend(struct.pack('<B6h',idx,*vals))
(root/'vessels.q16.bin').write_bytes(out);z=zlib.compress(out,9);(root/'vessels.q16.deflate').write_bytes(z)
(root/'vessels.q16.deflate.b64').write_text(base64.b64encode(z).decode()+'\n')
print(len(out),len(z))
