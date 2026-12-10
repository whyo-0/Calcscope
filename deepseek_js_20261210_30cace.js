function drawG3D(){
  const c=$('g3d'), g=c.getContext('2d');
  const d=window.devicePixelRatio||1;
  const r=c.parentElement.getBoundingClientRect();
  const W = Math.max(300, Math.floor(r.width)), H = 360;
  c.width=W*d; c.height=H*d; c.style.width=W+'px'; c.style.height='360px';
  g.setTransform(d,0,0,d,0,0);
  g.fillStyle='#0d1117'; g.fillRect(0,0,W,H);
  if(!G.f) return;

  // sample grid over x in [x0,x1], y in [-2,2]
  const NX = 60, NY = 40;
  const x0=G.x0, x1=G.x1, y0=-2, y1=2;
  const Z = [];
  let zmin=Infinity, zmax=-Infinity;
  for(let i=0;i<NX;i++){
    const x = x0 + (x1-x0)*i/(NX-1);
    let row = [];
    for(let j=0;j<NY;j++){
      const y = y0 + (y1-y0)*j/(NY-1);
      const base = G.f(x);
      const z = G.mod3d ? base*Math.sin(y*Math.PI/2) : base;
      row.push(z);
      if(z<zmin) zmin=z;
      if(z>zmax) zmax=z;
    }
    Z.push(row);
  }
  if(!(zmax>zmin)){ zmin=-1; zmax=1; }
  const zmid = (zmin+zmax)/2, zscale = 1/(zmax-zmin+1e-9);

  // rotate + project
  const cy=Math.cos(G.yaw), sy=Math.sin(G.yaw), cp=Math.cos(G.pitch), sp=Math.sin(G.pitch);
  const D = G.dist, scale = Math.min(W,H)*0.32*D;
  function project(x,y,z){
    // normalize
    const nx = (x - (x0+x1)/2) / ((x1-x0)/2);
    const ny = (y - (y0+y1)/2) / ((y1-y0)/2);
    const nz = (z - zmid) * 2 * zscale;   // -1..1
    // yaw
    let X1 = nx*cy - ny*sy;
    let Y1 = nx*sy + ny*cy;
    let Z1 = nz;
    // pitch
    let Y2 = Y1*cp - Z1*sp;
    let Z2 = Y1*sp + Z1*cp;
    // perspective
    const persp = 1/(2.5 - Z2);
    return [ W/2 + X1*scale*persp, H/2 - Y2*scale*persp, Z2 ];
  }

  // build quads, sort by depth (painter's algorithm)
  const quads = [];
  for(let i=0;i<NX-1;i++){
    for(let j=0;j<NY-1;j++){
      const xa = x0 + (x1-x0)*i/(NX-1),     xb = x0 + (x1-x0)*(i+1)/(NX-1);
      const ya = y0 + (y1-y0)*j/(NY-1),     yb = y0 + (y1-y0)*(j+1)/(NY-1);
      const p1 = project(xa,ya,Z[i][j]);
      const p2 = project(xb,ya,Z[i+1][j]);
      const p3 = project(xb,yb,Z[i+1][j+1]);
      const p4 = project(xa,yb,Z[i][j+1]);
      const avgZ = (p1[2]+p2[2]+p3[2]+p4[2])/4;
      quads.push({pts:[p1,p2,p3,p4], z:avgZ, zi:i, zj:j});
    }
  }
  quads.sort((a,b) => a.z - b.z);

  for(const q of quads){
    // colour by x-position (a cyan→magenta ramp)
    const t = q.zi/(NX-1);
    const rC = Math.round(57 + t*(240-57));
    const gC = Math.round(197 + t*(171-197));
    const bC = Math.round(255 + t*(252-255));
    g.beginPath();
    g.moveTo(q.pts[0][0], q.pts[0][1]);
    g.lineTo(q.pts[1][0], q.pts[1][1]);
    g.lineTo(q.pts[2][0], q.pts[2][1]);
    g.lineTo(q.pts[3][0], q.pts[3][1]);
    g.closePath();
    g.fillStyle = `rgba(${rC},${gC},${bC},0.82)`;
    g.strokeStyle = `rgba(${rC},${gC},${bC},0.25)`;
    g.fill(); g.stroke();
  }
  // axis hint
  g.fillStyle='#8b949e'; g.font='11px ui-monospace,monospace';
  g.fillText('z = ' + ($('gexpr').value||'f(x)') + (G.mod3d ? ' · sin(y)' : ''), 12, 18);
  g.fillText('drag to rotate · scroll to zoom', 12, H-10);
}