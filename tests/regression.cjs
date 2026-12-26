const vm=require('node:vm');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const old=readFileSync(0,'utf8');
function engine(source,locale){
 const storage=new Map();
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const ctx=vm.createContext({tr:v=>v,locale,localStorage,React:{},htm:{bind:()=>()=>null},localizedElement(){},crypto});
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
 // All amount-based classes must use money, even legacy gram and USD classes.
 assert.ok(run(`INVEST.every((cls,i)=>{
   const a={id:'test'+i,cls,open:125,name:cls,valueOnly:true,units:false};
   const state=validatedLedger({...blank(),accounts:[a]});
   const stats=investmentStats(state,a);
   return !unitOf(a)&&stats.value===125&&stats.basis===null&&stats.roi===null&&
     calc(state,TODAY.slice(0,7)).net===125&&reportData(state,TODAY.slice(0,7)).assets===125;
 })`));
 assert.ok(run(`(()=>{
   const bank={id:'bank',name:'Cash',cls:'Kas & bank',open:1000};
   const asset={id:'asset',name:'ETF',cls:'ETF global',units:true,open:0,price:100};
   const tx=[
    {id:'b',acc:'bank',to:'asset',type:'transfer',amt:500,qty:5,trade:'buy'},
    {id:'bf',acc:'bank',type:'out',amt:5,feeFor:'b'},
    {id:'s',acc:'asset',to:'bank',type:'transfer',amt:240,qty:2,trade:'sell'},
    {id:'sf',acc:'bank',type:'out',amt:3,feeFor:'s'}
   ].map(t=>({...t,date:TODAY,label:t.id}));
   const state=validatedLedger({...blank(),accounts:[bank,asset],tx});
   const x=investmentStats(state,asset),r=reportData(state,TODAY.slice(0,7));
   return x.realized===35&&x.basis===303&&x.unrealized===-3&&r.income===0&&
     r.expense===8&&r.net===1032&&r.transfer===740&&balance(tx,bank)===732;
 })()`));
 assert.throws(()=>run("validatedLedger({...s,accounts:[...s.accounts,s.accounts[0]]})"));
 assert.throws(()=>run("validatedLedger({...s,tx:[...s.tx,{...s.tx[0],id:'orphan',acc:'missing'}]})"));
 run("localStorage.setItem(DATA_KEY,'newer-tab')");
 assert.throws(()=>run("persistLedger(s)"));
 assert.equal(run("localStorage.getItem(DATA_KEY)"),'newer-tab');
 run("localStorage.setItem(DATA_KEY,'invalid');loadLedger()");
 assert.ok(run('recoveryProblem'));
 assert.throws(()=>run('persistLedger(s)'));
 assert.equal(run('localStorage.getItem(DATA_KEY)'),'invalid');
 console.log(language,'PASS');
}
