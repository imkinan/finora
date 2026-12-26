const vm=require('node:vm');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const old=readFileSync(0,'utf8');
function engine(source,locale){
 const storage=new Map();
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const ctx=vm.createContext({locale,localStorage,React:{},htm:{bind:()=>()=>null},localizedElement(){},crypto});
 vm.runInContext(source.replace(/^ReactDOM.createRoot.*$/m,'')+readFileSync('js/inputs.js','utf8'),ctx);
 return (code)=>vm.runInContext(code,ctx);
}
const base=engine(old,'id-ID');
const report=`JSON.stringify([calc(s,'2026-12'),s.accounts.filter(investment).map(a=>investmentStats(s,a)),debtSummary(s,'2026-12')])`;
const fixture=base("const s=seed();JSON.stringify(s)");
const expected=base(report);
for(const language of ['id-ID','en-US']){
 const run=engine(readFileSync('js/app.js','utf8'),language);
 run("localStorage.setItem(DATA_KEY,"+JSON.stringify(fixture)+");const s=loadLedger()");
 assert.equal(run("recoveryProblem")||'', '');
 assert.equal(run("localStorage.getItem(DATA_KEY)"),fixture);
 assert.equal(run("JSON.stringify(parseBackup(JSON.stringify(s)))"),run('JSON.stringify(s)'));
 const actual=run(report);
 if(language==="id-ID")assert.equal(actual,expected);
 const financial=text=>JSON.stringify(JSON.parse(text),(k,v)=>typeof v==="string"?undefined:v);
 assert.equal(financial(actual),financial(expected));
 assert.equal(run("grouped('1250000,50')"),language==='en-US'?'1,250,000.50':'1.250.000,50');
 for(const v of ['0,005','0,25','1234567890123,45','1,123456'])assert.equal(run("pasted(grouped('"+v+"'))"),v);
 assert.equal(run("pasted('12.34.56')"),null);
 run("localStorage.setItem(DATA_KEY,'invalid');loadLedger()");
 assert.ok(run('recoveryProblem'));
 assert.throws(()=>run('persistLedger(s)'));
 assert.equal(run('localStorage.getItem(DATA_KEY)'),'invalid');
 console.log(language,'PASS');
}
