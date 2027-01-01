// Run: node calcscope.test.js   (stubs the DOM and fetch; tests the page's real logic)
const vm=require('vm'),fs=require('fs');
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
global.document=P();global.window=P();global.Path2D=function(){return P()};global.requestAnimationFrame=()=>1;
vm.runInThisContext(fs.readFileSync(__dirname+'/engineering-units.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/circuit.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/component-catalog.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/signal-processing.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/cpu8.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/digital-logic.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/ml-workbench.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/control-systems.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/semiconductor-lab.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/ode-solver.js','utf8'));
vm.runInThisContext(fs.readFileSync(__dirname+'/laplace-transform.js','utf8'));
const html=fs.readFileSync(__dirname+'/index.html','utf8');vm.runInThisContext(/<script>([\s\S]*)<\/script>/.exec(html)[1]);
let pass=0,fail=0;const T=async(n,f)=>{try{await f();pass++;console.log('PASS ',n)}catch(e){fail++;console.log('FAIL ',n,'->',e.message)}};
const ok=(c,m)=>{if(!c)throw Error(m)},near=(a,b,t,m)=>ok(Math.abs(a-b)<=t,m+' got '+a+' expected '+b);
(async()=>{
await T('engineering SI-prefix parser converts accepted units to base SI values and rejects mismatches',()=>{
 const parse=CalcScopeUnits.parseEngineeringValue;
 near(parse('4.7 kΩ','Ω'),4700,1e-12,'kilo-ohm');near(parse('2.2 µF','F'),2.2e-6,1e-18,'microfarad');
 near(parse('10mH','H'),.01,1e-15,'millihenry');near(parse('5 V','V'),5,1e-12,'volt');
 near(parse('1 mA','A'),.001,1e-15,'milliampere');near(parse('100k','V/V'),100000,1e-8,'unitless gain prefix');
 near(parse('2 megohms','Ω'),2e6,1e-6,'textual mega-ohm');near(parse('1e3','Ω'),1000,1e-12,'scientific notation');
 for(const[value,unit]of[['','Ω'],['Infinity','V'],['1 kV','Ω'],['1 MΩ','F'],['1e999','A'],['1 mV','V/V']]){
  let rejected=false;try{parse(value,unit)}catch{rejected=true}ok(rejected,'invalid engineering value accepted: '+value+' '+unit);
 }
});
await T('digital gates, four-bit counter and sampled edge detector follow their truth tables',()=>{
 const gates={AND:[[false,false,false],[false,true,false],[true,false,false],[true,true,true]],OR:[[false,false,false],[false,true,true],[true,false,true],[true,true,true]],XOR:[[false,false,false],[false,true,true],[true,false,true],[true,true,false]],NAND:[[false,false,true],[false,true,true],[true,false,true],[true,true,false]],NOR:[[false,false,true],[false,true,false],[true,false,false],[true,true,false]],XNOR:[[false,false,true],[false,true,false],[true,false,false],[true,true,true]]};
 for(const [gate,rows] of Object.entries(gates))for(const [a,b,y] of rows)ok(CalcScopeDigitalLogic.evaluateGate(gate,a,b)===y,gate+' truth case failed');
 ok(CalcScopeDigitalLogic.evaluateGate('NOT',false)===true&&CalcScopeDigitalLogic.evaluateGate('NOT',true)===false,'NOT truth table failed');
 let count=0;for(let i=0;i<16;i++)count=CalcScopeDigitalLogic.nextCounter(count,4);ok(count===0,'four-bit counter did not wrap');
 const rise=CalcScopeDigitalLogic.clockEdgeDetector(0,true),held=CalcScopeDigitalLogic.clockEdgeDetector(rise.state,true),fall=CalcScopeDigitalLogic.clockEdgeDetector(held.state,false),nextRise=CalcScopeDigitalLogic.clockEdgeDetector(fall.state,true);
 ok(rise.output&&!held.output&&!fall.output&&nextRise.output,'sampled rising-edge pulse sequence failed');
 let rejected=false;try{CalcScopeDigitalLogic.nextCounter(16,4)}catch{rejected=true}ok(rejected,'out-of-range counter state accepted');
});
await T('control systems first-order feedback matches analytical poles and responses',()=>{
 const options={order:'first',gain:2,unityFeedback:true,timeConstant:.5,stopTime:5,samples:500,startHz:.1,stopHz:10,frequencyPoints:100};
 const result=CalcScopeControl.analyze(options);
 near(result.dcGain,2/3,1e-12,'closed-loop DC gain');near(result.poles[0].real,-6,1e-12,'closed-loop pole');
 near(result.step[result.step.length-1],2/3,.001,'unit-step steady state');
 near(result.impulse[0],4,1e-12,'unit impulse initial value');
 near(result.phaseMarginDegrees,120,.1,'interpolated phase margin');ok(result.gainMarginDb===Infinity,'first-order gain margin');
 const open=CalcScopeControl.analyze({...options,unityFeedback:false,startHz:1/(Math.PI),stopHz:2,frequencyPoints:10});
 near(open.magnitude[0],Math.SQRT2,1e-12,'open-loop magnitude at -3 dB corner');near(open.phaseDegrees[0],-45,1e-12,'open-loop phase at corner');
});
await T('control systems second-order feedback matches characteristic roots and steady state',()=>{
 const result=CalcScopeControl.analyze({order:'second',gain:3,unityFeedback:true,damping:.5,naturalFrequency:10,stopTime:2,samples:1000,startHz:.1,stopHz:100,frequencyPoints:101});
 near(result.dcGain,.75,1e-12,'closed-loop DC gain');ok(result.poles.length===2&&result.poles.every(pole=>Math.abs(pole.real+5)<1e-12&&Math.abs(Math.abs(pole.imaginary)-Math.sqrt(375))<1e-10),'closed-loop complex poles');
 near(result.step[result.step.length-1],.75,.002,'unit-step steady state');ok(result.stable,'stable feedback classification');ok(result.gainMarginDb===Infinity,'second-order gain margin');
});
await T('control systems validates model-specific parameters and numerical resolution',()=>{
 const base={order:'first',gain:2,unityFeedback:true,timeConstant:.5,stopTime:5,samples:500,startHz:.1,stopHz:10,frequencyPoints:100};
 let rejected=false;try{CalcScopeControl.analyze({...base,timeConstant:NaN})}catch{rejected=true}ok(rejected,'invalid active time constant accepted');
 rejected=false;try{CalcScopeControl.analyze({...base,stopHz:.01})}catch{rejected=true}ok(rejected,'reversed sweep accepted');
 rejected=false;try{CalcScopeControl.analyze({...base,stopTime:1000,samples:20})}catch(error){rejected=/Time step/.test(error.message)}ok(rejected,'undersampled response accepted');
});
await T('semiconductor diode follows Shockley I-V with reverse saturation and temperature response',()=>{
 const low=CalcScopeSemiconductor.diode({temperatureC:25,ideality:1.5,saturationCurrent:1e-12,minVolts:-.8,maxVolts:.8,points:121});
 const hot=CalcScopeSemiconductor.diode({temperatureC:100,ideality:1.5,saturationCurrent:1e-12,minVolts:-.8,maxVolts:.8,points:121});
 near(low.current[0],-1e-12,1e-20,'reverse saturation current');ok(low.current[low.current.length-1]>0&&low.current[60]===0,'forward/reverse diode polarity');
 ok(hot.thermalVoltage>low.thermalVoltage,'thermal voltage must increase with temperature');
});
await T('semiconductor BJT operating regions and beta current scaling are explicit',()=>{
 const opts={baseCurrent:5e-6,currentGain:100,saturationVoltage:.2,earlyVoltage:100,maxCollectorVoltage:5,points:101};
 const active=CalcScopeSemiconductor.bjt(opts),cutoff=CalcScopeSemiconductor.bjt({...opts,baseCurrent:0});
 const saturated=CalcScopeSemiconductor.bjt({...opts,maxCollectorVoltage:.1});
 ok(active.operatingRegion==='forward-active'&&cutoff.operatingRegion==='cutoff'&&saturated.operatingRegion==='saturation','BJT region classification');
 near(active.collectorCurrent[20],.000505,1e-12,'active collector current (A)');
});
await T('semiconductor NMOS curves distinguish cutoff, triode and saturation',()=>{
 const opts={gateVoltage:3,thresholdVoltage:1,transconductance:.02,channelLengthModulation:.02,supplyVoltage:5,points:101};
 const active=CalcScopeSemiconductor.nmos(opts),cutoff=CalcScopeSemiconductor.nmos({...opts,gateVoltage:.5});
 const triode=CalcScopeSemiconductor.nmos({...opts,supplyVoltage:.5});
 ok(active.operatingRegion==='saturation'&&cutoff.operatingRegion==='cutoff'&&triode.operatingRegion==='triode','MOSFET region classification');
 ok(active.drainCurrent[100]>active.drainCurrent[20]&&cutoff.drainCurrent[100]===0,'NMOS I-V curve');
});
await T('semiconductor CMOS inverter solves switching transfer and bounded power estimates',()=>{
 const result=CalcScopeSemiconductor.cmosInverter({supplyVoltage:5,nThreshold:1,pThreshold:1,nTransconductance:.02,pTransconductance:.02,channelLengthModulation:.02,loadCapacitancePf:10,toggleFrequencyHz:1e6,points:121});
 near(result.outputVoltage[0],5,1e-8,'logic-high output');near(result.outputVoltage[120],0,1e-8,'logic-low output');
 near(result.inputVoltage[60],2.5,1e-12,'switch midpoint input');near(result.outputVoltage[60],2.5,1e-8,'switch midpoint output');
 ok(result.delaySeconds>0&&result.averageDynamicPowerWatts>0&&result.maximumStaticPowerWatts>=0,'CMOS estimates');
});
await T('semiconductor models reject invalid point counts and supply/threshold combinations',()=>{
 let rejected=false;try{CalcScopeSemiconductor.diode({temperatureC:25,ideality:1.5,saturationCurrent:1e-12,minVolts:-.8,maxVolts:.8,points:10})}catch{rejected=true}ok(rejected,'invalid curve resolution accepted');
 rejected=false;try{CalcScopeSemiconductor.cmosInverter({supplyVoltage:1,nThreshold:1,pThreshold:.5,nTransconductance:.02,pTransconductance:.02,channelLengthModulation:0,loadCapacitancePf:10,toggleFrequencyHz:1e6,points:100})}catch{rejected=true}ok(rejected,'threshold above supply accepted');
});
await T('8-bit CPU executes arithmetic, memory transfers and output deterministically',()=>{
 const program=CalcScopeCPU8.assemble([
  {op:'LDI',register:0,value:7},{op:'LDI',register:1,value:5},{op:'ADD',destination:0,source:1},
  {op:'STORE',register:0,address:200},{op:'LOAD',register:2,address:200},{op:'OUT',register:2},{op:'HALT'}
 ]);
 const cpu=CalcScopeCPU8.createCpu(program),state=cpu.run();
 ok(state.halted&&state.cycles===7,'halt/cycle count');ok(state.registers[0]===12&&state.registers[2]===12,'register result');
 ok(state.memory[200]===12&&state.output.join(',')==='12','memory/output result');
 const reset=cpu.reset();ok(reset.pc===0&&reset.cycles===0&&reset.output.length===0&&reset.memory[200]===0,'reset state');
});
await T('8-bit CPU wraps arithmetic and takes the zero-flag branch',()=>{
 const overflow=CalcScopeCPU8.createCpu(CalcScopeCPU8.assemble([
  {op:'LDI',register:0,value:255},{op:'LDI',register:1,value:1},{op:'ADD',destination:0,source:1},{op:'HALT'}
 ])).run();
 ok(overflow.registers[0]===0&&overflow.zero&&overflow.carry,'8-bit overflow flags');
 const branch=CalcScopeCPU8.createCpu(CalcScopeCPU8.assemble([
  {op:'LDI',register:0,value:0},{op:'SUB',destination:0,source:0},{op:'JZ',address:12},
  {op:'LDI',register:1,value:99},{op:'OUT',register:0},{op:'HALT'}
 ])).run();
 ok(branch.registers[1]===0&&branch.output[0]===0,'JZ did not skip the load');
});
await T('8-bit CPU validates instruction operands and bounds execution',()=>{
 let rejected=false;try{CalcScopeCPU8.assemble([{op:'LDI',register:4,value:0}])}catch{rejected=true}ok(rejected,'invalid register accepted');
 rejected=false;try{CalcScopeCPU8.createCpu(CalcScopeCPU8.assemble([{op:'JMP',address:0}])).run(3)}catch{rejected=true}ok(rejected,'runaway program was not bounded');
});
await T('ML waveform classifier trains, validates and reports a confusion matrix',()=>{
 const options={task:'classification',samples:180,epochs:120,learningRate:.03,hiddenUnits:8,seed:42};
 const result=CalcScopeML.train(options),repeat=CalcScopeML.train(options);
 ok(result.accuracy>.8&&result.accuracy>result.baselineAccuracy+.4,'validation accuracy '+result.accuracy);
 ok(result.confusion.flat().reduce((sum,value)=>sum+value,0)===result.validationCount,'confusion total');
 ok(result.validationLoss[result.validationLoss.length-1]<result.validationLoss[0],'validation loss did not improve');
 ok(JSON.stringify(result.validationLoss)===JSON.stringify(repeat.validationLoss),'seed is not reproducible');
 ok(result.model.parameterCount===24*8+8+8*3+3,'serialized model parameter count');
 const prediction=CalcScopeML.predict(result.model,Array(24).fill(0));
 ok(prediction.task==='classification'&&result.model.classNames.includes(prediction.prediction),'model inference class');
 near(prediction.probabilities.reduce((sum,value)=>sum+value,0),1,1e-12,'inference probability sum');
});
await T('ML regression learns a known engineering relationship and compares to mean baseline',()=>{
 const result=CalcScopeML.train({task:'regression',samples:180,epochs:120,learningRate:.03,hiddenUnits:8,seed:42});
 ok(result.mse<result.baselineMse*.1,'regression MSE '+result.mse+' baseline '+result.baselineMse);
 ok(result.r2>.9&&result.mae<.12,'R2/MAE '+result.r2+'/'+result.mae);
 ok(Number.isFinite(CalcScopeML.predict(result.model,[.5]).prediction),'regression model inference');
});
await T('ML anomaly detector fits normal examples and reports held-out precision and recall',()=>{
 const options={task:'anomaly',samples:180,threshold:55,seed:42},result=CalcScopeML.train(options);
 ok(result.accuracy>.9&&result.precision>.9&&result.recall>.9,'anomaly metrics '+result.accuracy+'/'+result.precision+'/'+result.recall);
 ok(result.confusion.flat().reduce((sum,value)=>sum+value,0)===result.validationCount,'confusion total');
 ok(JSON.stringify(result.scores)===JSON.stringify(CalcScopeML.train(options).scores),'detector seed is not reproducible');
});
await T('ML workload and hyperparameter bounds reject unsafe or invalid training requests',()=>{
 let rejected=false;try{CalcScopeML.train({task:'classification',samples:600,epochs:200,learningRate:.03,hiddenUnits:16})}catch{rejected=true}ok(rejected,'excessive workload accepted');
 rejected=false;try{CalcScopeML.train({task:'classification',samples:20,epochs:10,learningRate:.03,hiddenUnits:8})}catch{rejected=true}ok(rejected,'undersized dataset accepted');
 rejected=false;try{CalcScopeML.train({task:'anomaly',samples:100,threshold:2})}catch{rejected=true}ok(rejected,'invalid detector threshold accepted');
});
await T('ML CSV import validates task schemas and trains on held-out engineering data',()=>{
 const lines=['x,y'];for(let i=0;i<30;i++){const x=-1+2*i/29;lines.push((i===0?'"'+x+'"':x)+','+(500000+100000*x))}
 const dataset=CalcScopeML.parseCsvDataset(lines.join('\n'),'regression');
 ok(dataset.length===30&&dataset[0].x.length===1,'regression CSV parse');
 const result=CalcScopeML.train({task:'regression',dataset,epochs:30,learningRate:.03,hiddenUnits:8,seed:42});
 ok(result.dataSource==='Imported CSV'&&result.trainCount===24&&result.validationCount===6,'imported dataset split/source');
 ok(result.observations.every(value=>value>=400000&&value<=600000)&&result.predictions.every(Number.isFinite),'regression targets were not restored to input units');
 const exportedPrediction=CalcScopeML.predict(result.model,[.5]).prediction;
 ok(Math.abs(exportedPrediction)>10000&&Math.abs(exportedPrediction)<1000000,'imported model prediction is not in original target units: '+exportedPrediction);
 const header=['label',...Array.from({length:24},(_,i)=>'f'+i)].join(',');
 const waveformRows=Array.from({length:30},(_,i)=>[(i%3===0?'Sine':i%3===1?'Square':'Triangle'),...Array(24).fill(String(i%3))].join(','));
 const waveform=CalcScopeML.parseCsvDataset([header,...waveformRows].join('\n'),'classification');
 ok(waveform[0].y===0&&waveform[1].y===1&&waveform[2].y===2&&waveform[0].x.length===24,'classification labels/features');
 const anomalyRows=Array.from({length:30},(_,i)=>[(i%2?'Anomaly':'Normal'),...Array(24).fill(String(i%2))].join(','));
 const anomaly=CalcScopeML.parseCsvDataset([header,...anomalyRows].join('\n'),'anomaly');
 ok(anomaly[0].y===0&&anomaly[1].y===1,'anomaly label map');
});
await T('ML inference rejects malformed models and feature vectors',()=>{
 const result=CalcScopeML.train({task:'regression',samples:60,epochs:20,learningRate:.03,hiddenUnits:4,seed:42});
 let rejected=false;try{CalcScopeML.predict(result.model,[])}catch{rejected=true}ok(rejected,'wrong feature count accepted');
 rejected=false;try{CalcScopeML.predict({...result.model,version:99},[0])}catch{rejected=true}ok(rejected,'unsupported model version accepted');
 rejected=false;try{CalcScopeML.predict({...result.model,weights:{...result.model.weights,input:[]}},[0])}catch{rejected=true}ok(rejected,'malformed weights accepted');
});
await T('ML CSV import rejects malformed headers, rows, numeric values and oversized text',()=>{
 const header=['label',...Array.from({length:24},(_,i)=>'f'+i)].join(',');
 const row=['Sine',...Array(24).fill('0.5')].join(',');
 const emptyLabel=['',...Array(24).fill('0.5')].join(',');
 for(const [csv,task] of [['x,z\n'+Array.from({length:30},()=> '1,2').join('\n'),'regression'],[header+'\n'+Array.from({length:29},()=>row).join('\n'),'classification'],[header+'\n'+Array.from({length:29},()=>row).join('\n')+'\n'+row.replace(',0.5',',NaN'),'classification'],[header+'\n'+Array.from({length:29},()=>row).join('\n')+'\n'+emptyLabel,'classification']]){
  let rejected=false;try{CalcScopeML.parseCsvDataset(csv,task)}catch{rejected=true}ok(rejected,'invalid CSV accepted');
 }
 let rejected=false;try{CalcScopeML.parseCsvDataset('x'.repeat(1000001),'regression')}catch{rejected=true}ok(rejected,'oversized CSV accepted');
});
await T('ML model comparison uses the same data source and enforces aggregate workload bounds',()=>{
 const options={task:'regression',samples:90,epochs:20,learningRate:.03,hiddenUnits:8,seed:42};
 const comparison=CalcScopeML.compare(options);
 ok(comparison.rows.map(row=>row.hiddenUnits).join(',')==='4,8,12','candidate sizes');
 ok(comparison.dataSource==='Synthetic'&&comparison.rows.every(row=>Number.isFinite(row.score)&&row.validationCount===18),'comparison output');
 let rejected=false;try{CalcScopeML.compare({task:'classification',samples:600,epochs:200,learningRate:.03,hiddenUnits:8})}catch(error){rejected=/workload/.test(error.message)}ok(rejected,'aggregate workload accepted');
 rejected=false;try{CalcScopeML.compare({task:'anomaly',samples:90,threshold:55})}catch(error){rejected=/classification and regression/.test(error.message)}ok(rejected,'anomaly comparison accepted');
});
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
await T('landing animation suspends when hidden and respects reduced motion',()=>{
 const oldDoc=global.document,oldRaf=global.requestAnimationFrame,oldCancel=global.cancelAnimationFrame,oldDraw=drawHero,oldMotion=heroMotion,oldHeroRaf=heroRaf;
 let active=false,draws=0;const queued=[],cancelled=[];
 global.document={hidden:false,body:{classList:{contains:name=>name==='in-scope'&&active}},addEventListener:()=>{}};
 global.requestAnimationFrame=fn=>{queued.push(fn);return queued.length};global.cancelAnimationFrame=id=>cancelled.push(id);drawHero=()=>draws++;heroRaf=null;heroMotion=true;
 try{
  startHero();ok(queued.length===1,'starts on landing');active=true;queued[0]();ok(heroRaf===null&&queued.length===1,'stops scheduling in workspace');
  active=false;startHero();const hiddenFrame=heroRaf;global.document.hidden=true;syncHeroVisibility();ok(heroRaf===null&&cancelled[0]===hiddenFrame,'cancels while tab hidden');
  global.document.hidden=false;syncHeroVisibility();ok(queued.length===3,'resumes when tab is visible');
  setHeroMotion(true);ok(heroRaf===null&&draws===1,'reduced motion draws one static frame');setHeroMotion(false);ok(heroRaf!==null,'motion preference change resumes');stopHero();
 }finally{global.document=oldDoc;global.requestAnimationFrame=oldRaf;global.cancelAnimationFrame=oldCancel;drawHero=oldDraw;heroMotion=oldMotion;heroRaf=oldHeroRaf}
});
// ---- LLM with mocked fetch ----
const out={textContent:''};key='sk-test';llm.offline=false;llm.prov='anthropic';llm.endpoint='https://api.anthropic.com/v1/messages';
let calls=[];const mock=(f)=>{global.fetch=async(u,o)=>{calls.push({u,o});return f(u,o)}};
const resp=(status,body)=>({ok:status<300,status,json:async()=>body});
await T('LLM success: parsed, sanitised, key only in header, data+question in prompt',async()=>{calls=[];stamps.length=0;mock(()=>resp(200,{content:[{type:'text',text:'Hello\u0007 world\n\n\n\nbye'}]}));
 await ask('DATA','why?','LOCAL',out);ok(out.textContent==='Hello world\n\nbye','text '+JSON.stringify(out.textContent));const c=calls[0];ok(c.o.headers['x-api-key']==='sk-test'&&!c.o.body.includes('sk-test'),'key placement');ok(c.o.body.includes('<data>')&&c.o.body.includes('why?'),'prompt');ok(c.o.redirect==='error'&&c.o.credentials==='omit','fetch hardening')});
await T('Gemini proxy needs no browser key and sends computed context only',async()=>{calls=[];stamps.length=0;llm.offline=false;llm.prov='gemini';llm.endpoint='https://calc.example.com/api/assistant';key='';mock((u,o)=>{calls.push({u,o});return resp(200,{text:'The supplied value is 2 V.'})});
 await ask('Computed voltage: 2 V','Explain this result.','LOCAL',out);ok(out.textContent==='The supplied value is 2 V.','Gemini response');const c=calls[0];ok(c.u===llm.endpoint&&!c.o.headers.Authorization&&!c.o.headers['x-api-key'],'browser must not send API credentials');ok(JSON.parse(c.o.body).prompt.includes('Computed voltage: 2 V'),'missing context');llm.prov='anthropic';llm.endpoint='https://api.anthropic.com/v1/messages';key='sk-test'});
await T('LLM HTTP 500 falls back without leaking key',async()=>{stamps.length=0;mock(()=>resp(500,{}));await ask('D','q','LOCAL',out);ok(out.textContent==='LOCAL'&&!out.textContent.includes('sk-test'),'fallback')});
await T('LLM timeout/abort and malformed reply fall back',async()=>{stamps.length=0;mock(()=>resp(200,{weird:1}));await ask('D','q','LOCAL',out);ok(out.textContent==='LOCAL','malformed');
 stamps.length=0;mock((u,o)=>new Promise((_,rej)=>o.signal.addEventListener('abort',()=>rej(Object.assign(Error('x'),{name:'AbortError'})))));const p=ask('D','q','LOCAL',out);ctl.abort();await p;ok(true)});
await T('blank chat input does not cancel an in-flight LLM answer',async()=>{stamps.length=0;let finish;mock((u,o)=>new Promise((resolve,reject)=>{finish=()=>resolve(resp(200,{content:[{text:'answer still arrives'}]}));o.signal.addEventListener('abort',()=>reject(Object.assign(Error('aborted'),{name:'AbortError'})))}));
 const pending=ask('D','valid question','LOCAL',out);await ask('D','  ','LOCAL',out);finish();ok(await pending==='answer still arrives','valid answer was cancelled')});
await T('newer request supersedes older; offline never calls fetch; rate limit after 8',async()=>{
 stamps.length=0;let n=0;mock(()=>{n++;return resp(200,{content:[{text:'ok'}]})});for(let i=0;i<10;i++)await ask('D','q','LOCAL',out);ok(n===8&&out.textContent==='LOCAL','rate limit n='+n);
 stamps.length=0;n=0;llm.offline=true;await ask('D','q','LOCAL',out);ok(n===0&&out.textContent==='LOCAL','offline');llm.offline=false;
 stamps.length=0;let res1;mock((u,o)=>new Promise((r,rej)=>{if(!res1){res1=1;o.signal.addEventListener('abort',()=>rej(Object.assign(Error('a'),{name:'AbortError'})))}else r(resp(200,{content:[{text:'second'}]}))}));
 const o2={textContent:''},a=ask('D','one','L1',o2),b=ask('D','two','L2',o2);await Promise.all([a,b]);ok(o2.textContent==='second','stale overwrote: '+o2.textContent)});
await T('snapshots: app-computed numbers, privacy toggle',()=>{pick('DAMPED RING');const full=scopeData(true),min=scopeData(false);ok(/maximum at t=/.test(full)&&/integral A to B/.test(full),'full');ok(!/cursor A|maximum at/.test(min)&&/Vpp/.test(min),'min');ok(/overshoot_percent/.test(pidData(pidRun(2,1,0,1))),'pid')});
await T('performance: recompute under 3 ms',()=>{pick('NOISY SENSOR');s.smooth=true;s.trig.mode='AUTO';for(let i=0;i<30;i++)recompute();const t=process.hrtime.bigint();for(let i=0;i<300;i++){s.r=50+i%5;recompute()}const ms=Number(process.hrtime.bigint()-t)/3e8;console.log('      recompute '+ms.toFixed(2)+' ms');ok(ms<3,ms)});
// ---- RLC lab ----
const Q=(R,L=10,C=100,V=5)=>rlcParams({R,L,C,V});
await T('RLC regimes classified (Rcrit = 2*sqrt(L/C) = 20 ohm for 10 mH / 100 uF)',()=>{ok(Q(10).regime==='UNDERDAMPED'&&Q(20).regime==='CRITICALLY DAMPED'&&Q(100).regime==='OVERDAMPED','regimes');near(Q(10).z,.5,1e-12,'zeta');near(Q(10).w0,1000,1e-9,'omega0')});
await T('closed-form v_C satisfies LC v\'\' + RC v\' + v = V in all regimes (grid fine enough to resolve the fast pole)',()=>{for(const R of[10,20,100,1,500]){const q=Q(R),span=rlcSpan(q),n=200001,dt=span/(n-1),v=new Float64Array(n);for(let k=0;k<n;k++)v[k]=rlcV(q,k*dt);
 const d1=E.deriv(v,dt),d2=E.deriv(d1,dt),skip=q.z>1?10/(q.a+Math.sqrt(q.a*q.a-q.w0*q.w0)):0,k0=Math.max(5,Math.ceil(skip/dt));let w=0;for(let k=k0;k<n-5;k++)w=Math.max(w,Math.abs(q.L*q.C*d2[k]+q.R*q.C*d1[k]+v[k]-q.V));ok(w<1e-5*q.V,'R='+R+' residual '+w)}});
await T('initial conditions v(0)=0, i(0)=0, final value V',()=>{for(const R of[10,20,100]){const q=Q(R),d=rlcCurves(q,rlcSpan(q)*2,4001);near(d.y[0][0],0,1e-12,'v0');{const e=rlcCurves(q,1e-7,5);near(e.y[1][1],q.V/q.L*e.dt,q.V/q.L*e.dt*.02,'i(t)~V t/L, so i(0)=0')}near(d.y[0][4000],q.V,.001*q.V,'final')}});
await T('regimes join continuously at zeta = 1',()=>{const Rc=2*Math.sqrt(.01/1e-4);for(const t of[1e-4,5e-4,2e-3])for(const f of[1-1e-5,1+1e-5])near(rlcV(Q(Rc*f),t),rlcV(Q(Rc),t),1e-4,'t='+t)});
await T('numeric i = C dv/dt matches the analytic current (underdamped)',()=>{const q=Q(10),wd=q.w0*Math.sqrt(1-q.z*q.z),d=rlcCurves(q,rlcSpan(q),8001);for(const k of[200,900,2000,4000]){const t=k*d.dt,exact=q.V/(q.L*wd)*Math.exp(-q.a*t)*Math.sin(wd*t);near(d.y[1][k],exact,Math.abs(exact)*2e-3+1e-9,'t='+t)}});
await T('overshoot: measured matches 100*exp(-pi*zeta/sqrt(1-zeta^2)); first peak at pi/omega_d',()=>{const q=Q(10),m=rlcMetrics(q);near(m.os,m.osF,.2,'overshoot');near(m.osF,16.3,.1,'16.3%');ok(m.ex.length>=2,'extrema');near(m.ex[0][0],m.tp,m.tp*1e-3,'peak time')});
await T('overdamped and critical: no overshoot, no extrema; slow pole sets the span',()=>{for(const R of[20,100]){const m=rlcMetrics(Q(R));ok(m.os<.01&&m.ex.length===0,'R='+R+' os '+m.os)}const q=Q(100),r=Math.sqrt(q.a*q.a-q.w0*q.w0);near(rlcSpan(q),5/(q.a-r),5/(q.a-r)*1e-6,'span uses slow pole')});
await T('integral of v_C grows with slope V once settled',()=>{const q=Q(10),d=rlcCurves(q,rlcSpan(q)*3,6001),n=6000,k=Math.floor(n/2);near((d.y[2][n]-d.y[2][k])/((n-k)*d.dt),q.V,.01*q.V,'slope')});
await T('slider/number input is clamped and the page survives extreme parameters',()=>{setParam('R',1e9);ok(RLC.R===1000,'clamp hi');setParam('R',-5);ok(RLC.R===.1,'clamp lo');
 for(const[R,L,C]of[[.1,.1,.1],[1000,1000,1000],[.1,1000,.1],[1000,.1,1000],[20,10,100],[10,10,100]]){RLC.R=R;RLC.L=L;RLC.C=C;rlcRefresh();const m=rlc.m;ok(isFinite(m.span)&&m.span>0&&isFinite(m.os)&&rlc.view.every(isFinite),'finite R,L,C='+[R,L,C]);rlcDraw()}
 RLC.R=10;RLC.L=10;RLC.C=100;rlcRefresh()});
await T('pan/zoom changes view and turns auto-fit off; fit restores it',()=>{rlc.auto=true;rlcRefresh();const v0=rlc.view.slice();rlcView(.5,v0[1]/2,0,1,1);ok(!rlc.auto&&rlc.view[1]-rlc.view[0]<(v0[1]-v0[0])*.51,'zoom');rlcFit();rlc.auto=true;near(rlc.view[1],v0[1],1e-12,'refit')});
await T('RLC snapshot carries app-computed numbers',()=>{rlcRefresh();const s=rlcData();ok(/zeta: 0\.500/.test(s)&&/regime: UNDERDAMPED/.test(s)&&/overshoot_measured_percent/.test(s)&&/settling_time_2pct/.test(s),s)});
await T('RC analytical response: tau, 63.2% point and steady-state',()=>{const R=1000,C=1e-3,tau=R*C,V=5;near(rcResponse(R,C,tau,V),V*(1-Math.exp(-1)),1e-10,'at one tau');near(rcResponse(R,C,10*tau,V),V*(1-Math.exp(-10)),1e-10,'at 10 tau');near(rcResponse(R,C,0,V),0,1e-12,'initial value')});
await T('RL analytical response: tau, final current and inductor voltage',()=>{const R=100,L=.1,V=10,tau=L/R;near(rlResponse(R,L,tau,V),V/R*(1-Math.exp(-1)),1e-10,'at one tau');near(rlResponse(R,L,10*tau,V),V/R*(1-Math.exp(-10)),1e-10,'steady approach');near(rlResponse(R,L,0,V),0,1e-12,'initial current')});
await T('analog DC solver: resistor-divider node voltage and branch current match KCL',()=>{
 const parts=[{id:'v',type:'vsource',value:5},{id:'r1',type:'resistor',value:1000},{id:'r2',type:'resistor',value:1000},{id:'g',type:'ground'}];
 const wires=[['v',0,'r1',0],['r1',1,'r2',0],['r2',1,'g',0],['v',1,'g',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const result=CalcScopeCircuit.solveDc({components:parts,wires});
 near(result.components.r1.voltage,2.5,1e-10,'R1 voltage');near(result.components.r1.current,.0025,1e-10,'R1 current');
 near(result.components.r2.voltage,2.5,1e-10,'R2 voltage');near(result.components.v.current,-.0025,1e-10,'source current sign');
 ok(result.maxKclResidualA<1e-12,'divider KCL residual '+result.maxKclResidualA);
 for(const[node,residual]of Object.entries(result.nodeKclResiduals))near(residual,0,1e-12,node+' KCL residual');
});
await T('finite-gain schematic op-amp supports closed-loop DC, AC and transient analysis',()=>{
 const parts=[{id:'v',type:'vsource',value:1},{id:'rin',type:'resistor',value:10000},{id:'rf',type:'resistor',value:100000},{id:'u',type:'opamp',value:100000},{id:'g',type:'ground'}];
 const wires=[['v',0,'rin',0],['rin',1,'u',1],['u',0,'g',0],['u',2,'rf',0],['rf',1,'u',1],['v',1,'g',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const schematic={components:parts,wires},dc=CalcScopeCircuit.solveDc(schematic);
 near(dc.components.u.voltage,-9.99,.02,'inverting amplifier DC output');
 ok(dc.maxKclResidualA<1e-10,'op-amp output KCL residual '+dc.maxKclResidualA);
 const ac=CalcScopeCircuit.solveAc(schematic,1000);
 near(ac.components.u.voltage.magnitude,Math.abs(dc.components.u.voltage),.02,'inverting amplifier AC gain');
 const transient=CalcScopeCircuit.solveTransient(schematic,{stopTime:.01,steps:20});
 near(transient.components.u.voltage[19],dc.components.u.voltage,.02,'inverting amplifier transient output');
 let rejected=false;try{CalcScopeCircuit.validateSchematic({components:[{id:'u',type:'opamp',value:0}],wires:[]})}catch(error){rejected=/open-loop gain/.test(error.message)}ok(rejected,'invalid op-amp open-loop gain accepted');
 rejected=false;try{CalcScopeCircuit.validateSchematic({components:[{id:'u',type:'opamp',value:1000},{id:'g',type:'ground'}],wires:[{from:{component:'u',pin:3},to:{component:'g',pin:0}}]})}catch(error){rejected=/invalid or missing terminal/.test(error.message)}ok(rejected,'nonexistent op-amp pin accepted');
});
await T('analog DC solver models an un-loaded RC node as zero current and a charged capacitor',()=>{
 const parts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:1000},{id:'c',type:'capacitor',value:1e-6},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const wires=[['v',0,'r',0],['r',1,'c',0],['c',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const result=CalcScopeCircuit.solveDc({components:parts,wires});near(result.components.r.current,0,1e-12,'open-cap steady current');near(result.components.c.voltage,5,1e-10,'steady capacitor voltage');
});
await T('analog AC solver matches the RC low-pass cutoff phasor',()=>{
 const parts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:1000},{id:'c',type:'capacitor',value:1e-6},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const wires=[['v',0,'r',0],['r',1,'c',0],['c',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const frequency=1/(2*Math.PI*1000*1e-6),result=CalcScopeCircuit.solveAc({components:parts,wires},frequency);
 near(result.nodeVoltages.N2.magnitude,5/Math.sqrt(2),1e-9,'cutoff output magnitude');
 near(result.nodeVoltages.N2.phaseDegrees,-45,1e-8,'cutoff output phase');
 near(result.components.r.current.real,result.components.c.current.real,1e-12,'series current real part');
 near(result.components.r.current.imaginary,result.components.c.current.imaginary,1e-12,'series current imaginary part');
 const rlParts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:1000},{id:'l',type:'inductor',value:.01},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const rlWires=[['v',0,'r',0],['r',1,'l',0],['l',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const rlResult=CalcScopeCircuit.solveAc({components:rlParts,wires:rlWires},1000/(2*Math.PI*.01));
 near(rlResult.nodeVoltages.N2.magnitude,5/Math.sqrt(2),1e-9,'RL cutoff output magnitude');
 near(rlResult.nodeVoltages.N2.phaseDegrees,45,1e-8,'RL cutoff output phase');
const sweep=CalcScopeCircuit.solveAcSweep({components:parts,wires},{startHz:frequency/100,stopHz:frequency*100,points:101});
near(sweep.frequencies[50],frequency,1e-9,'log sweep center frequency');near(sweep.nodeVoltages.N2[50].magnitude,5/Math.sqrt(2),1e-9,'sweep cutoff magnitude');
near(sweep.nodeVoltages.N2[50].phaseDegrees,-45,1e-8,'sweep cutoff phase');ok(sweep.nodeVoltages.N2[0].magnitude>sweep.nodeVoltages.N2[100].magnitude,'RC low-pass sweep direction');
 let rejected=false;try{CalcScopeCircuit.solveAc({components:parts,wires},0)}catch(error){rejected=/frequency/.test(error.message)}ok(rejected,'zero AC frequency accepted');
rejected=false;try{CalcScopeCircuit.solveAcSweep({components:parts,wires},{startHz:1,stopHz:1,points:20})}catch(error){rejected=/start frequency/.test(error.message)}ok(rejected,'invalid AC sweep range accepted');
rejected=false;try{CalcScopeCircuit.solveAcSweep({components:parts,wires},{startHz:1,stopHz:10,points:201})}catch(error){rejected=/2 to 200/.test(error.message)}ok(rejected,'excessive sweep points accepted');
const largeComponents=[{id:'g',type:'ground'}],largeWires=[];
for(let i=0;i<29;i++){largeComponents.push({id:'v'+i,type:'vsource',value:1});largeWires.push({from:{component:'v'+i,pin:1},to:{component:'g',pin:0}})}
rejected=false;try{CalcScopeCircuit.solveAcSweep({components:largeComponents,wires:largeWires},{startHz:1,stopHz:10,points:200})}catch(error){rejected=/workload/.test(error.message)}ok(rejected,'oversized sweep matrix workload accepted');
});
await T('transient RC solver matches the analytical step response and settles',()=>{
 const parts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:1000},{id:'c',type:'capacitor',value:1e-6},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const wires=[['v',0,'r',0],['r',1,'c',0],['c',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const result=CalcScopeCircuit.solveTransient({components:parts,wires},{stopTime:.01,steps:1000}),tau=.001,k=99;
 near(result.times[k],tau,1e-12,'time at one tau');near(result.components.c.voltage[k],5*(1-Math.exp(-1)),.01,'RC capacitor at tau');
 near(result.components.c.voltage[999],5,.001,'RC final voltage');ok(result.integrationMethod==='backward Euler'&&result.components.c.current[0]>0,'method/initial current');
});
await T('transient RL solver matches the analytical current and bounds bad requests',()=>{
 const parts=[{id:'v',type:'vsource',value:10},{id:'r',type:'resistor',value:100},{id:'l',type:'inductor',value:.1},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const wires=[['v',0,'r',0],['r',1,'l',0],['l',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const result=CalcScopeCircuit.solveTransient({components:parts,wires},{stopTime:.01,steps:1000});
 near(result.components.l.current[99],.1*(1-Math.exp(-1)),.001,'RL current at tau');near(result.components.l.current[999],.1,.001,'RL final current');
 let rejected=false;try{CalcScopeCircuit.solveTransient({components:parts,wires},{stopTime:.01,steps:1001})}catch(error){rejected=/steps/.test(error.message)}ok(rejected,'excessive steps accepted');
 const largeComponents=[{id:'g',type:'ground'}],largeWires=[];
 for(let i=0;i<20;i++){largeComponents.push({id:'v'+i,type:'vsource',value:1});largeWires.push({from:{component:'v'+i,pin:1},to:{component:'g',pin:0}})}
 rejected=false;try{CalcScopeCircuit.solveTransient({components:largeComponents,wires:largeWires},{stopTime:1,steps:1000})}catch(error){rejected=/workload/.test(error.message)}ok(rejected,'oversized matrix workload accepted');
});
await T('transient RLC netlist follows the underdamped analytical capacitor response',()=>{
const parts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:10},{id:'l',type:'inductor',value:.01},{id:'c',type:'capacitor',value:1e-4},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
const wires=[['v',0,'r',0],['r',1,'l',0],['l',1,'c',0],['c',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
const result=CalcScopeCircuit.solveTransient({components:parts,wires},{stopTime:.01,steps:1000}),t=.003,k=Math.round(t/result.timeStep)-1;
const alpha=10/(2*.01),wd=Math.sqrt(1/(.01*1e-4)-alpha*alpha);
const expected=5*(1-Math.exp(-alpha*t)*(Math.cos(wd*t)+alpha/wd*Math.sin(wd*t)));
near(result.components.c.voltage[k],expected,.02,'RLC capacitor response');
});
await T('analog DC solver treats an ideal inductor as a short and rejects ungrounded networks',()=>{
 const parts=[{id:'v',type:'vsource',value:5},{id:'r',type:'resistor',value:1000},{id:'l',type:'inductor',value:.01},{id:'g1',type:'ground'},{id:'g2',type:'ground'}];
 const wires=[['v',0,'r',0],['r',1,'l',0],['l',1,'g1',0],['v',1,'g2',0]].map(([a,pa,b,pb])=>({from:{component:a,pin:pa},to:{component:b,pin:pb}}));
 const result=CalcScopeCircuit.solveDc({components:parts,wires});near(result.components.l.voltage,0,1e-12,'inductor DC voltage');near(result.components.l.current,.005,1e-10,'inductor current');
 let rejected=false;try{CalcScopeCircuit.solveDc({components:[{id:'r',type:'resistor',value:1000}],wires:[]})}catch(error){rejected=/ground/.test(error.message)}ok(rejected,'ungrounded circuit accepted');
 rejected=false;try{CalcScopeCircuit.solveDc({components:[{id:'v',type:'vsource',value:5},{id:'c',type:'capacitor',value:1e-6},{id:'g1',type:'ground'},{id:'g2',type:'ground'}],wires:[{from:{component:'v',pin:1},to:{component:'g1',pin:0}},{from:{component:'c',pin:1},to:{component:'g2',pin:0}}]})}catch(error){rejected=/singular or floating/.test(error.message)}ok(rejected,'floating capacitor node accepted');
 rejected=false;try{CalcScopeCircuit.validateSchematic({components:[{id:'r',type:'resistor',value:0}],wires:[]})}catch(error){rejected=/greater than zero/.test(error.message)}ok(rejected,'zero-ohm passive accepted');
});
await T('component catalog covers the listed device families and all 19 engineering-reference fields',()=>{
 const names=new Set(CalcScopeCatalog.entries.map(item=>item.name));
 for(const name of ['Fixed resistors','Thermistors (NTC and PTC)','Ceramic capacitors (C0G, X7R, X5R, Y5V)','Toroidal inductors','Power transformers','Zener diodes','Bipolar junction transistor (NPN)','SCR','Operational amplifiers','DDR SDRAM','Buck converters','Barometric sensors','LiDAR sensors','Isolation amplifiers','Photointerrupters','Brushless DC motors','TVS diodes','Phase-locked loops','E-paper displays','USB connectors','FinFETs'])ok(names.has(name),'missing catalog family '+name);
 const keys=['classification','electricalSymbol','physicalAppearance','schematicSymbol','pinConfiguration','operatingPrinciple','equations','equivalentCircuit','electricalCharacteristics','frequencyResponse','voltageCurrentLimits','powerDissipation','simulationModel','spiceImplementation','applications','failureModes','exampleCircuits','practicalCalculations','datasheetSpecifications'];
 const expected={'Resistors':24,'Capacitors':18,'Inductors':14,'Transformers':11,'Diodes':18,'Transistors':13,'Thyristors':7,'Analog ICs':13,'Digital ICs':20,'Processing ICs':12,'Memory ICs':13,'Power Electronics':22,'Environmental Sensors':10,'Motion and Position Sensors':12,'Electrical Sensors':7,'Optical Sensors':7,'Electromechanical Components':20,'Protection and Safety':16,'Communication and RF':22,'Timing and Frequency':12,'Display and Human Interface':14,'PCB and Interconnection':20,'Semiconductor Fabrication and Device Structures':18};
 ok(CalcScopeCatalog.entries.length===343,'catalog family count '+CalcScopeCatalog.entries.length);
 ok(CalcScopeCatalog.categories.length===23,'catalog category count '+CalcScopeCatalog.categories.length);
 for(const category of CalcScopeCatalog.categories)ok(category.count===expected[category.name],'incorrect count for '+category.name+': '+category.count);
 for(const item of CalcScopeCatalog.entries)for(const key of keys)ok(typeof item[key]==='string'&&item[key].length>0,item.name+' missing '+key);
 ok(CalcScopeCatalog.search('NTC').some(item=>item.name.includes('Thermistor')),'search by family subtype');
 ok(CalcScopeCatalog.search('USB','PCB and Interconnection').some(item=>item.name==='USB connectors'),'category filter');
 ok(!CalcScopeCatalog.entries.find(item=>item.name==='Zero-ohm resistors').idealType,'zero-ohm part must not be inserted into a solver that rejects zero resistance');
});
await T('every unsupported catalog family has a bounded generic schematic terminal count',()=>{
 const unsupported=CalcScopeCatalog.entries.filter(item=>!item.idealType);
 ok(unsupported.length>0,'reference-only catalog entries expected');
 for(const item of unsupported)ok(Number.isInteger(item.genericPinCount)&&item.genericPinCount>=1&&item.genericPinCount<=12,item.name+' invalid generic terminal count');
 const block={id:'u1',type:'reference',catalogFamily:unsupported[0].name,referencePinCount:unsupported[0].genericPinCount};
 const validated=CalcScopeCircuit.validateSchematic({components:[block],wires:[]});
 ok(validated.pins.get('u1')===block.referencePinCount,'reference pin count not preserved');
 let message='';try{CalcScopeCircuit.solveDc({components:[block],wires:[]})}catch(error){message=error.message}
 ok(/reference-only/.test(message)&&/no DC simulation model/.test(message),'reference block should fail DC analysis clearly: '+message);
 let rejected=false;try{CalcScopeCircuit.validateSchematic({components:[{id:'u2',type:'reference',referencePinCount:13}],wires:[]})}catch(error){rejected=/1–12 generic terminals/.test(error.message)}
 ok(rejected,'invalid reference terminal count accepted');
});
// ---- RLCSignal class (a) ----
await T('RLCSignal: zeta=(R/2)sqrt(C/L), w0=1/sqrt(LC), regime strings, roots',()=>{const s=new RLCSignal(10,.01,1e-4);near(s.zeta,.5,1e-12,'zeta');near(s.w0,1000,1e-9,'w0');near(s.wd,1000*Math.sqrt(.75),1e-9,'wd');ok(s.regime==='Underdamped','regime');
 ok(new RLCSignal(20,.01,1e-4).regime==='Critically damped'&&new RLCSignal(100,.01,1e-4).regime==='Overdamped','others');const o=new RLCSignal(100,.01,1e-4),[s1,s2]=o.roots;near(s1*s2,o.w0*o.w0,1e-3,'s1*s2=w0^2');ok(s1<0&&s2<0,'stable roots')});
await T('RLCSignal: unit step starts at 0 and settles at 1 in every regime',()=>{for(const R of[1,10,20,100,900]){const s=new RLCSignal(R,.01,1e-4);near(s.response(0),0,1e-12,'v0');near(s.response(-1),0,0,'t<0');near(s.response(40/Math.min(s.sigma,s.w0*s.w0/(s.sigma+Math.sqrt(Math.max(0,s.sigma**2-s.w0**2))))),1,1e-6,'R='+R)}});
await T('RLCSignal: analytic derivative = numeric derivative of response; analytic integral = cumulative numeric integral (all regimes)',()=>{for(const R of[10,20,100]){const s=new RLCSignal(R,.01,1e-4),n=4001,span=rlcSpan(rlcParams({R,L:10,C:100,V:1})),dt=span/(n-1),v=new Float64Array(n);for(let k=0;k<n;k++)v[k]=s.response(k*dt);
 const d=E.deriv(v,dt),I=E.cumInt(v,dt);let ed=0,ei=0;for(let k=3;k<n-3;k++){ed=Math.max(ed,Math.abs(d[k]-s.derivative(k*dt))/s.w0);ei=Math.max(ei,Math.abs(I[k]-s.integral(k*dt))/span)}ok(ed<2e-3,'R='+R+' derivative '+ed);ok(ei<2e-5,'R='+R+' integral '+ei)}});
await T('RLCSignal is extendable (subclass overrides a method)',()=>{class Scaled extends RLCSignal{response(t){return 2*super.response(t)}}const s=new Scaled(10,.01,1e-4);near(s.response(.002),2*new RLCSignal(10,.01,1e-4).response(.002),1e-12,'override');ok(s.regime==='Underdamped','inherits')});
// ---- 3D surface maths + drawing ----
await T('3D surface: overshoot matches exp formula; settling estimate tracks the measured value; draw smoke',()=>{near(s3val(10,.01,1e-4,'os'),16.30,.05,'16.3%');ok(s3val(100,.01,1e-4,'os')===0,'over');
 const est=s3val(10,.01,1e-4,'ts'),meas=rlcMetrics(rlcParams({R:10,L:10,C:100,V:5})).ts;ok(Math.abs(est-meas)/meas<.3,'est '+est+' meas '+meas);
 for(const m of['os','ts']){s3.on=true;s3.metric=m;s3Draw();s3.yaw+=.5;s3Draw()}s3.on=false});
// ---- on-device LLM: graceful fallback when WebGPU is missing (as in most test/headless/old browsers) ----
await T('on-device provider falls back to local analysis when WebGPU is unavailable, without any network call',async()=>{const o={textContent:''};llm.offline=false;llm.prov='local';llm.model='Qwen2.5-0.5B-Instruct-q4f16_1-MLC';key='';stamps.length=0;let n=0;global.fetch=async()=>{n++;return{ok:true}};
 await ask('D','why?','LOCAL',o);ok(o.textContent==='LOCAL'&&n===0,'fallback n='+n);llm.prov='anthropic';llm.offline=true});
await T('2D graph calculates and plots an independently anchored derivative and integral',()=>{const h=.01,df=graphDerivative(x=>x*x*x,.5,h),ys=Float64Array.from({length:201},(_,i)=>-1+i*.01),F=graphIntegralValues(ys,.01,-1);
 near(df,0.75+h*h,1e-12,'centered derivative');near(F.values[0],.5,1e-12,'integral at -1');near(F.values[100],0,1e-12,'integral at zero');near(F.values[200],.5,1e-12,'integral at 1');ok(F.anchoredAtZero,'zero anchor');
 const edge=graphIntegralValues([1,1,1],.5,2);ok(!edge.anchoredAtZero,'outside-view anchor');near(edge.values[2],1,1e-12,'edge integral')});
await T('safe graph expressions accept arbitrary single-variable names for parametric and polar curves',()=>{
 const time=compileFunction('cos(t)',['t']),surface=compileFunction('x+y',['x','y']);
 near(time(0),1,1e-12,'t maps to the first variable');near(time(Math.PI),-1,1e-12,'parameter mapping');near(surface(2,3),5,1e-12,'x/y parsing unchanged');
});
await T('finite-window Laplace transform matches constant and exponential analytical integrals',()=>{
 const constant=CalcScopeLaplace.transform(()=>1,{timeMax:5,sMin:0,sMax:2,timeSamples:2000,sPoints:11});
 near(constant.values[0],5,1e-12,'constant at s=0');near(constant.values[5],1-Math.exp(-5),1e-6,'constant at s=1');
 const exponential=CalcScopeLaplace.transform(t=>Math.exp(-2*t),{timeMax:5,sMin:0,sMax:2,timeSamples:2000,sPoints:11});
 near(exponential.values[0],(1-Math.exp(-10))/2,3e-6,'decay at s=0');near(exponential.values[10],(1-Math.exp(-20))/4,3e-6,'decay at s=2');
 let rejected=false;try{CalcScopeLaplace.transform(()=>NaN,{timeMax:5,sMin:0,sMax:2,timeSamples:100,sPoints:10})}catch{rejected=true}ok(rejected,'non-finite signal accepted');
 rejected=false;try{CalcScopeLaplace.transform(()=>1,{timeMax:5,sMin:0,sMax:2,timeSamples:2000,sPoints:1000})}catch{rejected=true}ok(rejected,'workload limit was not enforced');
});
await T('AM and FM modulators generate the defined tone formulas and enforce Nyquist bounds',()=>{
 const options={carrierFrequency:100,messageFrequency:10,sampleRate:1000,samples:512};
 const am=CalcScopeSignal.modulateTone({...options,mode:'am',modulationIndex:.5});
 const fm=CalcScopeSignal.modulateTone({...options,mode:'fm',modulationIndex:2});
 for(const i of [0,1,13,128,511]){
  near(am.modulated[i],(1+.5*am.message[i])*Math.sin(2*Math.PI*100*i/1000),1e-12,'AM sample '+i);
  near(fm.modulated[i],Math.sin(2*Math.PI*100*i/1000+2*fm.message[i]),1e-12,'FM sample '+i);
 }
 near(fm.peakDeviation,20,1e-12,'peak frequency deviation');
 let rejected=false;try{CalcScopeSignal.modulateTone({...options,mode:'am',carrierFrequency:490,messageFrequency:20,modulationIndex:.5})}catch{rejected=true}ok(rejected,'aliased AM sideband accepted');
 rejected=false;try{CalcScopeSignal.modulateTone({...options,mode:'fm',carrierFrequency:10,modulationIndex:2})}catch{rejected=true}ok(rejected,'nonpositive FM instantaneous frequency accepted');
 rejected=false;try{CalcScopeSignal.modulateTone({...options,mode:'fm',carrierFrequency:400,messageFrequency:40,modulationIndex:2})}catch{rejected=true}ok(rejected,'FM Carson-band edge exceeded Nyquist');
});
await T('ODE solver matches exponential and logistic analytical references and compares methods',()=>{
 const options={model:'exponential',method:'euler',initialValue:1,rate:1,duration:1,steps:10},euler=CalcScopeODE.solve(options),midpoint=CalcScopeODE.solve({...options,method:'midpoint'}),rk4=CalcScopeODE.solve({...options,method:'rk4'});
 near(euler.exact[10],Math.E,1e-12,'exponential exact reference');ok(euler.maximumError>midpoint.maximumError&&midpoint.maximumError>rk4.maximumError,'higher-order methods should improve error');
 const logistic=CalcScopeODE.solve({model:'logistic',method:'rk4',initialValue:1,rate:.8,capacity:10,duration:5,steps:500});
 near(logistic.exact[500],10/(1+9*Math.exp(-4)),1e-12,'logistic exact solution');ok(logistic.maximumError<1e-7,'logistic RK4 accuracy');
});
await T('ODE solver handles harmonic oscillator state and rejects invalid or divergent integrations',()=>{
 const result=CalcScopeODE.solve({model:'oscillator',method:'rk4',initialValue:2,initialVelocity:.5,angularFrequency:3,duration:2,steps:400});
 near(result.exact[0],2,1e-12,'oscillator initial position');near(result.exact[400],2*Math.cos(6)+.5/3*Math.sin(6),1e-12,'oscillator analytical position');
 ok(result.maximumError<1e-7&&result.velocity.length===401,'oscillator RK4 trace');
 let rejected=false;try{CalcScopeODE.solve({model:'logistic',method:'rk4',initialValue:0,rate:1,capacity:10,duration:1,steps:20})}catch{rejected=true}ok(rejected,'invalid logistic initial condition');
 rejected=false;try{CalcScopeODE.solve({model:'exponential',method:'euler',initialValue:1,rate:20,duration:1000,steps:10})}catch(error){rejected=/diverged|range/.test(error.message)}ok(rejected,'divergent integration accepted');
});
await T('3D graph supports partial-integral surfaces and rejects incomplete volume integrals',()=>{const f=(x,y)=>x+y;near(graphPartialIntegralX(f,1,2,-2,2),2.5,1e-12,'integral in x');near(graphPartialIntegralY(f,1,2,-2,2),4,1e-12,'integral in y');
 near(graphDoubleIntegral(()=>1,-1,1,-2,2),8,1e-12,'volume');ok(Number.isNaN(graphDoubleIntegral(x=>x<0?NaN:1,-1,1,-1,1)),'undefined region was silently omitted')});
await T('guided 2D examples compare tangent formulas and Riemann sums with exact integrals',()=>{near(GRAPH_EXAMPLES.sin.df(Math.PI),-1,1e-12,'exact sine derivative');near(GRAPH_EXAMPLES.sin.F(Math.PI/2),1,1e-12,'exact sine primitive');
 near(graphRiemannApprox(x=>x,0,1,16),.5,1e-12,'midpoint sum');near(graphTrapezoidApprox(Math.sin,0,Math.PI,1000),2,1e-5,'trapezoid estimate');ok(Number.isNaN(graphRiemannApprox(()=>NaN,0,1,8)),'undefined Riemann sample')});
await T('FFT resolves a single-bin sine with amplitude normalization for common windows',()=>{const n=1024,signal=Array.from({length:n},(_,i)=>2*Math.sin(2*Math.PI*32*i/n));for(const window of ['rect','hann','hamming','blackman'])near(fftSpectrum(signal,window)[32],2,1e-6,window+' amplitude');const rect=fftSpectrum(signal,'rect');ok(rect[32]>rect[31]*100,'bin isolation');let bad=false;try{fftSpectrum([1,2,3],'hann')}catch{bad=true}ok(bad,'non power-of-two accepted');bad=false;try{fftSpectrum(signal,'bartlett')}catch{bad=true}ok(bad,'unsupported window accepted')});
await T('inverse FFT reconstructs the real signal and complex phase',()=>{const input=[1,-2,.5,3,0,-1,2,.25],spectrum=CalcScopeSignal.fft(input),output=CalcScopeSignal.ifft(spectrum);for(let i=0;i<input.length;i++){near(output.real[i],input[i],1e-12,'real sample '+i);near(output.imaginary[i],0,1e-12,'imaginary sample '+i)}});
await T('linear convolution and full cross-correlation match reference samples',()=>{const convolution=CalcScopeSignal.convolve([1,2,3],[1,-1]);for(let i=0;i<4;i++)near(convolution[i],[1,1,1,-3][i],1e-12,'convolution '+i);const correlation=CalcScopeSignal.correlate([1,2,3],[2,1]);ok(Array.from(correlation.lags).join(',')==='-1,0,1,2','correlation lag ordering');for(let i=0;i<4;i++)near(correlation.values[i],[1,4,7,6][i],1e-12,'correlation '+i)});
await T('FIR and EMA frequency responses match their z-domain reference values',()=>{const fir=CalcScopeSignal.frequencyResponse([.5,.5],'fir',17);near(fir.magnitude[0],1,1e-12,'FIR DC magnitude');near(fir.magnitude[8],Math.SQRT1_2,1e-12,'FIR quarter-rate magnitude');near(fir.magnitude[16],0,1e-12,'FIR Nyquist zero');near(fir.phaseDegrees[8],-45,1e-12,'FIR phase');const ema=CalcScopeSignal.frequencyResponse([.2],'ema',17);near(ema.magnitude[0],1,1e-12,'EMA DC magnitude');near(ema.magnitude[16],1/9,1e-12,'EMA Nyquist magnitude');ok(ema.phaseDegrees[8]<0,'EMA phase should lag');let rejected=false;try{CalcScopeSignal.frequencyResponse([.2],'ema',8)}catch{rejected=true}ok(rejected,'undersampled response accepted')});
await T('windowed-sinc FIR low-pass design is symmetric, DC-normalized, and validates its bounds',()=>{for(const window of ['rect','hann','hamming','blackman']){const taps=CalcScopeSignal.designFirLowpass({cutoffNyquist:.25,taps:31,window});near(taps.reduce((a,b)=>a+b,0),1,1e-12,window+' DC gain');for(let i=0;i<taps.length;i++)near(taps[i],taps[taps.length-1-i],1e-12,window+' symmetry '+i)}const response=CalcScopeSignal.frequencyResponse(Array.from(CalcScopeSignal.designFirLowpass({cutoffNyquist:.2,taps:51,window:'blackman'})),'fir',257);ok(response.magnitude[0]>response.magnitude[128],'low-pass DC should exceed Nyquist');for(const options of [{cutoffNyquist:0,taps:31},{cutoffNyquist:1,taps:31},{cutoffNyquist:.2,taps:32},{cutoffNyquist:.2,taps:65},{cutoffNyquist:.2,taps:31,window:'invalid'}]){let rejected=false;try{CalcScopeSignal.designFirLowpass(options)}catch{rejected=true}ok(rejected,'invalid FIR design accepted: '+JSON.stringify(options))}});
await T('phase-adjustable waveforms and two-channel measurements are consistent',()=>{const phase=Math.PI/3,f=50,t=.002;near(labSignalValue('sine',2,f,t,phase),2*Math.sin(2*Math.PI*f*t+phase),1e-12,'sine phase');near(labSignalValue('square',1,f,t,phase),labSignalValue('square',1,f,t+phase/(2*Math.PI*f)),1e-12,'square phase shift');near(labSignalValue('triangle',1,f,t,phase),labSignalValue('triangle',1,f,t+phase/(2*Math.PI*f)),1e-12,'triangle phase shift');const n=1024,a=Array.from({length:n},(_,i)=>labSignalValue('sine',2,8,i/1024)),b=Array.from({length:n},(_,i)=>labSignalValue('sine',2,8,i/1024,Math.PI/2)),ma=signalMeasurements(a),mb=signalMeasurements(b),md=signalMeasurements(b.map((v,i)=>v-a[i]));near(ma.rms,Math.SQRT2,1e-12,'channel 1 RMS');near(mb.rms,Math.SQRT2,1e-12,'channel 2 RMS');near(md.rms,2,1e-12,'difference RMS');near(fftSpectrum(a,'rect')[8],fftSpectrum(b,'rect')[8],1e-12,'phase-independent FFT magnitude');const values=signalMeasurements([1,-1,3]);near(values.mean,1,1e-12,'mean');near(values.peakToPeak,4,1e-12,'peak-to-peak');near(values.peak,3,1e-12,'peak')});
await T('ADC quantization, clipping, and alias frequency are physically consistent',()=>{const zero=adcQuantize(0,8,5),clip=adcQuantize(5,8,5);near(zero.value,0,1e-12,'zero code');near(zero.step,5/128,1e-12,'LSB');ok(clip.clipped&&clip.code===127,'positive full-scale clipping');near(aliasFrequency(100,150),50,1e-12,'aliased tone');near(aliasFrequency(40,150),40,1e-12,'unaliased tone')});
await T('timing analyzer detects both setup and hold violations',()=>{const safe=analyzeTiming(10,2,1,-3,1),setupBad=analyzeTiming(10,2,1,-1,1),holdBad=analyzeTiming(10,2,1,.5,1);ok(!safe.setupViolations.length&&!safe.holdViolations.length,'safe timing flagged');ok(setupBad.setupViolations.length===8&&!setupBad.holdViolations.length,'setup violation');ok(holdBad.holdViolations.length===8&&!holdBad.setupViolations.length,'hold violation');near(safe.edges[0].setupMargin,3,1e-12,'setup margin');near(safe.edges[0].holdMargin,7,1e-12,'hold margin')});
await T('palette constants match the spec',()=>{ok(COL.join()==='#39ff85,#39c5ff,#f0abfc','trace colors '+COL)});
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0)})();
