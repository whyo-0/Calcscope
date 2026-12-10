function gLoad(){
  try{
    G.f = compileExpr($('gexpr').value);
    G.x0 = Number($('gx0').value); G.x1 = Number($('gx1').value);
    if(!(G.x1>G.x0)) throw Error('x max must be greater than x min');
    $('gErr').textContent='';
    gRecompute(); gInv();
  }catch(e){
    G.f=null; $('gErr').textContent=e.message; gInv();
  }
}

$('gexpr').oninput = () => gLoad();
$('gx0').oninput = () => gLoad();
$('gx1').oninput = () => gLoad();
$('gf').onchange = e => { G.show.f = e.target.checked; gInv(); };
$('gd').onchange = e => { G.show.d = e.target.checked; gInv(); };
$('gi').onchange = e => { G.show.i = e.target.checked; gInv(); };
$('g3d').onchange = e => { G.mode3d = e.target.checked; gInv(); };
$('g3dmod').onchange = e => { G.mod3d = e.target.checked; gInv(); };

// 3D mouse drag + zoom
(() => {
  const c = $('g3d');
  let dragging=false, lx=0, ly=0;
  c.addEventListener('pointerdown', e => {
    if(!G.mode3d) return;
    c.setPointerCapture(e.pointerId);
    dragging=true; lx=e.clientX; ly=e.clientY;
    c.style.cursor='grabbing';
  });
  c.addEventListener('pointermove', e => {
    if(!dragging) return;
    G.yaw   += (e.clientX-lx)*0.01;
    G.pitch += (e.clientY-ly)*0.01;
    G.pitch = Math.max(-1.4, Math.min(1.4, G.pitch));
    lx=e.clientX; ly=e.clientY;
    gInv();
  });
  c.addEventListener('pointerup', () => { dragging=false; c.style.cursor='grab'; });
  c.addEventListener('pointercancel', () => { dragging=false; c.style.cursor='grab'; });
  c.addEventListener('wheel', e => {
    if(!G.mode3d) return;
    e.preventDefault();
    G.dist = Math.max(1.2, Math.min(8, G.dist * (e.deltaY>0?1.1:0.9)));
    gInv();
  }, {passive:false});
})();