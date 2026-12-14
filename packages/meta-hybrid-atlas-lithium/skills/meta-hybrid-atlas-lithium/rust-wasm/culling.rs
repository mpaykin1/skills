// Original META implementation; no Horizon source copied.
// Build: rustc --edition=2021 --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=3 -C panic=abort -C lto=yes -o culling.wasm culling.rs
// Single-threaded WASM instance. JS fills fixed buffers, calls classify, reads bytes.
const CAP: usize = 16384;
static mut SPHERES: [f32; CAP * 4] = [0.0; CAP * 4];
static mut PLANES: [f32; 24] = [0.0; 24];
static mut BANDS: [f32; 5] = [0.0; 5];
static mut OUTPUT: [u8; CAP] = [0; CAP];
#[no_mangle] pub extern "C" fn capacity() -> u32 { CAP as u32 }
#[no_mangle] pub extern "C" fn spheres_ptr() -> *mut f32 { core::ptr::addr_of_mut!(SPHERES).cast() }
#[no_mangle] pub extern "C" fn planes_ptr() -> *mut f32 { core::ptr::addr_of_mut!(PLANES).cast() }
#[no_mangle] pub extern "C" fn bands_ptr() -> *mut f32 { core::ptr::addr_of_mut!(BANDS).cast() }
#[no_mangle] pub extern "C" fn output_ptr() -> *mut u8 { core::ptr::addr_of_mut!(OUTPUT).cast() }
#[no_mangle] pub extern "C" fn classify(n: u32, cx: f32, cy: f32, cz: f32) -> u32 {
    let n = n as usize;
    if n > CAP { return 0; }
    let mut visible = 0;
    unsafe {
        let s = spheres_ptr(); let p = planes_ptr(); let b = bands_ptr(); let out = output_ptr();
        for i in 0..n {
            let x = *s.add(i*4); let y = *s.add(i*4+1);
            let z = *s.add(i*4+2); let r = *s.add(i*4+3);
            if !x.is_finite() || !y.is_finite() || !z.is_finite() || !r.is_finite() || r < 0.0 {
                *out.add(i) = 0; visible += 1; continue;
            }
            let mut outside = false;
            for j in 0..6 {
                let k = j*4;
                let d = ((*p.add(k)*x + *p.add(k+1)*y) + *p.add(k+2)*z) + *p.add(k+3);
                if d < -r { outside = true; break; }
            }
            if outside { *out.add(i) = 255; continue; }
            let dx=x-cx; let dy=y-cy; let dz=z-cz;
            let d2=(dx*dx+dy*dy)+dz*dz;
            let mut lod=0usize;
            while lod<5 && d2>*b.add(lod) { lod+=1; }
            *out.add(i)=lod as u8; visible+=1;
        }
    }
    visible
}
