// Original META Rust translation of existing lossless-pack local codecs.
// FNV32 integrity is compatibility, NOT cryptographic authentication.
// No allocation, no threading, bounded output, strict malformed-packet rejection.
// IDs match JS dispatch defined in bridge.mjs.
pub const RAW:u32=0;pub const UNIFORM:u32=1;pub const RLE:u32=2;pub const PALETTE:u32=3;pub const DELTA_RLE:u32=4;pub const LZ4:u32=5;
pub const OK:u32=0;pub const BAD_CODEC:u32=1;pub const BAD_FORMAT:u32=2;pub const BAD_LENGTH:u32=3;pub const BAD_HASH:u32=4;
pub fn fnv32(a:&[u8])->u32{let mut h=2166136261u32;for &x in a{h=(h^x as u32).wrapping_mul(16777619)}h}
fn rle(s:&[u8],d:&mut[u8])->Result<(),u32>{
 if !s.len().is_multiple_of(2){return Err(BAD_FORMAT)}let mut p=0usize;
 for c in s.chunks_exact(2){let n=c[0] as usize;if n==0{return Err(BAD_FORMAT)}let end=p.checked_add(n).ok_or(BAD_LENGTH)?;if end>d.len(){return Err(BAD_LENGTH)}d[p..end].fill(c[1]);p=end}
 if p!=d.len(){return Err(BAD_LENGTH)}Ok(())
}
fn palette(s:&[u8],d:&mut[u8])->Result<(),u32>{
 if s.is_empty(){return Err(BAD_FORMAT)}let k=s[0] as usize;if !(2..=128).contains(&k)||s.len()<1+k{return Err(BAD_FORMAT)}
 let bits=(usize::BITS-(k-1).leading_zeros())as usize;let need=d.len().checked_mul(bits).ok_or(BAD_LENGTH)?.checked_add(7).ok_or(BAD_LENGTH)?/8;
 if s.len()!=1+k+need{return Err(BAD_LENGTH)}let pal=&s[1..1+k];let payload=&s[1+k..];let mut bit=0usize;
 for a in d.iter_mut(){let mut v=0usize;for n in 0..bits{v|=(((payload[bit>>3]>>(bit&7))&1)as usize)<<n;bit+=1}if v>=k{return Err(BAD_FORMAT)}*a=pal[v]}
 Ok(())
}
fn extlen(s:&[u8],p:&mut usize,n:usize)->Result<usize,u32>{
 let mut q=n;if n==15{loop{let v=*s.get(*p).ok_or(BAD_FORMAT)? as usize;*p+=1;q=q.checked_add(v).ok_or(BAD_LENGTH)?;if v!=255{break}}}Ok(q)
}
fn lz4(s:&[u8],d:&mut[u8])->Result<(),u32>{
 let mut p=0usize;let mut q=0usize;
 while p<s.len(){let t=s[p];p+=1;let l=extlen(s,&mut p,(t>>4)as usize)?;let pe=p.checked_add(l).ok_or(BAD_LENGTH)?;let qe=q.checked_add(l).ok_or(BAD_LENGTH)?;
  if pe>s.len()||qe>d.len(){return Err(BAD_LENGTH)}d[q..qe].copy_from_slice(&s[p..pe]);p=pe;q=qe;if p==s.len(){break}
  if s.len()-p<2{return Err(BAD_FORMAT)}let off=s[p] as usize|((s[p+1]as usize)<<8);p+=2;if off==0||off>q{return Err(BAD_FORMAT)}
  let l=extlen(s,&mut p,(t&15)as usize)?.checked_add(4).ok_or(BAD_LENGTH)?;let qe=q.checked_add(l).ok_or(BAD_LENGTH)?;if qe>d.len(){return Err(BAD_LENGTH)}while q<qe{d[q]=d[q-off];q+=1}
 }
 if q!=d.len(){return Err(BAD_LENGTH)}Ok(())
}
pub fn decode(codec:u32,s:&[u8],d:&mut[u8],expected:u32)->u32{
 let result=match codec{
 RAW=>if s.len()!=d.len(){Err(BAD_LENGTH)}else{d.copy_from_slice(s);Ok(())},
 UNIFORM=>if s.len()!=1||d.is_empty(){Err(BAD_FORMAT)}else{d.fill(s[0]);Ok(())},
 RLE=>rle(s,d),PALETTE=>palette(s,d),DELTA_RLE=>rle(s,d).map(|_|{let mut prev=0u8;for a in d.iter_mut(){prev=prev.wrapping_add(*a);*a=prev}}),
 LZ4=>lz4(s,d),_=>Err(BAD_CODEC)};
 match result{Err(e)=>{d.fill(0);e},Ok(())=>if fnv32(d)==expected{OK}else{d.fill(0);BAD_HASH}}
}
