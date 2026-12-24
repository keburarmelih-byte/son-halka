// Dev-only fixtures. No normal-match rewards or persistent story mutations.
export function createFeatureRegistry(){
  const handlers=new Map();
  const allowed=new Set(['joker','sacrifice','looseSaw','ghostVote','traitor','story']);
  return Object.freeze({
    register(name,handler){if(!allowed.has(name)||typeof handler!=='function'||handlers.has(name))throw new Error('Invalid feature registration: '+name);handlers.set(name,handler);return ()=>handlers.delete(name)},
    dispatch(name,command,payload){const h=handlers.get(name);return h?{handled:true,result:h(command,payload)}:{handled:false}},
    has(name){return handlers.has(name)}
  });
}
