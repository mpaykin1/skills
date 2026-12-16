// TopoTopo (c) 2026 MB Faxcorp; Apache-2.0.
// Adapted constructor from src/core/halfedge.ts at dbbd5764af885ec580c57feaa395aa50cf46ba82.
// TypeScript annotations and unused query methods removed. META adapter follows.
class TopoHalfEdge {
  nonManifoldEdges = new Set(); flippedEdges = new Set();
  constructor(g) {
    this.geo = g;
    this.srcVertexPoint = g.vertexPoint; this.srcPrimStart = g.primStart; this.srcPrimClosed = g.primClosed; this.srcNumPoints = g.numPoints;
    const vp = g.vertexPoint, np = g.numPoints, nprim = g.numPrims;
    this.faceFirst = new Int32Array(nprim).fill(-1);
    this.vertexHalf = new Int32Array(g.numVertices).fill(-1);
    let nh = 0;
    for (let p = 0; p < nprim; p++) {
      if (!g.primClosed[p]) continue;
      const s = g.primStart[p], e = g.primStart[p + 1];
      if (e - s < 3) continue;
      let ok = true;
      for (let v = s; v < e; v++) if (vp[v] === vp[v + 1 < e ? v + 1 : s]) { ok = false; break; }
      if (!ok) continue;
      for (let v = s; v < e; v++) this.vertexHalf[v] = nh++;
    }
    this.numHalfEdges = nh;
    const O = (this.heOrigin = new Int32Array(nh)), F = (this.heFace = new Int32Array(nh));
    const N = (this.heNext = new Int32Array(nh)), PV = (this.hePrev = new Int32Array(nh));
    const T = (this.heTwin = new Int32Array(nh).fill(-1)), V = (this.heVertex = new Int32Array(nh));
    for (let p = 0; p < nprim; p++) {
      const s = g.primStart[p], first = this.vertexHalf[s];
      if (first < 0) continue;
      const n = g.primStart[p + 1] - s;
      this.faceFirst[p] = first;
      for (let k = 0; k < n; k++) {
        const h = first + k;
        O[h] = vp[s + k]; F[h] = p; V[h] = s + k;
        N[h] = first + (k + 1) % n; PV[h] = first + (k - 1 + n) % n;
      }
    }
    // outgoing half-edges per point (CSR); also used to find edges without hashing
    const ps = (this.pointHalfStart = new Int32Array(np + 1));
    for (let h = 0; h < nh; h++) ps[O[h] + 1]++;
    for (let p = 0; p < np; p++) ps[p + 1] += ps[p];
    const ph = (this.pointHalves = new Int32Array(nh)), pfill = ps.slice(0, np);
    for (let h = 0; h < nh; h++) ph[pfill[O[h]]++] = h;
    // undirected edges in order of first occurrence: all half-edges a→b and b→a share the id
    const E = (this.heEdge = new Int32Array(nh).fill(-1));
    const A = new Int32Array(nh), B = new Int32Array(nh), firstH = new Int32Array(nh), cnt = new Int32Array(nh);
    let ne = 0;
    for (let h = 0; h < nh; h++) {
      if (E[h] >= 0) continue;
      const a = O[h], b = O[N[h]], e = ne++;
      A[e] = Math.min(a, b); B[e] = Math.max(a, b); firstH[e] = h;
      for (let k = ps[a]; k < ps[a + 1]; k++) { const x = ph[k]; if (O[N[x]] === b) { E[x] = e; cnt[e]++; } }
      for (let k = ps[b]; k < ps[b + 1]; k++) { const x = ph[k]; if (O[N[x]] === a) { E[x] = e; cnt[e]++; } }
    }
    this.numEdges = ne;
    this.edgeA = A.slice(0, ne); this.edgeB = B.slice(0, ne); this.edgeHalf = firstH.slice(0, ne);
    const es = (this.edgeHalfStart = new Int32Array(ne + 1));
    for (let e = 0; e < ne; e++) es[e + 1] = es[e] + cnt[e];
    const eh = (this.edgeHalves = new Int32Array(nh)), fill = es.slice(0, ne);
    for (let h = 0; h < nh; h++) eh[fill[E[h]]++] = h;
    // twins: the first opposite-direction pair of each edge
    for (let e = 0; e < ne; e++) {
      const s = es[e], n = es[e + 1] - s;
      if (n > 2) this.nonManifoldEdges.add(e);
      let paired = false;
      for (let i = 0; i < n && !paired; i++)
        for (let j = i + 1; j < n; j++) {
          const hi = eh[s + i], hj = eh[s + j];
          if (O[hi] !== O[hj]) { T[hi] = hj; T[hj] = hi; paired = true; break; }
        }
      if (n >= 2 && !paired) { this.nonManifoldEdges.add(e); if (n === 2) this.flippedEdges.add(e); }
    }
    // pointFirst: one outgoing half-edge per point, preferring a boundary one
    const pf = (this.pointFirst = new Int32Array(np).fill(-1));
    for (let h = 0; h < nh; h++) {
      const p = O[h];
      if (pf[p] < 0 || (T[pf[p]] >= 0 && T[h] < 0)) pf[p] = h;
    }
  }

}
function topoGate(m){
  const n=m.qp.length/3, i=m.i, f=i.length/3;
  if(!Number.isInteger(n)||!Number.isInteger(f)||n<4||f<4||i.some(x=>x<0||x>=n))throw Error('invalid topology input');
  const g={vertexPoint:Int32Array.from(i),primStart:Int32Array.from({length:f+1},(_,k)=>3*k),primClosed:new Uint8Array(f).fill(1),numPoints:n,numPrims:f,numVertices:i.length,P:m.qp};
  const h=new TopoHalfEdge(g);let boundary=0,bowtie=0;
  for(let e=0;e<h.numEdges;e++)if(h.edgeHalfStart[e+1]-h.edgeHalfStart[e]!==2)boundary++;
  if(h.numHalfEdges!==i.length||boundary||h.nonManifoldEdges.size)throw Error('TopoTopo: open, flipped or nonmanifold edges');
  for(let p=0;p<n;p++){
    let start=h.pointFirst[p], count=h.pointHalfStart[p+1]-h.pointHalfStart[p];if(start<0)throw Error('unused vertex');
    let k=start,steps=0;do{k=h.heTwin[h.hePrev[k]];steps++;if(k<0||steps>count)break}while(k!==start);
    if(k!==start||steps!==count)bowtie++;
  }
  if(bowtie)throw Error('TopoTopo: disconnected vertex fan');
  return {engine:'TopoTopo halfedge',edges:h.numEdges,boundary,flipped:h.flippedEdges.size,nonManifold:h.nonManifoldEdges.size,bowtie};
}
