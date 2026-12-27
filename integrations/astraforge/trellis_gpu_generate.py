"""AstraForge source-only TRELLIS candidate generation. No rigging or release approval."""
import argparse, gc, hashlib, json, os, subprocess, time
from pathlib import Path
import torch, numpy as np, trimesh
from PIL import Image
from huggingface_hub import snapshot_download
from torchvision import transforms
from trellis.pipelines import TrellisImageTo3DPipeline
from trellis.utils import postprocessing_utils

TRELLIS_COMMIT="193e0502b5cb3eb5997ec457d5340e95d09b158e"
WEIGHTS="microsoft/TRELLIS-image-large"
REVISION="25e0d31ffbebe4b5a97464dd851910efc3002d96"
DINO_COMMIT="7764ea0f912e53c92e82eb78a2a1631e92725fc8"
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def git_head(p):return subprocess.check_output(["git","-C",str(p),"rev-parse","HEAD"],text=True).strip()
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--image",type=Path,required=True);p.add_argument("--sha",required=True)
    p.add_argument("--out",type=Path,required=True);p.add_argument("--dinov2",type=Path,required=True)
    p.add_argument("--seed",type=int,default=271227);p.add_argument("--steps",type=int,default=25)
    p.add_argument("--texture-size",type=int,choices=[1024,2048],default=2048)
    a=p.parse_args()
    if sha(a.image)!=a.sha:raise ValueError("Input hash mismatch")
    if git_head(Path.cwd())!=TRELLIS_COMMIT:raise ValueError("TRELLIS source mismatch")
    if git_head(a.dinov2)!=DINO_COMMIT:raise ValueError("DINOv2 source mismatch")
    if not torch.cuda.is_available():raise RuntimeError("GPU required, no synthetic fallback")
    if not 12<=a.steps<=40:raise ValueError("Sampler budget out of range")
    a.out.mkdir(parents=True,exist_ok=False)
    start=time.time()
    def init_dino(self,name):
        model=torch.hub.load(str(a.dinov2),name,source="local",pretrained=True)
        model.eval();self.models["image_cond_model"]=model
        self.image_cond_model_transform=transforms.Compose([transforms.Normalize(mean=[.485,.456,.406],std=[.229,.224,.225])])
    TrellisImageTo3DPipeline._init_image_cond_model=init_dino
    model_path=snapshot_download(WEIGHTS,revision=REVISION,allow_patterns=["pipeline.json","ckpts/ss_dec*","ckpts/ss_flow*","ckpts/slat_dec*","ckpts/slat_flow*"])
    class Staged(TrellisImageTo3DPipeline):
        @property
        def device(self):return torch.device("cuda:0")
    loaded=TrellisImageTo3DPipeline.from_pretrained(model_path);pipe=Staged();pipe.__dict__=loaded.__dict__;del loaded
    for m in pipe.models.values():m.cpu()
    torch.cuda.reset_peak_memory_stats()
    def stage(*keep):
        for k,m in pipe.models.items():
            if k not in keep:m.cpu()
        gc.collect();torch.cuda.empty_cache()
        for k in keep:pipe.models[k].cuda()
        print("STAGE",keep,"GB",round(torch.cuda.memory_allocated()/2**30,2),flush=True)
    im=pipe.preprocess_image(Image.open(a.image).convert("RGBA"));im.save(a.out/"conditioning.png")
    with torch.no_grad():
        stage("image_cond_model");cond=pipe.get_cond([im]);torch.manual_seed(a.seed);torch.cuda.manual_seed_all(a.seed)
        stage("sparse_structure_flow_model","sparse_structure_decoder")
        coords=pipe.sample_sparse_structure(cond,1,{"steps":a.steps})
        stage("slat_flow_model");slat=pipe.sample_slat(cond,coords,{"steps":a.steps})
        stage("slat_decoder_mesh");mesh=pipe.decode_slat(slat,["mesh"])["mesh"][0]
        v=mesh.vertices.detach().cpu().numpy();f=mesh.faces.detach().cpu().numpy()
        if len(v)<100 or len(f)<100 or not np.isfinite(v).all() or f.min()<0 or f.max()>=len(v):raise RuntimeError("Invalid generated mesh")
        trimesh.Trimesh(vertices=v,faces=f,process=False).export(a.out/"raw-zup.glb")
        stage("slat_decoder_gs");gs=pipe.decode_slat(slat,["gaussian"])["gaussian"][0]
        stage();del coords,cond,slat;gc.collect();torch.cuda.empty_cache()
        gs.save_ply(str(a.out/"appearance.ply"))
        with torch.enable_grad():
            # No decimation or fabricated hole filling during master export.
            glb=postprocessing_utils.to_glb(gs,mesh,simplify=0.0,fill_holes=False,texture_size=a.texture_size,verbose=True)
        glb.export(a.out/"master-textured.glb")
        if not (a.out/"master-textured.glb").stat().st_size>1024:raise RuntimeError("No textured GLB")
    receipt={"status":"gpu_generated_static_candidate","model":WEIGHTS,"weight_revision":REVISION,"code_revision":TRELLIS_COMMIT,
       "dinov2_commit":DINO_COMMIT,"input_sha256":a.sha,"seed":a.seed,"steps":a.steps,"texture_size":a.texture_size,
       "raw_vertices":len(v),"raw_faces":len(f),"gpu":torch.cuda.get_device_name(0),
       "peak_gpu_gib":round(torch.cuda.max_memory_allocated()/2**30,3),"elapsed_sec":round(time.time()-start,3),
       "files":{x.name:{"bytes":x.stat().st_size,"sha256":sha(x)} for x in a.out.iterdir() if x.is_file()},
       "holds":["independent visual quality","rigging and licensed motion","collision and surface parity","Atlas Lithium acceptance","game integration","dependency commercial provenance"]}
    (a.out/"generation-receipt.json").write_text(json.dumps(receipt,indent=2))
    print("TRELLIS_GPU_CANDIDATE",json.dumps(receipt),flush=True)
if __name__=="__main__":main()
