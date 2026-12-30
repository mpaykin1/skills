mod core;
use std::{env,fs};
fn main(){
 let a:Vec<String>=env::args().collect();if a.len()!=6{eprintln!("usage: native codec input outlen hash output");std::process::exit(64)}
 let c:u32=a[1].parse().unwrap();let n:usize=a[3].parse().unwrap();let h:u32=a[4].parse().unwrap();
 if n>1_048_576{std::process::exit(3)}
 let s=fs::read(&a[2]).unwrap();if s.len()>1_048_576{std::process::exit(3)}
 let mut d=vec![0u8;n];let result=core::decode(c,&s,&mut d,h);
 if result==0{fs::write(&a[5],d).unwrap()}std::process::exit(result as i32)
}
