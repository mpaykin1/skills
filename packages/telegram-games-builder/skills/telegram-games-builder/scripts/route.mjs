// Deterministic, read-only routing. No deployment or account changes.
export const routes = Object.freeze({
  game:{repo:'mpaykin1/meta6-lab',scope:'telegram-mini-app/ and approved game paths',host:'GitHub Pages',server:false,checks:['B1 and mandatory repository gates','Playwright real game frames and touch input','independent review','published exact release']},
  localSave:{repo:'mpaykin1/meta6-lab',scope:'personal-world.js and approved Mini App adapters',host:'GitHub Pages + Telegram CloudStorage',server:false,checks:['per-account and per-mode isolation','reopen and two-device save','quota and failure recovery']},
  bot:{repo:'mpaykin1/World_server',scope:'telegram-game.mjs, telegram-state.mjs, existing webhook',host:'existing world-server',server:true,checks:['Miniflare isolated D1','required CI and independent review','existing webhook health']},
  news:{repo:'mpaykin1/World_server',scope:'telegram-world-news.mjs, existing scheduled handler',host:'existing world-server + D1',server:true,checks:['opt-in and duplicate suppression','no offline world mutation','actual Telegram delivery']},
  economy:{repo:'mpaykin1/World_server',scope:'PR 648 candidate; existing server adapter',host:'existing world-server; choose one authoritative store',server:true,checks:['PGlite canonical SQL or Miniflare D1 as selected','authenticated identity and atomic transactions','independent concurrent clients']},
  multiplayer:{repo:'mpaykin1/meta6-lab + mpaykin1/World_server',scope:'META Multiplayer Nexus adapters',host:'GitHub Pages + existing server where required',server:true,checks:['two real clients','authority, reconnect, guest isolation','no new infrastructure without permission']}
});
export function route(kind, facts={}) {
  if(!Object.hasOwn(routes,kind))throw Error('Unknown workstream');
  const r=routes[kind];
  const codeGate = facts.codeGate === true;
  const independent = facts.independentReview === true;
  const exact = facts.exactRelease === true;
  const blocked = r.server && facts.serverGate === false;
  return {...r,kind,createWorker:false,createBot:false,createSchedule:false,releaseAllowed:codeGate&&independent&&exact&&(!r.server||facts.serverGate===true),next:blocked?'local verification; preserve required server release gate':!codeGate?'implement or fix exact scoped candidate':!independent?'obtain independent review':!exact?'verify exact published release':r.server&&facts.serverGate!==true?'verify existing server release gate':'release verified'};
}
