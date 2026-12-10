const G = {
  x0:-6, x1:6, N:800,
  f:null, d:null, I:null,
  show:{f:true, d:true, i:true},
  yaw:0.7, pitch:0.5, dist:3.2,
  mode3d:false, mod3d:true,
  raf:0, W:800, H:360
};

function gRecompute(){
  if(!G.f) return;
  const dt = (G.x1-G.x0)/(G.N-1);
  const y = new Float64Array(G.N);
  for(let i=0;i<G.N;i++) y[i] = G.f(G.x0 + i*dt);
  G.d = E.deriv(y, dt);
  G.I = E.cumInt(y, dt);
  G.y = y;
  G.dt = dt;
  gFacts();
}

function gFacts(){
  if(!G.f){ $('gFacts').textContent=''; return; }
  const crit = E.signChanges(G.d, G.dt) || [];
  const infl = E.signChanges(E.deriv(G.d, G.dt), G.dt) || [];
  const ymin = Math.min(...G.y), ymax = Math.max(...G.y);
  let t = 'max/min in view: ' + crit.length + '\ninflections: ' + infl.length
    + '\nf range: ' + eng(ymin,'') + ' … ' + eng(ymax,'')
    + '\n∫ over [x0,x1] = ' + eng(G.I[G.I.length-1],'');
  if(crit.length <= 8){
    t += '\n\n' + crit.map(([x,ty]) => (ty>0?'max':'min') + ' at x = ' + x.toFixed(3)).join('\n');
  }
  $('gFacts').textContent = t;
}

function gDraw(){
  G.raf = 0;
  drawG2D();
  if(G.mode3d) drawG3D(); else {
    const c=$('g3d'); const g=c.getContext('2d');
    const d=window.devicePixelRatio||1; const r=c.parentElement.getBoundingClientRect();
    c.width=Math.max(300,Math.floor(r.width))*d; c.height=360*d;
    c.style.width=Math.max(300,Math.floor(r.width))+'px'; c.style.height='360px';
    g.setTransform(d,0,0,d,0,0);
    g.fillStyle='#0d1117'; g.fillRect(0,0,c.width/d,c.height/d);
    g.fillStyle='#8b949e'; g.font='13px ui-monospace,monospace';
    g.fillText('Enable "Show z = f(x)" to render the 3D surface.', 16, 24);
  }
}

function gInv(){ if(!G.raf) G.raf = requestAnimationFrame(gDraw); }

function drawG2D(){
  const c=$('g2d'), g=c.getContext('2d');
  const d=window.devicePixelRatio||1;
  const r=c.parentElement.getBoundingClientRect();
  G.W = Math.max(300, Math.floor(r.width));
  c.width = G.W*d; c.height = 360*d;
  c.style.width = G.W+'px'; c.style.height = '360px';
  g.setTransform(d,0,0,d,0,0);
  const W=G.W, H=360, ml=44, mr=12, mt=10, mb=24, PW=W-ml-mr, PH=H-mt-mb;
  g.fillStyle='#0d1117'; g.fillRect(0,0,W,H);

  // y-range from the visible traces
  let lo=0, hi=0;
  if(G.y) for(const arr of [G.y, G.d, G.I]) for(const v of arr){ if(v<lo)lo=v; if(v>hi)hi=v; }
  if(!(hi>lo)){ lo=-1; hi=1; }
  const pad = 0.1*(hi-lo); lo-=pad; hi+=pad;

  const X = x => ml + (x-G.x0)/(G.x1-G.x0)*PW;
  const Y = y => mt + PH - (y-lo)/(hi-lo)*PH;

  // grid
  g.font='11px ui-monospace,monospace';
  const sx = snap125((G.x1-G.x0)/8), sy = snap125((hi-lo)/6);
  for(let k=Math.ceil(G.x0/sx); k*sx<=G.x1 && k<2000; k++){
    const x=Math.round(X(k*sx))+.5;
    g.strokeStyle = k===0 ? '#555' : '#1e242b';
    g.beginPath(); g.moveTo(x,mt); g.lineTo(x,mt+PH); g.stroke();
    g.fillStyle='#8b949e'; g.textAlign='center'; g.fillText((k*sx).toFixed(2), x, mt+PH+16);
  }
  for(let k=Math.ceil(lo/sy); k*sy<=hi && k<2000; k++){
    const y=Math.round(Y(k*sy))+.5;
    g.strokeStyle = k===0 ? '#555' : '#1e242b';
    g.beginPath(); g.moveTo(ml,y); g.lineTo(ml+PW,y); g.stroke();
    g.fillStyle='#8b949e'; g.textAlign='right'; g.fillText((k*sy).toPrecision(3), ml-6, y+4);
  }

  if(!G.f) return;

  const traces = [
    [G.show.f, G.y, COL[0], 'f(x)'],
    [G.show.d, G.d, COL[1], "f'(x)"],
    [G.show.i, G.I, COL[2], '∫f dx']
  ];
  g.save(); g.beginPath(); g.rect(ml,mt,PW,PH); g.clip();
  for(const [on, arr, col, label] of traces){
    if(!on || !arr) continue;
    g.strokeStyle=col; g.lineWidth=1.6; g.shadowColor=col; g.shadowBlur=6;
    g.beginPath();
    for(let i=0;i<G.N;i++){
      const x = X(G.x0 + i*G.dt), y = Y(arr[i]);
      i ? g.lineTo(x,y) : g.moveTo(x,y);
    }
    g.stroke(); g.shadowBlur=0;
  }
  // critical points on f
  const crit = E.signChanges(G.d, G.dt) || [];
  g.fillStyle='#fff'; g.strokeStyle='#fff';
  for(const [t, ty] of crit){
    g.beginPath(); g.arc(X(t), Y(G.f(t)), 4, 0, TAU); g.stroke();
    g.fillStyle='#8b949e'; g.textAlign='center';
    g.fillText(ty>0?'max':'min', X(t), Y(G.f(t)) + (ty>0?-8:16));
    g.fillStyle='#fff';
  }
  g.restore();

  // legend
  g.font='bold 11px ui-monospace,monospace';
  let lx = ml+8;
  for(const [on, , col, label] of traces){
    if(!on) continue;
    g.fillStyle=col; g.fillText(label, lx, mt+12); lx += 70;
  }
}