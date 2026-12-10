function tab(name){
  for(const [k,id,bt] of [
    ['scope','scopeTab','tScope'],
    ['pid','pidTab','tPid'],
    ['rlc','rlcTab','tRlc'],
    ['graph','graphTab','tGraph']
  ]){
    $(id).classList.toggle('hide', name!==k);
    $(bt).classList.toggle('on', name===k);
  }
  if(name==='pid') pidUpdate();
  else if(name==='rlc'){ rlcResize(); if(rlc.auto) rlcFit(); rlcInv(); }
  else if(name==='graph'){ gLoad(); gInv(); }
  else resize();
}
$('tScope').onclick = () => tab('scope');
$('tPid').onclick   = () => tab('pid');
$('tRlc').onclick   = () => tab('rlc');
$('tGraph').onclick = () => tab('graph');