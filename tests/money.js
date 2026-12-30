// Checks the money math in every market. Run with: node tests/money.js
const fs=require('fs'),vm=require('vm'),path=require('path');
process.chdir(path.join(__dirname,'..'));
let failed=0;
const ctx={matchMedia:()=>({matches:false}),Math,console:{log:t=>{if(String(t).startsWith('FAIL'))failed++;console.log(t)}}}; vm.createContext(ctx);
const src=['market.js','stockchart.js','extras.js',...['stocks','bonds','crypto','fx','property','derivatives'].map(m=>`modes/${m}.js`)].map(f=>fs.readFileSync(f,'utf8')).join('\n');
vm.runInContext(src+`

const ok=(c,t)=>console.log((c?'pass ':'FAIL ')+t);
const mk=id=>{const m=MODES[id];return [m,{week:1,cash:m.start,...m.fresh()}]};
let [m,s]=mk('derivatives');
let d=m.detail(s,'OIL'), c=s.cash; d.trade('buy',2);
ok(Math.abs(s.cash+m.value(s)-c)<1e-6,'opening futures keeps account value');
d=m.detail(s,'OIL'); d.trade('close',1); ok(Math.abs(s.cash-c)<1e-6,'closing at same price returns deposit');
let bad=0, calls=0;
for(let r=0;r<300;r++){ [m,s]=mk('derivatives'); m.detail(s,'OIL').trade('buy',1); m.detail(s,'PXL').trade('buy',1);
  for(let i=0;i<20;i++){const n=m.advance(s); s.week++; calls+=n.some(x=>x.startsWith('Margin'))?1:0; if(!isFinite(s.cash+m.value(s)))bad++;}
  if(s.options.length)bad++; }
ok(!bad,'options expire and values stay finite over 300 runs'); ok(calls>0,'margin calls happen: '+calls);
[m,s]=mk('property'); c=s.cash; const p=s.history.STU.at(-1); m.detail(s,'STU').trade('loan',1);
ok(Math.abs(c-s.cash-p*.28)<1e-6,'loan purchase costs 28% of price');
const before=s.owned.STU.loan; m.advance(s); s.week++; ok(s.owned.STU.loan<before&&s.owned.STU.loan>before*.99,'mortgage pays down: '+(before-s.owned.STU.loan).toFixed(2));
c=s.cash; m.detail(s,'STU').trade('sell',1); ok(s.cash===c&&s.owned.STU.selling,'sale is pending'); const n=m.advance(s); s.week++; ok(!s.owned.STU&&n.some(x=>x.includes('complete')),'sale completes next month');
[m,s]=mk('bonds'); c=s.cash; s.extra.bonds.GOV10.since=13; m.detail(s,'GOV10').trade('buy',10); const px=s.history.GOV10.at(-1), acc=1000*s.extra.bonds.GOV10.coupon*13/52;
ok(Math.abs(c-s.cash-10*(px*1.001+acc))<1e-6,'bond buyer pays accrued interest'); ok(Math.abs(c-(s.cash+m.value(s))-10*px*.001)<1e-6,'only the markup is lost at purchase');
[m,s]=mk('fx'); c=s.cash; m.detail(s,'TAL').trade('buy',1000); const b=s.cash; m.advance(s); s.week++; ok(s.cash>b,'peso interest paid');
[m,s]=mk('derivatives'); m.detail(s,'OIL').trade('buy',1); s.futures[0].margin=s.futures[0].margin*.5; m.detail(s,'OIL').trade('add',1); ok(!s.futures.length||s.futures[0].margin>0,'add money runs');
[m,s]=mk('crypto'); c=s.cash; d=m.detail(s,'BLOK'); d.trade('buy',d.max()); ok(s.cash>=0&&s.cash<s.history.BLOK.at(-1)*1.005*.0001+.01,'Max spends cash without going negative: '+s.cash.toFixed(2));
ok(!!m.detail(s,'BLOK').trade('sell',999).error,'cannot oversell');
let def=0, mat=0, neg=0;
for(let r=0;r<100;r++){[m,s]=mk('bonds'); m.detail(s,'TRND').trade('buy',10); m.detail(s,'GOV2').trade('buy',10);
  for(let i=0;i<110;i++){const n=m.advance(s); s.week++; def+=n.some(x=>x.includes('defaults'))?1:0; mat+=n.some(x=>x.includes('comes due'))?1:0; if(!(s.cash>=0)||!isFinite(m.value(s)))neg++;}}
ok(def>0&&mat>0&&!neg,'defaults '+def+', repayments '+mat);
[m,s]=mk('stocks'); m.detail(s,'HRBR').trade('buy',100); c=s.cash; s.week=13; m.advance(s); ok(Math.abs(s.cash-c-90)<1e-6,'dividends paid every 13 weeks');
[m,s]=mk('stocks'); c=s.cash; s.week=12; m.detail(s,'HRBR').trade('buy',100); c=s.cash; m.advance(s); ok(s.cash===c,'no dividends in other weeks');
[m,s]=mk('stocks'); ok(!!m.order(s,'HRBR','sell',1).error,'a waiting sell cannot sell what you do not own');
`,ctx);
// The progress page counts quizzes on its own, so make sure its numbers match the lessons.
vm.runInContext(fs.readFileSync('modes/learn.js','utf8')+';globalThis.counts=Object.values(MODES).map(m=>[m.id,m.lessons.length])',ctx);
const shown=fs.readFileSync('progress.js','utf8');
for(const [id,n] of ctx.counts){const hit=shown.includes(`market.html?m=${id}", ${n}]`);console.log((hit?'pass ':'FAIL ')+id+' quiz count on progress page');if(!hit)failed++;}
process.exit(failed?1:0);
