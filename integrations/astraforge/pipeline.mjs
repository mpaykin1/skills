export async function runAssetPipeline(input, adapters) {
  const stages = ['generate','rig','optimize','integrate','validate'];
  const roles = ['Vanguard','Prism','Helix'];
  for (const name of [...stages,'review','publish']) {
    if (typeof adapters[name] !== 'function') throw new Error('Missing adapter: '+name);
  }
  if (!input?.licenseApproved || !input?.sourceRevision) throw new Error('License and source revision required');
  let asset = Object.freeze({...input});
  for (const stage of stages) {
    const next = await adapters[stage](asset);
    if (!next || next.ok !== true || !next.artifact) throw new Error('Stage blocked: '+stage);
    asset = Object.freeze({...asset,...next.artifact});
  }
  const reviews = await Promise.all(roles.map(role => adapters.review(role,asset)));
  if (reviews.some((r,i)=>r?.role!==roles[i] || r?.approved!==true || !r?.reviewId)) throw new Error('Review blocked');
  if (new Set(reviews.map(r=>r.reviewId)).size!==roles.length) throw new Error('Duplicate reviews');
  return adapters.publish(asset,{reviews,allowMainPromotion:false});
}
