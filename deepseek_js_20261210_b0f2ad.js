/* ---------- tiny safe expression parser (no eval, whitelist only) ---------- */
const GFuncs = {
  sin:Math.sin, cos:Math.cos, tan:Math.tan, asin:Math.asin, acos:Math.acos, atan:Math.atan,
  sinh:Math.sinh, cosh:Math.cosh, tanh:Math.tanh,
  exp:Math.exp, log:Math.log, log10:Math.log10, sqrt:Math.sqrt, abs:Math.abs,
  floor:Math.floor, ceil:Math.ceil, round:Math.round, sign:Math.sign
};
const GConsts = { pi:Math.PI, e:Math.E };
const GTokens = s => {
  const out=[]; let i=0;
  while(i<s.length){
    const c=s[i];
    if(/\s/.test(c)){ i++; continue; }
    if(/[0-9.]/.test(c)){
      let j=i; while(j<s.length && /[0-9.]/.test(s[j])) j++;
      const num = Number(s.slice(i,j));
      if(!isFinite(num)) throw Error('Bad number: '+s.slice(i,j));
      out.push({t:'num', v:num}); i=j; continue;
    }
    if(/[A-Za-z_]/.test(c)){
      let j=i; while(j<s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      out.push({t:'id', v:s.slice(i,j)}); i=j; continue;
    }
    if('+-*/^(),'.includes(c)){ out.push({t:c}); i++; continue; }
    throw Error('Unexpected character: '+c);
  }
  return out;
};
const GPrec = {'+':1,'-':1,'*':2,'/':2,'^':3};

function parseExpr(src){
  const tk = GTokens(src); let p = 0;
  const peek = () => tk[p]; const eat = t => { if(!peek()||peek().t!==t) throw Error('Expected '+t); return tk[p++]; };

  function primary(){
    const t = peek();
    if(!t) throw Error('Unexpected end of expression');
    if(t.t==='num'){ p++; return {k:'num', v:t.v}; }
    if(t.t==='id'){
      p++;
      const name = t.v;
      if(peek() && peek().t==='('){
        p++; const args=[];
        if(peek() && peek().t!==')'){ args.push(expr()); while(peek()&&peek().t===','){ p++; args.push(expr()); } }
        eat(')');
        if(!(name in GFuncs)) throw Error('Unknown function: '+name);
        return {k:'call', fn:GFuncs[name], name, args};
      }
      if(name === 'x') return {k:'var'};
      if(name in GConsts) return {k:'num', v:GConsts[name]};
      throw Error('Unknown identifier: '+name);
    }
    if(t.t==='('){ p++; const e=expr(); eat(')'); return e; }
    if(t.t==='-'){ p++; return {k:'neg', a:primary()}; }
    if(t.t==='+'){ p++; return primary(); }
    throw Error('Unexpected token');
  }
  function expr(minPrec=0){
    let left = primary();
    while(peek()){
      const t = peek().t;
      const prec = GPrec[t];
      if(prec===undefined || prec<minPrec) break;
      p++;
      const right = expr(t==='^' ? prec : prec+1);   // right-assoc for ^
      left = {k:'bin', op:t, a:left, b:right};
    }
    return left;
  }
  const ast = expr();
  if(p !== tk.length) throw Error('Unexpected trailing tokens');
  return ast;
}

function evalAst(n, x){
  switch(n.k){
    case 'num': return n.v;
    case 'var': return x;
    case 'neg': return -evalAst(n.a, x);
    case 'bin': {
      const a = evalAst(n.a, x), b = evalAst(n.b, x);
      switch(n.op){
        case '+': return a+b; case '-': return a-b;
        case '*': return a*b; case '/': return a/b;
        case '^': return Math.pow(a,b);
      }
      throw Error('bad op');
    }
    case 'call': {
      const args = n.args.map(a => evalAst(a, x));
      const f = n.fn;
      if(f.length !== args.length) throw Error(n.name+' expects '+f.length+' argument(s)');
      return f.apply(null, args);
    }
  }
  throw Error('bad node');
}

function compileExpr(src){
  const ast = parseExpr(src);
  const f = x => evalAst(ast, x);
  // probe: reject NaN/Inf everywhere in [-1,1] to catch domain mistakes early
  for(let k=-10;k<=10;k++){ const v = f(k/10); if(!isFinite(v)) throw Error('f is not finite near x='+(k/10)); }
  return f;
}