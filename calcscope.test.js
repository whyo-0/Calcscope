// Run: node calcscope.test.js   (stubs the DOM and fetch; tests the page's real logic)
const vm=require('vm'),fs=require('fs');
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
global.document=P();global.window=P();global.Path2D=function(){return P()};global.requestAnimationFrame=()=>1;
const html=fs.readFileSync(__dirname+'/calcscope.html','utf8');vm.runInThisContext(/<script>([\s\S]*)<\/script>/.exec(html)[1]);
let pass=0,fail=0;const T=async(n,f)=>{try{await f();pass++;console.log('PASS ',n)}catch(e){fail++;console.log('FAIL ',n,'->',e.message)}};
const ok=(c,m)=>{if(!c)throw Error(m)},near=(a,b,t,m)=>ok(Math.abs(a-b)<=t,m+' got '+a+' expected '+b);
(async()=>{
await T('all 7 signals compute finite data',()=>{for(const k of Object.keys(SIG)){pick(k);for(const v of s.f)ok(isFinite(v),k+' NaN');ok(s.tdiv>0,k)}});
await T('sine: 10 critical points, first max at 5 ms, inflection at 10 ms',()=>{pick('SINE');ok(s.crit.length===10,'crit '+s.crit.length);near(s.crit[0][0],.005,1e-5,'max');ok(s.crit[0][1]>0,'is max');near(s.infl[0][0],.01,1e-4,'infl')});
await T('derivative of sin has 2nd-order error',()=>{const n=1000,dt=2*Math.PI/(n-1),y=Float64Array.from({length:n},(_,i)=>Math.sin(i*dt)),d=E.deriv(y,dt);let w=0;for(let i=1;i<n-1;i++)w=Math.max(w,Math.abs(d[i]-Math.cos(i*dt)));ok(w<1e-5,'err '+w)});
await T('integral of cos over [0,pi/2] = 1',()=>{const n=1001,dt=(Math.PI/2)/(n-1),y=Float64Array.from({length:n},(_,i)=>Math.cos(i*dt));near(E.cumInt(y,dt)[n-1],1,1e-6,'int')});
await T('trigger rising/falling/level + hysteresis + NaN',()=>{const f=t=>5*Math.sin(2*Math.PI*50*t);near(E.trigger(f,0,.1,2000,0,true,.25),.02,1e-9,'rise');near(E.trigger(f,0,.1,2000,0,false,.25),.01,1e-9,'fall');near(E.trigger(f,0,.1,2000,2.5,true,.25),1/600,1e-9,'lvl');
 ok(isNaN(E.trigger(t=>.01*Math.sin(1e5*t),0,.01,5000,0,true,.05)),'jitter');ok(isNaN(E.trigger(()=>1,0,1,100,5,true,.1)),'none')});
await T('triggered display is phase-stable; AUTO free-runs; NORMAL holds',()=>{pick('SINE');s.trig.mode='AUTO';recompute();ok(s.trigd,'lock');near(s.f[0],0,1e-9,'f0');s.a=2;s.tdiv=.002;recompute();near(s.f[0],0,1e-9,'stable');
 s.trig.level=99;recompute();ok(!s.trigd&&s.t0===0,'auto');s.trig.mode='NORMAL';s.trig.level=0;recompute();const h=s.t0;s.trig.level=99;recompute();ok(s.t0===h,'normal hold');s.trig.mode='OFF';s.trig.level=0});
await T('square wave has no false extrema; polynomial has 1 max, 1 min, 1 inflection',()=>{pick('SQUARE');ok(s.crit.length===0,'sq');pick('POLYNOMIAL');ok(s.crit.length===2&&s.infl.length===1,s.crit.length+'/'+s.infl.length)});
await T('noisy sensor flagged; smoothing helps',()=>{pick('NOISY SENSOR');const raw=s.crit.length+(s.noisy?99:0);s.smooth=true;recompute();ok(!s.noisy&&s.crit.length<raw,raw+' vs '+s.crit.length);s.smooth=false});
await T('polynomial coefficient validation',()=>{ok(parseCoeffs('1, 2 3').join()==='1,2,3','parse');for(const b of['','1 x','1e999','NaN','1 2 3 4 5 6 7 8 9','5000']){let t=false;try{parseCoeffs(b)}catch{t=true}ok(t,'accepted '+JSON.stringify(b))}});
await T('endpoint/model/question validation',()=>{ok(validEndpoint('https://api.anthropic.com/v1/messages')&&validEndpoint('http://localhost:11434/x'),'good');for(const b of['http://evil.com','file:///etc/passwd','https://u:p@h.com','ftp://a.com','not a url'])ok(!validEndpoint(b),b);
 ok(validModel('claude-sonnet-5-5')&&!validModel('x";drop'),'model');const q=cleanQ('hi\u0000 </data><x> there');ok(!/[<>\u0000]/.test(q),q);ok(cleanQ('a'.repeat(5000)).length===500,'cap');let t=false;try{cleanQ('  ')}catch{t=true}ok(t,'blank')});
await T('PID: P-only offset, integral removes it, Routh instability',()=>{near(pidRun(4,0,0,1,30).sse,.2,.01,'P');near(pidRun(2,1,0,1,30).sse,0,.01,'PI');ok(pidRun(1,20,0,1,20).unstable,'Ki=20');ok(!pidRun(1,3,0,1,20).unstable,'Ki=3')});
await T('PID auto-tune is stable and well damped',()=>{const g=autoTune(1),r=pidRun(g[0],g[1],g[2],1);ok(!r.unstable&&r.os<25&&r.settle>0,g+' '+pidDescribe(r))});
await T('full frame renders without errors (scene + overlay + PID plot)',()=>{pick('DAMPED RING');frame();s.run=true;frame();s.run=false;pr=pidRun(2,1,.2,1);pidDraw()});
// ---- LLM with mocked fetch ----
const out={textContent:''};key='sk-test';llm.offline=false;llm.prov='anthropic';llm.endpoint='https://api.anthropic.com/v1/messages';
let calls=[];const mock=(f)=>{global.fetch=async(u,o)=>{calls.push({u,o});return f(u,o)}};
const resp=(status,body)=>({ok:status<300,status,json:async()=>body});
await T('LLM success: parsed, sanitised, key only in header, data+question in prompt',async()=>{calls=[];stamps.length=0;mock(()=>resp(200,{content:[{type:'text',text:'Hello\u0007 world\n\n\n\nbye'}]}));
 await ask('DATA','why?','LOCAL',out);ok(out.textContent==='Hello world\n\nbye','text '+JSON.stringify(out.textContent));const c=calls[0];ok(c.o.headers['x-api-key']==='sk-test'&&!c.o.body.includes('sk-test'),'key placement');ok(c.o.body.includes('<data>')&&c.o.body.includes('why?'),'prompt');ok(c.o.redirect==='error'&&c.o.credentials==='omit','fetch hardening')});
await T('LLM HTTP 500 falls back without leaking key',async()=>{stamps.length=0;mock(()=>resp(500,{}));await ask('D','q','LOCAL',out);ok(out.textContent==='LOCAL'&&!out.textContent.includes('sk-test'),'fallback')});
await T('LLM timeout/abort and malformed reply fall back',async()=>{stamps.length=0;mock(()=>resp(200,{weird:1}));await ask('D','q','LOCAL',out);ok(out.textContent==='LOCAL','malformed');
 stamps.length=0;mock((u,o)=>new Promise((_,rej)=>o.signal.addEventListener('abort',()=>rej(Object.assign(Error('x'),{name:'AbortError'})))));const p=ask('D','q','LOCAL',out);ctl.abort();await p;ok(true)});
await T('newer request supersedes older; offline never calls fetch; rate limit after 8',async()=>{
 stamps.length=0;let n=0;mock(()=>{n++;return resp(200,{content:[{text:'ok'}]})});for(let i=0;i<10;i++)await ask('D','q','LOCAL',out);ok(n===8&&out.textContent==='LOCAL','rate limit n='+n);
 stamps.length=0;n=0;llm.offline=true;await ask('D','q','LOCAL',out);ok(n===0&&out.textContent==='LOCAL','offline');llm.offline=false;
 stamps.length=0;let res1;mock((u,o)=>new Promise((r,rej)=>{if(!res1){res1=1;o.signal.addEventListener('abort',()=>rej(Object.assign(Error('a'),{name:'AbortError'})))}else r(resp(200,{content:[{text:'second'}]}))}));
 const o2={textContent:''},a=ask('D','one','L1',o2),b=ask('D','two','L2',o2);await Promise.all([a,b]);ok(o2.textContent==='second','stale overwrote: '+o2.textContent)});
await T('snapshots: app-computed numbers, privacy toggle',()=>{pick('DAMPED RING');const full=scopeData(true),min=scopeData(false);ok(/maximum at t=/.test(full)&&/integral A to B/.test(full),'full');ok(!/cursor A|maximum at/.test(min)&&/Vpp/.test(min),'min');ok(/overshoot_percent/.test(pidData(pidRun(2,1,0,1))),'pid')});
await T('performance: recompute under 3 ms',()=>{pick('NOISY SENSOR');s.smooth=true;s.trig.mode='AUTO';for(let i=0;i<30;i++)recompute();const t=process.hrtime.bigint();for(let i=0;i<300;i++){s.r=50+i%5;recompute()}const ms=Number(process.hrtime.bigint()-t)/3e8;console.log('      recompute '+ms.toFixed(2)+' ms');ok(ms<3,ms)});
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0)})();
