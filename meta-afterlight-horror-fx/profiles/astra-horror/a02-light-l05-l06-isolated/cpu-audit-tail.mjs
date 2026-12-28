const {auditLocalRoof}=await import('./audit-local-roof.mjs');
await auditLocalRoof(T,root,rfMetal,{camera:refCamera,lights:[sun,cool,tramLight,archLight,fill,clockLight,...localWarmLights],legacy,rf:roofFabric,hemisphere:scene.children.find(o=>o.isHemisphereLight)});
