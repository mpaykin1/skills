"""Source-authentic GNM v4 head/Body preview; no authored game locomotion."""
import os, sys, json, hashlib, gzip, base64, pathlib, time
import numpy as np
from gnm.shape import gnm_numpy, gnm_utils, semantic_sampler
ROOT=pathlib.Path(__file__).resolve().parent
models=ROOT/'models'; out=ROOT/'proof'; out.mkdir(exist_ok=True)
SEED=20261228
rng=np.random.default_rng(SEED)
source_hashes={'head':'89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44','body':'262c7a3ff1a3b28926b3b251324a58c465eace7a8d1950c9da28f41db3556353'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for name,h in source_hashes.items():
 if sha(models/f'gnm_{name}.npz')!=h:raise ValueError('source SHA mismatch')
def quantize(a):
 a=np.asarray(a,dtype=np.float32); mins=a.min(axis=tuple(range(a.ndim-1))); maxs=a.max(axis=tuple(range(a.ndim-1))); scale=(maxs-mins)/65535
 if np.any(scale<=0):raise ValueError('degenerate')
 q=np.rint((a-mins)/scale).clip(0,65535).astype('<u2'); dec=q.astype(np.float32)*scale+mins
 err=np.linalg.norm(dec-a,axis=-1)
 return q,mins,scale,{'max_m':float(err.max()),'p95_m':float(np.quantile(err,.95))}
def sparse_exact(w):
 # Preserve all nonzero weights (no top-four truncation).
 v,j=np.nonzero(w.T); values=w[j,v]; count=np.bincount(v,minlength=w.shape[1]); offsets=np.r_[0,np.cumsum(count)].astype('<u4')
 reconstructed=np.zeros_like(w); reconstructed[j,v]=values
 assert np.array_equal(w,reconstructed)
 negative=reconstructed.copy(); negative[j[0],v[0]]=0
 assert not np.array_equal(w,negative)
 return offsets,j.astype('u1'),values.astype('<f4'),{'max_influences':int(count.max()),'nonzero_weights':len(values),'dense_bytes':w.nbytes,'sparse_bytes':offsets.nbytes+j.astype('u1').nbytes+values.nbytes,'exact':True,'max_sum_error':float(abs(w.sum(axis=0)-1).max())}
def max_identity_delta(shapes):
 flat=shapes.reshape(len(shapes),-1)
 distances=[float(np.sqrt(np.mean((flat[i]-flat[j])**2))) for i in range(len(flat)) for j in range(i)]
 return {'min_pairwise_xyz_rmse_m':min(distances),'max_pairwise_xyz_rmse_m':max(distances)}
head=gnm_numpy.GNM.from_custom_file(str(models/'gnm_head.npz'))
body=gnm_numpy.GNM.from_custom_file(str(models/'gnm_body.npz'))
ids=np.clip(rng.standard_normal((20,head.identity_dim))*.8,-2.2,2.2).astype('<f4')
# Distinct, deterministic fictional identities, no real-person images/input.
heads=head(identity=ids).astype('<f4')
s=semantic_sampler.ExpressionSampler()
labels=['HAPPY','SURPRISE','SQUINT']
expr=np.asarray([s.sample_expression(getattr(semantic_sampler.Expression,k),num_samples=1,rng=rng)[0] for k in labels],dtype='<f4')
states=head(identity=np.repeat(ids[:1],3,axis=0),expression=expr).astype('<f4')
# Source expression controls transfer directly to Body; identity spaces do not.
idx=gnm_utils.region_to_component_indices_map(gnm_utils.BasisType.IDENTITY,body)
bids=np.zeros((20,body.identity_dim),dtype='<f4')
bids[:,idx['skel']]=np.clip(rng.standard_normal((20,61))*.6,-2,2)@body.skeletal_pca_mapping
for k in ('body','face','teeth','hands','hand','eyes'):
 if k in idx: bids[:,idx[k]]=np.clip(rng.standard_normal((20,len(idx[k])))*.6,-2,2)
bodies=body(identity=bids).astype('<f4')
joints=body.joint_positions_bind_pose(bids)
def bend(a,b,c):
 u=a-b;v=c-b;return 180-np.degrees(np.arccos(np.clip(np.sum(u*v,axis=-1)/np.linalg.norm(u,axis=-1)/np.linalg.norm(v,axis=-1),-1,1)))
knees=[]
for side in ('left','right'):
 a,b,c=[list(body.joint_names).index(side+'_'+x) for x in ('leg','knee','foot')]
 knees.append(bend(joints[:,a],joints[:,b],joints[:,c]))
# Diagnostic static joint perturbation, not an authored game animation. Compare the
# actual upstream 88-joint deformation to source collapsed 64-joint variant.
diagnostic_r=np.zeros((body.num_joints,3),np.float32)
diagnostic_r[list(body.joint_names).index('left_elbow'),0]=.6
diagnostic_r[list(body.joint_names).index('left_hand'),1]=.5
diagnostic_r[list(body.joint_names).index('head'),2]=.15
diag=body(identity=bids[0],rotations=diagnostic_r)
collapsed=body.without_helper_joints()(identity=bids[0],rotations=diagnostic_r)
assert np.isfinite(diag).all() and np.isfinite(collapsed).all()
diag_delta=float(np.linalg.norm(diag-collapsed,axis=-1).max())
assert diag_delta>0
body_expr=body(identity=np.repeat(bids[:1],3,axis=0),expression=expr)
# Validate source bind and source orientation transform; do not synthesize game animations.
zero_rot=np.zeros((3,body.num_joints,3),np.float32)
transforms=body.get_posed_joint_transforms(np.repeat(bids[:1],3,axis=0),zero_rot,np.zeros((3,3),np.float32))
assert np.isfinite(transforms).all() and transforms.shape[-2:]==(4,4)
for arr in [heads,states,bodies,body_expr,joints]:
 assert np.isfinite(arr).all()
assert len({hashlib.sha256(a.tobytes()).hexdigest() for a in heads})==20
assert len({hashlib.sha256(a.tobytes()).hexdigest() for a in bodies})==20
assert head.triangles.max()<head.template_vertex_positions.shape[0]
assert body.triangles.max()<body.template_vertex_positions.shape[0]
# Geometry for the offline head atlas: shared source topology, labels, identity-specific surfaces.
all_heads=np.concatenate([heads,states])
q,lo,scale,qe=quantize(all_heads)
bq,blo,bscale,bqe=quantize(bodies)
assert qe['max_m']<1e-5 and bqe['max_m']<5e-5
# Exact skinning weight codec including six-influence helper joints of preview body.
ho,hj,hw,hproof=sparse_exact(head.skinning_weights)
bo,bj,bw,bproof=sparse_exact(body.deformation_rig.skinning_weights)
# Original seven UDIM islands plus exact vertex-region colors for a neutral anatomical technical render.
region=np.zeros(len(head.template_vertex_positions),dtype='u1')
for i,name in enumerate(['skin','scleras','irises','pupils','eye_exteriors','gums','teeth','tongue'],1):region[head.vertex_group_indices(name)]=i
# Exclude outer clear cornea only from the technical atlas renderer (original topology retained in source).
# Do not pretend opaque solid corneas are eyes. A separate correctly sorted transparent material is future HQ work.
tis=head.triangles.astype('<u2')
tiles=head.triangle_udim_tiles
keep=~np.isin(tiles,[1003,1005])
render_indices=tis[keep]
helper_data={k.replace('/','_'):v for k,v in body.deformation_rig.to_flat_dict().items() if not k.endswith('/skinning_weights')}
helper_data['bone_aligned_template_joint_orientations']=body.bone_aligned_template_joint_orientations
np.savez_compressed(out/'body-helper-metadata.npz',**helper_data)
for name,mesh,identity,positions,rig,params in [('head',head,ids,heads,(ho,hj,hw),{'expressions':expr}),('body',body,bids,bodies,(bo,bj,bw),{})]:
 np.savez_compressed(out/f'{name}-recipe.npz',identity=identity,triangles=mesh.triangles,triangle_uvs_udim=mesh.triangle_uvs_udim,triangle_udim_tiles=mesh.triangle_udim_tiles,joint_names=np.asarray(mesh.joint_names),joint_parent_indices=mesh.joint_parent_indices,offsets=rig[0],joint_indices=rig[1],weights=rig[2],bind_joints=mesh.joint_positions_bind_pose(identity),**params)
# exact source arrays payload, not baked animation; all 23 states share index array.
def payload(pos,compact):
 head_bytes=render_indices.tobytes()+region.tobytes()
 codec='float32'
 baseline_gzip=len(gzip.compress(head_bytes+pos.tobytes(),compresslevel=9,mtime=0))
 if compact:
  # Exact integer difference relative to shared identity 0, then adjacent vertex
  # within each axis, modulo 2**16. Split byte planes for gzip entropy reduction.
  a=pos.astype(np.uint16).copy(); a[1:]-=a[0]
  b=a.copy();b[:,1:]-=a[:,:-1]
  restored=np.cumsum(b.astype(np.uint64),axis=1).astype(np.uint16)
  restored[1:]+=restored[0]
  assert np.array_equal(restored,pos)
  bad=b.copy();bad[0,1,0]^=1
  neg=np.cumsum(bad.astype(np.uint64),axis=1).astype(np.uint16);neg[1:]+=neg[0]
  assert not np.array_equal(neg,pos)
  raw=head_bytes+bytes((b&255).astype(np.uint8))+bytes((b>>8).astype(np.uint8))
  codec='q16-shared-identity-spatial-byteplanes-v1'
 else:raw=head_bytes+pos.tobytes()
 packed=gzip.compress(raw,compresslevel=9,mtime=0)
 return dict(payload=base64.b64encode(packed).decode(),nverts=len(region),nidx=render_indices.size,nstates=len(pos),compact=compact,codec=codec,low=lo.tolist(),scale=scale.tolist(),raw_bytes=len(raw),gzip_bytes=len(packed),baseline_gzip_bytes=baseline_gzip,sha=hashlib.sha256(raw).hexdigest())
for label,pos,compact in [('HQ',all_heads,False),('Compact',q,True)]:
 d=payload(pos,compact); (out/f'{label}.json').write_text(json.dumps(d,separators=(',',':')))
proof={'source_repository':'https://github.com/google/GNM','source_commit':'69a73d4e70c0daacdb2af9e71cc8e52260868781','model_revision':'8d61589a34a9d2edbaf29a36bf280421f3aab632','license':'Apache-2.0','source_model_sha256':source_hashes,'seed':SEED,'head':{'vertices':len(region),'triangles_source':len(tis),'triangles_rendered':len(render_indices),'identity_dimensions':head.identity_dim,'expression_dimensions':head.expression_dim,'joints':head.num_joints,'num_identities':20,'source_expression_labels':labels,'expression_endpoint_rms_m':[float(np.sqrt(np.mean((v-heads[0])**2))) for v in states], 'identity_diversity':max_identity_delta(heads),'quantization':qe,'weights':hproof,'source_tiles':np.unique(tiles).tolist(),'render_limitations':'technical material colors; transparent outer cornea not drawn, but retained in source; production skin textures, hair and clothing not included'},'body_preview':{'vertices':bodies.shape[1],'triangles':len(body.triangles),'identity_dimensions':body.identity_dim,'expression_dimensions':body.expression_dim,'control_joints':body.num_joints,'deformation_joints':body.deformation_rig.num_deformation_joints,'num_identities':20,'identity_diversity':max_identity_delta(bodies),'quantization':bqe,'weights':bproof,'knee_flexion_max_deg':float(np.max(knees)),'min_y_range_m':[float(bodies[:,:,1].min(axis=1).min()),float(bodies[:,:,1].min(axis=1).max())],'neutral_pose_only':True,'static_joint_diagnostic_max_helper_vs_collapsed_m':diag_delta,'zero_pose_transform_shape':list(transforms.shape),'expression_transfer_rms_m':[float(np.sqrt(np.mean((b-bodies[0])**2))) for b in body_expr],'rig_export_limitations':'88-joint helper weights preserved; not yet exported as animation-ready glTF or retargeted; no production pose correctives'},'negative_checks':{'source_sha_checked':True,'unique_identity_hashes':True,'nonzero_weight_drop_rejected':True,'quantization_limit_asserted':True},'game_locomotion':'HOLD: no licensed game motion retarget tested; no exact lip sync; no four-arm rig adaptation'}
(out/'source-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False))
print(json.dumps(proof,indent=2,ensure_ascii=False))
