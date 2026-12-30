from pathlib import Path
p=Path(__file__).parent/'vendor/surfacenets.cjs'
s=p.read_text()
needle='exports.surfaceNets = function(dims, potential, bounds) {'
assert s.count(needle)==1
s=s.replace(needle,'export function surfaceNets(dims, potential, bounds) {\n  const owners = [];')
needle='if(mask & 1) {'
assert s.count(needle)==1
s=s.replace(needle,'owners.push(x.slice(), x.slice());\n        '+needle)
s=s.replace('cells: faces }','cells: faces, owners }')
(p.parent/'surfacenets-owned.mjs').write_text(s)
