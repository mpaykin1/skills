// Explicit local owner execution. Never mount on the public read-only MCP route.
const VERSION = '2026-07-28';
export async function crossSkillRpc({port, token, method, name, timeoutMs = 600000}) {
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !/^[A-Za-z0-9_-]{43,256}$/.test(token ?? '')) throw new Error('Invalid local sidecar configuration');
  if (!['server/discover','tools/list','tools/call'].includes(method) || (method === 'tools/call' && !['meta_cross_skill_status','meta_cross_skill_run'].includes(name))) throw new Error('Unapproved method');
  const headers = {accept:'application/json, text/event-stream','content-type':'application/json','mcp-protocol-version':VERSION,'mcp-method':method,authorization:`Bearer ${token}`};
  const params = {_meta:{'io.modelcontextprotocol/protocolVersion':VERSION,'io.modelcontextprotocol/clientCapabilities':{},'io.modelcontextprotocol/clientInfo':{name:'world-server-local',version:'1'}}};
  if (method === 'tools/call') {headers['mcp-name'] = name;params.name=name;params.arguments={};}
  const response = await fetch(`http://127.0.0.1:${port}/meta-games/private-cross-skill/mcp`, {method:'POST', headers, body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),redirect:'error',signal:AbortSignal.timeout(timeoutMs)});
  const body = await response.json();
  if (!response.ok || body.error || body.jsonrpc !== '2.0' || body.id !== 1 || body.result?.resultType !== 'complete') throw new Error('Local MCP call rejected');
  return body.result;
}
