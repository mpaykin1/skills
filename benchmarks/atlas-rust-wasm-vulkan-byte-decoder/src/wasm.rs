#![no_std]
mod core;
use ::core::panic::PanicInfo;
use ::core::slice::{from_raw_parts,from_raw_parts_mut};
const CAP:usize=1_048_576;
static mut INPUT:[u8;CAP]=[0;CAP];
static mut OUTPUT:[u8;CAP]=[0;CAP];
#[panic_handler]fn panic(_: &PanicInfo)->!{::core::arch::wasm32::unreachable()}
#[unsafe(no_mangle)]pub extern "C" fn capacity()->usize{CAP}
#[unsafe(no_mangle)]pub extern "C" fn input_ptr()->*mut u8 {::core::ptr::addr_of_mut!(INPUT).cast()}
#[unsafe(no_mangle)]pub extern "C" fn output_ptr()->*mut u8 {::core::ptr::addr_of_mut!(OUTPUT).cast()}
#[unsafe(no_mangle)]pub extern "C" fn decode_packet(codec:u32,in_len:usize,out_len:usize,hash:u32)->u32{
 if in_len>CAP||out_len>CAP{return core::BAD_LENGTH}
 // Fixed separate static buffers; caller supplies lengths only. A private Wasm instance is required.
 let s=unsafe{from_raw_parts(input_ptr(),in_len)};let d=unsafe{from_raw_parts_mut(output_ptr(),out_len)};
 core::decode(codec,s,d,hash)
}
