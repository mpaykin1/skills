"""Inferred multi-view visual hull -> articulated 3D voxel poses -> full-body atlases.

Never warps/cuts an input raster. The supplied views constrain a genuine volume;
the pose source, bone coordinates and provenance are retained for inspection.
Unknown depth/anatomy is an authored reconstruction, not recovered original data.
"""
from pathlib import Path
import argparse, base64, hashlib, io, json, math, re
from zipfile import ZipFile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parent
SRC=Path('source.html')
OUT=Path('inferred-output')
SOURCE_ZIP=None
ACTIONS={'run':(0,16),'jump':(16,12),'attack':(28,12),'hit':(40,4),'death':(44,12)}

def normalize(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)

def rot_x(a):
    c,s=math.cos(a),math.sin(a)
    return np.array([[1,0,0],[0,c,-s],[0,s,c]],float)

def rotate_between(a,b):
    a,b=normalize(np.asarray(a)),normalize(np.asarray(b));v=np.cross(a,b);c=float(np.dot(a,b))
    if c<-.99999:
        axis=normalize(np.cross(a,[1,0,0]) if abs(a[0])<.9 else np.cross(a,[0,1,0]))
        return 2*np.outer(axis,axis)-np.eye(3)
    vx=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])
    return np.eye(3)+vx+vx@vx/(1+c+1e-9)

def solve_knee(hip,foot,l1,l2):
    delta=foot-hip;d=np.linalg.norm(delta);direction=delta/max(d,1e-8)
    d=np.clip(d,abs(l1-l2)+1e-5,l1+l2-1e-5);foot=hip+direction*d
    along=(l1*l1-l2*l2+d*d)/(2*d)
    bend=np.array([0.,0.,1.]);bend-=direction*np.dot(bend,direction)
    if np.linalg.norm(bend)<1e-6:bend=np.array([1.,0.,0.])
    knee=hip+direction*along+normalize(bend)*math.sqrt(max(0,l1*l1-along*along))
    return knee,foot

def projection(points,angle,elev,cw,ch,pivot,ppu):
    c,s=math.cos(angle),math.sin(angle);ce,se=math.cos(elev),math.sin(elev)
    across=points[:,0]*c-points[:,2]*s
    toward=points[:,0]*s+points[:,2]*c
    u=np.rint(cw*.5+across*ppu).astype(int)
    v=np.rint(pivot-(points[:,1]*ce-toward*se)*ppu).astype(int)
    depth=toward*ce+points[:,1]*se
    return u,v,depth

def infer_volume(sheet,md,n=72):
    cw,ch=md['cw'],md['ch'];src=np.asarray(sheet)
    views=[src[k*ch:(k+1)*ch,:cw] for k in range(8)]
    masks=[np.asarray(Image.fromarray(v[:,:,3]).filter(ImageFilter.MaxFilter(3)))>80 for v in views]
    ppu=ch*.84;pivot=ch*.93
    extent=max(.65,cw/ppu*.48)
    xs=np.linspace(-extent,extent,n);ys=np.linspace(-.08,1.17,n);zs=np.linspace(-extent,extent,n)
    grid=np.stack(np.meshgrid(xs,ys,zs,indexing='ij'),axis=-1)
    flat=grid.reshape(-1,3)
    best=None
    # Fit elevation to all original silhouettes, rather than inventing depth from one view.
    for elev_deg in [8,14,20,26,32]:
        elev=math.radians(elev_deg);keep=np.ones(len(flat),bool)
        for k,mask in enumerate(masks):
            u,v,_=projection(flat,k*math.pi/4,elev,cw,ch,pivot,ppu)
            good=(u>=0)&(u<cw)&(v>=0)&(v<ch)
            good[good]&=mask[v[good],u[good]];keep&=good
        occ=keep.reshape(n,n,n)
        if occ.sum()<200:continue
        score=0
        pts=flat[keep]
        for k,mask in enumerate(masks):
            u,v,_=projection(pts,k*math.pi/4,elev,cw,ch,pivot,ppu)
            rendered=np.zeros_like(mask);good=(u>=0)&(u<cw)&(v>=0)&(v<ch)
            rendered[v[good],u[good]]=True
            # Fill subpixel point holes for this source-shape fit only.
            rendered=np.asarray(Image.fromarray(rendered).filter(ImageFilter.MaxFilter(3)))>0
            score+=(rendered&mask).sum()/max((rendered|mask).sum(),1)
        score/=8
        if best is None or score>best[0]:best=(score,elev,occ)
    if best is None:raise ValueError('No valid multi-view hull')
    score,elev,occ=best
    inside=occ.copy()
    for ax in range(3):inside&=np.roll(occ,1,ax)&np.roll(occ,-1,ax)
    surface=occ&~inside
    normals=-np.stack(np.gradient(occ.astype(float)),axis=-1)
    normals=normalize(normals[surface]);points=grid[surface]
    # Stable per-voxel colors projected from source views; no frame-dependent recoloring.
    color=project_colors(points,normals,views,elev,cw,ch,pivot,ppu)
    return points,normals,color,{'silhouette_iou':float(score),'elevation_degrees':math.degrees(elev),
        'resolution':[n,n,n],'spacing':[float(xs[1]-xs[0]),float(ys[1]-ys[0]),float(zs[1]-zs[0])],
        'pivot':[0,0,0],'volume_voxels':int(occ.sum()),'surface_voxels':len(points)},occ,grid

def project_colors(points,normals,views,elev,cw,ch,pivot,ppu):
    color=np.zeros((len(points),3),float);weight=np.zeros(len(points),float)
    for k,view in enumerate(views):
        angle=k*math.pi/4;u,v,_=projection(points,angle,elev,cw,ch,pivot,ppu)
        good=(u>=0)&(u<cw)&(v>=0)&(v<ch)
        idx=np.flatnonzero(good);valid=view[v[idx],u[idx],3]>100;idx=idx[valid]
        facing=np.maximum(.02,normals[idx]@np.array([math.sin(angle)*math.cos(elev),math.sin(elev),math.cos(angle)*math.cos(elev)]))**3
        color[idx]+=view[v[idx],u[idx],:3]*facing[:,None];weight[idx]+=facing
    color=np.clip(color/np.maximum(weight[:,None],1e-8),0,255).astype(np.uint8)
    return color

def anatomy(points,quadruped=False):
    bones=[]
    def source_ankle(side,zside=None):
        sel=(points[:,0]*side>.015)&(points[:,1]<.37)
        if zside is not None:sel&=(points[:,2]*zside>.08)
        else:sel&=(np.abs(points[:,0])<.24)
        candidates=points[sel]
        if len(candidates)<5:return np.array([side*.16,.025,.045 if zside is None else zside*.28])
        floor=np.quantile(candidates[:,1],.07);sole=candidates[candidates[:,1]<=floor+.035]
        center=np.median(sole,axis=0);center[1]=float(candidates[:,1].min())+.025
        return center
    if quadruped:
        for z in [-.28,.28]:
            for side in [-1,1]:
                hip=np.array([side*.17,.38,z]);foot=source_ankle(side,1 if z>0 else -1);knee,foot=solve_knee(hip,foot,.21,.21)
                bones.extend([(hip,knee),(knee,foot)])
    else:
        for side in [-1,1]:
            hip=np.array([side*.13,.46,0.]);foot=source_ankle(side);knee,foot=solve_knee(hip,foot,.24,.24)
            shoulder=np.array([side*.16,.70,0.]);elbow=np.array([side*.23,.49,.015]);hand=np.array([side*.25,.30,.045])
            bones.extend([(hip,knee),(knee,foot),(shoulder,elbow),(elbow,hand)])
    dists=[]
    for a,b in bones:
        ab=b-a;t=np.clip(((points-a)@ab)/np.dot(ab,ab),0,1)
        dists.append(np.linalg.norm(points-(a+t[:,None]*ab),axis=1))
    distances=np.stack(dists,axis=1);labels=np.argmin(distances,axis=1)
    if quadruped:
        movable=(points[:,1]<.33)&(np.abs(points[:,2])>.1)
    else:
        leg=(points[:,1]<.44)&(np.abs(points[:,0])>.035)
        arm=(points[:,1]>.29)&(points[:,1]<.75)&(np.abs(points[:,0])>.16)
        movable=leg|arm
        # Do not assign a leg voxel to an arm or a torso voxel to the wrong chain.
        for j in range(len(bones)):
            isleg=j%4<2;distances[:,j]+=np.where(leg if isleg else arm,0,10)
        labels=np.argmin(distances,axis=1)
    labels[~movable]=-1
    return bones,labels

def foot_cycle(phase,stride=.56):
    p=phase%1
    if p<.38:return stride*(.5-p/.38),.015,True
    t=(p-.38)/.62
    return stride*(-.5+t),.015+.23*math.sin(math.pi*t)**1.15,False

def pose(points,normals,bones,labels,action,t,quad=False):
    posed=points.copy();norm=normals.copy();joints=[];contacts=[]
    lean=.08;hipdelta=np.zeros(3)
    if action=='run':hipdelta[1]=-.12+.018*math.cos(t*4*math.pi);lean=.16
    elif action=='jump':
        crouch=max(0,1-t/.22) if t<.22 else max(0,(t-.82)/.18)
        hipdelta[1]=-.12*crouch;lean=.18*math.sin(math.pi*t)
    elif action=='attack':lean=.08+.30*math.sin(math.pi*t)**2;hipdelta[2]=.1*math.sin(math.pi*t)**2
    elif action=='hit':lean=-.18*math.sin(math.pi*t)
    elif action=='death':lean=-min(1,t*1.5)*1.38;hipdelta[1]=-.28*min(1,t*1.5)
    bodypivot=np.array([0.,.43,0.]);bodyR=rot_x(lean)
    posed=(points-bodypivot)@bodyR.T+bodypivot+hipdelta;norm=norm@bodyR.T
    for chain in range(4):
        j=chain*2;resthip,restknee=bones[j];_,restfoot=bones[j+1]
        hip=(resthip-bodypivot)@bodyR.T+bodypivot+hipdelta
        l1=np.linalg.norm(restknee-resthip);l2=np.linalg.norm(restfoot-restknee)
        isleg=quad or chain in [0,2]
        side=-1 if (chain%2==0 if quad else chain<2) else 1
        if isleg:
            phase=t+([0,.12,.55,.67][chain] if quad else (0 if chain==0 else .5))
            z,y,contact=foot_cycle(phase,.48 if quad else .56)
            foot=restfoot.copy()
            if action=='run':foot[2]=resthip[2]+z;foot[1]=y
            elif action=='jump':
                tuck=math.sin(math.pi*np.clip((t-.15)/.72,0,1))**2
                foot[1]+=.24*tuck;foot[2]+=.12*tuck
            elif action=='attack':
                power=math.sin(math.pi*t)**2
                if quad and chain>=2:foot[2]+=.30*power;foot[1]+=.22*power
                else:foot[2]+=(.10 if chain%2==0 else -.1)*power
            elif action=='death':foot=(restfoot-bodypivot)@bodyR.T+bodypivot+hipdelta
            if action=='run' and contact:contacts.append(chain)
        else:
            foot=restfoot.copy()
            if action=='run':
                phase=t+(0 if chain==1 else .5)
                foot[2]+=.25*math.sin(phase*2*math.pi);foot[1]+=.10+.06*math.cos(phase*2*math.pi)
            elif action=='jump':foot[1]+=.23*math.sin(math.pi*t);foot[2]+=.15*math.sin(math.pi*t)
            elif action=='attack':
                power=math.sin(math.pi*t)**2;foot[2]+=.48*power;foot[1]+=.26*power
            elif action=='death':foot=(restfoot-bodypivot)@bodyR.T+bodypivot+hipdelta
            else:foot=(restfoot-bodypivot)@bodyR.T+bodypivot+hipdelta
        knee,foot=solve_knee(hip,foot,l1,l2)
        target=[(hip,knee),(knee,foot)];joints.append([hip.tolist(),knee.tolist(),foot.tolist()])
        select=(labels==j)|(labels==j+1)
        allp=points[select];alln=normals[select];p2=[];n2=[]
        for k,(a,b) in enumerate(target):
            ra,rb=bones[j+k];R=rotate_between(rb-ra,b-a)
            p2.append((allp-ra)@R.T+a);n2.append(alln@R.T)
        blend=np.clip(.5+((allp-restknee)@normalize(restfoot-resthip))/.12,0,1)[:,None]
        posed[select]=p2[0]*(1-blend)+p2[1]*blend
        norm[select]=normalize(n2[0]*(1-blend)+n2[1]*blend)
    return posed,norm,{'joints':joints,'contacts':contacts,'phase':float(t),'lean':lean,'hipDelta':hipdelta.tolist()}

def boundary_mesh(occ,extent):
    n=occ.shape[0];sp=np.array([2*extent/(n-1),1.25/(n-1),2*extent/(n-1)])
    origin=np.array([-extent,-.08,-extent])-sp*.5
    vertices=[];indices=[];normal_sums=[];lookup={}
    directions=[(0,-1,[(0,0,0),(0,0,1),(0,1,1),(0,1,0)]),(0,1,[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]),
        (1,-1,[(0,0,0),(1,0,0),(1,0,1),(0,0,1)]),(1,1,[(0,1,0),(0,1,1),(1,1,1),(1,1,0)]),
        (2,-1,[(0,0,0),(0,1,0),(1,1,0),(1,0,0)]),(2,1,[(0,0,1),(1,0,1),(1,1,1),(0,1,1)])]
    for ax,sign,corners in directions:
        neighbor=np.roll(occ,-sign,axis=ax);edge=occ&~neighbor
        for cell in np.argwhere(edge):
            face=[];normal=np.zeros(3);normal[ax]=sign
            for corner in corners:
                key=tuple(cell+corner)
                if key not in lookup:
                    lookup[key]=len(vertices);vertices.append(origin+np.array(key)*sp);normal_sums.append(np.zeros(3))
                index=lookup[key];face.append(index);normal_sums[index]+=normal
            indices.extend([face[0],face[1],face[2],face[0],face[2],face[3]])
    vertices=np.asarray(vertices);normals=normalize(np.asarray(normal_sums))
    # A coherent closed surface, lightly relaxed to avoid replacement cube blocks.
    adjacency=[set() for _ in vertices]
    for a,b,c in np.asarray(indices).reshape(-1,3):
        adjacency[a].update((b,c));adjacency[b].update((a,c));adjacency[c].update((a,b))
    for _ in range(2):
        avg=np.asarray([vertices[list(ns)].mean(axis=0) if ns else vertices[i] for i,ns in enumerate(adjacency)])
        vertices=vertices*.65+avg*.35
    return vertices,normals,np.asarray(indices,dtype=np.uint32)

def mesh_source(name,meta,data):
    md=meta['mon'][name];folder=OUT/name;source=np.load(folder/'source-volume.npz')
    info=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))['volume']
    extent=max(.65,md['cw']/(md['ch']*.84)*.48)
    native_vertices,normals,indices=boundary_mesh(source['occupancy'],extent)
    floor=float(native_vertices[:,1].min());source_height=float(np.ptp(native_vertices[:,1]))
    vertices=native_vertices.copy();vertices[:,1]-=floor;vertices/=source_height
    quad=name in ['crawler','toy_horse'];bones,labels=anatomy(vertices,quad)
    bi=np.zeros((len(vertices),4),dtype=np.uint8);bw=np.zeros((len(vertices),4));bw[:,0]=1
    for chain in range(4):
        j=chain*2;sel=(labels==j)|(labels==j+1);p=vertices[sel]
        hip,knee=bones[j];_,foot=bones[j+1]
        blend=np.clip(.5+((p-knee)@normalize(foot-hip))/.12,0,1)
        proximal=np.clip(((p-hip)@normalize(knee-hip))/.055,0,1)
        bi[sel,0]=j+1;bi[sel,1]=j+2;bi[sel,2]=0
        bw[sel,0]=(1-blend)*proximal;bw[sel,1]=blend*proximal;bw[sel,2]=1-proximal
    foot_bones=[]
    for chain in range(4):
        if not quad and chain not in [0,2]:continue
        rest_ankle=bones[chain*2+1][1]
        selected=(labels==chain*2+1)&(vertices[:,1]<rest_ankle[1]+.11)
        if not selected.any():continue
        sole=float(vertices[selected,1].min());clearance=float(rest_ankle[1]-sole+.002)
        index=9+len(foot_bones);toe=rest_ankle+np.array([0.,0.,.11])
        foot_bones.append({'chain':chain,'index':index,'rest':[rest_ankle.tolist(),toe.tolist()],
            'clearance':clearance,'contactOffset':[0.,sole-rest_ankle[1],0.]})
        selected_indices=np.flatnonzero(selected)
        w=np.clip((rest_ankle[1]+.11-vertices[selected,1])/.07,0,1)
        bi[selected_indices,0]=chain*2+2;bi[selected_indices,1]=index;bi[selected_indices,2]=0
        bw[selected_indices,0]=1-w;bw[selected_indices,1]=w;bw[selected_indices,2]=0
    colors={}
    for variant in ['red_eyes','black_wounds','glowing_cracks']:
        if variant not in md or md[variant] not in data:continue
        sheet=Image.open(io.BytesIO(base64.b64decode(data[md[variant]].split(',')[1]))).convert('RGBA');arr=np.asarray(sheet)
        views=[arr[k*md['ch']:(k+1)*md['ch'],:md['cw']] for k in range(8)]
        colors[variant]=project_colors(native_vertices,normals,views,math.radians(info['elevation_degrees']),md['cw'],md['ch'],md['ch']*.93,md['ch']*.84).reshape(-1).tolist()
    poses={}
    for act,(_,count) in ACTIONS.items():
        poses[act]=[]
        for f in range(count):
            t=f/count if act=='run' else f/max(count-1,1)
            _,_,tele=pose(vertices,normals,bones,labels,act,t,quad);poses[act].append(tele)
            tele['footContacts']=[]
            for fb in foot_bones:
                chain=fb['chain'];hip=np.array(tele['joints'][chain][0]);ankle=np.array(tele['joints'][chain][2])
                # The ankle follows a planted sole, not a calf-rotated flipper.
                ankle[1]+=fb['clearance']-.015
                a,b=bones[chain*2];_,c=bones[chain*2+1]
                knee,ankle=solve_knee(hip,ankle,np.linalg.norm(b-a),np.linalg.norm(c-b))
                tele['joints'][chain]=[hip.tolist(),knee.tolist(),ankle.tolist()]
                off=np.array(fb['contactOffset']);tele['footContacts'].append((ankle+off).tolist())
    doc={'asset':name,'sourceKind':'inferred-multiview-volume','artReviewed':False,
        'positions':np.rint(vertices.reshape(-1)*10000).astype(int).tolist(),'positionScale':.0001,
        'normals':np.round(normals.reshape(-1),4).tolist(),'indices':indices.tolist(),
        'skinIndices':bi.reshape(-1).tolist(),'skinWeights':np.round(bw.reshape(-1),5).tolist(),
        'colors':colors,'restBones':np.asarray(bones).tolist(),'footBones':foot_bones,'poses':poses,'strideBodyHeights':.48/.38 if quad else .56/.38,
        'source':info,'sourceTransform':{'floor':floor,'height':source_height},'vertexCount':len(vertices),'triangleCount':len(indices)//3}
    (folder/'model.json').write_text(json.dumps(doc,separators=(',',':')),encoding='utf-8')
    print(name,'closed source mesh',len(vertices),'vertices',len(indices)//3,'triangles',flush=True)

def render(points,normals,colors,angle,cw=112,ch=104):
    # Stable projection/pivot across every action and view. Space for raised hands.
    u,v,depth=projection(points,angle,math.radians(18),cw,ch,ch*.91,ch*.72)
    # A voxel has finite projected area, not a point cloud with transparent holes.
    offsets=[(0,0),(1,0),(0,1),(1,1)]
    px=np.concatenate([u+ox for ox,oy in offsets]);py=np.concatenate([v+oy for ox,oy in offsets])
    zz=np.tile(depth,len(offsets));col=np.tile(colors,(len(offsets),1))
    good=(px>=0)&(px<cw)&(py>=0)&(py<ch);idx=np.flatnonzero(good)
    idx=idx[np.argsort(zz[idx],kind='stable')]
    image=np.zeros((ch,cw,4),np.uint8)
    image[py[idx],px[idx],:3]=col[idx];image[py[idx],px[idx],3]=255
    return Image.fromarray(image)

def bake(name,meta,data,only_preview=False):
    md=meta['mon'][name];sheet=Image.open(io.BytesIO(base64.b64decode(data[md['red_eyes']].split(',')[1]))).convert('RGBA')
    points,normals,colors,info,occ,grid=infer_volume(sheet,md)
    # The sprite sheets include padding and some legs in flight. A common true
    # source-model floor/height is established before assigning anatomical joints.
    native_points=points.copy();source_floor=float(points[:,1].min());source_height=float(np.ptp(points[:,1]))
    points[:,1]-=source_floor;points/=source_height
    info['source_transform']={'floor':source_floor,'height':source_height}
    quad=name in ['crawler','toy_horse']
    bones,labels=anatomy(points,quad)
    folder=OUT/name;folder.mkdir(parents=True,exist_ok=True)
    np.savez_compressed(folder/'source-volume.npz',occupancy=occ,positions=points,colors=colors,normals=normals,bone_labels=labels,bones=np.asarray(bones))
    manifest={'asset':name,'source_kind':'inferred_multi_view_visual_hull','original_source_sha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),
        'source_atlas_sha256':hashlib.sha256(sheet.tobytes()).hexdigest(),'art_reviewed':False,'anatomy':'quadruped' if quad else 'biped',
        'volume':info,'actions':ACTIONS,'cols':16,'rowsPerDir':4,'cw':112,'ch':104,'fig':.72,
        'stride_body_heights':.56/.38 if not quad else .48/.38,'poses':[]}
    atlas=Image.new('RGBA',(16*112,8*4*104));frames={};pose_cache=[]
    for act,(first,count) in ACTIONS.items():
        frames[act]=[]
        for f in range(count):
            t=f/count if act=='run' else f/max(count-1,1)
            pp,nn,tele=pose(points,normals,bones,labels,act,t,quad)
            pose_cache.append((first+f,pp,nn))
            manifest['poses'].append({'action':act,'frame':f,**tele})
            for di in range(8):
                im=render(pp,nn,colors,di*math.pi/4)
                absolute=first+f;atlas.paste(im,((absolute%16)*112,(di*4+absolute//16)*104))
                if di==2:frames[act].append(im)
    atlas.save(folder/'motion.webp',format='WEBP',lossless=True,method=5)
    atlas.save(folder/'motion.png')
    sheetout=Image.new('RGB',(8*112,3*104+30),(28,26,24));d=ImageDraw.Draw(sheetout)
    for row,act in enumerate(['run','jump','attack']):
        d.text((3,row*104+3),name+' '+act,fill='white')
        n=len(frames[act])
        for col in range(8):
            im=frames[act][min(n-1,round(col*(n-1)/7))];sheetout.paste(im,(col*112,row*104+20),im)
    sheetout.save(folder/'contact-sheet.png')
    for act in ['run','jump','attack']:
        gif=[]
        for im in frames[act]:
            bg=Image.new('RGB',im.size,(28,26,24));bg.paste(im,mask=im.getchannel('A'));gif.append(bg.resize((336,312),Image.Resampling.NEAREST))
        gif[0].save(folder/(act+'.gif'),save_all=True,append_images=gif[1:],duration=45 if act=='run' else 50,loop=0)
    (folder/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    for variant in ['black_wounds','glowing_cracks']:
        if variant not in md:continue
        variant_sheet=Image.open(io.BytesIO(base64.b64decode(data[md[variant]].split(',')[1]))).convert('RGBA')
        arr=np.asarray(variant_sheet);cw,ch=md['cw'],md['ch'];views=[arr[k*ch:(k+1)*ch,:cw] for k in range(8)]
        vc=project_colors(native_points,normals,views,math.radians(info['elevation_degrees']),cw,ch,ch*.93,ch*.84)
        va=Image.new('RGBA',atlas.size)
        for absolute,pp,nn in pose_cache:
            for di in range(8):va.paste(render(pp,nn,vc,di*math.pi/4),((absolute%16)*112,(di*4+absolute//16)*104))
        va.save(folder/('motion-'+variant+'.webp'),format='WEBP',lossless=True,method=5)
    print(name,'fit',round(info['silhouette_iou'],3),'voxels',info['volume_voxels'],'surface',len(points),'atlas', (folder/'motion.webp').stat().st_size,flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description='Experimental inferred multi-view pose atlas; never marks art approved')
    p.add_argument('--source-html',type=Path,required=True); p.add_argument('--output-dir',type=Path,required=True); p.add_argument('--source-zip',type=Path); p.add_argument('--names',nargs='+',required=True); p.add_argument('--mesh-only',action='store_true'); args=p.parse_args()
    SRC=args.source_html.resolve(); OUT=args.output_dir.resolve(); SOURCE_ZIP=args.source_zip
    s=SRC.read_text(encoding='utf-8');meta=json.loads(re.search(r'const META24=(\{.*?\});\n',s).group(1));data=json.loads(re.search(r'const INLINE24=(\{.*?\});\n',s).group(1))
    source_zip=SOURCE_ZIP
    if source_zip and source_zip.is_file():
        with ZipFile(source_zip) as z:
            for name in args.names:
                for variant in ['red_eyes','black_wounds','glowing_cracks']:
                    fn=meta['mon'][name].get(variant)
                    if fn and fn not in data and 'sbs/'+fn in z.namelist():
                        info=z.getinfo('sbs/'+fn)
                        if info.file_size>32_000_000:raise ValueError('Oversized source atlas')
                        data[fn]='data:image/png;base64,'+base64.b64encode(z.read(info)).decode('ascii')
    
    if OUT.exists() and any(OUT.iterdir()):
        p.error('output directory must be new or empty; refusing to overwrite assets')
    OUT.mkdir(parents=True,exist_ok=True)
    for name in args.names:
        if meta['mon'][name]['red_eyes'] not in data:
            print(name,'BLOCKED: original atlas is absent from both HTML and source archive',flush=True);continue
        if not args.mesh_only:bake(name,meta,data)
        mesh_source(name,meta,data)
