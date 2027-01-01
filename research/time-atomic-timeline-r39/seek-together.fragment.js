  seekTogether(targets){
    this.#safe();if(!Array.isArray(targets)||!targets.length||targets.length>16)throw Error("invalid simultaneous seek");
    const seen=new Set(),rows=[];
    for(const entry of targets){if(!entry||typeof entry.id!=="string"||seen.has(entry.id))throw Error("duplicate/invalid scope");seen.add(entry.id);const z=this.#zone(entry.id);integer(entry.tick,0,Number.MAX_SAFE_INTEGER,"tick");const index=z.frames.findIndex(f=>f.tick===entry.tick);if(index<0)return {ok:false,error:"tick outside retained history"};rows.push({z,index,desired:read(z.frames,index)});}
    this.#busy=true;let checkpoints=[];
    try{
      for(const z of this.#zones.values())checkpoints.push([z,this.#capture(z)]);
      try{
        for(const r of rows)this.restore(r.z.id,r.z.objects,r.desired.slice());
        for(const [z,b] of checkpoints){this.#valid(z);const r=rows.find(q=>q.z===z);if(!same(this.#capture(z),r?r.desired:b))throw Error("simultaneous restore mismatch or out-of-zone mutation");}
        for(const r of rows){r.z.cursor=r.index;r.z.phase=0;r.z.error=null;}return {ok:true};
      }catch(e){this.#rollback(checkpoints);return {ok:false,error:String(e?.message||e)};}
    }finally{this.#busy=false}
  }
