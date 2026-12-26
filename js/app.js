
const {useState}=React;
const html=htm.bind(localizedElement);

/* ===== Data: constants and fictional seed ===== */
const TODAY=new Date().toLocaleDateString('sv-SE');
const CATS={'Kas & bank':'','RDPU':'','Tabungan USD':'USD','Emas':'g','ETF':'','Lainnya':''}; /* value = unit, '' = Rupiah */
const INVEST=['RDPU','RDPT','Reksa dana saham','Reksa dana campuran','Saham Indonesia','Saham AS','ETF Indonesia','ETF global','Emas','Valuta asing','SBN','Obligasi lain','Investasi lainnya','Tabungan USD','ETF'];
for(const cls of INVEST)CATS[cls]??='';
const category=c=>({RDPU:'RDPU · Pasar uang',RDPT:'RDPT · Pendapatan tetap',SBN:'SBN · Obligasi pemerintah'}[c]||c);
const modes=(old,v,cls)=>old&&old.cls===cls?
  {units:old.units,valueOnly:old.valueOnly}:
  {units:investment({cls})&&v.mode==='advanced',valueOnly:investment({cls})&&v.mode!=='advanced'};
const investment=a=>!!a&&INVEST.includes(a.cls);
const unitOf=a=>!a||a.valueOnly?'':CATS[a.cls]||(a.units?(/Saham|ETF/.test(a.cls)?'saham':'unit'):'');
const quoteCurrency=a=>a.cls==='Tabungan USD'||a.quoteCurrency==='USD'?'USD':'IDR';
const priceIDR=a=>unitOf(a)?a.price:1;
const valueOf=(s,a)=>balance(s.tx,a)*priceIDR(a);
const TYPES={out:'Pengeluaran',in:'Pemasukan',transfer:'Transfer internal',adjust:'Penyesuaian saldo',debt:'Bayar pokok utang'};
const READY=['Ringkasan','Akun','Transaksi','Pemasukan','Anggaran','Tujuan keuangan','Sinking fund','Investasi','Cicilan','Uang makan','Remunerasi','Publikasi & P3','Simulator','Laporan','Pengaturan'];
const POS=['Tempat tinggal','Makan','Transportasi','Tagihan','Kebutuhan','Cicilan','Tabungan','Investasi','Lainnya','Pakaian','Dana darurat','Travel','Dana S3','Emas','ETF','Cadangan tunai'];
const SAVE=['Tabungan','Investasi','Dana darurat','Travel','Dana S3','Emas','ETF','Cadangan tunai'];
const OUT=POS.filter(p=>p!=='Cicilan'&&!SAVE.includes(p));
const toPct=a=>Object.fromEntries(POS.map((p,i)=>[p,a[i]||0]));
const extras=()=>({useEst:false,from:'bca',dest:{Makan:'cash',Tabungan:'rdpu',Investasi:'etf'},budgets:{},
  sources:[['gapok','Gaji pokok',4850000,'monthly'],['um','Uang makan',740000,'monthly'],['remun','Remunerasi bulanan',3200000,'monthly'],['sem','Remunerasi semester',6500000,'2026-12'],['p3','Insentif publikasi (P3)',5000000,'2026-12'],['honor','Honorarium',0,''],['lain','Pemasukan lain',0,'']].map(([id,name,est,when])=>({id,name,est,when})),
  recurring:[['kos','Sewa kos',1800000,3,'Tempat tinggal'],['listrik','Listrik dan internet',650000,15,'Tagihan'],['admin','Biaya admin bank',15000,23,'Lainnya'],['app','Langganan aplikasi',150000,28,'Tagihan']].map(([id,name,amt,day,cat])=>({id,name,amt,day,cat,acc:'bca'})),
  templates:[{id:'t1',name:'Seimbang',pct:toPct([18,15,7,7,13,10,18,7,5])},{id:'t2',name:'Fokus tabungan PhD',pct:toPct([17,13,6,6,8,10,30,7,3])}]});
const TAGS={'Gaji pokok':{src:'gapok'},'Uang makan November':{src:'um'},'Remunerasi bulanan':{src:'remun'},'Honorarium narasumber':{src:'honor'},'Rekap pemasukan':{src:'lain'},
  'Sewa kos':{cat:'Tempat tinggal',rec:'kos'},'Listrik dan internet':{cat:'Tagihan',rec:'listrik'},'Biaya admin bank':{cat:'Lainnya',rec:'admin'},'Belanja bulanan':{cat:'Kebutuhan'},'Transportasi':{cat:'Transportasi'},'Makan dan kopi':{cat:'Makan'},'Rekap pengeluaran':{cat:'Lainnya'},
  'Transfer BCA ke Mandiri':{cat:'Tabungan'},'Beli RDPU':{cat:'Tabungan',chk:'Tabungan'}};
/* adds Phase 3 fields to older saved data; balances are untouched */
const lecturerDefaults=()=>({
  meal:{enabled:false,source:'um',rate:35000,lag:1,start:TODAY.slice(0,7),overrides:{}},
  monthly:{enabled:false,source:'remun',amount:0,start:TODAY.slice(0,7),overrides:{}},
  semester:{enabled:false,source:'sem',entries:[]},
  calendar:[],closed:{}
});
const academicDefaults=()=>({enabled:false,source:'p3',publications:[],receipts:[],allocations:[]});
const upgrade=d=>{
  const next={nominal:{},allocations:{},...(d.sources?d:{...extras(),...d,tx:d.tx.map(t=>({...TAGS[t.label],...t}))})};
  if(!Array.isArray(next.funds)){
    next.funds=[]; next.fundEntries=[];
    // Migrate the old read-only examples only when explicitly in demo mode.
    if(next.demo===true){
      const examples=[
        ['Dana darurat','goal','rdpu',45000000,27000000,0],
        ['Dana PhD','goal','usd',6000,1200,200],
        ['MacBook','goal','mdr',22000000,9000000,0],
        ['Dana travel','goal','mdr',12000000,4000000,0],
        ['Pakaian','sinking','mdr',1500000,450000,300000]
      ];
      for(const [name,kind,acc,target,amount,monthly] of examples){
        const a=next.accounts.find(x=>x.id===acc); if(!a)continue;
        const already=next.fundEntries.filter(e=>next.funds.find(f=>f.id===e.fund)?.acc===acc).reduce((n,e)=>n+e.qty,0);
        const factor=acc==='rdpu'&&unitOf(a)?priceIDR(a):1;
        const qty=round(Math.max(0,Math.min(amount/factor,balance(next.tx,a)-already)));
        const id='demo-fund-'+next.funds.length;
        next.funds.push({id,name,kind,acc,unit:unitOf(a)||'',target:round(target/factor),monthly:round(monthly/factor),deadline:'',funding:'',cat:name==='Pakaian'?'Pakaian':'Kebutuhan',archived:false});
        if(qty>0)next.fundEntries.push({id:id+'-opening',fund:id,date:TODAY,kind:'add',qty,note:'Alokasi contoh'});
      }
    }
  }
  if(!Array.isArray(next.fundEntries))next.fundEntries=[];
  if(!next.lecturer)next.lecturer=lecturerDefaults();
  if(!next.academic)next.academic=academicDefaults();
  return next;
};
const blank=()=>upgrade({v:2, demo:false, accounts:[], liabilities:[], tx:[], ...extras(), from:"",dest:{},recurring:[],sources:extras().sources.map(x=>({...x,est:0,when:""})),templates:[{id:"zero",name:"Kosong",pct:toPct([])}]});
const dayIn=month=>month===TODAY.slice(0,7)?TODAY:month+'-01';
/* ===== Calculations: balance = opening balance + transactions ===== */
const sum=(list,f)=>list.reduce((t,x)=>t+f(x),0);
const round=v=>Math.round(v*1e6)/1e6;
function effect(t,a){
  if(t.type==='transfer'){if(t.to!==a.id&&t.acc!==a.id)return 0;const v=unitOf(a)?t.qty:t.amt;return t.to===a.id?v:-v}
  if(t.acc!==a.id)return 0;
  return t.type==='in'||t.type==='adjust'?t.amt:-t.amt;
}
const balance=(tx,a)=>round(a.open+sum(tx,t=>a.cutover?.ids?.includes(t.id)?0:effect(t,a)));
const owed=(tx,l)=>moneyRound(l.open-sum(tx,t=>t.type==='debt'&&t.liab===l.id?t.amt:0));
const negative=(tx,accounts)=>accounts.find(a=>investment(a)&&balance(tx,a)<0);

/* ===== Phase 5: portfolio is a view of the same asset ledger ===== */
const moneyRound=v=>Math.round(v*100)/100;
const invTransactions=(s,a)=>s.tx.filter(t=>(t.acc===a.id||t.to===a.id)&&!a.cutover?.ids?.includes(t.id));
const snapshotIds=(s,a)=>invTransactions(s,a).map(t=>t.id);
const linkedFee=(s,id)=>s.tx.find(t=>t.feeFor===id);
const snapshotLocked=(s,id)=>s.accounts.some(a=>a.cutover?.ids?.includes(id)||a.basis?.ids?.includes(id));
const tradeFor=(s,t)=>t.type==='transfer'&&[t.acc,t.to].some(id=>investment(s.accounts.find(a=>a.id===id)));
const interactions=(s,a)=>invTransactions(s,a).filter(t=>!a.basis?.ids?.includes(t.id)).sort((x,y)=>x.date.localeCompare(y.date));
function investmentStats(s,a){
  const unit=unitOf(a),qty=balance(s.tx,a),value=moneyRound(qty*priceIDR(a));
  let running=a.basis?a.basis.qty:a.open,cost=a.basis?a.basis.cost:(a.open===0?0:(Number.isFinite(a.openingCost)?a.openingCost:null));
  let realized=0,unknownSales=false,inflow=0,outflow=0,recovered=0;
  const history=[];
  for(const t of interactions(s,a)){
    const step=effect(t,a);
    if(!Number.isFinite(step)||Math.abs(step)<1e-9)continue;
    const before=running,fee=linkedFee(s,t.id)?.amt||0;
    let result=null,allocated=null;
    if(t.type==='transfer'){
      const other=s.accounts.find(x=>x.id===(step>0?t.acc:t.to));
      if(!other||investment(other)){
        cost=null;if(step<0)unknownSales=true;
      }else if(step>0){
        const cash=t.amt+fee;
        inflow+=cash;
        if(cost!==null)cost+=cash;
      }else{
        const proceeds=t.amt-fee;
        outflow+=proceeds;
        // Value-only records have no exact sale quantity or entry NAV.
        if(unit&&cost!==null&&before>0&&-step<=before+1e-6){
          allocated=cost*Math.min(1,-step/before);
          result=proceeds-allocated;cost-=allocated;realized+=result;recovered+=allocated;
        }else{
          unknownSales=true;cost=null;
        }
      }
    }else if(t.type==='adjust'&&!unit){
      // In old IDR-only accounts, a valuation adjustment changes market value,
      // not contributed principal. No realized gain inferred.
    }else{
      // Unknown provenance for non-trade changes, e.g. quantity adjustment.
      cost=null;
    }
    running=round(running+step);
    // A write-down is not a disposal. Keep the principal even at zero value.
    if(running===0&&(unit||t.type==='transfer'))cost=0;
    if(!unit&&before===0&&step>0&&t.type==='adjust'&&cost===0&&!Number.isFinite(a.openingCost))cost=null;
    history.push({t,step,fee,result,allocated});
  }
  const known=cost!==null&&Number.isFinite(cost)&&running===qty;
  const unrealized=known?moneyRound(value-cost):null;
  const basis=known?moneyRound(cost):null;
  const knownRealized=!unknownSales;
  return {qty,value,basis,avg:known&&qty>0&&unit?cost/qty:null,unrealized,realized:knownRealized?moneyRound(realized):null,
    roi:known&&basis>0?unrealized/basis*100:null,history:history.reverse(),inflow,outflow,trackedFrom:a.basis?.date||a.cutover?.date||'',unknownSales,
    total:known&&knownRealized?moneyRound(unrealized+realized):null};
}
function investmentError(s){
  const seen=new Set();
  for(const t of s.tx.filter(t=>t.feeFor)){
    const parent=s.tx.find(x=>x.id===t.feeFor);
    if(!parent||parent.type!=='transfer'||!tradeFor(s,parent)||seen.has(t.feeFor)||t.type!=='out'||!Number.isFinite(t.amt)||t.amt<=0||!s.accounts.some(a=>a.id===t.acc&&a.cls==='Kas & bank')||!([parent.acc,parent.to].includes(t.acc))||t.date!==parent.date)return 'Biaya investasi tidak konsisten.';
    if(investment(s.accounts.find(a=>a.id===parent.acc))&&t.amt>=parent.amt)return 'Biaya penjualan harus lebih kecil daripada hasil penjualan.';
    seen.add(t.feeFor);
  }
  for(const a of s.accounts.filter(investment)){
    const u=unitOf(a);
    if(a.archived!=null&&typeof a.archived!=='boolean'||
       a.valueOnly!==undefined&&(typeof a.valueOnly!=='boolean'||a.valueOnly&&a.units)||
       ['notes','platform'].some(k=>a[k]!=null&&typeof a[k]!=='string'))return 'Saldo investasi tidak valid.';
    if(u&&!(Number.isFinite(a.price)&&a.price>0))return 'Harga atau kurs '+a.name+' harus positif.';
    if(!Number.isFinite(a.open)||a.open<0||!Number.isFinite(balance(s.tx,a)))return 'Saldo investasi tidak valid.';
    if(a.openingCost!==undefined&&a.openingCost!==null&&!(Number.isFinite(a.openingCost)&&a.openingCost>=0))return 'Modal awal tidak valid.';
    if(a.basis){
      if(!validDate(a.basis.date)||a.basis.date>TODAY||!Number.isFinite(a.basis.qty)||a.basis.qty<0||!Number.isFinite(a.basis.cost)||a.basis.cost<0||!Array.isArray(a.basis.ids)||a.basis.ids.some(id=>!s.tx.some(t=>t.id===id))||round(a.basis.qty+sum(interactions(s,a),t=>effect(t,a)))!==balance(s.tx,a))return 'Snapshot modal '+a.name+' tidak konsisten.';
    }
    if(a.cutover&&(!Array.isArray(a.cutover.ids)||a.cutover.ids.some(id=>!s.tx.some(t=>t.id===id))||!validDate(a.cutover.date)))return 'Riwayat konversi unit tidak konsisten.';
    let qty=a.basis?a.basis.qty:a.open;
    for(const t of interactions(s,a)){
      if(!validDate(t.date)||!Number.isFinite(effect(t,a)))return 'Jumlah transaksi investasi tidak valid.';
      if((a.basis?.date||a.cutover?.date)&&t.date<(a.basis?.date||a.cutover.date))return 'Tanggal transaksi lebih awal dari snapshot modal/satuan '+a.name+'.';
      qty=round(qty+effect(t,a));
      if(qty<0)return 'Jumlah '+a.name+' negatif pada tanggal '+t.date+'.';
    }
    if(qty<0)return 'Saldo investasi tidak cukup.';
  }
  return '';
}
/* ===== Phase 6: installment ledger =====
   Loan opening principal is a liability, not salary. A cash payment creates one
   debt (principal) transaction and separate expenses for actual interest/admin.
   A schedule is a forecast; only recorded payments move balances.
   Replanning captures the principal already paid, preserving existing history. */
const DEBT_TYPES=['Paylater','Cicilan barang','Kartu kredit','Pinjaman pribadi','Lainnya'];
const PARTS=['principal','interest','fee'];
const partLabel={principal:'Pokok',interest:'Bunga',fee:'Biaya admin'};
const loanTx=(t,id)=>t.liab===id&&(t.type==='debt'||!!t.debtGroup);
const relatedLoanTx=(s,l)=>s.tx.filter(t=>loanTx(t,l.id));
const debtLocked=(s,id)=>s.liabilities.some(l=>l.schedule?.baselineIds?.includes(id))||s.tx.some(t=>t.id===id&&!!t.debtGroup);
const loanPaid=(s,l)=>moneyRound(sum(s.tx,t=>t.type==='debt'&&t.liab===l.id?t.amt:0));
const monthDate=(first,i)=>{
  const [y,m,d]=first.split('-').map(Number),start=new Date(Date.UTC(y,m-1+i,1));
  const last=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
  start.setUTCDate(Math.min(d,last));return start.toISOString().slice(0,10);
};
function makeSchedule(base,monthly,first,mode,rate,fee,prefix){
  const rows=[];let remaining=moneyRound(base);
  if(remaining===0)return rows;
  if(!(monthly>0)||Math.ceil(remaining/monthly)>120)return null;
  for(let i=0;remaining>0&&i<120;i++){
    const principal=moneyRound(Math.min(monthly,remaining)),interest=moneyRound(mode==='zero'?0:(mode==='flat'?base:remaining)*rate/100);
    if(principal<=0||!Number.isFinite(interest))return null;
    rows.push({id:prefix+'-'+i,date:monthDate(first,i),principal,interest,fee});
    remaining=moneyRound(remaining-principal);
  }
  return remaining===0?rows:null;
}
function loanSchedule(s,l){
  const schedule=l.schedule;
  if(!schedule)return [];
  const rows=[...schedule.rows].sort((a,b)=>a.date.localeCompare(b.date)).map(r=>({...r,paid:{principal:0,interest:0,fee:0}}));
  const tx=relatedLoanTx(s,l).filter(t=>!schedule.baselineIds.includes(t.id));
  const byId=new Map(rows.map(r=>[r.id,r]));
  let extraPrincipal=0;
  for(const t of tx){
    const row=byId.get(t.dueId);
    if(t.type==='debt'){
      if(row)row.paid.principal=moneyRound(row.paid.principal+t.amt);
      else extraPrincipal=moneyRound(extraPrincipal+t.amt);
    }else if(row&&t.debtGroup&&['interest','fee'].includes(t.debtPart))row.paid[t.debtPart]=moneyRound(row.paid[t.debtPart]+t.amt);
  }
  // Ordinary principal payments and early repayments apply to the oldest
  // remaining scheduled principal. Actual expenses are not inferred.
  for(const r of rows){
    const apply=Math.min(extraPrincipal,Math.max(0,moneyRound(r.principal-r.paid.principal)));
    r.paid.principal=moneyRound(r.paid.principal+apply);extraPrincipal=moneyRound(extraPrincipal-apply);
    r.left=Object.fromEntries(PARTS.map(p=>[p,Math.max(0,moneyRound(r[p]-r.paid[p]))]));
    r.total=moneyRound(sum(PARTS,p=>r[p]));r.remaining=moneyRound(sum(PARTS,p=>r.left[p]));
    r.paidTotal=moneyRound(sum(PARTS,p=>r.paid[p]));
    r.status=r.remaining===0?'Lunas':r.date<TODAY?'Terlambat':r.paidTotal>0?'Sebagian':r.date===TODAY?'Jatuh tempo':'Terjadwal';
  }
  return rows;
}
function debtSummary(s,month){
  const rows=s.liabilities.filter(l=>!l.archived).flatMap(l=>loanSchedule(s,l).map(r=>({...r,loan:l.name,loanId:l.id})));
  rows.sort((a,b)=>a.date.localeCompare(b.date));
  const pending=rows.filter(r=>r.remaining>0),selected=rows.filter(r=>r.date.startsWith(month));
  const charges=t=>!!t.debtGroup&&t.type==='out';
  const actual=s.tx.filter(t=>t.date.startsWith(month)&&(t.type==='debt'||charges(t)));
  const due=moneyRound(sum(selected,r=>r.remaining)),overdue=moneyRound(sum(pending.filter(r=>r.date<TODAY),r=>r.remaining));
  const noSchedule=s.liabilities.filter(l=>!l.archived&&owed(s.tx,l)>0&&!l.schedule).length;
  return {rows,pending,selected,due,overdue,noSchedule,next:pending[0],planned:moneyRound(sum(selected,r=>r.total)),actual:moneyRound(sum(actual,t=>t.amt)),principal:moneyRound(sum(actual,t=>t.type==='debt'?t.amt:0)),charges:moneyRound(sum(actual,t=>charges(t)?t.amt:0))};
}
function paymentHistory(s,l){
  const groups=new Map();
  for(const t of relatedLoanTx(s,l)){
    const id=t.debtGroup||t.id;
    if(!groups.has(id))groups.set(id,{id,date:t.date,acc:t.acc,dueId:t.dueId||'',principal:0,interest:0,fee:0,grouped:!!t.debtGroup,txIds:[],label:t.debtNote||t.label});
    const g=groups.get(id);const part=t.type==='debt'?'principal':t.debtPart;
    if(PARTS.includes(part))g[part]=moneyRound(g[part]+t.amt);
    g.txIds.push(t.id);
  }
  return [...groups.values()].map(g=>({...g,total:moneyRound(sum(PARTS,p=>g[p])),locked:g.txIds.some(id=>s.liabilities.some(x=>x.schedule?.baselineIds?.includes(id)))})).sort((a,b)=>b.date.localeCompare(a.date));
}
function debtError(s){
  if(!Array.isArray(s.liabilities)||new Set(s.liabilities.map(l=>l.id)).size!==s.liabilities.length)return 'ID utang duplikat.';
  const groups=new Map();
  for(const t of s.tx.filter(t=>t.type==='debt'||t.debtGroup)){
    const l=s.liabilities.find(l=>l.id===t.liab),a=s.accounts.find(a=>a.id===t.acc);
    if(!l||!a||investment(a)||!Number.isFinite(t.amt)||t.amt<=0||!validDate(t.date)||t.date>TODAY)return 'Transaksi cicilan tidak valid atau utang/akun tidak ditemukan.';
    if(t.debtGroup){
      if(!PARTS.includes(t.debtPart)||t.type!==(t.debtPart==='principal'?'debt':'out')||a.cls!=='Kas & bank'||t.debtPart!=='principal'&&t.cat!=='Cicilan')return 'Komponen pembayaran cicilan tidak konsisten.';
      const old=groups.get(t.debtGroup);
      if(old&&(old.liab!==t.liab||old.date!==t.date||old.acc!==t.acc||old.dueId!==t.dueId||old.parts.has(t.debtPart)))return 'Pembayaran cicilan terduplikasi atau tidak konsisten.';
      if(old)old.parts.add(t.debtPart);else groups.set(t.debtGroup,{liab:t.liab,date:t.date,acc:t.acc,dueId:t.dueId,parts:new Set([t.debtPart])});
    }
  }
  for(const l of s.liabilities){
    if(typeof l.name!=='string'||!l.name.trim()||!Number.isFinite(l.open)||l.open<0||!Number.isFinite(owed(s.tx,l))||owed(s.tx,l)<0)return 'Pokok utang tidak valid atau pembayaran melebihi sisa pokok.';
    if(l.original!==undefined&&(!Number.isFinite(l.original)||l.original<l.open))return 'Pokok kontrak tidak boleh lebih kecil dari saldo awal yang dicatat.';
    if(l.account&&!s.accounts.some(a=>a.id===l.account&&a.cls==='Kas & bank'))return 'Rekening pembayaran utang tidak ditemukan.';
    if(l.started&&!validDate(l.started))return 'Tanggal utang tidak valid.';
    if(l.schedule){
      const sc=l.schedule,tx=relatedLoanTx(s,l);
      if(!Array.isArray(sc.rows)||!Array.isArray(sc.baselineIds)||sc.rows.length>120||new Set(sc.rows.map(r=>r.id)).size!==sc.rows.length||new Set(sc.baselineIds).size!==sc.baselineIds.length||sc.baselineIds.some(id=>!tx.some(t=>t.id===id)))return 'Jadwal cicilan tidak valid.';
      const base=moneyRound(l.open-sum(tx.filter(t=>sc.baselineIds.includes(t.id)),t=>t.type==='debt'?t.amt:0));
      if(base<0||sc.base!==base||moneyRound(sum(sc.rows,r=>r.principal))!==base)return 'Total pokok jadwal tidak cocok dengan sisa pokok saat jadwal dibuat.';
      for(const r of sc.rows){
        if(!validDate(r.date)||PARTS.some(p=>!Number.isFinite(r[p])||r[p]<0))return 'Tanggal atau nominal jadwal tidak valid.';
        const tagged=tx.filter(t=>!sc.baselineIds.includes(t.id)&&t.dueId===r.id&&t.type==='debt');
        if(moneyRound(sum(tagged,t=>t.amt))>r.principal)return 'Pokok dibayar pada baris jadwal melebihi nominal pokok.';
      }
      if(tx.some(t=>!sc.baselineIds.includes(t.id)&&t.dueId&&!sc.rows.some(r=>r.id===t.dueId)))return 'Pembayaran tidak memiliki jadwal yang sesuai.';
      const remain=moneyRound(sum(loanSchedule(s,l),r=>r.left.principal));
      if(remain!==owed(s.tx,l))return 'Sisa jadwal pokok tidak cocok dengan liabilitas.';
    }else if(relatedLoanTx(s,l).some(t=>t.dueId))return 'Pembayaran terjadwal tidak memiliki jadwal.';
    if(l.archived&&(owed(s.tx,l)>0||loanSchedule(s,l).some(r=>r.remaining>0)))return 'Lunasi pokok dan kewajiban jadwal sebelum mengarsipkan.';
  }
  return '';
}
const ledgerError=s=>fundError(s)||investmentError(s)||debtError(s)||lecturerError(s)||academicError(s);
/* ===== Phase 4: virtual reservations, in the linked account's native unit =====
   fund entries are not financial transactions. A spend entry has exactly one
   linked actual expense transaction. Native-unit reservations survive FX changes.
   Unspent balances roll forward by summing all prior dated entries, not by
   creating money, duplicating assets, or posting automatic monthly transfers. */
const delta=e=>e.kind==='add'?e.qty:-e.qty;
const fundQty=(s,id,until='9999-99-99')=>round(sum(s.fundEntries,e=>e.fund===id&&e.date<=until?delta(e):0));
const reserved=(s,acc)=>round(sum(s.funds,f=>f.acc===acc?fundQty(s,f.id):0));
const freeQty=(s,a)=>round(balance(s.tx,a)-reserved(s,a.id));
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const fundError=s=>{
  if(!Array.isArray(s.funds)||!Array.isArray(s.fundEntries))return 'Format dana tidak valid.';
  if(new Set(s.funds.map(f=>f.id)).size!==s.funds.length||new Set(s.fundEntries.map(e=>e.id)).size!==s.fundEntries.length)return 'ID dana atau riwayat duplikat.';
  const txIds=new Set();
  for(const f of s.funds){
    const a=s.accounts.find(a=>a.id===f.acc);
    if(!a||f.unit!==(unitOf(a)||''))return 'Akun tujuan tidak tersedia atau satuannya berubah.';
    if(!['goal','sinking'].includes(f.kind)||typeof f.name!=='string'||!f.name.trim()||!Number.isFinite(f.target)||f.target<0||f.kind==='goal'&&f.target<=0||!Number.isFinite(f.monthly)||f.monthly<0||f.deadline&&!validDate(f.deadline))return 'Target dana tidak valid.';
    let running=0;
    for(const e of s.fundEntries.filter(e=>e.fund===f.id).sort((a,b)=>a.date.localeCompare(b.date))){
      if(!validDate(e.date)||e.date>TODAY||!Number.isFinite(e.qty)||e.qty<=0||!['add','release','spend'].includes(e.kind))return 'Riwayat dana tidak valid.';
      running=round(running+delta(e));
      if(running<0)return 'Saldo dana pada tanggal tersebut tidak mencukupi. Periksa urutan riwayat.';
      if(e.kind==='spend'){
        const t=s.tx.find(t=>t.id===e.txId);
        if(!t||txIds.has(t.id)||t.type!=='out'||t.acc!==f.acc||t.amt!==e.qty||t.date!==e.date||f.unit)return 'Pengeluaran yang terhubung tidak konsisten.';
        txIds.add(t.id);
      }else if(e.txId)return 'Tautan transaksi tidak valid.';
    }
    if(f.archived&&running!==0)return 'Lepaskan saldo sebelum mengarsipkan dana.';
  }
  if(s.fundEntries.some(e=>!s.funds.some(f=>f.id===e.fund)))return 'Riwayat tidak memiliki dana.';
  for(const a of s.accounts){
    const used=reserved(s,a.id);
    if(used>0&&used>balance(s.tx,a))return 'Saldo '+a.name+' tidak cukup untuk dana yang dicadangkan. Lepaskan sebagian dana terlebih dahulu.';
  }
  return '';
};
const fundSummary=(s,f,month)=>{
  const entries=s.fundEntries.filter(e=>e.fund===f.id);
  const prior=round(sum(entries,e=>e.date.slice(0,7)<month?delta(e):0));
  const during=entries.filter(e=>e.date.startsWith(month));
  const added=round(sum(during,e=>e.kind==='add'?e.qty:0));
  const released=round(sum(during,e=>e.kind==='release'?e.qty:0));
  const spent=round(sum(during,e=>e.kind==='spend'?e.qty:0));
  return {prior,added,released,spent,ending:round(prior+added-released-spent)};
};
const linkedSpend=(s,id)=>s.fundEntries.some(e=>e.txId===id);

function seed(){
  const tx=[];
  const add=(date,label,type,amt,acc,extra)=>tx.push({id:'s'+tx.length,date,label,type,amt,acc,...extra});
  [['07',9.1,6.4],['08',12.8,7.9],['09',9.4,6.1],['10',9.6,6.8],['11',9.9,6.2]].forEach(([mo,i,o])=>{
    add(`2026-${mo}-25`,'Rekap pemasukan','in',Math.round(i*1e6),'mdr');
    add(`2026-${mo}-28`,'Rekap pengeluaran','out',Math.round(o*1e6),'mdr');
  });
  [[1,'Gaji pokok','in',4850000,'bca'],[2,'Uang makan November','in',740000,'bca'],[3,'Sewa kos','out',1800000,'bca'],
   [5,'Remunerasi bulanan','in',3200000,'bca'],[8,'Belanja bulanan','out',1450000,'mdr'],[10,'Transportasi','out',600000,'cash'],
   [12,'Honorarium narasumber','in',1500000,'mdr'],[15,'Listrik dan internet','out',650000,'bca'],[18,'Makan dan kopi','out',1200000,'cash'],
   [20,'Transfer BCA ke Mandiri','transfer',2000000,'bca',{to:'mdr'}],[21,'Beli RDPU','transfer',1500000,'bca',{to:'rdpu',qty:1000,cat:'Tabungan'}],
   [22,'Pokok cicilan laptop','debt',1000000,'bca',{liab:'laptop'}],[23,'Biaya admin bank','out',15000,'bca']
  ].forEach(([d,...r])=>add('2026-12-'+String(d).padStart(2,'0'),...r));
  /* opening balances are derived so the sample ends at these balances */
  const accounts=[['bca','BCA (gaji)','Kas & bank',9850000],['mdr','Mandiri (tabungan)','Kas & bank',21400000],['cash','Tunai','Kas & bank',750000],
    ['rdpu','RDPU · Contoh','RDPU',20000,1600],['usd','Tabungan USD','Tabungan USD',1200,16300],['gold','Emas','Emas',10,2400000],['etf','ETF · Contoh','ETF',7.25,2000000]
  ].map(([id,name,cls,now,price])=>{const a={id,name,cls,price,open:0,units:['RDPU','ETF'].includes(cls)};if(investment(a)){a.openingCost=({rdpu:28500000,usd:18600000,gold:22000000,etf:13500000})[id];a.priceDate=TODAY;a.quoteCurrency=id==='etf'?'USD':'IDR';a.quote=id==='etf'?125:price;a.fx=id==='etf'?16000:1;a.symbol=id==='etf'?'ETF fiktif':'';}a.open=now-balance(tx,a);return a});
  const liabilities=[['laptop','Cicilan 0% laptop',8000000],['cc','Kartu kredit',1850000]]
    .map(([id,name,now])=>{const l={id,name,open:0};l.open=now-owed(tx,l);return l});
  for(const l of liabilities){
    const base=owed(tx,l),monthly=l.id==='laptop'?1000000:625000,first=monthDate(TODAY.slice(0,7)+'-05',1);
    l.original=l.open;l.kind=l.id==='laptop'?'Cicilan barang':'Paylater';l.lender='Contoh';l.account='bca';l.started=TODAY;l.archived=false;
    l.schedule={base,baselineIds:tx.filter(t=>loanTx(t,l.id)).map(t=>t.id),first,monthly,mode:'zero',rate:0,fee:l.id==='laptop'?0:5000,rows:makeSchedule(base,monthly,first,'zero',0,l.id==='laptop'?0:5000,'sample-'+l.id)};
  }
  return upgrade({v:2,demo:true,accounts,liabilities,tx});
}

const toDate=ym=>{const [y,mo]=ym.split('-').map(Number);return new Date(y,mo-1,1)};
const shift=(ym,n)=>{const d=toDate(ym);d.setMonth(d.getMonth()+n);return d.toLocaleDateString('sv-SE').slice(0,7)};
const monthName=(ym,o={month:'long',year:'numeric'})=>toDate(ym).toLocaleDateString(locale,o);

/* ===== Phase 7: lecturer forecasts (never ledger entries) ===== */
const CAL_KINDS={holiday:'Libur nasional / instansi',collective:'Cuti bersama',leave:'Cuti pribadi',absence:'Tidak hadir'};
const CAL_ORDER=['holiday','collective','leave','absence'];
const isMonth=x=>typeof x==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x);
function mealStats(s,month){
  const m=s.lecturer.meal, [y,mo]=month.split('-').map(Number),last=new Date(Date.UTC(y,mo,0)).getUTCDate();
  const cells=[],counts={weekend:0,holiday:0,collective:0,leave:0,absence:0,eligible:0};
  const firstDay=(new Date(Date.UTC(y,mo-1,1)).getUTCDay()+6)%7;
  for(let d=1;d<=last;d++){
    const date=month+'-'+String(d).padStart(2,'0'),weekday=new Date(Date.UTC(y,mo-1,d)).getUTCDay();
    const records=s.lecturer.calendar.filter(e=>e.start<=date&&date<=e.end);
    const matched=CAL_ORDER.find(k=>records.some(e=>e.kind===k));
    const kind=weekday===0||weekday===6?'weekend':matched||'eligible';
    counts[kind]++;cells.push({date,d,kind,records});
  }
  const workdays=last-counts.weekend,raw=moneyRound(counts.eligible*m.rate),manual=Object.hasOwn(m.overrides,month)?m.overrides[month]:null;
  return {month,firstDay,cells,counts,workdays,raw,manual,amount:manual===null?raw:manual,payMonth:shift(month,m.lag)};
}
function managedForecast(s,x,month){
  const l=s.lecturer,m=l.meal,rm=l.monthly,sem=l.semester;
  if(m.enabled&&x.id===m.source&&month>=m.start){
    const a=mealStats(s,shift(month,-m.lag));
    return {expected:a.amount,managed:'meal',detail:'Uang makan '+monthName(a.month)+' · '+a.counts.eligible+' hari'+(a.manual!==null?' · koreksi manual':'')};
  }
  if(rm.enabled&&x.id===rm.source&&month>=rm.start){
    const override=Object.hasOwn(rm.overrides,month),expected=override?rm.overrides[month]:rm.amount;
    return {expected,managed:'monthly',detail:override?'Penyesuaian remunerasi bulan ini':'Remunerasi bulanan'};
  }
  if(sem.enabled&&x.id===sem.source){
    const entries=sem.entries.filter(e=>e.date.startsWith(month));
    return {expected:moneyRound(sum(entries,e=>e.amount)),managed:'semester',detail:entries.length?'Jadwal semester: '+entries.map(e=>e.date).join(', '):'Tidak ada jadwal semester'};
  }
  if(s.academic.enabled&&x.id===s.academic.source){
    const pending=moneyRound(sum(s.academic.publications,p=>p.forecast&&p.expectedDate.startsWith(month)?publicationStats(s,p).pending:0));
    const actual=moneyRound(sum(s.tx,t=>t.type==='in'&&t.src===x.id&&t.date.startsWith(month)?t.amt:0));
    return {expected:moneyRound(actual+pending),pendingOverride:pending,managed:'p3',detail:'Publikasi & P3 · aktual + sisa estimasi terjadwal'};
  }
  return {expected:x.when==='monthly'||x.when===month?x.est:0,managed:'',detail:x.when==='monthly'?'Perkiraan tiap bulan':x.when?'Perkiraan '+monthName(x.when):'Tanpa perkiraan'};
}
function incomeForecast(s,month){
  const actual=sum(s.tx,t=>t.type==='in'&&t.date.startsWith(month)?t.amt:0);
  const lines=s.sources.map(x=>{
    const got=sum(s.tx,t=>t.type==='in'&&t.src===x.id&&t.date.startsWith(month)?t.amt:0);
    const f=managedForecast(s,x,month),closed=!!s.lecturer.closed[month+'|'+x.id];
    return {...x,...f,got,closed,wait:closed?0:(f.pendingOverride??Math.max(0,moneyRound(f.expected-got)))};
  });
  const expected=moneyRound(sum(lines,x=>x.expected)),pending=moneyRound(sum(lines,x=>x.wait));
  return {month,lines,actual,expected,pending,projected:moneyRound(actual+pending)};
}
function lecturerError(s){
  const l=s.lecturer;if(!l||!l.meal||!l.monthly||!l.semester||!Array.isArray(l.calendar)||!l.closed)return 'Format penghasilan dosen tidak valid.';
  const m=l.meal,rm=l.monthly,sem=l.semester,active=[m,rm,sem,...(s.academic?[s.academic]:[])].filter(x=>x.enabled);
  if(active.some(x=>!s.sources.some(src=>src.id===x.source))||new Set(active.map(x=>x.source)).size!==active.length)return 'Sumber pemasukan aktif harus berbeda dan tersedia.';
  const validOverrides=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.entries(o).every(([k,v])=>isMonth(k)&&Number.isFinite(v)&&v>=0);
  if(!Number.isFinite(m.rate)||m.rate<0||!Number.isInteger(m.lag)||m.lag<0||m.lag>3||!isMonth(m.start)||!validOverrides(m.overrides)||!Number.isFinite(rm.amount)||rm.amount<0||!isMonth(rm.start)||!validOverrides(rm.overrides))return 'Pengaturan tarif, bulan, atau remunerasi tidak valid.';
  if(!Array.isArray(sem.entries)||new Set(sem.entries.map(e=>e.id)).size!==sem.entries.length||sem.entries.some(e=>!validDate(e.date)||!Number.isFinite(e.amount)||e.amount<0||typeof e.name!=='string'))return 'Jadwal remunerasi semester tidak valid.';
  if(new Set(l.calendar.map(e=>e.id)).size!==l.calendar.length||l.calendar.some(e=>!validDate(e.start)||!validDate(e.end)||e.end<e.start||!Object.hasOwn(CAL_KINDS,e.kind)||typeof e.note!=='string'))return 'Tanggal atau kategori kalender tidak valid.';
  if(Object.entries(l.closed).some(([k,v])=>typeof v!=='boolean'||!isMonth(k.split('|')[0])||!s.sources.some(x=>x.id===k.split('|')[1])))return 'Status konfirmasi pemasukan tidak valid.';
  return '';
}
/* ===== Phase 8: publication estimates are forecasts, never assets ===== */
const PUB_STAGES={planning:'Rencana',drafting:'Penyusunan naskah',submitted:'Submitted',review:'Under review',revision:'Revision',accepted:'Accepted',published:'Published',indexed:'Terindeks Scopus',withdrawn:'Ditarik / ditolak'};
const QUARTILES={'unknown':'Belum diketahui','Q1':'Q1','Q2':'Q2','Q3':'Q3','Q4':'Q4','non':'Non-Scopus / tanpa kuartil'};
const CLAIM_STAGES={none:'Belum diajukan',submitted:'Diajukan',review:'Verifikasi',approved:'Disetujui',rejected:'Ditolak'};
const receiptRows=(s,p)=>s.academic.receipts.filter(r=>r.pub===p.id);
const allocationRows=(s,r)=>s.academic.allocations.filter(a=>a.receipt===r.id);
const allocatedReceipt=(s,r)=>moneyRound(sum(allocationRows(s,r),a=>a.amount));
const academicLocked=(s,id)=>s.tx.some(t=>t.id===id&&(t.p3Receipt||t.p3Allocation));
function publicationStats(s,p){
  const receipts=receiptRows(s,p),received=moneyRound(sum(receipts,r=>r.amount));
  const allocated=moneyRound(sum(receipts,r=>allocatedReceipt(s,r)));
  const pending=p.closed||p.claim==='rejected'||p.stage==='withdrawn'?0:Math.max(0,moneyRound(p.estimate-received));
  const status=p.closed?(received>0?'Selesai / ditutup':'Ditutup tanpa pencairan'):received>0?(p.estimate>0&&received>=p.estimate?'Cair penuh':'Cair sebagian / belum ditutup'):p.claim==='rejected'?'Ditolak':p.stage==='withdrawn'?'Ditarik':'Belum cair';
  return {received,allocated,pending,status,receipts,available:moneyRound(received-allocated)};
}
function academicError(s){
  const cfg=s.academic;
  if(!cfg||typeof cfg.enabled!=='boolean'||typeof cfg.source!=='string'||!['publications','receipts','allocations'].every(k=>Array.isArray(cfg[k])))return 'Format publikasi & P3 tidak valid.';
  const {publications,receipts,allocations}=cfg;
  if([publications,receipts,allocations].some(list=>list.some(x=>!x||typeof x.id!=='string'||!x.id)||new Set(list.map(x=>x.id)).size!==list.length))return 'ID publikasi, pencairan, atau alokasi duplikat.';
  if((cfg.enabled||receipts.length)&&!s.sources.some(x=>x.id===cfg.source))return 'Sumber P3 tidak tersedia.';
  if(receipts.length&&['meal','monthly','semester'].some(k=>s.lecturer[k].enabled&&s.lecturer[k].source===cfg.source))return 'Sumber P3 tidak boleh dipakai untuk proyeksi dosen lain.';
  for(const p of publications){
    if(typeof p.title!=='string'||!p.title.trim()||!Object.hasOwn(PUB_STAGES,p.stage)||!Object.hasOwn(QUARTILES,p.quartile)||!Object.hasOwn(CLAIM_STAGES,p.claim)||!Number.isFinite(p.estimate)||p.estimate<0||typeof p.closed!=='boolean'||typeof p.forecast!=='boolean'||!['journal','doi','year','expectedDate','publishedDate','note'].every(k=>typeof p[k]==='string')||p.expectedDate&&!validDate(p.expectedDate)||p.publishedDate&&(!validDate(p.publishedDate)||p.publishedDate>TODAY)||p.year&&!/^\d{4}$/.test(p.year))return 'Detail artikel, kuartil, tanggal, atau estimasi P3 tidak valid.';
    if(p.forecast&&p.estimate>0&&!p.expectedDate&&!p.closed&&p.claim!=='rejected'&&p.stage!=='withdrawn')return 'Isi perkiraan tanggal pencairan untuk memasukkan estimasi ke proyeksi.';
  }
  const linkedTx=new Set(),linkedEntry=new Set();
  for(const r of receipts){
    const t=s.tx.find(t=>t.id===r.txId),a=s.accounts.find(a=>a.id===r.acc);
    if(!publications.some(p=>p.id===r.pub)||!t||linkedTx.has(t.id)||t.p3Receipt!==r.id||t.type!=='in'||t.src!==cfg.source||t.acc!==r.acc||t.date!==r.date||t.amt!==r.amount||!a||a.cls!=='Kas & bank'||!validDate(r.date)||r.date>TODAY||!Number.isFinite(r.amount)||r.amount<=0||typeof r.imported!=='boolean')return 'Pencairan P3 dan transaksi aktual tidak konsisten.';
    linkedTx.add(t.id);
    if(allocatedReceipt(s,r)>r.amount)return 'Jumlah alokasi melebihi pencairan aktual.';
  }
  for(const a of allocations){
    const r=receipts.find(r=>r.id===a.receipt),f=s.funds.find(f=>f.id===a.goal),e=s.fundEntries.find(e=>e.id===a.entryId),dest=s.accounts.find(x=>x.id===f?.acc);
    if(!r||!f||!dest||!e||linkedEntry.has(e.id)||e.p3Allocation!==a.id||e.kind!=='add'||e.fund!==f.id||e.qty!==a.qty||e.date!==a.date||!validDate(a.date)||a.date<r.date||a.date>TODAY||!Number.isFinite(a.qty)||a.qty<=0||!Number.isFinite(a.amount)||a.amount<=0||(!f.unit&&a.amount!==a.qty))return 'Alokasi P3 dan riwayat tujuan tidak konsisten.';
    linkedEntry.add(e.id);
    if(a.txId){
      const t=s.tx.find(t=>t.id===a.txId);
      if(!t||linkedTx.has(t.id)||t.p3Allocation!==a.id||t.type!=='transfer'||t.acc!==r.acc||t.to!==f.acc||t.acc===t.to||t.amt!==a.amount||f.unit&&t.qty!==a.qty||t.date!==a.date||linkedFee(s,t.id))return 'Transfer alokasi P3 tidak konsisten.';
      linkedTx.add(t.id);
    }
  }
  if(s.tx.some(t=>(t.p3Receipt||t.p3Allocation)&&!linkedTx.has(t.id))||s.fundEntries.some(e=>e.p3Allocation&&!linkedEntry.has(e.id)))return 'Riwayat P3 kehilangan tautan transaksi atau tujuan.';
  return '';
}
function plan(s,month){
  const inMonth=s.tx.filter(t=>t.date.startsWith(month)),pick=f=>sum(inMonth,t=>f(t)?t.amt:0);
  const sources=incomeForecast(s,month).lines;
  const pending=sum(sources,x=>x.wait),base=pick(t=>t.type==='in')+(s.useEst?pending:0);
  const key=Object.keys(s.budgets).filter(k=>k<=month).sort().pop(),pct=key?s.budgets[key]:s.templates[0].pct;
  const nominal=s.nominal?.[month];
  const lines=POS.map(p=>({p,pct:pct[p]||0,planned:nominal?(nominal[p]||0):Math.round(base*(pct[p]||0)/100),
    actual:pick(t=>p==='Cicilan'?t.type==='debt'||(t.type==='out'&&t.cat==='Cicilan'):(t.type==='out'&&(t.cat||'Lainnya')===p)||(t.type==='transfer'&&t.cat===p&&!investment(s.accounts.find(a=>a.id===t.acc)))),
    done:false, moved:pick(t=>t.type==='transfer'&&t.chk===p&&!investment(s.accounts.find(a=>a.id===t.acc)))}));
  return {sources,pending,base,pct,lines,pendingNames:sources.filter(x=>x.wait).map(x=>x.name).join(', ')};
}
function calc(s,month){
  const val=a=>valueOf(s,a);
  const assets=sum(s.accounts,val),debts=sum(s.liabilities,l=>owed(s.tx,l));
  const total=(ym,type)=>sum(s.tx,t=>t.type===type&&t.date.startsWith(ym)?t.amt:0);
  const alloc={};
  s.accounts.forEach(a=>{const v=val(a);if(v>0)alloc[a.cls]=(alloc[a.cls]||0)+v});
  const goals=s.funds.filter(f=>!f.archived&&f.kind==='goal').map(f=>({
    ...f,have:fundQty(s,f.id),sources:s.accounts.find(a=>a.id===f.acc)?.name||'Akun tidak tersedia'
  }));
  return {...plan(s,month),assets,debts,net:assets-debts,goals,
    income:total(month,'in'),expense:total(month,'out'),principal:total(month,'debt'),debtSummary:debtSummary(s,month),
    alloc:Object.entries(alloc),gross:sum(Object.values(alloc),v=>v),
    flow:[-5,-4,-3,-2,-1,0].map(n=>{const ym=shift(month,n);return [monthName(ym,{month:'short'}),total(ym,'in'),total(ym,'out')+total(ym,'debt')]}),
    count:s.accounts.length,debtNames:s.liabilities.filter(l=>owed(s.tx,l)>0).map(l=>l.name).join(', '),
    prices:s.accounts.filter(a=>unitOf(a)).map(a=>`${a.name} ${rupiah(a.price)} per ${unitOf(a)}`).join(', ')};
}
const rupiah=v=>new Intl.NumberFormat(locale,{style:'currency',currency:'IDR',minimumFractionDigits:0,maximumFractionDigits:0}).format(v);
/* accepts 1.500.000, 1500000, 2,5 and 2.5 */
function parseNum(x){
  if(typeof x==="number")return x;
  let t=String(x).replace(/\s|rp/gi,'');
  if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');
  else if(/^[1-9]\d{0,2}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');
  return t===''?NaN:Number(t);
}
const str=x=>String(x).replace('.',',');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ===== Storage ===== */
let storageOK=true;
try{localStorage.setItem('finora.test','1');localStorage.removeItem('finora.test')}catch(e){storageOK=false}
const load=(k,fallback)=>{try{const v=localStorage.getItem('finora.'+k);return v===null?fallback:JSON.parse(v)}catch(e){return fallback}};
const save=(k,v)=>{try{localStorage.setItem('finora.'+k,JSON.stringify(v))}catch(e){storageOK=false}};

/* ===== Navigation ===== */
const MODS=['Ringkasan','Akun','Transaksi','Pemasukan','Anggaran','Tujuan keuangan','Sinking fund','Investasi','Cicilan','Uang makan','Remunerasi','Publikasi & P3','Simulator','Laporan','Pengaturan'];
const TABS=[['Ringkasan','home','Beranda'],['Transaksi','list','Aktivitas'],['Tambah','plus','Tambah'],['Tujuan keuangan','target','Tujuan'],['Lainnya','more','Lainnya']];
const NAV_GROUPS=[['Workspace',['Ringkasan','Transaksi','Akun']],['Money management',['Pemasukan','Anggaran','Tujuan keuangan','Sinking fund','Cicilan']],['Wealth',['Investasi','Simulator']],['Academic finance',['Uang makan','Remunerasi','Publikasi & P3']],['Insights',['Laporan']],['Preferensi',['Pengaturan']]];
const NAV_ICONS={'Ringkasan':'home','Akun':'wallet','Transaksi':'list','Pemasukan':'income','Anggaran':'budget','Tujuan keuangan':'target','Sinking fund':'safe','Investasi':'growth','Cicilan':'card','Uang makan':'calendar','Remunerasi':'wallet','Publikasi & P3':'book','Simulator':'calculator','Laporan':'growth','Pengaturan':'settings'};
const ICONS={
  plus:'M12 5v14M5 12h14',income:'M19 5L5 19M5 7v12h12',expense:'M5 19L19 5M7 5h12v12',transfer:'M3 7h18l-4-4m4 4-4 4M21 17H3l4-4m-4 4 4 4',budget:'M12 3v9h9A9 9 0 1 1 12 3zM15 3a9 9 0 0 1 6 6h-6z',safe:'M4 5h16v14H4zM8 9h8v6H8zM12 9v6',growth:'M3 20h18M6 16l5-6 4 3 6-8M16 5h5v5',card:'M3 6h18v12H3zM3 10h18M6 15h5',calendar:'M4 5h16v15H4zM7 3v4M17 3v4M4 10h16',book:'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14',calculator:'M5 3h14v18H5zM8 7h8M8 12h2m4 0h2m-8 5h2m4 0h2',settings:'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',wallet:'M3 6h18v14H3zM16 13h2',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  target:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',more:'M5 12h.01M12 12h.01M19 12h.01',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  off:'M3 3l18 18M10 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6.5 6.6C3.700 8.5 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.9'
};
const Icon=({n})=>html`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${ICONS[n]}/></svg>`;
const Logo=()=>html`<div className="brand"><img src="assets/icons/finora-icon.webp" alt="" width="44" height="44"/><div><div className="logo">FINORA</div><p className="brand-tag">Your Money, Your Future.</p></div></div>`;
const NavList=({items,page,go})=>items.map(p=>html`<button key=${p} className=${p===page?'nav on':'nav'} aria-current=${p===page?'page':undefined} onClick=${()=>go(p)}><${Icon} n=${NAV_ICONS[p]||'more'}/><span>${p}</span>${!READY.includes(p)&&html`<span className="soon">Segera</span>`}</button>`);
const NavGroups=({page,go})=>html`<nav className="nav-groups" aria-label="Navigasi utama">${NAV_GROUPS.map(([label,items])=>html`<details key=${label} className="nav-group" open><summary>${label}</summary><${NavList} items=${items} page=${page} go=${go}/></details>`)}</nav>`;
function ThemeControl(){
 const [theme,setTheme]=useState(()=>load('theme','system'));
 return html`<label className="theme-control"><span>Tema</span><select aria-label="Tema tampilan" value=${theme} onChange=${e=>{const t=e.target.value;setTheme(t);save('theme',t);document.documentElement.dataset.theme=t}}><option value="system">Sistem</option><option value="light">Terang</option><option value="dark">Gelap</option></select></label>`;
}
const QuickActions=({openTx,go,onClose,hasAccounts})=>html`<div className="quick-actions">${[['income','Pemasukan','in'],['expense','Pengeluaran','out'],['transfer','Transfer','transfer'],['growth','Investasi','Investasi'],['card','Cicilan','Cicilan'],['wallet','Tambah akun','Akun']].map(([icon,label,dest])=>html`<button key=${label} className="quick-action" onClick=${()=>{if(onClose)onClose();if(['in','out','transfer'].includes(dest)&&hasAccounts)openTx({type:dest});else go(['in','out','transfer'].includes(dest)?'Akun':dest)}}><span className="quick-icon"><${Icon} n=${icon}/></span><span>${label}</span></button>`)}</div>`;
const Dot=({c})=>html`<i className="dot" style=${{background:c}}/>`;

/* ===== Dashboard components ===== */
function NetWorth({c,m,go}){
  return html`<section className="hero" role="button" tabIndex="0" onClick=${()=>go('Kekayaan bersih')} onKeyDown=${e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go('Kekayaan bersih')}}}>
    <span>Kekayaan bersih</span> ↗<strong className="big n">${m(c.net)}</strong>
    <div className="rule" title="Garis emas: porsi liabilitas terhadap aset"><i style=${{width:(c.assets>0?Math.min(100,Math.max(0,c.debts/c.assets*100)):0)+'%'}}/></div>
    <div className="split">
      <div>Total aset<br/><b className="n">${m(c.assets)}</b><small>${c.count} akun dan aset</small></div>
      <div>Total liabilitas<br/><b className="n">${m(c.debts)}</b><small>${c.debtNames}</small></div>
    </div>
  </section>`;
}
function MonthSummary({c,m}){
  const rest=c.income-c.expense-c.principal;
  return html`<div className="flow">
      <div><span className="sub">Pemasukan diterima</span><strong className="n">${m(c.income)}</strong></div>
      <div><span className="sub">Arus keluar (termasuk pokok)</span><strong className="n">${m(c.expense+c.principal)}</strong></div>
      <div><span className="sub">${rest<0?'Defisit':'Surplus'}</span><strong className="n">${m(rest)}</strong></div>
    </div>
    <p className="sub note">Pengeluaran ${m(c.expense)} · Pembayaran pokok ${m(c.principal)}. Estimasi belum diterima: <span className="n">${m(c.pending)}</span>${c.pending?' dari '+c.pendingNames:''}. Tidak masuk hitungan.</p>`;
}
function CashFlow({flow,m}){
  const max=Math.max(1,...flow.flatMap(f=>[f[1],f[2]]));
  return html`<section className="card"><h2>Arus kas 6 bulan</h2>
    <p className="sub"><${Dot} c="var(--in)"/>Pemasukan <span style=${{marginLeft:12}}><${Dot} c="var(--out)"/>Arus keluar (termasuk pokok)</span></p>
    ${!flow.some(f=>f[1]||f[2])?html`<div className="empty-state chart-empty">Belum ada arus kas dalam 6 bulan ini.</div>`:html`<div className="bars">${flow.map(([k,i,o])=>html`<div key=${k} title=${`${k}: masuk ${m(i)}, keluar ${m(o)}`}>
      <div className="pair"><i style=${{height:i/max*100+'%',background:'var(--in)'}}/><i style=${{height:o/max*100+'%',background:'var(--out)'}}/></div>
      <span className="sub">${k}</span></div>`)}</div>`}
  </section>`;
}
function Allocation({c,m}){
  const colors=['var(--c1)','#A8BBA2','#C4A46B','#DCC69B','#7d8b85','#4d6b5f'];
  let at=0;
  const stops=c.alloc.map(([,v],i)=>{const from=at;at+=v/c.gross*100;return `${colors[i%colors.length]} ${from}% ${at}%`}).join(',');
  return html`<section className="card"><h2>Alokasi aset</h2>
    ${!c.gross?html`<div className="empty-state chart-empty">Belum ada aset untuk ditampilkan.</div>`:html`<div className="alloc">
      <div className="donut" role="img" aria-label="Diagram alokasi aset" style=${{background:stops?`conic-gradient(${stops})`:"var(--line)"}}/>
      <ul>${c.alloc.map(([k,v],i)=>html`<li className="row" key=${k} title=${m(v)}><span><${Dot} c=${colors[i%colors.length]}/>${k}</span><span className="n">${Math.round(v/c.gross*100)}%</span></li>`)}</ul>
    </div>`}
    <p className="sub">Harga manual: ${c.prices||'belum ada aset berunit'}.</p>
  </section>`;
}
function Goals({c,m,go}){
  return html`<section className="card"><h2>Tujuan keuangan</h2><p className="sub">Alokasi dari saldo akun, tidak menambah kekayaan.</p>
    ${!c.goals.length&&html`<p className="sub">Belum ada tujuan keuangan.</p>`}
    ${c.goals.map(g=>{const pct=Math.round(g.have/g.target*100);
      return html`<div className="goal" key=${g.id}>
        <div className="row"><span>${personal(g.name)}</span><span className="n">${pct}%</span></div>
        <div className="bar"><i style=${{width:Math.min(100,pct)+'%'}}/></div>
        <p className="sub"><span className="n">${m(g.have,g.unit)}</span> dari <span className="n">${m(g.target,g.unit)}</span> ·  ${g.sources}${g.unit&&g.unit!=='USD'&&g.unit!=='g'?' · target dalam satuan instrumen':''}</p>
      </div>`})}
    <button className="link" onClick=${()=>go('Tujuan keuangan')}>Kelola tujuan keuangan</button>
  </section>`;
}
const newest=tx=>[...tx].reverse().sort((a,b)=>b.date.localeCompare(a.date));
function TxRow({t,s,m,children}){
  const a=s.accounts.find(x=>x.id===t.acc)||{},b=s.accounts.find(x=>x.id===t.to)||{};
  const converts=t.type==='transfer'&&(a.cls!=='Kas & bank'||b.cls!=='Kas & bank');
  const where=personal(t.type==='transfer'?`${a.name} ${locale==='en-US'?'to':'ke'} ${b.name}`:a.name);
  const sign=t.type==='in'?'+':(t.type==='out'||t.type==='debt')?'−':t.type==='adjust'?(t.amt<0?'−':'+'):'';
  const date=new Date(t.date+'T00:00').toLocaleDateString(locale,{day:'numeric',month:'short'});
  return html`<li className="row"><div>${personal(t.label)}<div className="sub">${date}, ${t.debtGroup?'Cicilan · '+partLabel[t.debtPart]:converts?'Konversi aset':TYPES[t.type]}, ${where}${t.type==='out'&&t.cat?', '+t.cat:''}${t.type==='transfer'&&t.qty?' · '+m(t.qty,unitOf(a)||unitOf(b)||'unit'):''}</div></div>
    <div className="right"><span className="n">${sign}${m(Math.abs(t.amt),t.type==='adjust'?unitOf(a):'')}</span>${children&&html`<div>${children}</div>`}</div></li>`;
}
function Recent({s,m,go}){
  return html`<section className="card"><h2>Transaksi terbaru</h2><p className="sub">Transfer, konversi aset, penyesuaian, dan pokok utang bukan pemasukan atau pengeluaran.</p>
    ${!s.tx.length&&html`<p className="empty-state">Belum ada transaksi. Mulai dari aksi cepat.</p>`}<ul>${newest(s.tx).slice(0,7).map(t=>html`<${TxRow} key=${t.id} t=${t} s=${s} m=${m}/>`)}</ul>
    <button className="link" onClick=${()=>go('Transaksi')}>Lihat semua transaksi</button></section>`;
}

/* ===== Forms ===== */
function Confirm({label,onYes}){
  const [ask,setAsk]=useState(false);
  return html`<button className=${ask?'act err':'act'} onClick=${()=>{if(ask){setAsk(false);onYes()}else setAsk(true)}} onBlur=${()=>setAsk(false)}>${ask?(locale==='en-US'?'Yes, '+tr(label).toLowerCase():'Ya, '+label.toLowerCase()):label}</button>`;
}
const focusDialog=node=>{if(node&&!node.contains(document.activeElement))node.focus()};
function dialogKeys(e,onClose){
 if(e.key==='Escape'){e.preventDefault();onClose();return true}
 if(e.key==='Tab'){
   const node=e.currentTarget,items=Array.from(node.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href],textarea:not([disabled])')).filter(el=>el.getClientRects().length>0);
   if(!items.length){e.preventDefault();return true}
   const first=items[0],last=items[items.length-1],active=document.activeElement;
   if(e.shiftKey&&(active===first||active===node)){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&(active===last||active===node)){e.preventDefault();first.focus()}
 }
 return false;
}
function Form({title,init,fields,onSave,onClose,hide=false}){
  const [v,setV]=useState(init);
  const [err,setErr]=useState('');
  const list=fields(v);
  const pick=f=>f.options.some(o=>o[0]===v[f.k])?v[f.k]:(f.options[0]||[''])[0];
  const submit=()=>{
    const out={...v};
    list.forEach(f=>{if(f.options)out[f.k]=pick(f)});
    writeError='';const msg=onSave(out)||writeError;
    msg?setErr(msg):onClose();
  };
  const change=k=>e=>{setV({...v,[k]:e.target.value});setErr('')};
  return html`<div className="modal" onClick=${e=>e.target===e.currentTarget&&onClose()}>
    <div className="card sheet" role="dialog" tabIndex="-1" ref=${focusDialog} aria-modal="true" aria-label=${title} onKeyDown=${e=>{if(dialogKeys(e,onClose))return;if(e.key==='Enter'&&e.target.tagName==='INPUT')submit()}}>
      <h2>${title}</h2>
      ${list.map(f=>html`<label key=${f.k}>${f.label}
        ${f.options?html`<select value=${pick(f)} onChange=${change(f.k)}>${f.options.map(([o,l])=>html`<option key=${o} value=${o}>${l}</option>`)}</select>`
          :html`<${f.num?Numeric:"input"} type=${hide&&f.num&&(!f.type||f.type==='text')?'password':f.type||'text'} inputMode=${f.num?'decimal':undefined} max=${f.type==='date'&&!f.future?TODAY:undefined} value=${v[f.k]??''} onChange=${change(f.k)}/>`}
        ${f.hint&&!hide&&html`<small className="sub">${f.hint}</small>`}
      </label>`)}
      ${err&&html`<p className="err" role="alert">${err}</p>`}
      <div className="acts"><button className="btn" onClick=${onClose}>Batal</button><button className="btn primary" onClick=${submit}>Simpan</button></div>
    </div>
  </div>`;
}
// Mark literal user text before the UI translation boundary.
const personal=text=>locale==='en-US'?new String(text??''):text;
const opt=list=>list.map(x=>[x.id,personal(x.name)]);
const txFields=(s,m)=>v=>{
  const src=v.type==='transfer'||v.type==='adjust'?s.accounts:v.type==='debt'?s.accounts.filter(a=>a.cls==='Kas & bank'):s.accounts.filter(a=>!investment(a));
  const a=src.find(x=>x.id===v.acc)||src[0]||{};
  const b=s.accounts.find(x=>x.id===v.to)||s.accounts[0]||{};
  const unit=v.type==='adjust'?unitOf(a):v.type==='transfer'?unitOf(a)||unitOf(b):'';
  const f=[{k:'type',label:'Jenis',options:Object.entries(TYPES)},{k:'acc',label:v.type==='transfer'?'Dari akun':'Akun',options:opt(src)}];
  if(v.type==='transfer')f.push({k:'to',label:'Ke akun',options:opt(s.accounts)});
  if(v.type==='debt')f.push({k:'liab',label:'Utang',options:opt(s.liabilities.filter(l=>!l.archived&&owed(s.tx,l)>0))});
  if(v.type==='in')f.push({k:'src',label:'Sumber pemasukan',options:opt(s.sources)});
  if(v.type==='out')f.push({k:'cat',label:'Pos anggaran',options:OUT.map(p=>[p,p])});
  if(v.type==='transfer')f.push({k:'cat',label:'Dihitung sebagai',options:[['','Transfer biasa'],...SAVE.map(p=>[p,p])]});
  if(v.type==='adjust')f.push({k:'amt',num:1,label:`Saldo sebenarnya saat ini (${unit||'Rp'})`,hint:a.id?`Tercatat: ${m(balance(s.tx,a),unit)}. Selisihnya bukan pemasukan atau pengeluaran.`:''});
  else f.push({k:'amt',num:1,label:'Nominal (Rp)',hint:parseNum(v.amt)>0?m(parseNum(v.amt)):''});
  if(v.type==='transfer'&&unit)f.push({k:'qty',num:1,label:`Jumlah unit (${unit})`});
  f.push({k:'date',type:'date',label:'Tanggal'},{k:'label',label:'Keterangan'});
  return f;
};
const accFields=s=>v=>{
  const old=s.accounts.find(a=>a.id===v.id),used=!!old&&(investment(old)||s.tx.some(t=>t.acc===v.id||t.to===v.id)||s.funds.some(f=>f.acc===v.id));
  const cats=used?[old.cls]:Object.keys(CATS);
  const cls=cats.includes(v.cls)?v.cls:cats[0];
  const {units,valueOnly}=modes(old,v,cls);
  const temp={cls,units,valueOnly,quoteCurrency:v.currency};
  const unit=unitOf(temp),foreign=cls!=='Tabungan USD'&&v.currency==='USD';
  const hasSnapshot=!!old?.basis||!!old?.cutover;
  const f=[{k:'name',label:'Nama akun / instrumen'},{k:'cls',label:'Kategori',options:cats.map(c=>[c,category(c)])}];
  if(investment(temp)){
    f.push({k:'mode',label:'Mode',options:[['simple','Sederhana'],['advanced','Lanjutan']]});
    f.push({k:'platform',label:'Platform / broker'});
    if(cls!=='Tabungan USD'&&(!old||!unit||v.mode==='advanced'))f.push({k:'currency',label:unit?'Mata uang harga':'Mata uang instrumen (nilai dalam Rp)',options:[['IDR','IDR'],['USD','USD']]});
    if(!unit){
      if(!used||!hasSnapshot&&!s.tx.some(t=>t.to===old.id||t.acc===old.id))f.push({k:'value',num:1,label:'Nilai saat ini (Rp)'});
      else if(!hasSnapshot)f.push({k:'open',num:1,label:'Saldo awal (Rp)',hint:'Gunakan Perbarui nilai untuk penilaian terbaru.'});
    }
  }
  if(!hasSnapshot&&((unit&&(!old||v.mode==='advanced'))||!investment(temp)))f.push({k:'open',num:1,label:'Saldo awal ('+(unit||'Rp')+')',hint:used?'Mengubah saldo awal ikut mengubah saldo sekarang.':''});
  if(v.mode==='advanced')f.push({k:'symbol',label:'Ticker (opsional)'});

  if(unit&&(!old||v.mode==='advanced')){
    f.push({k:'price',num:1,label:cls==='Tabungan USD'?'Kurs manual (Rp per USD)':cls==='RDPU'&&!foreign?'NAB per unit (Rp)':cls==='Emas'&&!foreign?'Harga jual kembali per gram (Rp)':(unit==='saham'?'Harga pasar per saham (':'Harga per '+unit+' (')+(foreign?'USD':'Rp')+')'});
    if(foreign)f.push({k:'fx',num:1,label:'Kurs USD/IDR manual (Rp per USD)'});
    f.push({k:'priceDate',type:'date',label:'Tanggal harga / kurs'});
  }
  if(investment(temp))f.push({k:'notes',label:'Catatan (opsional)'});
  if(investment(temp)&&!hasSnapshot)f.push({k:'openingCost',num:1,label:'Total modal dari saldo awal (Rp, opsional)',hint:'Kosongkan jika tidak tahu. Modal tidak sama dengan nilai pasar saat ini.'});
  return f;
};

/* ===== Pages ===== */
function Accounts({s,m,c,openAcc,openTx,delAcc,reset,go}){
  return html`<div className="stack">
    <div className="toolbar"><span>Total aset <b className="n">${m(c.assets)}</b></span><button className="btn primary" onClick=${()=>openAcc()}>Tambah akun</button></div>
    <section className="card">${!s.accounts.length&&html`<div className="empty-state"><p>Belum ada akun.</p><button className="btn primary" onClick=${()=>openAcc()}>Tambah akun pertama</button></div>`}<ul>${s.accounts.map(a=>{const u=unitOf(a),q=balance(s.tx,a);
      return html`<li id=${"item-"+a.id} className="row" key=${a.id}><div>${personal(a.name)}<div className="sub">${a.cls}${u&&`, ${m(q,u)} × ${m(a.price)}`}</div>${reserved(s,a.id)>0&&html`<div className="sub">Dicadangkan ${m(reserved(s,a.id),u)} · Bebas ${m(freeQty(s,a),u)}</div>`}</div>
        <div className="right"><span className=${q<0?'n err':'n'}>${m(q*(u?a.price:1))}</span>
          <div><button className="act" onClick=${()=>openAcc(a)}>Ubah</button><button className="act" onClick=${()=>openTx({type:'adjust',acc:a.id})}>Sesuaikan saldo</button><${Confirm} label="Hapus" onYes=${()=>delAcc(a)}/></div>
        </div></li>`})}</ul></section>
    <section className="card"><div className="toolbar"><h2>Liabilitas</h2><button className="link" onClick=${()=>go('Cicilan')}>Kelola cicilan</button></div><p className="sub">Saldo pokok berkurang saat pembayaran aktual dicatat.</p>
      <ul>${s.liabilities.filter(l=>!l.archived).map(l=>html`<li className="row" key=${l.id}><span>${personal(l.name)}</span><span className="n">${m(owed(s.tx,l))}</span></li>`)}</ul></section>
    <p className="sub">Data contoh dan backup tersedia di Pengaturan.</p>
  </div>`;
}
function Transactions({s,m,month,openTx,delTx}){
  const [type,setType]=useState('all');
  const [query,setQuery]=useState('');
  const list=newest(s.tx).filter(t=>t.date.startsWith(month)&&(type==='all'||t.type===type)&&[t.label,t.cat,s.accounts.find(a=>a.id===t.acc)?.name].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  return html`<div className="stack">
    <div className="toolbar"><input aria-label="Cari transaksi" placeholder="Cari transaksi…" value=${query} onChange=${e=>setQuery(e.target.value)}/><select aria-label="Filter jenis" value=${type} onChange=${e=>setType(e.target.value)}><option value="all">Semua jenis</option>${Object.entries(TYPES).map(([k,l])=>html`<option key=${k} value=${k}>${l}</option>`)}</select>
      <button className="btn primary" onClick=${()=>openTx()}>Tambah transaksi</button></div>
    <section className="card">${list.length?html`<ul>${list.map(t=>html`<${TxRow} key=${t.id} t=${t} s=${s} m=${m}>${t.p3Receipt||t.p3Allocation?html`<span className="sub">Terhubung ke P3</span>`:html`<button className="act" onClick=${()=>openTx(t)}>Ubah</button><${Confirm} label="Hapus" onYes=${()=>delTx(t.id)}/>`}<//>`)}</ul>`
      :html`<p className="sub">Belum ada transaksi untuk pilihan ini. Tambahkan lewat tombol di atas.</p>`}</section>
  </div>`;
}

function Income({s,m,c,month,openTx,openSrc,delSrc,go,toggleClosed}){
  return html`<div className="stack">
    <div className="toolbar"><span>Diterima <b className="n">${m(c.income)}</b>, estimasi <b className="n">${m(c.pending)}</b></span><button className="btn primary" onClick=${()=>openSrc()}>Tambah sumber</button></div><div className="toolbar"><button className="btn" onClick=${()=>go('Uang makan')}>Kalender uang makan</button><button className="btn" onClick=${()=>go('Remunerasi')}>Proyeksi pendapatan</button><button className="btn" onClick=${()=>go('Publikasi & P3')}>Publikasi & P3</button></div>
    <section className="card"><ul>${c.sources.map(x=>html`<li className="row" key=${x.id}>
      <div>${personal(x.name)}<div className="sub">${x.detail} · ${m(x.expected)}${x.closed?' · Estimasi ditutup':x.wait?', belum diterima '+m(x.wait):''}</div></div>
      <div className="right"><span className="n">${m(x.got)}</span><div>
        <button className="act" onClick=${()=>x.managed==='p3'?go('Publikasi & P3'):openTx({type:'in',src:x.id,amt:x.wait||'',label:x.name,date:dayIn(month)})}>Catat diterima</button>
        <button className="act" onClick=${()=>openSrc(x)}>Ubah</button>${(x.wait>0||x.closed)&&html`<button className="act" onClick=${()=>toggleClosed(x.id,month)}>${x.closed?'Buka estimasi':'Tutup estimasi'}</button>`}<${Confirm} label="Hapus" onYes=${()=>delSrc(x)}/></div></div></li>`)}</ul></section>
  </div>`;
}
function Budget({s,m,c,hide,month,setPct,applyTpl,openTpl,toggleEst,openDest,openRec,delRec,openTx,setNominal,switchMode,openAllocation}){
  const fixed=!!s.nominal?.[month], total=sum(c.lines,l=>l.pct), allocated=sum(c.lines,l=>l.planned),name=id=>(s.accounts.find(a=>a.id===id)||{}).name;
  const moves=c.lines.filter(l=>l.planned>0&&name(s.from)&&name(s.dest[l.p])&&s.dest[l.p]!==s.from);
  return html`<div className="stack">
    <section className="card"><div className="toolbar"><h2>Anggaran vs aktual</h2>
        <select aria-label="Terapkan template" value="" onChange=${e=>applyTpl(e.target.value)}><option value="">Terapkan template</option>${s.templates.map(t=>html`<option key=${t.id} value=${t.id}>${personal(t.name)}</option>`)}</select></div>
      <p className="sub">Dasar alokasi <span className="n">${m(c.base)}</span>. <label><input type="checkbox" checked=${!!s.useEst} onChange=${toggleEst}/> Sertakan estimasi</label></p>
      <div className="toolbar"><button className="btn" onClick=${switchMode}>${fixed?"Gunakan persentase":"Gunakan nominal Rp"}</button><button className="btn" onClick=${openAllocation}>Alokasi per pemasukan</button></div><p className="sub">Dialokasikan ${m(allocated)} · Sisa ${m(c.base-allocated)}</p><p className=${!fixed&&total>100?'sub err':'sub'}> ${fixed?"Mode nominal":"Total alokasi "+total+"%"}${!fixed&&total>100?', melebihi pemasukan':''}</p>
      ${c.lines.map(l=>{const left=l.planned-l.actual,saving=SAVE.includes(l.p);return html`<div className="goal" key=${l.p}>
        <div className="row"><span>${l.p}</span><span>${fixed?html`<${Numeric} type=${hide?'password':'text'} style=${{width:130}} inputMode="numeric" aria-label=${"Nominal "+l.p} value=${l.planned} onChange=${e=>setNominal(l.p,e.target.value)}/>`:html`<${Numeric} className="pct" inputMode="numeric" aria-label=${"Persen "+l.p} value=${l.pct} onChange=${e=>setPct(l.p,e.target.value)}/>%`}</span></div>
        <div className="bar"><i className=${!saving&&left<0?'over':''} style=${{width:Math.min(100,l.planned?l.actual/l.planned*100:l.actual?100:0)+'%'}}/></div>
        ${l.p==='Cicilan'&&html`<p className="sub">Jadwal belum dibayar bulan ini: ${m(c.debtSummary.due)} (pokok, bunga, biaya). ${c.debtSummary.noSchedule?c.debtSummary.noSchedule+' utang belum memiliki jadwal.':''}</p>`}<p className="sub">Aktual <span className="n">${m(l.actual)}</span> dari <span className="n">${m(l.planned)}</span>, ${left<0?(saving?'lebih ':'lewat ')+m(-left):'sisa '+m(left)}</p></div>`})}
      ${!fixed&&html`<button className="link" onClick=${openTpl}>Simpan sebagai template</button>`}</section>
    <section className="card"><h2>Checklist transfer</h2><p className="sub">Rencana dari anggaran. Selesai setelah transfernya dicatat.</p>
      <ul>${moves.map(l=>html`<li className="row" key=${l.p}><div>${l.p}<div className="sub">${name(s.from)} ke ${name(s.dest[l.p])}, <span className="n">${m(l.planned)}</span></div></div>
        ${l.moved>=l.planned?html`<span className="sub">✓ Sudah</span>`:html`<button className="act" onClick=${()=>openTx({type:'transfer',acc:s.from,to:s.dest[l.p],amt:l.planned-l.moved,cat:SAVE.includes(l.p)?l.p:'',chk:l.p,label:'Transfer '+l.p,date:dayIn(month)})}>Catat transfer</button>`}</li>`)}</ul>
      <button className="link" onClick=${openDest}>Atur tujuan transfer</button></section>
    <section className="card"><h2>Pengeluaran rutin</h2>
      <ul>${s.recurring.map(r=>{const done=s.tx.some(t=>t.rec===r.id&&t.date.startsWith(month)),due=month+'-'+String(r.day).padStart(2,'0'),late=!done&&due<TODAY;
        return html`<li className="row" key=${r.id}><div>${personal(r.name)}<div className=${late?'sub err':'sub'}>${done?'✓ Sudah dibayar':(late?'Terlambat, tanggal ':'Jatuh tempo tanggal ')+r.day}, ${r.cat}</div></div>
        <div className="right"><span className="n">${m(r.amt)}</span><div>
          ${!done&&html`<button className="act" onClick=${()=>openTx({type:'out',acc:r.acc,amt:r.amt,cat:r.cat,rec:r.id,label:r.name,date:due<TODAY?due:TODAY})}>Catat bayar</button>`}
          <button className="act" onClick=${()=>openRec(r)}>Ubah</button><${Confirm} label="Hapus" onYes=${()=>delRec(r.id)}/></div></div></li>`})}</ul>
      <button className="link" onClick=${()=>openRec()}>Tambah pengeluaran rutin</button></section>
  </div>`;
}

/* ===== Phase 4 pages ===== */
const fundLabel={add:'Setoran',release:'Pelepasan dana',spend:'Belanja'};
function FundsPage({s,m,month,kind,openFund,openEntry,deleteEntry,archiveFund,deleteFund,go}){
  const [showArchive,setShowArchive]=useState(false);
  const all=s.funds.filter(f=>f.kind===kind);
  const funds=all.filter(f=>!!f.archived===showArchive);
  const isSink=kind==='sinking',title=isSink?'Sinking fund':'Tujuan keuangan';
  const active=all.filter(f=>!f.archived);
  const value=f=>{const a=s.accounts.find(a=>a.id===f.acc);return fundQty(s,f.id)*(f.unit?a?.price||0:1)};
  return html`<div className="stack">
    <section className="card fund-head">
      <div><span className="sub">Total dana dicadangkan (nilai IDR saat ini)</span><strong className="n fund-total">${m(sum(active,value))}</strong><p className="sub">Sudah termasuk dalam saldo akun dan total aset.</p></div>
      <button className="btn primary" onClick=${()=>openFund(kind)}>+ ${isSink?'Tambah sinking fund':'Tambah tujuan'}</button>
    </section>
    <div className="toolbar"><p className="sub">${active.length} aktif · ${all.length-active.length} diarsipkan</p><button className="btn" onClick=${()=>setShowArchive(!showArchive)}>${showArchive?'Lihat aktif':'Lihat arsip'}</button></div>
    ${!funds.length&&html`<section className="card"><h2>${showArchive?'Belum ada arsip':'Mulai '+title.toLowerCase()}</h2><p className="sub">${showArchive?'Dana yang diarsipkan akan muncul di sini.':isSink?'Buat kantong untuk pakaian, konferensi, atau perjalanan. Saldo yang tidak digunakan otomatis dibawa ke bulan berikutnya.':'Buat target dan hubungkan dengan akun penyimpan dana. Catat setoran dari saldo yang sudah tersedia.'}</p>${!showArchive&&!s.accounts.length&&html`<button className="link" onClick=${()=>go('Akun')}>Buat akun terlebih dahulu</button>`}</section>`}
    <div className="fund-grid">${funds.map(f=>{
      const a=s.accounts.find(x=>x.id===f.acc),u=f.unit,have=fundQty(s,f.id),h=fundSummary(s,f,month),pct=f.target?Math.round(have/f.target*100):0;
      const history=newest(s.fundEntries.filter(e=>e.fund===f.id));
      return html`<section className="card fund-card" key=${f.id}>
        <div className="toolbar"><h2>${personal(f.name)}</h2><span className="fund-chip">${f.archived?'Arsip':f.target&&have>=f.target?'Tercapai':isSink?'Rollover aktif':'Aktif'}</span></div>
        <p className="sub">${a?.name||'Akun tidak tersedia'} · ${u||'IDR'}${f.funding?' · '+f.funding:''}</p>
        <div className="fund-balance"><span className="sub">Saldo dicadangkan saat ini</span><strong className="n">${m(have,u)}</strong></div>
        ${f.target>0&&html`<div><div className="toolbar sub"><span>Target ${m(f.target,u)}</span><b>${pct}%</b></div><div className="bar fund-progress"><i style=${{width:Math.min(100,pct)+'%'}}/></div><p className="sub">${have>=f.target?'Target tercapai':'Kurang '+m(round(f.target-have),u)}</p></div>`}
        <p className="sub">${f.deadline?'Target tanggal '+f.deadline+(!f.archived&&f.target>have&&f.deadline<TODAY?' · Terlewat':''):'Tanpa batas tanggal'}${f.monthly?' · Target setoran/bulan '+m(f.monthly,u):''}</p>
        ${isSink&&html`<div className="fund-month">
          <h3>${monthName(month)}</h3>
          <div className="fund-stats">
            <div><span className="sub">Saldo bawaan</span><b className="n">${m(h.prior,u)}</b></div>
            <div><span className="sub">Setoran</span><b className="n">${m(h.added,u)}</b></div>
            <div><span className="sub">Belanja / pelepasan</span><b className="n">${m(h.spent+h.released,u)}</b></div>
            <div><span className="sub">Sisa / rollover</span><b className="n">${m(h.ending,u)}</b></div>
          </div>
          ${f.monthly>0&&html`<p className="sub">Setoran bulan ini: ${Math.round(h.added/f.monthly*100)}% dari target bulanan (tidak otomatis mendebit akun).</p>`}
        </div>`}
        ${!isSink&&f.monthly>0&&html`<p className="sub">Setoran ${monthName(month)}: ${m(h.added,u)} / ${m(f.monthly,u)}</p>`}
        ${!f.archived&&html`<div className="fund-actions"><button className="btn primary" onClick=${()=>openEntry(f,'add')}>+ Setor</button><button className="btn" onClick=${()=>openEntry(f,'release')}>Lepas dana</button>${a?.cls==='Kas & bank'&&html`<button className="btn" onClick=${()=>openEntry(f,'spend')}>Catat belanja</button>`}</div><p className="sub">Setoran memakai saldo bebas: ${m(a?Math.max(0,freeQty(s,a)):0,u)}. Transfer aktual dicatat terpisah.</p>`}
        <details className="fund-history"><summary>Riwayat dana (${history.length})</summary>
          ${!history.length&&html`<p className="sub">Belum ada riwayat.</p>`}
          ${history.map(e=>html`<div className="row" key=${e.id}><div><b>${fundLabel[e.kind]}</b><p className="sub">${e.date}${e.note?' · '+e.note:''}</p></div><div className="right"><span className="n">${e.kind==='add'?'+':'−'}${m(e.qty,u)}</span>${!f.archived&&html`<div>${e.p3Allocation?html`<button className="act" onClick=${()=>go("Publikasi & P3")}>Kelola di P3</button>`:html`<${Confirm} label=${e.kind==='spend'?'Hapus belanja & transaksi':'Hapus catatan'} onYes=${()=>deleteEntry(e)}/>`}</div>`}</div></div>`)}
        </details>
        <div className="toolbar fund-footer"><button className="act" onClick=${()=>openFund(kind,f)}>Ubah</button><${Confirm} label=${f.archived?'Aktifkan kembali':'Arsipkan'} onYes=${()=>archiveFund(f)}/>${!history.length&&html`<${Confirm} label="Hapus dana" onYes=${()=>deleteFund(f)}/>`}</div>
      </section>`;
    })}</div>
  </div>`;
}

/* ===== Phase 5 UI ===== */
const pnlClass=v=>v===null?'sub':v<0?'err':'pnl-up';
function Portfolio({s,m,hide,openAcc,openPrice,openBasis,openTrade,deleteTrade,convertLegacy,go,delAcc,archive}){
  const [filter,setFilter]=useState('all');
  const items=s.accounts.filter(investment).map(a=>({a,...investmentStats(s,a)}));
  const total=sum(items,x=>x.value),basis=sum(items,x=>x.basis??0),known=items.every(x=>x.basis!==null);
  const realizedKnown=items.every(x=>x.realized!==null),realized=sum(items,x=>x.realized??0);
  const metric=v=>v===null?'Belum diketahui':m(v);
  const gain=v=>v===null?'Belum diketahui':(v>0?'+':'')+m(v);
  const visible=items.filter(x=>filter==='archive'?x.a.archived:!x.a.archived&&(filter==='all'||x.a.cls===filter));
  const colors=['#183D35','#A8BBA2','#C4A46B','#799989','#50676D','#92765D','#7B804F','#446E68','#C6A78D','#778795','#8A645D','#A38D85','#597348','#BBB09D','#923'];
  const held=INVEST.filter(cls=>items.some(x=>x.a.cls===cls));
  return html`<div className="stack">
    <div className="toolbar"><p className="sub">Nilai pasar per catatan harga terakhir · IDR</p><button className="btn primary" onClick=${()=>openAcc(undefined,'RDPU')}>+ Tambah investasi</button></div>
    <section className="hero">
      <span>Nilai portofolio</span><strong className="big n">${m(total)}</strong>
      <div className="portfolio-metrics">
        <div><small>Modal tersisa</small><b className="n">${metric(known?basis:null)}</b></div>
        <div><small>Untung / rugi belum direalisasi</small><b className="n">${gain(known?total-basis:null)}</b></div>
        <div><small>Untung / rugi terealisasi</small><b className="n">${gain(realizedKnown?realized:null)}</b></div>
      </div>
      ${!known&&html`<p className="sub" style=${{color:'#DCC69B',marginTop:12}}>Sebagian modal belum diketahui. Isi snapshot modal untuk melihat return.</p>`}
      <p className="sub" style=${{color:'#DCC69B',marginTop:10}}>Total untung / rugi tercatat: <b className="n">${gain(known&&realizedKnown?total-basis+realized:null)}</b>${known&&basis>0?' · Return belum direalisasi '+(hide?'•••':((total-basis)/basis*100).toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2})+'%'):''}</p><p className="sub" style=${{color:'#A8BBA2',marginTop:8}}>Investasi sudah termasuk dalam total aset; keuntungan bukan pemasukan gaji. Hasil tercatat sejak saldo awal atau snapshot tiap akun.</p>
    </section>
    ${items.length>0&&html`<section className="card"><h2>Komposisi portofolio</h2>
      <div className="portfolio-allocation">${held.map((cls,i)=>{const val=sum(items.filter(x=>x.a.cls===cls),x=>x.value);return html`<div key=${cls} style=${{flex:total>0?val:1,background:colors[i%colors.length],display:total>0&&val===0?'none':'block'}}/>`})}</div>
      <div className="portfolio-legend">${held.map((cls,i)=>{const val=sum(items.filter(x=>x.a.cls===cls),x=>x.value);return html`<div key=${cls}><span><${Dot} c=${colors[i%colors.length]}/>${category(cls)}</span><b className="n">${m(val)}</b><small className="sub">${hide?'•••':total>0?(val/total*100).toLocaleString(locale,{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'0%'}</small></div>`})}</div>
    </section>`}
    <div className="toolbar"><h2>Kepemilikan</h2><select aria-label="Filter investasi" value=${filter} onChange=${e=>setFilter(e.target.value)}><option value="all">Semua instrumen</option><option value="archive">Arsip</option>${INVEST.map(x=>html`<option key=${x} value=${x}>${category(x)}</option>`)}</select></div>
    ${!visible.length&&html`<section className="card"><h2>Belum ada instrumen</h2><p className="sub">Tambah RDPU, tabungan USD, emas, atau ETF. Satu akun investasi mewakili satu produk.</p><button className="link" onClick=${()=>openAcc(undefined,'RDPU')}>Tambah instrumen pertama</button></section>`}
    <div className="fund-grid">${visible.map(x=>{const a=x.a,u=unitOf(a),legacy=!u;
      const priceLabel=a.cls==='Tabungan USD'?'Kurs USD/IDR':a.cls==='RDPU'?'NAB/unit':a.cls==='Emas'?'Harga jual/gram':u==='unit'?'Harga per unit':'Harga/saham';
      const currency=quoteCurrency(a);
      return html`<section className="card fund-card" id=${"item-"+a.id} key=${a.id}>
        <div className="toolbar"><h2>${personal(a.name)}</h2><span className="fund-chip">${a.cls}</span></div>
        <p className="sub">${a.symbol||a.platform?personal(a.symbol||a.platform):a.cls} ${legacy?' · IDR':''}</p>
        <div className="fund-balance"><span className="sub">Nilai saat ini</span><strong className="n">${m(x.value)}</strong></div>
        <div className="portfolio-stats">
          <div><span className="sub">${legacy?'Saldo tercatat':'Kuantitas'}</span><b className="n">${m(x.qty,u)}</b></div>
          <div><span className="sub">Modal tersisa</span><b className="n">${metric(x.basis)}</b></div>
          <div><span className="sub">Harga rata-rata (Rp)</span><b className="n">${metric(x.avg)}</b></div>
          <div><span className="sub">${legacy?'Penilaian':'Harga pasar / kurs'}</span><b className="n">${legacy?'Nilai IDR':currency==='USD'?m(a.quote??a.price,'USD'):m(a.price)}</b></div>
        </div>
         ${legacy&&a.priceDate&&html`<p className="sub">Penilaian: ${a.priceDate}</p>`}
        ${!legacy&&html`<p className="sub">${priceLabel} ${currency==='USD'?'· kurs '+m(a.fx)+' / USD · ':''}${a.priceDate?' · '+a.priceDate:' · tanggal belum diisi'}</p>`}
        <div className="portfolio-return">
          <div><span className="sub">Belum direalisasi</span><b className=${'n '+pnlClass(x.unrealized)}>${gain(x.unrealized)}</b><small className="sub">${x.roi===null?'—':hide?'•••':(x.roi>0?'+':'')+x.roi.toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2})+'%'}</small></div>
          <div><span className="sub">Terealisasi</span><b className=${'n '+pnlClass(x.realized)}>${gain(x.realized)}</b><small className="sub">${x.trackedFrom?'Sejak '+x.trackedFrom:'Riwayat tercatat'}</small></div>
        </div>
        ${legacy&&html`<p className="sub">Saldo dicatat dalam Rp. Return penjualan tidak dihitung tanpa unit; perbarui nilai pasar dan snapshot modal jika diperlukan.</p>`}
        ${reserved(s,a.id)>0&&html`<p className="sub">Dicadangkan untuk tujuan: ${m(reserved(s,a.id),u)} · Bebas ${m(freeQty(s,a),u)}</p>`}
        <div className="fund-actions"><button className="btn primary" onClick=${()=>openTrade(a,'buy')}>+ Beli / top up</button><button className="btn" onClick=${()=>openTrade(a,'sell')}>Jual / cairkan</button><button className="btn" onClick=${()=>openPrice(a)}>${legacy?'Perbarui nilai':'Perbarui harga'}</button></div>
        <div className="fund-actions"><button className="act" onClick=${()=>openBasis(a)}>Atur snapshot modal</button><button className="act" onClick=${()=>openAcc(a)}>Ubah instrumen</button>${legacy&&html`<button className="act" onClick=${()=>convertLegacy(a)}>Aktifkan unit</button>`}</div>
        <div className="fund-actions"><button className="act" onClick=${()=>archive(a)}>${a.archived?'Pulihkan':'Arsipkan'}</button><button className="act" onClick=${()=>delAcc(a)}>Hapus</button></div>
        <details className="fund-history"><summary>Riwayat investasi (${x.history.length})</summary>
          ${!x.history.length&&html`<p className="sub">Belum ada transaksi setelah saldo awal / snapshot. Transaksi lama tetap tersedia di menu Transaksi.</p>`}
          ${x.history.map(h=>html`<div key=${h.t.id} className="row"><div><b>${h.t.type==='transfer'?(h.step>0?'Beli / top up':'Jual / cairkan'):'Penyesuaian'}</b><p className="sub">${h.t.date} · ${personal(h.t.label)}</p>${h.t.type==='transfer'&&html`<p className="sub">${m(h.t.amt)}${h.fee?' · biaya '+m(h.fee):''}${h.result!==null?' · hasil terealisasi '+gain(h.result):''}</p>`}</div><div className="right"><span className="n">${h.step>0?'+':'−'}${m(Math.abs(h.step),u)}</span>${h.t.trade&&!snapshotLocked(s,h.t.id)&&html`<div><${Confirm} label="Hapus transaksi" onYes=${()=>deleteTrade(h.t)}/></div>`}</div></div>`)}
        </details>
      </section>`;
    })}</div>
    <p className="sub">Metode modal: rata-rata tertimbang, biaya beli menambah modal; biaya jual mengurangi hasil penjualan. Return adalah perubahan terhadap modal tersisa, bukan annualized return. Harga dan kurs diisi manual.</p>
  </div>`;
}

/* ===== Phase 6 UI ===== */
function Installments({s,m,hide,month,openLoan,openSchedule,editDue,openPayment,removePayment,archiveLoan,deleteLoan,go}){
  const [archived,setArchived]=useState(false);
  const [filter,setFilter]=useState('all');
  const summary=debtSummary(s,month),active=s.liabilities.filter(l=>!l.archived),outstanding=sum(s.liabilities,l=>owed(s.tx,l));
  const loans=s.liabilities.filter(l=>!!l.archived===archived&&(filter==='all'||l.id===filter));
  const monthKeys=Array.from({length:6},(_,i)=>shift(month,i)),forecast=monthKeys.map(ym=>({ym,v:moneyRound(sum(summary.pending.filter(r=>r.date.startsWith(ym)),r=>r.remaining))}));
  const max=Math.max(1,...forecast.map(x=>x.v));
  return html`<div className="stack">
    <div className="toolbar"><p className="sub">Kelola kewajiban dan jadwal pembayaran</p><button className="btn primary" onClick=${()=>openLoan()}>+ Tambah utang</button></div>
    <section className="hero debt-hero">
      <span>Total sisa pokok utang</span><strong className="big n">${m(outstanding)}</strong>
      <div className="portfolio-metrics">
        <div><small>Jadwal belum dibayar · ${monthName(month,{month:'long'})}</small><b className="n">${m(summary.due)}</b></div>
        <div><small>Jatuh tempo terlewat (semua bulan)</small><b className="n">${m(summary.overdue)}</b></div>
        <div><small>Pembayaran aktual bulan ini</small><b className="n">${m(summary.actual)}</b></div>
      </div>
      <p className="sub" style=${{color:'#DCC69B',marginTop:12}}>${summary.next?'Jadwal berikutnya: '+summary.next.loan+' · '+summary.next.date+' · '+m(summary.next.remaining):'Tidak ada tagihan terjadwal yang tersisa.'}</p>
      <p className="sub" style=${{color:'#A8BBA2',marginTop:8}}>Sisa pokok sudah termasuk total liabilitas. Bunga/admin terencana tidak menambah utang maupun pengeluaran sampai dibayar.${summary.noSchedule?' '+summary.noSchedule+' utang belum memiliki jadwal.':''}</p>
    </section>
    <section className="card"><h2>Proyeksi kewajiban 6 bulan</h2><p className="sub">Sisa jadwal pokok + bunga + admin, bukan transaksi otomatis.</p>
      <div className="debt-forecast">${forecast.map(x=>html`<div key=${x.ym}><span className="sub">${monthName(x.ym,{month:'short'})}</span><div className="debt-track"><i style=${{width:hide?'0%':(x.v/max*100)+'%'}}/></div><b className="n">${m(x.v)}</b></div>`)}</div>
    </section>
    <div className="toolbar"><h2>${archived?'Arsip utang':'Daftar utang'} · ${active.length} aktif</h2><div className="tools"><select aria-label="Filter utang" value=${filter} onChange=${e=>setFilter(e.target.value)}><option value="all">Semua</option>${s.liabilities.map(l=>html`<option key=${l.id} value=${l.id}>${personal(l.name)}</option>`)}</select><button className="btn" onClick=${()=>{setArchived(!archived);setFilter('all')}}>${archived?'Lihat aktif':'Lihat arsip'}</button></div></div>
    ${!loans.length&&html`<section className="card"><h2>${archived?'Belum ada arsip':'Belum ada utang'}</h2><p className="sub">${archived?'Utang yang sudah lunas dapat diarsipkan.':'Catat sisa pokok Paylater, cicilan barang, atau pinjaman yang sedang berjalan. Buat jadwal sesuai tagihan.'}</p></section>`}
    <div className="fund-grid">${loans.map(l=>{
      const left=owed(s.tx,l),original=l.original??l.open,paid=moneyRound(original-left),pct=original>0?Math.min(100,Math.max(0,paid/original*100)):100;
      const rows=loanSchedule(s,l),upcoming=rows.filter(r=>r.remaining>0),history=paymentHistory(s,l);
      const costs=sum(history,h=>h.interest+h.fee),estCharges=sum(rows,r=>r.left.interest+r.left.fee);
      const rate=l.schedule?.rate??0,mode=l.schedule?.mode;
      const status=l.archived?'Arsip':left===0&&upcoming.length===0?'Lunas':upcoming.some(r=>r.date<TODAY)?'Terlambat':'Aktif';
      const primary=upcoming[0];const plannedAccount=s.accounts.find(a=>a.id===l.account);
      return html`<section className="card fund-card" id=${"item-"+l.id} key=${l.id}>
        <div className="toolbar"><h2>${personal(l.name)}</h2><span className=${'fund-chip '+(status==='Terlambat'?'err':'')}>${status}</span></div>
        <p className="sub">${l.kind||'Utang'}${l.lender?' · '+l.lender:''}${plannedAccount?' · '+plannedAccount.name:''}</p>
        <div className="fund-balance"><span className="sub">Sisa pokok</span><strong className="n">${m(left)}</strong></div>
        <div className="toolbar sub"><span>Pokok kontrak ${m(original)}</span><span>${hide?'•••':pct.toLocaleString(locale,{minimumFractionDigits:1,maximumFractionDigits:1})+'%'} dilunasi</span></div>
        <div className="bar fund-progress"><i style=${{width:hide?'0%':pct+'%'}}/></div>
        <div className="portfolio-stats">
          <div><span className="sub">Pokok telah dibayar (termasuk sebelum dicatat)</span><b className="n">${m(paid)}</b></div>
          <div><span className="sub">Bunga + admin aktual tercatat</span><b className="n">${m(costs)}</b></div>
          <div><span className="sub">Sisa tagihan terjadwal</span><b className="n">${m(sum(upcoming,r=>r.remaining))}</b></div>
          <div><span className="sub">Biaya terencana tersisa</span><b className="n">${m(estCharges)}</b></div>
        </div>
        ${l.schedule?html`<p className="sub">${mode==='zero'?(rows.some(r=>r.interest>0)?'Bunga nominal manual':'Bunga 0%'):rate+'% / bulan · '+(mode==='flat'?'flat':'menurun')} · ${upcoming.length} tagihan tersisa${primary?' · Berikutnya '+primary.date:''}</p>`:html`<p className="sub">Belum ada jadwal pembayaran. Buat jadwal untuk melihat estimasi bulanan.</p>`}
        ${!l.archived&&html`<div className="fund-actions">
          ${primary&&html`<button className="btn primary" onClick=${()=>openPayment(l,primary)}>Bayar berikutnya</button>`}
          <button className=${primary?'btn':'btn primary'} onClick=${()=>openPayment(l,null)}>${left===0?'Catat biaya':l.schedule?'Bayar ekstra':'Catat pembayaran'}</button>
          <button className="btn" onClick=${()=>openSchedule(l)}>${l.schedule?'Susun ulang jadwal':'Buat jadwal'}</button>
        </div>`}
        ${l.schedule&&html`<details className="fund-history" open=${rows.length<=4}><summary>Jadwal pembayaran (${rows.length})</summary>
          ${!rows.length&&html`<p className="sub">Pokok sudah lunas, tidak ada jadwal baru.</p>`}
          ${rows.map((r,i)=>html`<div className="debt-due" key=${r.id}>
            <div className="toolbar"><b>Angsuran ${i+1} · ${r.date}</b><span className=${'fund-chip '+(r.status==='Terlambat'?'err':'')}>${r.status}</span></div>
            <div className="debt-due-values"><span>Pokok <b>${m(r.principal)}</b></span><span>Bunga <b>${m(r.interest)}</b></span><span>Admin <b>${m(r.fee)}</b></span></div>
            <div className="toolbar"><span className="sub">Sudah dibayar ${m(r.paidTotal)} · Sisa <b>${m(r.remaining)}</b></span>
              ${!l.archived&&html`<div>${r.remaining>0&&html`<button className="act" onClick=${()=>openPayment(l,r)}>Catat bayar</button>`}<button className="act" onClick=${()=>editDue(l,r)}>Ubah jadwal</button></div>`}
            </div>
          </div>`)}
        </details>`}
        <details className="fund-history"><summary>Riwayat pembayaran (${history.length})</summary>
          ${!history.length&&html`<p className="sub">Belum ada pembayaran yang tercatat.</p>`}
          ${history.map(h=>html`<div className="debt-due" key=${h.id}><div className="toolbar"><b>${h.date}</b><b className="n">${m(h.total)}</b></div><div className="debt-due-values"><span>Pokok <b>${m(h.principal)}</b></span><span>Bunga <b>${m(h.interest)}</b></span><span>Admin <b>${m(h.fee)}</b></span></div><p className="sub">${s.accounts.find(a=>a.id===h.acc)?.name||''} · ${personal(h.label)}</p>
            ${!l.archived&&html`<div>${h.locked?html`<span className="sub">Riwayat sebelum jadwal saat ini</span>`:html`<${Confirm} label="Hapus pembayaran" onYes=${()=>removePayment(l,h)}/>`}</div>`}
          </div>`)}
        </details>
        <div className="toolbar fund-footer"><button className="act" onClick=${()=>openLoan(l)}>Ubah utang</button><${Confirm} label=${l.archived?'Aktifkan':'Arsipkan'} onYes=${()=>archiveLoan(l)}/>${!history.length&&html`<${Confirm} label="Hapus utang" onYes=${()=>deleteLoan(l)}/>`}</div>
      </section>`;
    })}</div>
    <p className="sub">Bunga jadwal dihitung sebagai estimasi bulanan berdasarkan metode yang dipilih; sesuaikan dengan tagihan aktual. Pembayaran pokok menurunkan kas dan liabilitas, bunga/admin menjadi pengeluaran. Tidak ada pembayaran otomatis.</p>
  </div>`;
}

/* ===== Phase 7 UI ===== */
const calLabel={eligible:'Hari kerja dihitung',weekend:'Akhir pekan',...CAL_KINDS};
function MealPage({s,m,month,openMeal,openCal,removeCal,openMealOverride,clearMealOverride,go,setMonth}){
  const a=mealStats(s,month),cfg=s.lecturer.meal,records=s.lecturer.calendar.filter(e=>e.start<=month+'-31'&&e.end>=month+'-01').sort((a,b)=>a.start.localeCompare(b.start));
  const configured=cfg.enabled&&a.payMonth>=cfg.start;
  const actual=sum(s.tx,t=>t.type==='in'&&t.src===cfg.source&&t.date.startsWith(a.payMonth)?t.amt:0);
  return html`<div className="stack">
    <div className="toolbar"><p className="sub">Periode kerja · ${monthName(month)}</p><button className="btn primary" onClick=${openMeal}>Atur uang makan</button></div>
    <section className="hero"><span>Estimasi uang makan · ${monthName(month)}</span><strong className="big n">${m(a.amount)}</strong><div className="portfolio-metrics"><div><small>Hari kerja (Sen–Jum)</small><b>${a.workdays}</b></div><div><small>Hari dibayar</small><b>${a.counts.eligible}</b></div><div><small>Tarif harian</small><b>${m(cfg.rate)}</b></div></div><p className="sub" style=${{color:'#DCC69B',marginTop:12}}>Perkiraan cair: ${monthName(a.payMonth)} · ${configured?'Terhubung ke proyeksi':'Belum terhubung ke proyeksi'}</p>${configured&&html`<p className="sub" style=${{color:'#A8BBA2'}}>Aktual tercatat pada bulan pencairan: ${m(actual)}</p>`}</section>
    <section className="card">
      <div className="toolbar"><h2>Kalender hari kerja</h2><div className="tools"><button className="btn" onClick=${()=>setMonth(shift(month,-1))}>‹</button><button className="btn" onClick=${()=>setMonth(shift(month,1))}>›</button><button className="btn primary" onClick=${()=>openCal(undefined,month+'-01')}>+ Catatan</button></div></div>
      <p className="sub">Klik tanggal untuk menambahkan pengecualian. Sabtu/Minggu otomatis tidak dihitung.</p>
      <div className="meal-calendar">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>html`<div className="meal-weekday" key=${d}>${d}</div>`)}${Array.from({length:a.firstDay},(_,i)=>html`<div key=${'blank'+i}/>`)}
        ${a.cells.map(d=>html`<button key=${d.date} className=${'meal-day '+d.kind} title=${d.date+' · '+calLabel[d.kind]+(d.records.length?' · '+d.records.map(x=>x.note||CAL_KINDS[x.kind]).join('; '):'')} onClick=${()=>openCal(d.records.length===1?d.records[0]:undefined,d.date)}><b>${d.d}</b><small>${d.kind==='eligible'?'✓':d.kind==='weekend'?'–':d.kind==='holiday'?'L':d.kind==='collective'?'CB':d.kind==='leave'?'C':'A'}</small></button>`)}
      </div>
      <div className="meal-legend">${Object.keys(calLabel).map(k=>html`<span key=${k}><i className=${'meal-swatch '+k}/>${calLabel[k]} · ${a.counts[k]}</span>`)}</div>
      <p className="sub">Catatan yang bertumpuk hanya mengurangi satu hari. Akhir pekan tidak dikurangi lagi. Tambahkan tanggal libur sesuai kalender resmi instansi; kalender nasional tidak diisi otomatis.</p>
    </section>
    <section className="card"><div className="toolbar"><h2>Libur, cuti, dan ketidakhadiran</h2><button className="link" onClick=${()=>openCal(undefined,month+'-01')}>Tambah rentang</button></div>
      ${!records.length&&html`<p className="sub">Belum ada pengecualian yang tercatat pada bulan ini.</p>`}
      ${records.map(e=>html`<div className="row" key=${e.id}><div><b>${CAL_KINDS[e.kind]}</b><div className="sub">${e.start}${e.end!==e.start?' – '+e.end:''}${e.note?' · '+e.note:''}</div></div><div><button className="act" onClick=${()=>openCal(e)}>Ubah</button><${Confirm} label="Hapus" onYes=${()=>removeCal(e.id)}/></div></div>`)}
    </section>
    <section className="card"><h2>Rincian perhitungan</h2><div className="row"><span>Hari kerja eligible × tarif</span><b className="n">${m(a.raw)}</b></div>${a.manual!==null&&html`<div className="row"><span>Koreksi nilai akhir</span><b className="n">${m(a.manual)}</b></div>`}<div className="row"><b>Estimasi akhir</b><b className="n">${m(a.amount)}</b></div><div className="fund-actions"><button className="btn" onClick=${()=>openMealOverride(month)}>Koreksi estimasi</button>${a.manual!==null&&html`<${Confirm} label="Hapus koreksi" onYes=${()=>clearMealOverride(month)}/>`}</div><p className="sub">Koreksi hanya mengganti proyeksi, bukan saldo. Jika uang makan cair, catat melalui menu Pemasukan dengan sumber yang ditautkan.</p><button className="link" onClick=${()=>{setMonth(a.payMonth);go('Pemasukan')}}>Buka pemasukan bulan pencairan</button></section>
  </div>`;
}
function RemunPage({s,m,month,openMonthly,openMonthOverride,removeMonthOverride,openSemester,openSemesterEntry,removeSemesterEntry,go,toggleClosed,setMonth}){
  const l=s.lecturer,rm=l.monthly,sem=l.semester,f=incomeForecast(s,month);
  const rows=Array.from({length:12},(_,i)=>incomeForecast(s,shift(month,i)));
  const max=Math.max(1,...rows.map(x=>x.projected));
  return html`<div className="stack">
    <section className="hero"><span>Proyeksi total pemasukan · ${monthName(month)}</span><strong className="big n">${m(f.projected)}</strong><div className="portfolio-metrics"><div><small>Estimasi rencana</small><b>${m(f.expected)}</b></div><div><small>Sudah diterima</small><b>${m(f.actual)}</b></div><div><small>Belum diterima</small><b>${m(f.pending)}</b></div></div><p className="sub" style=${{color:'#A8BBA2',marginTop:10}}>Proyeksi = aktual + estimasi belum diterima. Tidak menjadi aset sebelum transaksi aktual dicatat.</p></section>
    <div className="fund-grid">
      <section className="card fund-card"><div className="toolbar"><h2>Remunerasi bulanan</h2><span className="fund-chip">${rm.enabled?'Aktif':'Nonaktif'}</span></div><div className="fund-balance"><span className="sub">Nominal standar per bulan</span><strong className="n">${m(rm.amount)}</strong></div><p className="sub">Mulai ${monthName(rm.start)} · ${s.sources.find(x=>x.id===rm.source)?.name||'Belum ditautkan'}</p><div className="fund-actions"><button className="btn" onClick=${openMonthly}>Atur remun bulanan</button><button className="btn primary" onClick=${()=>openMonthOverride(month)}>+ Penyesuaian bulan</button></div><p className="sub">Gunakan nominal Rp0 untuk bulan tanpa remunerasi.</p>
        ${Object.entries(rm.overrides).sort(([a],[b])=>a.localeCompare(b)).map(([ym,v])=>html`<div className="row" key=${ym}><div>${monthName(ym)}<div className="sub">${v===0?'Tidak menerima remun':'Nominal khusus'}</div></div><div className="right"><b className="n">${m(v)}</b><div><button className="act" onClick=${()=>openMonthOverride(ym)}>Ubah</button><${Confirm} label="Hapus" onYes=${()=>removeMonthOverride(ym)}/></div></div></div>`)}
      </section>
      <section className="card fund-card"><div className="toolbar"><h2>Remunerasi semester</h2><span className="fund-chip">${sem.enabled?'Aktif':'Nonaktif'}</span></div><p className="sub">Jadwalkan setiap pencairan secara terpisah karena nominal dan waktu bisa berbeda.</p><div className="fund-actions"><button className="btn" onClick=${openSemester}>Atur sumber</button><button className="btn primary" onClick=${()=>openSemesterEntry()}>+ Jadwal pencairan</button></div>
        ${!sem.entries.length&&html`<p className="sub">Belum ada jadwal remunerasi semester.</p>`}${[...sem.entries].sort((a,b)=>a.date.localeCompare(b.date)).map(e=>html`<div className="row" key=${e.id}><div><b>${personal(e.name)}</b><div className="sub">${e.date} · Estimasi</div></div><div className="right"><b className="n">${m(e.amount)}</b><div><button className="act" onClick=${()=>openSemesterEntry(e)}>Ubah</button><${Confirm} label="Hapus" onYes=${()=>removeSemesterEntry(e.id)}/></div></div></div>`)}
      </section>
    </div>
    <section className="card"><div className="toolbar"><h2>Rincian proyeksi ${monthName(month)}</h2><button className="link" onClick=${()=>go('Pemasukan')}>Catat pemasukan aktual</button></div><p className="sub">Gapok, uang makan, remunerasi, P3, dan sumber lain dari menu Pemasukan.</p>
      ${f.lines.map(x=>html`<div className="row" key=${x.id}><div><b>${personal(x.name)}</b><div className="sub">${x.detail} · ${m(x.expected)}</div><div className="sub">Diterima ${m(x.got)}${x.closed?' · Ditutup':''}</div></div><div className="right"><b className="n">${m(x.wait)}</b><div className="sub">Belum diterima</div>${(x.wait>0||x.closed)&&html`<button className="act" onClick=${()=>toggleClosed(x.id,month)}>${x.closed?'Buka estimasi':'Tutup estimasi'}</button>`}</div></div>`)}
    </section>
    <section className="card"><h2>Proyeksi 12 bulan</h2><p className="sub">Nominal tiap bulan berasal dari sumber yang diaktifkan. Tidak memperlakukan estimasi sebagai saldo tersedia.</p><div className="forecast-scroll"><table className="forecast-table"><thead><tr><th>Bulan</th><th>Rencana</th><th>Diterima</th><th>Belum diterima</th><th>Proyeksi total</th></tr></thead><tbody>${rows.map(x=>html`<tr key=${x.month}><td><button className="link" onClick=${()=>setMonth(x.month)}>${monthName(x.month,{month:'short',year:'numeric'})}</button></td><td>${m(x.expected)}</td><td>${m(x.actual)}</td><td>${m(x.pending)}</td><td><b>${m(x.projected)}</b></td></tr>`)}<tr><th>Total</th><th>${m(sum(rows,x=>x.expected))}</th><th>${m(sum(rows,x=>x.actual))}</th><th>${m(sum(rows,x=>x.pending))}</th><th>${m(sum(rows,x=>x.projected))}</th></tr></tbody></table></div></section>
  </div>`;
}
/* ===== App ===== */
/* ===== Phase 8 UI ===== */
function Publications({s,m,month,go,openAcademic,openPublication,deletePublication,openReceipt,removeReceipt,openP3Allocation,removeP3Allocation}){
  const cfg=s.academic,all=cfg.publications.map(p=>({...p,...publicationStats(s,p)}));
  const [stage,setStage]=useState('all'),[quartile,setQuartile]=useState('all'),[status,setStatus]=useState('all'),[query,setQuery]=useState('');
  const filtered=all.filter(p=>(stage==='all'||p.stage===stage)&&(quartile==='all'||p.quartile===quartile)&&(status==='all'||(status==='pending'?p.pending>0:status==='paid'?p.received>0:p.closed||p.claim==='rejected'||p.stage==='withdrawn'))&&[p.title,p.journal,p.doi].join(' ').toLowerCase().includes(query.toLowerCase()));
  const estimated=sum(all,p=>p.estimate),remaining=sum(all,p=>p.pending),received=sum(all,p=>p.received),allocated=sum(all,p=>p.allocated);
  const scheduled=cfg.enabled?incomeForecast(s,month).lines.find(x=>x.managed==='p3')?.wait||0:0;
  const unlinked=s.tx.filter(t=>t.type==='in'&&t.src===cfg.source&&!t.p3Receipt);
  const accountName=id=>s.accounts.find(a=>a.id===id)?.name||'Akun';
  const goalName=id=>s.funds.find(f=>f.id===id)?.name||'Tujuan tidak tersedia';
  return html`<div className="stack">
    <section className="hero p3-hero">
      <span>Insentif publikasi P3 yang sudah diterima</span><strong className="big n">${m(received)}</strong>
      <div className="portfolio-metrics">
        <div><small>Total estimasi artikel</small><b className="n">${m(estimated)}</b></div>
        <div><small>Sisa estimasi belum diterima</small><b className="n">${m(remaining)}</b></div>
        <div><small>Dialokasikan ke tujuan (historis)</small><b className="n">${m(allocated)}</b></div>
      </div><p className="p3-foot">Hanya pencairan aktual yang masuk ledger aset. Alokasi merupakan bagian dari aset yang sama, bukan tambahan kekayaan.</p>
    </section>
    <section className="card stack">
      <div className="toolbar"><h2>Proyeksi insentif · ${monthName(month)}</h2><button className="btn" onClick=${openAcademic}>Atur sumber P3</button></div>
      <div className="portfolio-stats"><div><span className="sub">Sisa estimasi masuk proyeksi bulan ini</span><b className="n">${m(scheduled)}</b></div><div><span className="sub">Penghubung proyeksi</span><b>${cfg.enabled?'Aktif':'Nonaktif'}</b></div></div>
      <p className="sub">${cfg.enabled?'Sisa estimasi artikel yang dipilih menggantikan perkiraan sumber '+(s.sources.find(x=>x.id===cfg.source)?.name||'P3')+'.':'Aktifkan penghubung agar estimasi artikel terjadwal menggantikan estimasi sumber P3 lama.'} Nilai estimasi bukan saldo yang bisa dibelanjakan. Masukkan nominal bersih sesuai kebijakan institusimu; kuartil dan tarif tidak diambil otomatis.</p>
      ${unlinked.length>0&&html`<p className="sub note">Ada ${unlinked.length} pemasukan P3 lama yang belum ditautkan ke artikel (${m(sum(unlinked,t=>t.amt))}). Saat mencatat pencairan, pilih transaksi yang sudah ada agar tidak mencatat uang dua kali.</p>`}
      <button className="link" onClick=${()=>go('Pemasukan')}>Lihat pemasukan dan proyeksi</button>
    </section>
    <div className="toolbar"><h2>Artikel akademik (${all.length})</h2><button className="btn primary" onClick=${()=>openPublication()}>+ Tambah artikel</button></div>
    <div className="p3-filters"><input aria-label="Cari artikel" placeholder="Cari judul, jurnal, DOI" value=${query} onChange=${e=>setQuery(e.target.value)}/><select aria-label="Filter tahap publikasi" value=${stage} onChange=${e=>setStage(e.target.value)}><option value="all">Semua tahap</option>${Object.entries(PUB_STAGES).map(([k,v])=>html`<option key=${k} value=${k}>${v}</option>`)}</select><select aria-label="Filter kuartil" value=${quartile} onChange=${e=>setQuartile(e.target.value)}><option value="all">Semua kuartil</option>${Object.entries(QUARTILES).map(([k,v])=>html`<option key=${k} value=${k}>${v}</option>`)}</select><select aria-label="Filter pencairan" value=${status} onChange=${e=>setStatus(e.target.value)}><option value="all">Semua pencairan</option><option value="pending">Estimasi tersisa</option><option value="paid">Sudah ada pencairan</option><option value="closed">Ditutup / ditolak</option></select></div>
    ${!filtered.length&&html`<section className="card"><h2>${all.length?'Tidak ada artikel yang cocok':'Mulai perjalanan publikasi'}</h2><p className="sub">${all.length?'Ubah filter untuk melihat artikel lainnya.':'Tambahkan naskah yang sedang disusun, jurnal tujuan, kuartil, dan perkiraan insentif P3.'}</p>${!all.length&&html`<button className="link" onClick=${()=>openPublication()}>Tambah artikel pertama</button>`}</section>`}
    <div className="fund-grid">${filtered.map(p=>html`<section className="card fund-card p3-card" key=${p.id}>
      <div className="toolbar"><span className="fund-chip">${QUARTILES[p.quartile]}${p.year?' · '+p.year:''}</span><span className="fund-chip">${PUB_STAGES[p.stage]}</span></div>
      <h2>${personal(p.title)}</h2><p className="sub">${p.journal?personal(p.journal):'Jurnal belum ditentukan'}${p.publishedDate?' · Terbit '+p.publishedDate:''}</p>
      ${p.doi&&html`<p className="sub p3-wrap">DOI: ${p.doi}</p>`}
      <div className="fund-balance"><span className="sub">Diterima aktual · ${p.status}</span><strong className="n">${m(p.received)}</strong></div>
      <div className="bar fund-progress" role="progressbar" aria-label="Progres pencairan P3" aria-valuenow=${Math.min(100,p.estimate>0?Math.round(p.received/p.estimate*100):0)} aria-valuemin="0" aria-valuemax="100"><i style=${{width:Math.min(100,p.estimate>0?p.received/p.estimate*100:0)+'%'}}/></div>
      <div className="portfolio-stats"><div><span className="sub">Estimasi bersih</span><b className="n">${m(p.estimate)}</b></div><div><span className="sub">Sisa estimasi</span><b className="n">${m(p.pending)}</b></div><div><span className="sub">Alokasi historis</span><b className="n">${m(p.allocated)}</b></div><div><span className="sub">Belum ditautkan ke tujuan</span><b className="n">${m(p.available)}</b></div></div>
      <div className="fund-month"><h3>Pengajuan P3 · ${CLAIM_STAGES[p.claim]}</h3><p className="sub">Target pencairan: ${p.expectedDate||'Belum dijadwalkan'}</p><p className="sub">${p.closed?'Estimasi ditutup':p.forecast?'Disertakan dalam proyeksi saat aktif':'Tidak disertakan dalam proyeksi'}${p.expectedDate&&p.pending>0&&p.expectedDate<TODAY?' · Melewati perkiraan tanggal':''}</p>${p.intendedGoal&&html`<p className="sub">Rencana penggunaan: ${goalName(p.intendedGoal)} (belum menjadi saldo tujuan)</p>`}${p.note&&html`<p className="sub p3-wrap">${personal(p.note)}</p>`}</div>
      <div className="fund-actions"><button className="btn primary" onClick=${()=>openReceipt(p)}>+ Catat / tautkan pencairan</button><button className="btn" onClick=${()=>openPublication(p)}>Ubah artikel & P3</button></div>
      <details className="fund-history" open=${p.receipts.length>0}><summary>Riwayat pencairan (${p.receipts.length})</summary>
        ${!p.receipts.length&&html`<p className="sub">Belum ada pencairan tercatat.</p>`}
        ${p.receipts.map(r=>{const used=allocatedReceipt(s,r),left=moneyRound(r.amount-used);return html`<div className="p3-receipt" key=${r.id}>
          <div className="toolbar"><div><b className="n">${m(r.amount)}</b><p className="sub">${r.date} · ${accountName(r.acc)}${r.imported?' · Transaksi ditautkan':''}</p></div><${Confirm} label=${r.imported?'Lepas tautan':'Hapus pencairan'} onYes=${()=>removeReceipt(r)}/></div>
          <p className="sub">Belum dialokasikan: ${m(left)} (batas riwayat, bukan saldo bebas rekening)</p>
          ${allocationRows(s,r).map(a=>{const f=s.funds.find(f=>f.id===a.goal);return html`<div className="row" key=${a.id}><div><b>${goalName(a.goal)}</b><p className="sub">${a.date} · ${a.txId?'Transfer + cadangan':'Cadangan saldo yang sudah ada'}${f?.unit?' · '+m(a.qty,f.unit):''}</p></div><div className="right"><span className="n">${m(a.amount)}</span><div><${Confirm} label="Batalkan alokasi" onYes=${()=>removeP3Allocation(a)}/></div></div></div>`})}
          ${left>0&&html`<button className="link" onClick=${()=>openP3Allocation(r,p)}>+ Alokasikan ke tujuan / sinking fund</button>`}
        </div>`})}
      </details>
      <div className="toolbar fund-footer">${!p.receipts.length&&html`<${Confirm} label="Hapus artikel" onYes=${()=>deletePublication(p)}/>`}</div>
    </section>`)}</div>
    <button className="link" onClick=${()=>go('Tujuan keuangan')}>Lihat progres tujuan keuangan</button>
  </div>`;
}

/* ===== Phase 9: scenario models. These functions never modify the ledger. ===== */
const SIM_TABS={saving:'Target tabungan',emergency:'Dana darurat',income:'Penurunan pendapatan',purchase:'Kemampuan membeli',installment:'Bandingkan cicilan',worth:'Proyeksi net worth'};
const SIM_LIMIT=1e15;
const simAmount=n=>Number.isFinite(n)&&Math.abs(n)<=SIM_LIMIT;
const simFmt=n=>str(moneyRound(n));
const simMonths=(date,base=TODAY)=>{
  if(!validDate(date)||date<=base)return 1;
  const d=toDate(date.slice(0,7)),b=toDate(base.slice(0,7));
  return Math.max(1,Math.min(120,(d.getFullYear()-b.getFullYear())*12+d.getMonth()-b.getMonth()));
};
function simulatorBase(s,month){
  const tx=s.tx.filter(t=>t.date.startsWith(month)),actualIncome=sum(tx,t=>t.type==='in'?t.amt:0);
  // One-off semester remuneration and P3 are deliberately excluded from routine income.
  const oneOff=new Set(['sem','p3',s.lecturer.semester.source,s.academic.source]);
  const regular=new Set(['gapok','um','remun',s.lecturer.meal.source,s.lecturer.monthly.source,...s.sources.filter(x=>x.when==='monthly').map(x=>x.id)]);
  const income=sum(tx,t=>t.type==='in'&&regular.has(t.src)&&!oneOff.has(t.src)?t.amt:0);
  const charge=t=>t.type==='out'&&(!!t.debtGroup||t.cat==='Cicilan');
  const debtCharges=sum(tx,t=>charge(t)?t.amt:0),principal=sum(tx,t=>t.type==='debt'?t.amt:0);
  const expenses=sum(tx,t=>t.type==='out'&&!charge(t)?t.amt:0);
  const banks=s.accounts.filter(a=>a.cls==='Kas & bank'),cash=moneyRound(sum(banks,a=>balance(s.tx,a)));
  const freeCash=moneyRound(Math.max(0,sum(banks,a=>freeQty(s,a))));
  const inv=moneyRound(sum(s.accounts.filter(investment),a=>valueOf(s,a)));
  const other=moneyRound(sum(s.accounts.filter(a=>a.cls!=='Kas & bank'&&!investment(a)),a=>valueOf(s,a)));
  const debts=moneyRound(sum(s.liabilities,l=>owed(s.tx,l)));
  const funds=s.funds.filter(f=>!f.archived).map(f=>{
    const a=s.accounts.find(a=>a.id===f.acc),price=a?priceIDR(a):1;
    return {id:f.id,name:f.name,kind:f.kind,unit:f.unit,account:a?.name||'',target:moneyRound(f.target*price),have:moneyRound(fundQty(s,f.id)*price),monthly:moneyRound(f.monthly*price),deadline:f.deadline,liquid:a&&['Kas & bank','RDPU'].includes(a.cls)};
  });
  const emergency=funds.filter(f=>f.liquid&&/dana\s*darurat|emergency/i.test(f.name));
  const scheduled=debtSummary(s,month);
  return {month,actualIncome,income,expenses,debtCharges,principal,debtPayment:moneyRound(debtCharges+principal),scheduled:scheduled.planned,remainingDue:scheduled.due,pending:incomeForecast(s,month).pending,cash,freeCash,inv,other,debts,assets:moneyRound(cash+inv+other),net:moneyRound(cash+inv+other-debts),funds,emergency:moneyRound(sum(emergency,f=>f.have)),emergencyNames:emergency.map(f=>f.name).join(', '),txCount:tx.length};
}
function simulatorDefaults(b){
  const f=b.funds.find(f=>f.kind==='goal')||b.funds[0],surplus=Math.max(0,b.income-b.expenses-b.debtPayment);
  const fields=(o)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?simFmt(v):v]));
  const contract={price:0,down:0,months:12,mode:'zero',rate:0,monthlyFee:0,upfront:0,quote:0};
  return {
    saving:fields({goal:f?.id||'',target:f?.target||0,current:f?.have||0,monthly:f?.monthly||0,lump:0,months:f?.deadline?simMonths(f.deadline):12}),
    emergency:fields({fund:'',expense:b.expenses+b.debtPayment,months:6,current:b.emergency,monthly:surplus}),
    income:fields({income:b.income,loss:30,expense:b.expenses,debt:b.debtPayment,reserve:b.freeCash,duration:6}),
    purchase:fields({mode:'cash',price:0,down:0,fee:0,payment:0,months:12,cash:b.freeCash,reserve:0,income:b.income,expense:b.expenses,debt:b.debtPayment,saving:0}),
    installment:{a:fields(contract),b:fields({...contract,months:6})},
    worth:fields({cash:b.cash,investment:b.inv,other:b.other,debt:b.debts,income:b.income,expense:b.expenses+b.debtCharges,principal:b.principal,contribution:0,annual:0,months:36})
  };
}
function simRead(raw,rules){
  const result={};
  for(const [k,label,min,max,integer,kind] of rules){
    const n=parseNum(raw[k]??'');
    if(!Number.isFinite(n)||n<min||n>max||integer&&!Number.isInteger(n))return {error:'Isi '+label+' dengan nilai '+(integer?'bilangan bulat ':'')+'yang valid ('+min.toLocaleString(locale)+'–'+max.toLocaleString(locale)+').'};
    result[k]=kind==='money'?moneyRound(n):n;
  }
  return result;
}
const SIM_MONEY=(k,label,min=0)=>[k,label,min,SIM_LIMIT,false,'money'];
const SIM_INT=(k,label,min=1,max=120)=>[k,label,min,max,true];
const simTime=(gap,monthly)=>gap<=0?0:monthly>0?Math.ceil(gap/monthly):null;
function simulateSavings(raw){
  const x=simRead(raw,[SIM_MONEY('target','target',0.01),SIM_MONEY('current','saldo saat ini'),SIM_MONEY('monthly','setoran per bulan'),SIM_MONEY('lump','setoran satu kali'),SIM_INT('months','jangka waktu')]);
  if(x.error)return x;
  const gap=Math.max(0,moneyRound(x.target-x.current-x.lump)),monthsNeeded=simTime(gap,x.monthly),future=moneyRound(x.current+x.lump+x.monthly*x.months);
  return {...x,gap,monthsNeeded,future,required:Math.ceil(gap/x.months),shortfall:Math.max(0,moneyRound(x.target-future)),progress:Math.min(100,x.current/x.target*100),futureProgress:Math.min(100,future/x.target*100)};
}
function simulateEmergency(raw){
  const x=simRead(raw,[SIM_MONEY('expense','kebutuhan bulanan',0.01),SIM_INT('months','target bulan',1,36),SIM_MONEY('current','dana tersedia'),SIM_MONEY('monthly','setoran bulanan')]);if(x.error)return x;
  const target=moneyRound(x.expense*x.months),gap=Math.max(0,moneyRound(target-x.current));
  return {...x,target,gap,coverage:x.current/x.expense,monthsNeeded:simTime(gap,x.monthly),progress:Math.min(100,x.current/target*100)};
}
function simulateIncome(raw){
  const x=simRead(raw,[SIM_MONEY('income','pendapatan'),['loss','persentase penurunan',0,100,false],SIM_MONEY('expense','pengeluaran'),SIM_MONEY('debt','cicilan'),SIM_MONEY('reserve','dana likuid'),SIM_INT('duration','durasi skenario')]);if(x.error)return x;
  const reduced=moneyRound(x.income*(1-x.loss/100)),need=moneyRound(x.expense+x.debt),before=moneyRound(x.income-need),after=moneyRound(reduced-need),burn=Math.max(0,-after),end=moneyRound(x.reserve+after*x.duration);
  return {...x,reduced,need,before,after,burn,runway:burn>0?x.reserve/burn:null,end:Math.max(0,end),unfunded:Math.max(0,-end),change:moneyRound(reduced-x.income)};
}
function simulatePurchase(raw){
  if(!['cash','credit'].includes(raw.mode))return {error:'Pilih metode pembayaran.'};
  const credit=raw.mode==='credit',x=simRead(raw,[SIM_MONEY('price','harga barang',0.01),SIM_MONEY('fee','biaya awal'),SIM_MONEY('cash','saldo bebas'),SIM_MONEY('reserve','cadangan minimum'),SIM_MONEY('income','pendapatan'),SIM_MONEY('expense','pengeluaran'),SIM_MONEY('debt','cicilan lama'),SIM_MONEY('saving','komitmen tabungan'),...(credit?[SIM_MONEY('down','DP'),SIM_MONEY('payment','angsuran per bulan'),SIM_INT('months','tenor')]:[])]);
  if(x.error)return x;
  if(credit&&x.down>x.price)return {error:'DP tidak boleh melebihi harga barang.'};
  if(credit&&x.payment*x.months+0.005<x.price-x.down)return {error:'Total angsuran lebih kecil daripada pokok yang dibiayai. Periksa DP, tenor, angsuran atau harga efektif.'};
  const upfront=moneyRound((credit?x.down:x.price)+x.fee),payment=credit?x.payment:0,total=moneyRound(upfront+(credit?payment*x.months:0)),cashAfter=moneyRound(x.cash-upfront),before=moneyRound(x.income-x.expense-x.debt-x.saving),after=moneyRound(before-payment);
  return {...x,mode:raw.mode,upfront,payment,total,cashAfter,before,after,reserveGap:Math.max(0,moneyRound(x.reserve-cashAfter)),monthlyGap:Math.max(0,-after),cashGap:Math.max(0,-cashAfter),priceDifference:moneyRound(total-x.price),within:cashAfter>=x.reserve&&after>=0};
}
const SIM_INTEREST={zero:'0% / tanpa bunga',flat:'Flat · pokok awal',declining:'Menurun · pokok tersisa',quote:'Nominal angsuran dari penawaran'};
function simulateContract(raw){
  if(!Object.hasOwn(SIM_INTEREST,raw.mode))return {error:'Pilih metode bunga.'};
  const x=simRead(raw,[SIM_MONEY('price','harga barang',0.01),SIM_MONEY('down','uang muka'),SIM_INT('months','tenor',0,120),SIM_MONEY('upfront','biaya awal'),...(raw.mode==='flat'||raw.mode==='declining'?[['rate','bunga per bulan',0,100,false]]:[]),...(raw.mode==='quote'?[SIM_MONEY('quote','angsuran penawaran')]:[]),SIM_MONEY('monthlyFee','admin per bulan')]);if(x.error)return x;
  if(x.down>x.price)return {error:'DP tidak boleh melebihi harga barang.'};
  const financed=moneyRound(x.price-x.down),rows=[];
  if(x.months===0&&financed>0)return {error:'Tenor 0 hanya untuk pembayaran tunai (DP sama dengan harga barang).'};
  if(raw.mode==='quote'&&x.months>0&&x.quote*x.months+0.005<financed)return {error:'Total angsuran penawaran belum menutup pokok yang dibiayai.'};
  let outstanding=financed;
  for(let i=0;i<x.months;i++){
    const principal=i===x.months-1?outstanding:Math.min(outstanding,moneyRound(financed/x.months));
    const interest=raw.mode==='flat'?moneyRound(financed*x.rate/100):raw.mode==='declining'?moneyRound(outstanding*x.rate/100):raw.mode==='quote'?null:0;
    const payment=raw.mode==='quote'?moneyRound(x.quote+x.monthlyFee):moneyRound(principal+interest+x.monthlyFee);
    outstanding=moneyRound(outstanding-principal);
    rows.push({i:i+1,principal:raw.mode==='quote'?null:principal,interest,admin:x.monthlyFee,payment,outstanding:raw.mode==='quote'?null:outstanding});
  }
  const upfront=moneyRound(x.down+x.upfront),installments=moneyRound(sum(rows,r=>r.payment)),total=moneyRound(upfront+installments);
  const admin=moneyRound(x.upfront+x.monthlyFee*x.months),interest=raw.mode==='quote'?null:moneyRound(sum(rows,r=>r.interest));
  return {...x,mode:raw.mode,financed,rows,upfront,installments,total,admin,interest,extra:moneyRound(total-x.price),first:rows[0]?.payment||0,peak:Math.max(0,...rows.map(r=>r.payment)),last:rows.at(-1)?.payment||0,average:x.months?moneyRound(installments/x.months):0};
}
function simulateNetWorth(raw,start=TODAY.slice(0,7)){
  const x=simRead(raw,[SIM_MONEY('cash','saldo kas',-SIM_LIMIT),SIM_MONEY('investment','nilai investasi'),SIM_MONEY('other','aset lain',-SIM_LIMIT),SIM_MONEY('debt','liabilitas'),SIM_MONEY('income','pendapatan'),SIM_MONEY('expense','pengeluaran nonpokok'),SIM_MONEY('principal','pembayaran pokok'),SIM_MONEY('contribution','transfer investasi'),['annual','asumsi return tahunan',-99,100,false],SIM_INT('months','jangka proyeksi')]);if(x.error)return x;
  let cash=x.cash,inv=x.investment,debt=x.debt,growthTotal=0,paid=0;
  const rate=Math.pow(1+x.annual/100,1/12)-1,net=()=>moneyRound(cash+inv+x.other-debt);
  const rows=[{i:0,month:start,cash,investment:inv,other:x.other,debt,assets:moneyRound(cash+inv+x.other),net:net(),growth:0,principal:0}];
  for(let i=1;i<=x.months;i++){
    const growth=moneyRound(inv*rate),principal=Math.min(debt,x.principal);
    growthTotal=moneyRound(growthTotal+growth);paid=moneyRound(paid+principal);
    inv=moneyRound(inv+growth+x.contribution);debt=moneyRound(debt-principal);
    cash=moneyRound(cash+x.income-x.expense-principal-x.contribution);
    rows.push({i,month:shift(start,i),cash,investment:inv,other:x.other,debt,assets:moneyRound(cash+inv+x.other),net:net(),growth,principal});
  }
  const final=rows.at(-1),firstDeficit=rows.find(r=>r.cash<0);
  if(rows.some(r=>![r.cash,r.investment,r.debt,r.assets,r.net].every(Number.isFinite)))return {error:'Hasil proyeksi terlalu besar. Kurangi jangka waktu atau asumsi return.'};
  return {...x,rows,initial:rows[0],final,growthTotal,paid,delta:moneyRound(final.net-rows[0].net),firstDeficit,minCash:Math.min(...rows.map(r=>r.cash)),monthlyRate:rate};
}

/* ===== Phase 9 interface ===== */
function SimField({label,value,onChange,kind='money',hide=false,options,hint}){
  return html`<label className="sim-field"><span>${label}</span>
    ${options?html`<select value=${value} onChange=${e=>onChange(e.target.value)}>${options.map(([k,l])=>html`<option key=${k} value=${k}>${l}</option>`)}</select>`:html`<${Numeric} type=${hide&&kind==='money'?'password':'text'} inputMode=${kind==='int'?'numeric':'decimal'} autoComplete="off" value=${value??''} onChange=${e=>onChange(e.target.value)} placeholder=${kind==='money'?'Rp 0':kind==='percent'?'0':'0'}/>`}
    ${hint&&html`<small className="sub">${hint}</small>`}
  </label>`;
}
function SimMetrics({items}){
  return html`<div className="sim-metrics">${items.map(([label,value,tone],i)=>html`<div key=${i}><span className="sub">${label}</span><b className=${'n '+(tone||'')}>${value}</b></div>`)}</div>`;
}
function SimResult({error,title,value,items,children,tone=''}){
  if(error)return html`<section className="card sim-result" role="status"><h2>Hasil simulasi</h2><p className="err">${error}</p></section>`;
  return html`<section className="card sim-result" aria-live="polite"><span className="sub">${title}</span><strong className=${'sim-result-value n '+tone}>${value}</strong><${SimMetrics} items=${items}/>${children}</section>`;
}
function SimView({s,m,hide,month,go}){
  const base=simulatorBase(s,month);
  const [tab,setTab]=useState('saving');
  const [forms,setForms]=useState(()=>simulatorDefaults(base));
  const f=forms[tab],edit=(k,v)=>setForms(prev=>({...prev,[tab]:{...prev[tab],[k]:v}})),replace=v=>setForms(prev=>({...prev,[tab]:{...prev[tab],...v}}));
  const reset=()=>setForms(prev=>({...prev,[tab]:simulatorDefaults(base)[tab]}));
  const field=(k,label,kind='money',hint='',options)=>html`<${SimField} key=${k} label=${label} value=${f[k]} onChange=${v=>edit(k,v)} kind=${kind} hide=${hide} hint=${hint} options=${options}/>`;
  const fields=(...items)=>html`<div className="sim-fields">${items}</div>`;
  const num=(v,d=1)=>hide?'•••':v.toLocaleString(locale,{maximumFractionDigits:d});
  const duration=n=>n===null?'Tidak tercapai dengan setoran saat ini':n===0?'Sudah tercapai':num(n,0)+' bulan';
  const tone=v=>v<0?'err':'pnl-up';
  const useActual=()=>replace({income:simFmt(base.actualIncome)});
  const useScheduled=()=>replace({debt:simFmt(base.scheduled)});
  const chooseGoal=id=>{
    const g=base.funds.find(x=>x.id===id);
    replace(g?{goal:id,target:simFmt(g.target),current:simFmt(g.have),monthly:simFmt(g.monthly),months:String(g.deadline?simMonths(g.deadline):12)}:{goal:''});
  };
  const chooseEmergency=id=>{
    const g=base.funds.find(x=>x.id===id);
    replace({fund:id,current:simFmt(g?g.have:base.emergency)});
  };
  let panel;
  if(tab==='saving'){
    const r=simulateSavings(f),goal=base.funds.find(g=>g.id===f.goal);
    panel=html`<div className="sim-layout">
      <section className="card sim-editor"><h2>Rencana mencapai target</h2>
        <${SimField} label="Ambil referensi dari tujuan / sinking fund" value=${f.goal} onChange=${chooseGoal} options=${[['','Manual'],...base.funds.map(g=>[g.id,g.name+' · '+g.account])]} hint=${goal?.unit?'Target unit dikonversi ke rupiah dengan harga/kurs tersimpan saat ini.':'Memakai saldo tujuan yang dicadangkan, bukan seluruh saldo rekening.'}/>
        ${fields(field('target','Target tabungan (Rp)'),field('current','Saldo tujuan saat ini (Rp)'),field('monthly','Setoran bulanan (Rp)'),field('months','Target dalam (bulan)','int'),field('lump','Setoran sekali (Rp)','money','Contoh: insentif P3 jika nanti cair. Hanya asumsi.'))}
        <p className="sub">Mulai setoran bulan depan. Tidak mengasumsikan return investasi atau perubahan harga.</p>
      </section>
      <${SimResult} error=${r.error} title="Setoran bulanan yang dibutuhkan" value=${r.error?'—':m(r.required)} items=${r.error?[]:[['Sisa setelah setoran sekali',m(r.gap)],['Estimasi saldo pada target',m(r.future)],['Kekurangan pada target',m(r.shortfall),r.shortfall>0?'err':'pnl-up'],['Waktu tercapai dengan setoran ini',r.monthsNeeded===0&&r.current<r.target?'Saat setoran sekali terealisasi':duration(r.monthsNeeded)]]}>
        ${!r.error&&html`<div className="sim-progress"><div className="toolbar"><span>Progres saat ini</span><b>${num(r.progress,1)}%</b></div><div className="bar fund-progress"><i style=${{width:r.progress+'%'}}/></div><div className="toolbar"><span>Proyeksi progres</span><b>${num(r.futureProgress,1)}%</b></div><div className="bar fund-progress"><i style=${{width:r.futureProgress+'%'}}/></div><p className="sub">Target waktu: ${monthName(shift(TODAY.slice(0,7),r.months))}.${r.monthsNeeded!==null&&r.monthsNeeded>0&&r.monthsNeeded<=1200?' Perkiraan tercapai: '+monthName(shift(TODAY.slice(0,7),r.monthsNeeded))+'.':''}</p></div>`}
      <//>
    </div>`;
  }else if(tab==='emergency'){
    const r=simulateEmergency(f);
    panel=html`<div className="sim-layout">
      <section className="card sim-editor"><h2>Kebutuhan dana darurat</h2>
        <${SimField} label="Referensi dana likuid" value=${f.fund} onChange=${chooseEmergency} options=${[['','Dana darurat teridentifikasi / manual'],...base.funds.filter(g=>g.liquid).map(g=>[g.id,g.name+' · '+g.account])]} hint=${base.emergencyNames?'Dana terdeteksi: '+base.emergencyNames+'.':'Tidak ada tujuan likuid bernama dana darurat. Isi jumlah manual.'}/>
        ${fields(field('expense','Kebutuhan per bulan (Rp)','money','Default biaya aktual dan cicilan bulan referensi; sesuaikan biaya wajib.'),field('months','Target ketahanan (bulan)','int','Isi sesuai kebutuhan (1–36 bulan).'),field('current','Dana darurat tersedia (Rp)'),field('monthly','Setoran bulanan (Rp)'))}
        <p className="sub">RDPU hanya dihitung jika dicadangkan di tujuan terkait; pencairan bisa memerlukan waktu. Tidak menyertakan aset lain otomatis.</p>
      </section>
      <${SimResult} error=${r.error} title="Target dana darurat" value=${r.error?'—':m(r.target)} items=${r.error?[]:[['Dana tersedia',m(r.current)],['Kekurangan dana',m(r.gap),r.gap?'err':'pnl-up'],['Ketahanan saat ini',num(r.coverage)+' bulan'],['Waktu mencapai target',duration(r.monthsNeeded)]]}>
        ${!r.error&&html`<div className="sim-progress"><div className="toolbar"><span>Progres target</span><b>${num(r.progress)}%</b></div><div className="bar fund-progress"><i style=${{width:r.progress+'%'}}/></div></div>`}
      <//>
    </div>`;
  }else if(tab==='income'){
    const r=simulateIncome(f);
    panel=html`<div className="sim-layout">
      <section className="card sim-editor"><h2>Uji pendapatan berkurang</h2>
        ${fields(field('income','Pendapatan rutin per bulan (Rp)'),field('loss','Penurunan pendapatan (%)','percent'),field('expense','Pengeluaran noncicilan (Rp)'),field('debt','Cicilan / kewajiban per bulan (Rp)'),field('reserve','Dana likuid untuk menutup defisit (Rp)','money','Default kas bebas dari cadangan tujuan; tambah dana yang memang bisa dicairkan bila perlu.'),field('duration','Lama kondisi berlangsung (bulan)','int'))}
        <div className="sim-actions"><button className="btn" onClick=${useActual}>Pakai total pemasukan aktual</button><button className="btn" onClick=${useScheduled}>Pakai cicilan terjadwal</button></div>
        <div className="sim-slider"><label><span>Penurunan pendapatan</span><b>${parseNum(f.loss)||0}%</b></label><input type="range" aria-label="Persentase penurunan pendapatan" min="0" max="100" step="1" value=${Math.min(100,Math.max(0,parseNum(f.loss)||0))} onChange=${e=>edit('loss',e.target.value)}/></div>
      </section>
      <${SimResult} error=${r.error} title="Surplus / defisit bulanan setelah penurunan" value=${r.error?'—':m(r.after)} tone=${r.error?'':tone(r.after)} items=${r.error?[]:[['Pendapatan setelah turun',m(r.reduced)],['Surplus / defisit sebelumnya',m(r.before),tone(r.before)],['Dana diperlukan per bulan',m(r.burn)],['Ketahanan dana',r.runway===null?'Tidak ada defisit bulanan':num(r.runway)+' bulan'],['Dana tersisa akhir skenario',m(r.end)],['Kebutuhan tanpa pendanaan',m(r.unfunded),r.unfunded?'err':'']]}>
        ${!r.error&&html`<p className=${'sim-callout '+(r.unfunded>0?'is-warn':'')}>${r.unfunded>0?'Dalam durasi yang dipilih, asumsi dana dan arus kas tidak mencukupi. Tidak ada utang baru yang dibuat.':r.after<0?'Defisit bulanan menggunakan sebagian dana likuid yang diasumsikan tersedia.':'Dalam asumsi ini, pemasukan menutup kebutuhan bulanan.'}</p>`}
      <//>
    </div>`;
  }else if(tab==='purchase'){
    const r=simulatePurchase(f),credit=f.mode==='credit';
    panel=html`<div className="sim-layout">
      <section className="card sim-editor"><h2>Simulasi pembelian</h2>
        ${field('mode','Cara membayar','text','',[['cash','Tunai'],['credit','Cicilan']])}
        ${fields(field('price','Harga barang (Rp)'),field('fee','Biaya dibayar di awal (Rp)'),...(credit?[field('down','Uang muka / DP (Rp)'),field('payment','Angsuran total per bulan (Rp)','money','Sertakan bunga dan admin bulanan sesuai penawaran.'),field('months','Tenor (bulan)','int')]:[]),field('cash','Kas bebas yang dapat dipakai (Rp)'),field('reserve','Cadangan minimum setelah beli (Rp)'),field('income','Pendapatan bulanan (Rp)'),field('expense','Pengeluaran noncicilan (Rp)'),field('debt','Cicilan yang sudah ada (Rp)'),field('saving','Komitmen setoran tabungan per bulan (Rp)'))}
        <div className="sim-actions"><button className="btn" onClick=${useActual}>Pakai total pemasukan aktual</button><button className="btn" onClick=${useScheduled}>Pakai cicilan terjadwal</button></div>
      </section>
      <${SimResult} error=${r.error} title="Kas tersisa setelah pembayaran awal" value=${r.error?'—':m(r.cashAfter)} tone=${r.error?'':tone(r.cashAfter)} items=${r.error?[]:[['Pembayaran awal',m(r.upfront)],['Total biaya pembelian',m(r.total)],['Surplus bulanan sebelum membeli',m(r.before),tone(r.before)],['Surplus bulanan setelah membeli',m(r.after),tone(r.after)],['Kekurangan terhadap cadangan minimum',m(r.reserveGap),r.reserveGap?'err':''],['Defisit bulanan setelah membeli',m(r.monthlyGap),r.monthlyGap?'err':'']]}>
        ${!r.error&&html`<p className=${'sim-callout '+(r.within?'':'is-warn')}>${r.within?'Memenuhi batas kas dan arus kas yang kamu masukkan.':'Tidak memenuhi satu atau lebih batas kas / arus kas yang kamu masukkan.'} Ini hanya uji aritmetika berdasarkan asumsi, bukan keputusan pembelian.</p>`}
        <button className="link" onClick=${()=>setTab('installment')}>Bandingkan biaya dua penawaran cicilan</button>
      <//>
    </div>`;
  }else if(tab==='installment'){
    const a=simulateContract(f.a),b=simulateContract(f.b),both=!a.error&&!b.error;
    const contract=(key,title,r)=>{
      const data=f[key],change=(k,v)=>setForms(prev=>({...prev,installment:{...prev.installment,[key]:{...prev.installment[key],[k]:v}}}));
      const cf=(k,label,kind='money',hint='',options)=>html`<${SimField} key=${k} label=${label} value=${data[k]} onChange=${v=>change(k,v)} kind=${kind} hide=${hide} hint=${hint} options=${options}/>`;
      return html`<section className="card sim-editor"><h2>${title}</h2>
        ${fields(cf('price','Harga barang (Rp)'),cf('down','DP / pembayaran tunai (Rp)'),cf('months','Tenor (bulan)','int','0 = tunai, DP harus sama dengan harga.'),cf('mode','Metode bunga','text','',Object.entries(SIM_INTEREST)),...(data.mode==='flat'||data.mode==='declining'?[cf('rate','Bunga per bulan (%)','percent','Bukan APR tahunan.')]:[]),...(data.mode==='quote'?[cf('quote','Angsuran penawaran / bulan (Rp)','money','Masukkan nilai sebelum biaya admin terpisah.')]:[]),cf('upfront','Admin / biaya awal (Rp)'),cf('monthlyFee','Admin per bulan (Rp)'))}
        ${r.error?html`<p className="err" role="status">${r.error}</p>`:html`<div className="sim-contract-total"><span className="sub">Total seluruh pembayaran</span><strong className="n">${m(r.total)}</strong></div><${SimMetrics} items=${[['Pembayaran awal',m(r.upfront)],['Angsuran pertama',m(r.first)],['Angsuran tertinggi',m(r.peak)],['Angsuran terakhir',m(r.last)],['Total admin',m(r.admin)],['Biaya di atas harga tunai',m(r.extra)],['Total bunga (model)',r.interest===null?'Tidak diketahui':m(r.interest)]]}/>
          <details className="fund-history"><summary>Jadwal pembayaran (${r.rows.length} bulan)</summary><div className="forecast-scroll"><table className="forecast-table sim-table"><thead><tr><th>Bulan</th><th>Pokok</th><th>Bunga</th><th>Admin</th><th>Bayar</th><th>Sisa pokok</th></tr></thead><tbody>${r.rows.map(row=>html`<tr key=${row.i}><td>${row.i}</td><td>${row.principal===null?'—':m(row.principal)}</td><td>${row.interest===null?'—':m(row.interest)}</td><td>${m(row.admin)}</td><td>${m(row.payment)}</td><td>${row.outstanding===null?'—':m(row.outstanding)}</td></tr>`)}</tbody></table></div>${r.mode==='quote'&&html`<p className="sub">Penawaran angsuran tetap tidak menunjukkan pembagian pokok dan bunga, sehingga rinciannya dibiarkan kosong.</p>`}</details>`}
      </section>`;
    };
    panel=html`<div className="stack"><div className="sim-compare">${contract('a','Penawaran A',a)}${contract('b','Penawaran B',b)}</div>
      <section className="card sim-result" aria-live="polite"><h2>Perbandingan biaya</h2>
        ${both?html`<strong className="sim-result-value n">${m(Math.abs(a.total-b.total))}</strong><p className="sub">${a.total===b.total?'Total pembayaran sama.':(a.total<b.total?'A':'B')+' memiliki total pembayaran lebih rendah dalam skenario ini.'}${a.price!==b.price?' Harga barang berbeda, jadi bandingkan juga biaya pembiayaan di atas harga tunai.':''}</p><${SimMetrics} items=${[['Selisih angsuran tertinggi',m(Math.abs(a.peak-b.peak))],['Selisih biaya di atas harga tunai',m(Math.abs(a.extra-b.extra))],['Tenor A / B',a.months+' / '+b.months+' bulan'],['Selisih pembayaran awal',m(Math.abs(a.upfront-b.upfront))]]}/>`:html`<p className="sub">Lengkapi kedua penawaran untuk melihat selisihnya.</p>`}
        <p className="sub">Model flat dan menurun memakai pokok rata per bulan dengan penyesuaian pembulatan di akhir tenor. Gunakan nominal penawaran jika kontrak memakai metode berbeda. Tidak mencatat cicilan aktual.</p>
      </section></div>`;
  }else{
    const r=simulateNetWorth(f),checkpoints=r.error?[]:r.rows.filter(row=>row.i===0||row.i===r.months||row.i%Math.max(1,Math.ceil(r.months/6))===0);
    const max=Math.max(1,...checkpoints.map(x=>Math.abs(x.net)));
    panel=html`<div className="sim-layout">
      <section className="card sim-editor"><h2>Asumsi kekayaan bersih</h2>
        ${fields(field('cash','Kas & bank awal (Rp)','money','Saldo total, termasuk dana yang dicadangkan di kas.'),field('investment','Nilai pasar investasi awal (Rp)'),field('other','Nilai aset lain (Rp)'),field('debt','Total pokok utang awal (Rp)'),field('income','Pendapatan bulanan (Rp)'),field('expense','Pengeluaran per bulan (Rp)','money','Termasuk bunga/admin, tidak termasuk pokok dan transfer investasi.'),field('principal','Bayar pokok per bulan (Rp)'),field('contribution','Transfer kas ke investasi / bulan (Rp)'),field('annual','Asumsi return investasi per tahun (%)','percent','Default 0%; bukan prediksi pasar. Bisa negatif.'),field('months','Jangka proyeksi (bulan)','int','1–120 bulan.'))}
        <button className="btn" onClick=${useActual}>Pakai total pemasukan aktual</button>
        <p className="sub">Saldo awal berasal dari ledger saat ini, bukan saldo historis. Return tahunan efektif dikonversi menjadi return bulanan; setoran investasi pada akhir bulan. Aset lain tetap, pokok utang dibayar maksimal sebesar sisa utang.</p>
      </section>
      <${SimResult} error=${r.error} title="Proyeksi kekayaan bersih akhir periode" value=${r.error?'—':m(r.final.net)} tone=${r.error?'':tone(r.final.net)} items=${r.error?[]:[['Kekayaan bersih awal',m(r.initial.net)],['Perubahan kekayaan bersih',m(r.delta),tone(r.delta)],['Aset akhir (simulasi)',m(r.final.assets)],['Liabilitas akhir',m(r.final.debt)],['Perubahan nilai investasi',m(r.growthTotal),tone(r.growthTotal)],['Pokok utang dibayar',m(r.paid)],['Kas akhir',m(r.final.cash),tone(r.final.cash)],['Investasi akhir',m(r.final.investment)]]}>
        ${!r.error&&html`<div className="sim-chart"><h3>Lintasan kekayaan bersih</h3>${checkpoints.map(row=>html`<div key=${row.i} className="sim-chart-row"><span className="sub">${row.i===0?'Awal':'Bln '+row.i}</span><div className="sim-chart-track"><i className=${row.net<0?'negative':''} style=${{width:Math.abs(row.net)/max*100+'%'}}/></div><b className="n">${m(row.net)}</b></div>`)}</div>
          ${r.firstDeficit&&html`<p className="sim-callout is-warn">Kas negatif mulai ${r.firstDeficit.i===0?'saldo awal':monthName(r.firstDeficit.month)}. Kekurangan kas terbesar ${m(-r.minCash)}. Proyeksi meneruskan perhitungan matematis, bukan membuat pinjaman baru; sesuaikan asumsi pendanaan.</p>`}
          <details className="fund-history"><summary>Rincian proyeksi per bulan</summary><div className="forecast-scroll"><table className="forecast-table sim-table"><thead><tr><th>Bulan</th><th>Kas</th><th>Investasi</th><th>Liabilitas</th><th>Net worth</th></tr></thead><tbody>${r.rows.map(row=>html`<tr key=${row.i}><td>${row.i===0?'Awal':monthName(row.month)}</td><td className=${tone(row.cash)}>${m(row.cash)}</td><td>${m(row.investment)}</td><td>${m(row.debt)}</td><td>${m(row.net)}</td></tr>`)}</tbody></table></div></details>`}
      <//>
    </div>`;
  }
  return html`<div className="stack simulator">
    <section className="card sim-reference"><div className="toolbar"><h2>Referensi dari catatan FINORA</h2><span className="fund-chip">${monthName(month)}</span></div>
      <${SimMetrics} items=${[['Kas bebas saat ini',m(base.freeCash)],['Pendapatan rutin aktual',m(base.income)],['Pengeluaran noncicilan aktual',m(base.expenses)],['Cicilan aktual',m(base.debtPayment)],['Cicilan terjadwal sebulan',m(base.scheduled)],['Net worth saat ini',m(base.net)]]}/>
      <p className="sub">Pendapatan rutin default hanya dari sumber bulanan yang dikenali; tidak memasukkan P3, remunerasi semester, atau estimasi belum cair. Total pemasukan aktual bulan ini ${m(base.actualIncome)}. Estimasi belum cair ${m(base.pending)} (di luar default). ${month===TODAY.slice(0,7)?'Bulan berjalan mungkin belum lengkap.':base.txCount===0?'Belum ada transaksi pada bulan referensi; isi asumsi manual.':''}</p>
      <p className="sub">Semua nilai dapat diedit. Simulator tidak mengubah aset, utang, target, atau transaksi; skenario berlaku sementara selama membuka halaman ini dan direset ketika bulan referensi diganti.</p>
    </section>
    <nav className="sim-tabs" aria-label="Pilih kalkulator">${Object.entries(SIM_TABS).map(([k,label])=>html`<button key=${k} className=${'sim-tab '+(tab===k?'on':'')} aria-pressed=${tab===k} onClick=${()=>setTab(k)}>${label}</button>`)}</nav>
    <div className="toolbar"><h2>${SIM_TABS[tab]}</h2><button className="btn" onClick=${reset}>Reset dari referensi</button></div>
    ${panel}
  </div>`;
}

/* ===== Phase 10: report calculations and validated storage ===== */
const DATA_KEY='finora.data', RECOVERY_KEY='finora.recovery', MAX_BACKUP=4*1024*1024;
const objectRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const safeId=x=>typeof x==='string'&&x.length>0&&x.length<=200&&!['__proto__','prototype','constructor'].includes(x);
function safeTree(x,depth=0){
  if(depth>35)throw Error('Struktur data terlalu dalam.');
  if(typeof x==='number'&&(!Number.isFinite(x)||Math.abs(x)>Number.MAX_SAFE_INTEGER))throw Error('Angka tidak valid atau terlalu besar.');
  if(typeof x==='string'&&x.length>100000)throw Error('Teks terlalu panjang.');
  if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){
    if(['__proto__','prototype','constructor'].includes(k))throw Error('Kunci data tidak aman.');
    safeTree(v,depth+1);
  }
}
function validatedLedger(raw){
  safeTree(raw);
  if(!objectRecord(raw)||raw.v!==2)throw Error('Skema backup tidak didukung (diperlukan versi 2).');
  for(const k of ['accounts','liabilities','tx','sources','templates','recurring'])if(!Array.isArray(raw[k]))throw Error('Bagian '+k+' tidak valid.');
  for(const k of ['funds','fundEntries'])if(raw[k]!==undefined&&!Array.isArray(raw[k]))throw Error('Bagian '+k+' tidak valid.');
  for(const k of ['budgets','dest','nominal','allocations'])if(raw[k]!==undefined&&!objectRecord(raw[k]))throw Error('Bagian '+k+' tidak valid.');
  if(!raw.templates.length||!objectRecord(raw.budgets)||!objectRecord(raw.dest))throw Error('Pengaturan anggaran tidak lengkap.');
  const s=upgrade(raw);
  for(const k of ['accounts','liabilities','tx','sources','templates','recurring','funds','fundEntries']){
    if(s[k].length>40000||s[k].some(x=>!objectRecord(x)||!safeId(x.id))||new Set(s[k].map(x=>x.id)).size!==s[k].length)throw Error('ID tidak valid atau duplikat pada '+k+'.');
  }
  const byAccount=new Map(s.accounts.map(a=>[a.id,a])), bySource=new Set(s.sources.map(a=>a.id));
  for(const a of s.accounts){
    if(typeof a.name!=='string'||!a.name.trim()||!Object.hasOwn(CATS,a.cls)||!Number.isFinite(a.open)||a.open<0||unitOf(a)&&(!Number.isFinite(a.price)||a.price<=0))throw Error('Akun atau saldo awal tidak valid.');
    if(a.cutover&&(!Array.isArray(a.cutover.ids)||new Set(a.cutover.ids).size!==a.cutover.ids.length))throw Error('ID konversi duplikat.');
    if(a.basis&&(!Array.isArray(a.basis.ids)||new Set(a.basis.ids).size!==a.basis.ids.length))throw Error('ID snapshot duplikat.');
  }
  for(const t of s.tx){
    const a=byAccount.get(t.acc),b=byAccount.get(t.to);
    if(!a||!Object.hasOwn(TYPES,t.type)||!validDate(t.date)||t.date>TODAY||typeof t.label!=='string'||!Number.isFinite(t.amt)||(t.type!=='adjust'&&t.amt<=0))throw Error('Transaksi tidak valid: '+t.id);
    if(t.type==='transfer'&&(!b||a===b||unitOf(a)&&unitOf(b)||investment(a)&&investment(b)||([a,b].some(x=>unitOf(x)&&!x.cutover?.ids?.includes(t.id))&&(!Number.isFinite(t.qty)||t.qty<=0))))throw Error('Transfer tidak valid: '+t.id);
    if(['in','out','debt'].includes(t.type)&&investment(a))throw Error('Transaksi aktual harus menggunakan akun non-investasi.');
    if(t.type==='in'&&t.src&&!bySource.has(t.src))throw Error('Sumber pemasukan tidak ditemukan.');
  }
  for(const a of s.accounts){
    const related=id=>s.tx.some(t=>t.id===id&&(t.acc===a.id||t.to===a.id));
    if(a.cutover?.ids.some(id=>!related(id))||a.basis?.ids.some(id=>!related(id)))throw Error('Snapshot menaut ke transaksi akun lain.');
    if(!Number.isFinite(valueOf(s,a))||Math.abs(valueOf(s,a))>Number.MAX_SAFE_INTEGER)throw Error('Nilai aset tidak valid.');
  }
  for(const x of s.sources)if(typeof x.name!=='string'||!Number.isFinite(x.est)||x.est<0||x.when!==''&&x.when!=='monthly'&&!isMonth(x.when))throw Error('Sumber pemasukan tidak valid.');
  for(const x of s.recurring)if(typeof x.name!=='string'||!Number.isFinite(x.amt)||x.amt<=0||!Number.isInteger(x.day)||x.day<1||x.day>28)throw Error('Pengeluaran rutin tidak valid.');
  const validAmounts=(x,max)=>objectRecord(x)&&Object.entries(x).every(([k,v])=>POS.includes(k)&&Number.isFinite(v)&&v>=0&&v<=max);
  if(s.templates.some(t=>!validAmounts(t.pct,100))||Object.entries(s.budgets).some(([k,v])=>!isMonth(k)||!validAmounts(v,100))||Object.entries(s.nominal).some(([k,v])=>!isMonth(k)||!validAmounts(v,Number.MAX_SAFE_INTEGER)))throw Error('Anggaran tidak valid.');
  for(const [id,pct] of Object.entries(s.allocations)){
    const t=s.tx.find(t=>t.id===id&&t.type==='in');
    if(!t||!validAmounts(pct,Number.MAX_SAFE_INTEGER)||sum(Object.values(pct),v=>v)>t.amt)throw Error('Alokasi pemasukan tidak valid atau melebihi transaksi.');
  }
  const error=ledgerError(s);if(error)throw Error(error);
  const c=calc(s,TODAY.slice(0,7));
  if(![c.net,c.assets,c.debts,c.income,c.expense,c.principal,c.pending].every(x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER))throw Error('Total keuangan tidak valid.');
  return s;
}
function parseBackup(text){
  if(typeof text!=='string'||text.length>MAX_BACKUP)throw Error('Backup terlalu besar (maksimum 4 MiB).');
  return validatedLedger(JSON.parse(text));
}
function integrityWarnings(s){
  const w=[];
  if(s.accounts.some(a=>!investment(a)&&balance(s.tx,a)<0))w.push('Ada akun kas/non-investasi bersaldo negatif. Rekonsiliasi dengan saldo nyata.');
  if(s.recurring.some(r=>!s.accounts.some(a=>a.id===r.acc)))w.push('Ada pengeluaran rutin dengan akun yang sudah dihapus.');
  if((s.from&&!s.accounts.some(a=>a.id===s.from))||Object.values(s.dest).some(id=>id&&!s.accounts.some(a=>a.id===id)))w.push('Ada preferensi transfer yang menaut ke akun yang sudah dihapus.');
  if(s.accounts.some(a=>unitOf(a)&&(!a.priceDate||a.priceDate<TODAY)))w.push('Harga/kurs manual belum diperbarui hari ini; nilai portofolio merupakan estimasi.');
  if(s.accounts.some(a=>investment(a)&&investmentStats(s,a).basis===null))w.push('Sebagian modal investasi belum diketahui. Return total mungkin tidak tersedia.');
  if(s.tx.some(t=>t.type==='in'&&!t.src))w.push('Ada pemasukan tanpa sumber. Laporan mengelompokkannya sebagai tidak ditentukan.');
  return w;
}
let activeRaw=null, recoveryProblem='', writeError='';
function loadLedger(){
  activeRaw=null;recoveryProblem='';
  try{activeRaw=localStorage.getItem(DATA_KEY);return activeRaw===null?blank():parseBackup(activeRaw)}
  catch(e){recoveryProblem=locale==='en-US'?'Unable to open the local ledger. Your original data is preserved. Restore a backup in Settings. '+tr(e.message):'Data lokal tidak dapat dibuka: '+e.message+'. Data asli tidak dihapus. Pulihkan melalui Pengaturan.';return blank()}
}
function persistLedger(next,replace=false){
  const clean=validatedLedger(next),json=JSON.stringify(clean);
  if(json.length>MAX_BACKUP)throw Error('Data mencapai batas ukuran. Ekspor backup sebelum mengubah data.');
  if(recoveryProblem&&!replace)throw Error('Data lama terkunci. Pulihkan backup di Pengaturan terlebih dahulu.');
  const current=localStorage.getItem(DATA_KEY);
  if(current!==activeRaw)throw Error('Data berubah di tab lain. Muat ulang halaman sebelum menyimpan.');
  if(replace&&current!==null)localStorage.setItem(RECOVERY_KEY,current);
  localStorage.setItem(DATA_KEY,json);
  activeRaw=json;recoveryProblem='';storageOK=true;
  return clean;
}
function downloadFile(name,content,type){
  const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);
}
function reportData(s,month,annual=false){
  const start=annual?month.slice(0,4)+'-01':month,end=annual?month.slice(0,4)+'-12':month;
  const tx=s.tx.filter(t=>t.date.slice(0,7)>=start&&t.date.slice(0,7)<=end);
  const pick=type=>moneyRound(sum(tx,t=>t.type===type?t.amt:0));
  const income=pick('in'),expense=pick('out'),principal=pick('debt'),transfer=pick('transfer');
  const group=(type,label)=>{const map=new Map();for(const t of tx.filter(t=>t.type===type)){const k=label(t);map.set(k,moneyRound((map.get(k)||0)+t.amt))}return [...map].sort((a,b)=>b[1]-a[1])};
  const incomeGroups=group('in',t=>s.sources.find(x=>x.id===t.src)?.name||'Tidak ditentukan'),expenseGroups=group('out',t=>t.cat||'Lainnya');
  const months=Array.from({length:annual?12:6},(_,i)=>annual?shift(start,i):shift(month,i-5));
  const trend=months.map(ym=>{const rows=s.tx.filter(t=>t.date.startsWith(ym));return {ym,income:moneyRound(sum(rows,t=>t.type==='in'?t.amt:0)),expense:moneyRound(sum(rows,t=>t.type==='out'?t.amt:0)),principal:moneyRound(sum(rows,t=>t.type==='debt'?t.amt:0))}});
  const current=calc(s,month),accounts=s.accounts.map(a=>({id:a.id,name:a.name,cls:a.cls,qty:balance(s.tx,a),unit:unitOf(a),value:moneyRound(valueOf(s,a)),reserved:moneyRound(reserved(s,a.id)*priceIDR(a))}));
  const budget=plan(s,month).lines.map(x=>({...x})),forecast=incomeForecast(s,month);
  return {start,end,tx,income,expense,principal,transfer,surplus:moneyRound(income-expense-principal),operating:moneyRound(income-expense),incomeGroups,expenseGroups,trend,accounts,assets:moneyRound(current.assets),debts:moneyRound(current.debts),net:moneyRound(current.net),budget,forecast,adjustments:tx.filter(t=>t.type==='adjust').length,fees:moneyRound(sum(tx,t=>t.type==='out'&&(t.debtGroup||t.feeFor)?t.amt:0))};
}
function csvCell(v){
  let x=String(v??'');
  if(typeof v==='string'&&(/^[\s\u200B]*[=+\-@]/.test(x)||/^[\t\r\n]/.test(x)))x="'"+x;
  return '"'+x.replace(/"/g,'""')+'"';
}
function reportCSV(s,r){
  const rows=[['FINORA V10.1.0','Periode',r.start,r.end],['Pemasukan aktual',r.income],['Pengeluaran aktual',r.expense],['Pokok utang',r.principal],['Surplus setelah pokok',r.surplus],['Transfer internal (bukan pengeluaran)',r.transfer],[],['Posisi saat ini (bukan historis)',TODAY],['Aset',r.assets],['Liabilitas',r.debts],['Kekayaan bersih',r.net],[],['Akun','Kategori','Unit','Jumlah','Nilai Rp','Dicadangkan Rp'],...r.accounts.map(a=>[a.name,a.cls,a.unit||'Rp',a.qty,a.value,a.reserved]),[],['Tanggal','Jenis','Akun','Tujuan','Label','Kategori/sumber','Nominal','Satuan nominal','Kuantitas transfer'],...r.tx.map(t=>{const a=s.accounts.find(a=>a.id===t.acc),b=s.accounts.find(a=>a.id===t.to);return [t.date,TYPES[t.type],a?.name,b?.name,t.label,t.cat||s.sources.find(x=>x.id===t.src)?.name||'',t.amt,t.type==='adjust'?(unitOf(a)||'Rp'):'Rp',t.qty??'']})];
  // Translate static headers only. Names, notes and numeric cells stay literal.
  const firstAccount=rows.findIndex(row=>row[0]==='Akun')+1,transactions=firstAccount+r.accounts.length+1;
  for(let i=0;i<firstAccount-1;i++)if(rows[i].length)rows[i][0]=tr(rows[i][0]);
  rows[0][1]=tr(rows[0][1]);
  for(const i of [firstAccount-1,transactions])rows[i]=rows[i].map(tr);
  for(let i=firstAccount;i<transactions-1;i++)rows[i][1]=tr(rows[i][1]);
  for(let i=transactions+1;i<rows.length;i++)rows[i][1]=tr(rows[i][1]);
  return '\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
function PwaStatus(){
  const [info,setInfo]=useState(()=>({...window.finoraPwa}));
  React.useEffect(()=>{const listen=()=>setInfo({...window.finoraPwa});window.addEventListener('finora-pwa',listen);listen();return ()=>window.removeEventListener('finora-pwa',listen)},[]);
  return html`<div><p className="sub">${info.message||'Memeriksa dukungan PWA…'}</p>${info.install&&html`<button className="btn" onClick=${async()=>{const p=info.install;window.finoraPwa.install=null;setInfo({...window.finoraPwa});await p.prompt()}}>Instal FINORA</button>`}</div>`;
}
function Reports({s,m,month,hide}){
  const [annual,setAnnual]=useState(false);
  const r=reportData(s,month,annual),max=Math.max(1,...r.trend.map(x=>Math.max(x.income,x.expense+x.principal)));
  const metrics=[['Pemasukan aktual',r.income],['Pengeluaran aktual',r.expense],['Bayar pokok',r.principal],['Surplus setelah pokok',r.surplus]];
  const breakdown=(title,items)=>html`<section className="card"><h2>${title}</h2>${items.length?items.map(([name,value])=>html`<div key=${name} className="report-item"><span>${name}</span><b className="n">${m(value)}</b><div className="bar"><i style=${{width:hide?'0%':(value/Math.max(1,items[0][1])*100)+'%'}}/></div></div>`):html`<p className="sub">Belum ada transaksi pada periode ini.</p>`}</section>`;
  return html`<div className="report-page stack">
    <div className="report-head toolbar"><div><h2>${annual?'Laporan tahunan '+month.slice(0,4):monthName(month)}</h2><p className="sub">Aktual sesuai tanggal transaksi · ${s.demo?'DATA CONTOH':'Data pribadi'}</p></div><div className="report-actions"><button className=${annual?'btn':'btn primary'} onClick=${()=>setAnnual(false)}>Bulanan</button><button className=${annual?'btn primary':'btn'} onClick=${()=>setAnnual(true)}>Tahunan</button><button className="btn" disabled=${hide} onClick=${()=>downloadFile('finora-laporan-'+r.start+'-'+r.end+'.csv',reportCSV(s,r),'text/csv;charset=utf-8')}>Ekspor CSV</button><button className="btn" onClick=${()=>window.print()}>Cetak / PDF</button></div></div>
    <div className="report-metrics">${metrics.map(([k,v])=>html`<section key=${k} className="card"><span className="sub">${k}</span><strong className="n">${m(v)}</strong></section>`)}</div>
    <section className="card"><h2>Arus kas ${annual?'12 bulan':'6 bulan'}</h2><div className="report-legend"><span><${Dot} c="var(--in)"/> Pemasukan</span><span><${Dot} c="var(--out)"/> Pengeluaran + pokok</span></div><p className="sub">Angka di bawah grafik = surplus setelah pokok. Transfer tidak termasuk.</p><div className="report-trend">${r.trend.map(x=>html`<div key=${x.ym} className="report-month"><div className="report-bars"><i style=${{height:hide?'0%':x.income/max*100+'%'}}/><i style=${{height:hide?'0%':(x.expense+x.principal)/max*100+'%'}}/></div><span>${monthName(x.ym,{month:'short'})}</span><span className="sub n">${m(x.income-x.expense-x.principal)}</span></div>`)}</div></section>
    <div className="grid">${breakdown('Sumber pemasukan',r.incomeGroups)}${breakdown('Kategori pengeluaran',r.expenseGroups)}</div>
    <section className="card stack"><h2>Rekonsiliasi periode</h2>${[['Surplus sebelum pokok',r.operating],['Transfer antar akun (volume, bukan beban)',r.transfer],['Bunga/biaya cicilan & investasi (bagian pengeluaran)',r.fees]].map(([k,v])=>html`<div className="row" key=${k}><span>${k}</span><b className="n">${m(v)}</b></div>`)}<p className="sub">${r.adjustments} penyesuaian saldo terpisah dari arus kas; penyesuaian dapat menggunakan unit aset selain rupiah.</p></section>
    <section className="hero"><span>Posisi kekayaan saat ini · ${TODAY}</span><strong className="big n">${m(r.net)}</strong><div className="split"><div><small>Aset</small><b className="n">${m(r.assets)}</b></div><div><small>Liabilitas</small><b className="n">${m(r.debts)}</b></div></div><p>Saldo terkini dan harga manual terakhir, bukan posisi historis akhir periode. Cadangan tujuan termasuk dalam aset, bukan aset tambahan.</p></section>
    <section className="card"><h2>Posisi akun & dana</h2>${r.accounts.length?r.accounts.map(a=>html`<div key=${a.id} className="row"><div><b>${personal(a.name)}</b><p className="sub">${a.cls} · dicadangkan ${m(a.reserved)}</p></div><b className="n">${m(a.value)}</b></div>`):html`<p className="sub">Belum ada akun.</p>`}</section>
    <section className="card"><h2>Anggaran bulan referensi · ${monthName(month)}</h2><p className="sub">Realisasi pos anggaran mencakup transfer alokasi yang relevan; bukan pengeluaran aktual total.</p>${r.budget.filter(x=>x.planned||x.actual).map(x=>html`<div key=${x.p} className="row"><span>${x.p}</span><div><b className="n">${m(x.actual)}</b><p className="sub">Rencana ${m(x.planned)}</p></div></div>`)}${!r.budget.some(x=>x.planned||x.actual)&&html`<p className="sub">Belum ada anggaran/realisasi.</p>`}</section>
    <section className="card"><h2>Forecast bulan referensi · ${monthName(month)}</h2><div className="row"><span>Aktual</span><b className="n">${m(r.forecast.actual)}</b></div><div className="row"><span>Belum diterima (bukan aset)</span><b className="n">${m(r.forecast.pending)}</b></div></section>
    ${hide&&html`<p className="sub">Mode privasi aktif. CSV dinonaktifkan; cetak hanya menampilkan nominal tersamar.</p>`}
  </div>`;
}

function App(){
  const [hide,setHide]=useState(()=>load('hide',false));
  const [s,setS]=useState(loadLedger);
  const [page,setPage]=useState('Ringkasan');
  const [month,setMonth]=useState(TODAY.slice(0,7));
  const [modal,setModal]=useState(null);
  const [note,setNote]=useState('');
  const [updateReady,ready]=useState(!!window.finoraPwa.update);
  React.useEffect(()=>{const check=()=>ready(!!window.finoraPwa.update);check();window.addEventListener('finora-pwa',check);return ()=>window.removeEventListener('finora-pwa',check)},[]);
  const c=calc(s,month);
  const m=(v,unit)=>hide?(unit?'••• '+unit:'Rp ••••••'):unit?`${v.toLocaleString(locale,{maximumFractionDigits:6})} ${unit}`:rupiah(v);
  const toggle=()=>{save('hide',!hide);setHide(!hide)};
  const go=p=>{setPage(p);setNote('');window.scrollTo(0,0)};
  const update=(next,replace=false)=>{writeError='';try{setS(persistLedger(next,replace));setNote('');return true}catch(e){writeError='Perubahan tidak disimpan: '+e.message;setNote(writeError);return false}};

  const openTx=(t={})=>setModal({kind:'tx',title:t.id?'Ubah transaksi':t.type==='adjust'?'Sesuaikan saldo':'Tambah transaksi',
    init:{type:'out',cat:'Lainnya',src:'lain',acc:s.accounts[0]?.id,to:s.accounts[1]?.id,liab:s.liabilities[0]?.id,date:TODAY,label:'',...t,
      amt:t.id?str(t.type==='adjust'?balance(s.tx,s.accounts.find(a=>a.id===t.acc)):t.amt):t.amt?str(t.amt):'',qty:t.qty?str(t.qty):''}});
  const saveTx=v=>{
    if(v.id&&academicLocked(s,v.id))return 'Kelola transaksi terhubung melalui Publikasi & P3.';
    if(v.id&&debtLocked(s,v.id))return 'Pembayaran dikelola di menu Cicilan; transaksi sebelum penyusunan ulang jadwal terkunci.';
    if(v.id&&linkedSpend(s,v.id))return 'Ubah transaksi belanja melalui riwayat dana (hapus lalu catat ulang).';
    if(v.id&&(snapshotLocked(s,v.id)||s.tx.some(t=>t.id===v.id&&(t.feeFor||t.trade))||linkedFee(s,v.id)))return 'Transaksi terkunci oleh snapshot atau investasi. Kelola transaksi investasi di menu Investasi.';
    const others=s.tx.filter(t=>t.id!==v.id);
    const a=s.accounts.find(x=>x.id===v.acc),b=s.accounts.find(x=>x.id===v.to);
    let amt=parseNum(v.amt);
    if(!a)return 'Pilih akun.';
    if(!validDate(v.date)||v.date>TODAY)return 'Isi tanggal hari ini atau sebelumnya.';
    if(!Number.isFinite(amt)||(v.type==='adjust'?amt<0:amt<=0))return 'Isi nominal yang valid.';
    const t={id:v.id||uid(),date:v.date,type:v.type,acc:a.id,label:v.label.trim()||TYPES[v.type]};
    if(v.type==='adjust'){amt=round(amt-balance(others,a));if(!amt&&!v.id)return 'Saldo sudah sama, tidak ada selisih.'}
    if(v.type==='transfer'){
      if(!b||a.id===b.id)return 'Pilih dua akun yang berbeda.';
      if((unitOf(a)&&unitOf(b))||(investment(a)&&investment(b)))return 'Transfer antar dua investasi belum didukung. Gunakan rekening bank sebagai perantara.';
      t.to=b.id;
      if(unitOf(a)||unitOf(b)){t.qty=round(parseNum(v.qty));if(!Number.isFinite(t.qty)||!(t.qty>0))return 'Isi jumlah unit.'}
    }
    if(v.type==='debt'){
      const l=s.liabilities.find(x=>x.id===v.liab);
      if(!l||l.archived)return 'Pilih utang aktif.';
      if(a.cls!=='Kas & bank'||amt>freeQty({...s,tx:others},a))return 'Pilih rekening kas/bank dengan saldo bebas yang cukup.';
      if(amt>owed(others,l))return 'Nominal melebihi sisa utang.';
      t.liab=l.id;
    }
    if(v.type==='in')t.src=v.src;
    if(v.type==='out'||v.type==='transfer')t.cat=v.cat;
    if(v.type==='out'&&v.rec)t.rec=v.rec;
    if(v.type==='transfer'&&v.chk)t.chk=v.chk;
    t.amt=amt;
    const tx=v.id?s.tx.map(x=>x.id===v.id?t:x):[...s.tx,t];
    const bad=negative(tx,s.accounts);
    if(bad)return `Jumlah di ${bad.name} akan menjadi negatif.`;
    const problem=ledgerError({...s,tx});if(problem)return problem;
    const allocations={...s.allocations};if(allocations[t.id]){const total=sum(Object.values(allocations[t.id]),x=>x);if(total>0&&(t.type!=='in'||total>t.amt))return 'Kurangi alokasi pendapatan terlebih dahulu.';if(t.type!=='in')delete allocations[t.id];}
    if(update({...s,tx,allocations}))setMonth(t.date.slice(0,7));else return writeError;
    return '';
  };
  const delTx=id=>{
    if(academicLocked(s,id)){setNote('Kelola transaksi terhubung melalui Publikasi & P3.');return}
    if(debtLocked(s,id)){setNote('Pembayaran dikelola di menu Cicilan; transaksi sebelum penyusunan ulang jadwal terkunci.');return}
    if(linkedSpend(s,id)){setNote('Hapus belanja dari riwayat dana yang terhubung.');return}
    if(snapshotLocked(s,id)||s.tx.some(t=>t.id===id&&(t.feeFor||t.trade))||linkedFee(s,id)){setNote('Transaksi terkunci oleh snapshot atau investasi. Kelola melalui menu Investasi.');return}
    const tx=s.tx.filter(t=>t.id!==id),bad=negative(tx,s.accounts);
    const problem=bad?`Tidak bisa dihapus: jumlah di ${bad.name} akan menjadi negatif.`:ledgerError({...s,tx});
    const allocations={...s.allocations};delete allocations[id];problem?setNote(problem):update({...s,tx,allocations});
  };
  const openAcc=(a,defaultCls='Kas & bank')=>setModal({kind:'acc',title:investment(a||{cls:defaultCls})?(a?'Ubah instrumen':'Tambah investasi'):(a?'Ubah akun':'Tambah akun'),
    init:a?{mode:'simple',value:str(a.open),platform:a.platform,notes:a.notes,id:a.id,name:a.name,cls:a.cls,open:str(a.open),price:unitOf(a)?str(a.quote??a.price):'',currency:a.quoteCurrency||'IDR',fx:a.fx?str(a.fx):'',priceDate:a.priceDate||TODAY,symbol:a.symbol||'',openingCost:a.openingCost==null?'':str(a.openingCost)}:{name:'',cls:defaultCls,open:'',price:'',currency:'IDR',fx:'',priceDate:TODAY,symbol:'',openingCost:''}});
  const saveAcc=v=>{
    const old=s.accounts.find(a=>a.id===v.id),snapshot=!!old?.basis||!!old?.cutover;
    // Hidden unit fields are never authoritative when saving the simple view.
    const preserve=old&&unitOf(old)&&v.mode!=='advanced';
    const cls=v.cls,{units,valueOnly}=modes(old,v,cls);
    const unit=unitOf({cls,units,valueOnly}),open=snapshot||preserve?old.open:round(parseNum(!unit&&investment({cls})&&(!old||old.cls!==cls||!s.tx.some(t=>t.to===old.id||t.acc===old.id))?v.value:v.open));
    const quote=parseNum(v.price),currency=cls!=='Tabungan USD'&&investment({cls})&&v.currency==='USD'?'USD':'IDR';
    const fx=unit&&currency==='USD'?parseNum(v.fx):1,price=unit?quote*fx:undefined;
    const openingCost=v.openingCost===''||v.openingCost==null?null:parseNum(v.openingCost);
    if(!v.name.trim()||!Object.hasOwn(CATS,cls))return 'Isi nama dan kategori akun.';
    if(old&&(investment(old)||s.tx.some(t=>t.acc===old.id||t.to===old.id)||s.funds.some(f=>f.acc===old.id))&&old.cls!==cls)return 'Kategori akun yang memiliki riwayat tidak dapat diubah.';
    if(!Number.isFinite(open)||open<0)return 'Isi saldo awal yang valid.';
    if(unit&&!preserve&&(!Number.isFinite(quote)||quote<=0||!Number.isFinite(fx)||fx<=0||!Number.isFinite(price)||!validDate(v.priceDate||TODAY)||(v.priceDate||TODAY)>TODAY))return 'Isi harga, kurs, dan tanggal yang valid.';
    if(investment({cls})&&openingCost!==null&&(!Number.isFinite(openingCost)||openingCost<0||open===0&&openingCost!==0))return 'Modal awal tidak valid.';
    const a={...old,id:v.id||uid(),name:v.name.trim(),cls,units,valueOnly,platform:v.platform||'',notes:v.notes||'',open,price,quote:unit?quote:undefined,quoteCurrency:currency,fx:unit?fx:undefined,priceDate:unit?(v.priceDate||TODAY):old?.priceDate,symbol:v.symbol||'',openingCost:investment({cls})?openingCost:undefined};
    if(preserve){
      for(const k of ['open','quote','quoteCurrency','fx','price','priceDate'])a[k]=old[k];
    }
    const accounts=v.id?s.accounts.map(x=>x.id===v.id?a:x):[...s.accounts,a];
    if(negative(s.tx,accounts))return 'Saldo awal terlalu kecil untuk transaksi yang ada.';
    const problem=ledgerError({...s,accounts});if(problem)return problem;
    update({...s,accounts});return '';
  };
  const delAcc=a=>{
    if(investment(a)){
      const depends=obj=>obj===a.id||!!obj&&typeof obj==='object'&&Object.values(obj).some(depends);
      if(a.basis||a.cutover||depends({...s,accounts:s.accounts.filter(x=>x!==a)})){
        setNote(tr('Instrumen terhubung. Arsipkan untuk menjaga riwayat dan saldo.'));return;
      }
      if(!confirm(a.name+' — '+tr('Hapus permanen? Nilai aset keluar dari kekayaan bersih. Tidak ada penjualan atau perubahan kas.')))return;
    }
    if(s.liabilities.some(l=>l.account===a.id)){setNote('Rekening dipakai sebagai rekening pembayaran utang. Ubah rekening di menu Cicilan terlebih dahulu.');return}
    if(s.funds.some(f=>f.acc===a.id)){setNote('Akun masih terhubung ke tujuan atau sinking fund.');return}
    const n=s.tx.filter(t=>t.acc===a.id||t.to===a.id).length;
    n?setNote(`${a.name} masih dipakai ${n} transaksi. Hapus atau pindahkan transaksinya dulu.`):update({...s,accounts:s.accounts.filter(x=>x.id!==a.id)});
  };
  const commitInv=next=>{const problem=ledgerError(next);if(problem)return problem;return update(next)?'':writeError};
  const patchAccount=(a,changes)=>commitInv({...s,accounts:s.accounts.map(x=>x.id===a.id?{...x,...changes}:x)});
  const openPrice=a=>{
    const u=unitOf(a),foreign=!!u&&a.quoteCurrency==='USD';
    setModal({title:'Perbarui '+(u?'harga / kurs':'nilai pasar')+' · '+a.name,
      init:{price:str(u?(a.quote??a.price):balance(s.tx,a)),fx:a.fx?str(a.fx):'',date:TODAY},
      fields:()=>[{k:'price',num:1,label:u?(a.cls==='Tabungan USD'?'Kurs rupiah per USD':'Harga per '+u+' ('+(foreign?'USD':'Rp')+')'):'Nilai pasar total (Rp)'},...(foreign?[{k:'fx',num:1,label:'Kurs USD/IDR'}]:[]),{k:'date',type:'date',label:'Tanggal penilaian'}],
      onSave:v=>{
        const q=parseNum(v.price),fx=foreign?parseNum(v.fx):1;
        if(!Number.isFinite(q)||q<0||u&&q===0||!Number.isFinite(fx)||fx<=0||!Number.isFinite(q*fx)||!validDate(v.date)||v.date>TODAY)return 'Harga, kurs, atau tanggal tidak valid.';
        if(u)return patchAccount(a,{quote:q,fx,price:q*fx,priceDate:v.date});
        const adj=round(q-balance(s.tx,a));
        if(!adj)return '';
        const t={id:uid(),date:v.date,type:'adjust',acc:a.id,amt:adj,label:'Pembaruan nilai pasar '+a.name,valuation:true};
        return commitInv({...s,accounts:s.accounts.map(x=>x.id===a.id?{...x,priceDate:v.date}:x),tx:[...s.tx,t]});
      }});
  };
  const openBasis=a=>{
    const stats=investmentStats(s,a),qty=stats.qty;
    if(qty<0){setNote('Saldo investasi tidak valid.');return}
    setModal({title:'Snapshot modal · '+a.name,init:{cost:stats.basis===null?'':str(stats.basis)},fields:()=>[
      {k:'cost',num:1,label:'Modal tersisa seluruh kepemilikan (Rp)',hint:'Kuantitas saat ini '+m(qty,unitOf(a))+'. Isi total biaya beli dari aset yang masih dimiliki, bukan nilai pasar.'},
      {k:'confirm',label:'Mulai ulang penghitungan return sejak hari ini',options:[['no','Pilih konfirmasi'],['yes','Ya, gunakan sebagai titik awal (riwayat lama tetap ada)']]}
    ],onSave:v=>{
      const cost=parseNum(v.cost);
      if(!Number.isFinite(cost)||cost<0||qty===0&&cost!==0||v.confirm!=='yes')return 'Isi modal tersisa yang valid dan konfirmasi snapshot.';
      return patchAccount(a,{basis:{qty,cost,date:TODAY,ids:snapshotIds(s,a)}});
    }});
  };
  const convertLegacy=a=>{
    if(unitOf(a))return;
    if(s.funds.some(f=>f.acc===a.id)){setNote('Akun Rp masih terhubung ke tujuan/sinking fund. Pertahankan mode Rp agar data lama aman, atau buat akun unit terpisah dan pindahkan saldo setelah melepaskan cadangan.');return}
    const current=balance(s.tx,a),oldStats=investmentStats(s,a);
    setModal({title:'Aktifkan unit · '+a.name,
      init:{qty:'',price:'',currency:'IDR',fx:'',cost:oldStats.basis===null?'':str(oldStats.basis)},
      fields:v=>[{k:'qty',num:1,label:'Jumlah unit / saham saat ini'},{k:'currency',label:'Mata uang harga',options:a.cls!=='Tabungan USD'?[['IDR','IDR'],['USD','USD']]:[['IDR','IDR']]},{k:'price',num:1,label:'Harga pasar per unit / saham' },...(v.currency==='USD'?[{k:'fx',num:1,label:'Kurs USD/IDR'}]:[]),{k:'cost',num:1,label:'Modal tersisa (Rp, opsional)'},{k:'confirm',label:'Konfirmasi konversi',options:[['no','Pilih konfirmasi'],['yes','Ya, ganti satuan saldo; pertahankan transaksi lama'] ],hint:'Nilai Rp lama '+m(current)+'. Nilai baru harus setara (selisih maksimal Rp1 akibat pembulatan).'}],
      onSave:v=>{
        const qty=round(parseNum(v.qty)),quote=parseNum(v.price),fx=v.currency==='USD'?parseNum(v.fx):1,price=quote*fx,cost=v.cost===''||v.cost==null?null:parseNum(v.cost);
        if(v.confirm!=='yes'||!Number.isFinite(qty)||qty<=0||!(quote>0&&fx>0)||!Number.isFinite(price)||price<=0||Math.abs(qty*price-current)>1||cost!==null&&(!Number.isFinite(cost)||cost<0||qty===0&&cost!==0))return 'Cek kuantitas × harga × kurs, modal, dan konfirmasi; nilai harus sama dengan saldo Rp saat ini.';
        const next={...s,accounts:s.accounts.map(x=>x.id!==a.id?x:{...x,units:true,valueOnly:false,open:qty,price,quote,fx,quoteCurrency:v.currency,priceDate:TODAY,openingCost:cost,basis:undefined,cutover:{date:TODAY,ids:snapshotIds(s,a),oldValue:current}})};
        // This changes the balance unit. Snapshot the prior ledger before committing.
        return update(next,true)?'':writeError;
      }});
  };
  const bankAccounts=s.accounts.filter(a=>a.cls==='Kas & bank');
  const openTrade=(a,kind)=>{
    if(!bankAccounts.length){setNote('Buat rekening kas/bank untuk transaksi investasi.');return}
    const u=unitOf(a),buy=kind==='buy';
    setModal({title:(buy?'Beli / top up':'Jual / cairkan')+' · '+a.name,
      init:{bank:bankAccounts[0].id,qty:'',amt:'',fee:'0',date:TODAY,note:'',cat:buy?(a.cls==='RDPU'?'Tabungan':a.cls==='Tabungan USD'?'Dana S3':a.cls==='Emas'?'Emas':a.cls.includes('ETF')?'ETF':'Investasi'):''},
      fields:()=>[{k:'bank',label:buy?'Dibayar dari rekening':'Diterima ke rekening',options:opt(bankAccounts)},
        ...(u?[{k:'qty',num:1,label:'Jumlah '+u,hint:buy?'Kuantitas sesuai konfirmasi transaksi.':'Saldo bebas '+m(Math.max(0,freeQty(s,a)),u)}]:[]),
        {k:'amt',num:1,label:buy?'Nilai pembelian sebelum biaya (Rp)':'Hasil penjualan sebelum biaya (Rp)'},
        {k:'fee',num:1,label:'Biaya transaksi (Rp)',hint:buy?'Didebit terpisah, menambah biaya perolehan.':'Dipotong dari hasil penjualan.'},
        ...(buy?[{k:'cat',label:'Pos anggaran',options:[['','Tidak dialokasikan'],...SAVE.map(p=>[p,p])]}]:[]),
        {k:'date',type:'date',label:'Tanggal transaksi'},{k:'note',label:'Keterangan (opsional)'}],
      onSave:v=>{
        const bank=bankAccounts.find(b=>b.id===v.bank),amt=moneyRound(parseNum(v.amt)),fee=moneyRound(parseNum(v.fee||0)),qty=u?round(parseNum(v.qty)):amt;
        if(!bank||!Number.isFinite(amt)||amt<=0||!Number.isFinite(qty)||qty<=0||!Number.isFinite(fee)||fee<0||!buy&&fee>=amt||!validDate(v.date)||v.date>TODAY)return 'Isi nominal, kuantitas, biaya dan tanggal dengan benar.';
        if(buy&&amt+fee>freeQty(s,bank))return 'Saldo bebas rekening pembayaran tidak cukup.';
        if(!buy&&qty>freeQty(s,a))return 'Saldo bebas investasi tidak cukup. Lepaskan cadangan dana terlebih dahulu.';
        const id=uid(),t={id,type:'transfer',trade:kind,date:v.date,acc:buy?bank.id:a.id,to:buy?a.id:bank.id,amt,label:v.note.trim()||((buy?'Beli ':'Jual ')+a.name),cat:buy?v.cat:''};
        if(u)t.qty=qty;
        const tx=[...s.tx,t];
        if(fee>0)tx.push({id:uid(),type:'out',feeFor:id,date:v.date,acc:bank.id,amt:fee,label:'Biaya '+t.label,cat:'Lainnya'});
        return commitInv({...s,tx});
      }});
  };
  const deleteTrade=t=>{
    if(academicLocked(s,t.id)){setNote('Kelola transfer terhubung melalui Publikasi & P3.');return}
    const fee=linkedFee(s,t.id);
    if(snapshotLocked(s,t.id)||fee&&snapshotLocked(s,fee.id)){setNote('Transaksi sebelum snapshot tidak dapat dihapus.');return}
    const next={...s,tx:s.tx.filter(x=>x.id!==t.id&&x.feeFor!==t.id)};
    const bank=s.accounts.find(a=>(a.id===t.acc||a.id===t.to)&&a.cls==='Kas & bank');
    if(bank&&bank.cls==='Kas & bank'&&balance(next.tx,bank)<0){setNote('Penghapusan membuat saldo kas negatif.');return}
    const problem=commitInv(next);if(problem)setNote(problem);
  };
  /* ===== Phase 6: loan commands ===== */
  const commitDebt=next=>{const problem=ledgerError(next);if(problem)return problem;update(next);return ''};
  const replaceLoan=(l,changes)=>commitDebt({...s,liabilities:s.liabilities.map(x=>x.id===l.id?{...x,...changes}:x)});
  const openLoan=l=>{
    const locked=!!l&&(!!l.schedule||relatedLoanTx(s,l).length>0);
    const options=[['','Belum ditentukan'],...opt(bankAccounts)];
    setModal({title:l?'Ubah utang':'Tambah utang atau cicilan',init:l?{...l,kind:l.kind||'Lainnya',lender:l.lender||'',original:str(l.original??l.open),open:str(l.open),account:l.account||'',started:l.started||''}:{name:'',kind:'Paylater',lender:'',original:'',open:'',account:'',started:TODAY},
      fields:()=>[{k:'name',label:'Nama utang / barang'},{k:'kind',label:'Jenis utang',options:DEBT_TYPES.map(x=>[x,x])},{k:'lender',label:'Penyedia / kreditur (opsional)'},{k:'original',num:1,label:'Pokok kontrak awal (Rp, opsional)',hint:'Isi jika sudah pernah membayar sebelum mulai memakai Finora.'},
        ...(!locked?[{k:'open',num:1,label:'Sisa pokok saat mulai pencatatan (Rp)',hint:'Tidak menambah saldo rekening. Catat pokok kewajiban yang sudah ada.'}]:[]),
        {k:'started',type:'date',label:'Tanggal mulai (opsional)'},{k:'account',label:'Rekening pembayaran utama',options}],
      onSave:v=>{
        const open=locked?l.open:moneyRound(parseNum(v.open)),original=v.original===''||v.original==null?open:moneyRound(parseNum(v.original));
        if(!v.name.trim()||!Number.isFinite(open)||open<0||!Number.isFinite(original)||original<open||v.started&&(!validDate(v.started)||v.started>TODAY))return 'Isi nama, pokok, dan tanggal yang valid.';
        if(!l&&open<=0)return 'Masukkan sisa pokok positif untuk utang baru.';
        const item={...l,id:l?.id||uid(),name:v.name.trim(),kind:v.kind,lender:v.lender.trim(),original,open,started:v.started||'',account:v.account||'',archived:!!l?.archived};
        return commitDebt({...s,liabilities:l?s.liabilities.map(x=>x.id===l.id?item:x):[...s.liabilities,item]});
      }});
  };
  const openSchedule=l=>{
    const base=owed(s.tx,l),old=l.schedule,first=old?.rows?.find(r=>r.date>=TODAY)?.date||monthDate(TODAY,1);
    setModal({title:(old?'Susun ulang jadwal · ':'Buat jadwal · ')+l.name,
      init:{monthly:str(old?.monthly||base||0),first,mode:old?.mode||'zero',rate:str(old?.rate||0),fee:str(old?.fee||0),confirm:old?'no':'yes'},
      fields:v=>[{k:'first',type:'date',future:true,label:'Tanggal jatuh tempo pertama',hint:'Tanggal akhir bulan disesuaikan bila bulan lebih pendek.'},
        {k:'monthly',num:1,label:'Pokok per bulan (Rp)',hint:'Sisa pokok '+m(base)+'. Angsuran terakhir menyesuaikan.'},
        {k:'mode',label:'Metode estimasi bunga',options:[['zero','0% · tanpa bunga'],['declining','Bunga menurun · % per bulan atas sisa pokok'],['flat','Bunga flat · % per bulan atas pokok jadwal awal']]},
        ...(v.mode!=='zero'?[{k:'rate',num:1,label:'Bunga per bulan (%)',hint:'Estimasi, bukan APR; sesuaikan dengan kontrak.'}]:[]),
        {k:'fee',num:1,label:'Admin per angsuran (Rp)'},
        ...(old?[{k:'confirm',label:'Konfirmasi penggantian jadwal',options:[['no','Pilih konfirmasi'],['yes','Ya, susun ulang sisa pokok saja']],hint:'Jadwal lama diganti; semua pembayaran aktual tetap tersimpan dan dikunci sebagai riwayat. Sisa biaya lama perlu disesuaikan dengan kreditur.'}]:[])],
      onSave:v=>{
        const monthly=moneyRound(parseNum(v.monthly||0)),rate=v.mode==='zero'?0:parseNum(v.rate||0),fee=moneyRound(parseNum(v.fee||0));
        if(!validDate(v.first)||!Number.isFinite(monthly)||monthly<0||base>0&&monthly<=0||!Number.isFinite(rate)||rate<0||rate>100||!Number.isFinite(fee)||fee<0||!['zero','flat','declining'].includes(v.mode)||old&&v.confirm!=='yes')return 'Isi tanggal, pokok, bunga, admin, dan konfirmasi yang valid.';
        const rows=makeSchedule(base,monthly,v.first,v.mode,rate,fee,uid());
        if(!rows)return 'Jadwal maksimal 120 angsuran. Perbesar pokok per bulan.';
        const schedule={base,baselineIds:relatedLoanTx(s,l).map(t=>t.id),first:v.first,monthly,mode:v.mode,rate,fee,rows};
        return replaceLoan(l,{schedule});
      }});
  };
  const editDue=(l,row)=>{
    const rows=loanSchedule(s,l);
    setModal({title:'Ubah rincian jadwal · '+l.name,
      init:{date:row.date,principal:str(row.principal),interest:str(row.interest),fee:str(row.fee)},
      fields:()=>[{k:'date',label:'Tanggal jatuh tempo',type:'date',future:true},{k:'principal',num:1,label:'Pokok (Rp)',hint:'Perubahan pokok diimbangi oleh baris lain terakhir yang belum lunas. Total pokok tetap sama.'},{k:'interest',num:1,label:'Bunga terencana (Rp)'},{k:'fee',num:1,label:'Admin terencana (Rp)'}],
      onSave:v=>{
        const principal=moneyRound(parseNum(v.principal)),interest=moneyRound(parseNum(v.interest)),fee=moneyRound(parseNum(v.fee));
        if(!validDate(v.date)||![principal,interest,fee].every(x=>Number.isFinite(x)&&x>=0)||principal<row.paid.principal)return 'Nominal tidak valid atau pokok lebih kecil dari pembayaran yang telah dialokasikan.';
        const delta=moneyRound(principal-row.principal);
        let nextRows=l.schedule.rows.map(r=>r.id===row.id?{...r,date:v.date,principal,interest,fee}:{...r});
        if(delta!==0){
          const other=[...rows].reverse().find(r=>r.id!==row.id&&r.left.principal>0&&r.principal-delta>=r.paid.principal);
          if(!other)return 'Tidak ada baris lain yang dapat menampung selisih pokok. Susun ulang jadwal sisa pokok jika perlu.';
          nextRows=nextRows.map(r=>r.id===other.id?{...r,principal:moneyRound(r.principal-delta)}:r);
        }
        return replaceLoan(l,{schedule:{...l.schedule,rows:nextRows}});
      }});
  };
  const openPayment=(l,row)=>{
    if(!bankAccounts.length){setNote('Buat rekening kas/bank sebelum mencatat pembayaran.');return}
    if(l.archived)return;
    const avail=owed(s.tx,l),max=row?Math.min(avail,row.left.principal):avail;
    setModal({title:'Catat pembayaran · '+l.name,
      init:{bank:bankAccounts.some(a=>a.id===l.account)?l.account:bankAccounts[0].id,date:TODAY,principal:row?str(max):'',interest:row?str(row.left.interest):'0',fee:row?str(row.left.fee):'0',note:''},
      fields:v=>[{k:'bank',label:'Rekening pembayaran',options:opt(bankAccounts)},{k:'date',label:'Tanggal pembayaran aktual',type:'date'},{k:'principal',label:'Pokok dibayar (Rp)',num:1,hint:'Maksimal '+m(max)+(row?' · jadwal '+row.date:' · dialokasikan ke pokok tertua')},{k:'interest',label:'Bunga aktual (Rp)',num:1},{k:'fee',label:'Admin / biaya aktual (Rp)',num:1},{k:'note',label:'Keterangan (opsional)',hint:'Total bayar '+m(sum(PARTS,p=>{const n=parseNum(v[p]||0);return Number.isFinite(n)?n:0}))+'; hanya pokok yang mengurangi liabilitas.'}],
      onSave:v=>{
        const bank=bankAccounts.find(a=>a.id===v.bank),parts=Object.fromEntries(PARTS.map(p=>[p,moneyRound(parseNum(v[p]||0))])),total=moneyRound(sum(PARTS,p=>parts[p]));
        if(!bank||!validDate(v.date)||v.date>TODAY||PARTS.some(p=>!Number.isFinite(parts[p])||parts[p]<0)||total<=0||parts.principal>max)return 'Isi tanggal dan nominal aktual yang valid. Pokok tidak boleh melebihi saldo atau jadwal.';
        if(total>freeQty(s,bank))return 'Saldo bebas rekening tidak cukup. Lepaskan cadangan bila sesuai.';
        const group=uid(),note=v.note.trim(),tx=[...s.tx];
        for(const p of PARTS)if(parts[p]>0){
          tx.push({id:uid(),date:v.date,type:p==='principal'?'debt':'out',acc:bank.id,amt:parts[p],label:partLabel[p]+' · '+l.name+(note?' · '+note:''),cat:'Cicilan',liab:l.id,debtGroup:group,debtPart:p,dueId:row?.id||'',debtNote:note});
        }
        return commitDebt({...s,tx});
      }});
  };
  const removePayment=(l,h)=>{
    if(h.locked){setNote('Pembayaran sebelum jadwal saat ini terkunci agar sisa pokok tidak berubah.');return}
    const problem=commitDebt({...s,tx:s.tx.filter(t=>!h.txIds.includes(t.id))});if(problem)setNote(problem);
  };
  const archiveLoan=l=>{
    if(!l.archived&&(owed(s.tx,l)>0||loanSchedule(s,l).some(r=>r.remaining>0))){setNote('Masih ada pokok atau biaya terjadwal. Selesaikan atau sesuaikan jadwal sesuai tagihan sebelum mengarsipkan.');return}
    const problem=replaceLoan(l,{archived:!l.archived});if(problem)setNote(problem);
  };
  const deleteLoan=l=>{
    if(relatedLoanTx(s,l).length){setNote('Utang memiliki riwayat pembayaran. Arsipkan setelah lunas.');return}
    update({...s,liabilities:s.liabilities.filter(x=>x.id!==l.id)});
  };
  const reset=()=>{if(update(seed(),true))setMonth(TODAY.slice(0,7))};

  const put=(key,item)=>update({...s,[key]:s[key].some(x=>x.id===item.id)?s[key].map(x=>x.id===item.id?item:x):[...s[key],item]});
  const drop=(key,id)=>update({...s,[key]:s[key].filter(x=>x.id!==id)});
  const rp=s.accounts.filter(a=>!investment(a));
  const commitFunds=next=>{const problem=ledgerError(next);if(problem)return problem;update(next);return ''};
  const openFund=(kind,f)=>{
    if(!s.accounts.length){setNote('Tambahkan akun terlebih dahulu di menu Akun.');return}
    const hasHistory=!!f&&s.fundEntries.some(e=>e.fund===f.id);
    setModal({title:f?'Ubah dana':kind==='goal'?'Tambah tujuan keuangan':'Tambah sinking fund',
      init:f?{...f,target:str(f.target),monthly:str(f.monthly)}:{name:'',acc:s.accounts[0].id,target:'',monthly:'0',deadline:'',funding:'',cat:'Kebutuhan'},
      fields:v=>{const a=s.accounts.find(a=>a.id===v.acc)||s.accounts[0],u=unitOf(a)||'Rp';return [
        {k:'name',label:'Nama dana'},
        {k:'acc',label:'Akun penyimpan dana',options:opt(hasHistory?s.accounts.filter(a=>a.id===f.acc):s.accounts),hint:'Satuan mengikuti akun. Satu rekening boleh menampung beberapa dana.'},
        {k:'target',num:1,label:'Target ('+u+')'+(kind==='sinking'?' · opsional':'')},
        {k:'monthly',num:1,label:'Rencana setoran bulanan ('+u+')',hint:'Hanya target, bukan transfer otomatis.'},
        {k:'deadline',type:'date',future:true,label:'Target tanggal (opsional)'},
        {k:'funding',label:'Sumber pendanaan (opsional)',hint:'Contoh: remunerasi semester atau P3'},
        {k:'cat',label:'Kategori belanja',options:OUT.map(p=>[p,p])}
      ]},
      onSave:v=>{
        const a=s.accounts.find(a=>a.id===v.acc),target=round(parseNum(v.target||0)),monthly=round(parseNum(v.monthly||0));
        if(!a||!v.name.trim()||!Number.isFinite(target)||target<0||kind==='goal'&&target<=0||!Number.isFinite(monthly)||monthly<0)return 'Lengkapi nama dan target yang valid.';
        if(v.deadline&&!validDate(v.deadline))return 'Tanggal target tidak valid.';
        const item={id:f?.id||uid(),kind,name:v.name.trim(),acc:a.id,unit:unitOf(a)||'',target,monthly,deadline:v.deadline||'',funding:v.funding.trim(),cat:v.cat,archived:!!f?.archived};
        return commitFunds({...s,funds:f?s.funds.map(x=>x.id===f.id?item:x):[...s.funds,item]});
      }
    });
  };
  const openEntry=(f,kind)=>{
    const a=s.accounts.find(a=>a.id===f.acc),u=f.unit,have=fundQty(s,f.id);
    if(!a||f.archived)return;
    const max=kind==='add'?Math.max(0,freeQty(s,a)):have;
    if(max<=0){setNote(kind==='add'?'Tidak ada saldo bebas. Catat pemasukan/transfer aktual ke akun dahulu.':'Saldo dana kosong.');return}
    setModal({title:fundLabel[kind]+' · '+f.name,init:{qty:'',date:TODAY,note:''},
      fields:()=>[{k:'qty',num:1,label:'Jumlah ('+(u||'Rp')+')',hint:'Maksimal '+m(max,u)+'. '+(kind==='add'?'Hanya mencadangkan saldo yang sudah ada.':kind==='release'?'Mengembalikan dana ke saldo bebas, bukan pengeluaran.':'Mencatat satu pengeluaran aktual dan mengurangi saldo dana.')},{k:'date',type:'date',label:'Tanggal'},{k:'note',label:'Keterangan (opsional)'}],
      onSave:v=>{
        const qty=round(parseNum(v.qty));
        if(!Number.isFinite(qty)||qty<=0||qty>max)return 'Jumlah harus positif dan tidak melebihi saldo yang tersedia.';
        if(!validDate(v.date)||v.date>TODAY)return 'Isi tanggal hari ini atau sebelumnya.';
        const entry={id:uid(),fund:f.id,kind,qty,date:v.date,note:v.note.trim()};
        let tx=s.tx;
        if(kind==='spend'){
          if(a.cls!=='Kas & bank')return 'Lepaskan dana, catat pencairan ke rekening bank, lalu catat belanja.';
          entry.txId=uid();
          tx=[...tx,{id:entry.txId,date:v.date,acc:a.id,type:'out',amt:qty,cat:f.cat||'Kebutuhan',label:entry.note||'Belanja '+f.name}];
        }
        return commitFunds({...s,tx,fundEntries:[...s.fundEntries,entry]});
      }
    });
  };
  const deleteEntry=e=>{
    if(e.p3Allocation){setNote('Kelola alokasi terhubung melalui Publikasi & P3.');return}
    const next={...s,fundEntries:s.fundEntries.filter(x=>x.id!==e.id),tx:e.txId?s.tx.filter(t=>t.id!==e.txId):s.tx};
    const problem=commitFunds(next);if(problem)setNote(problem);
  };
  const archiveFund=f=>{
    if(!f.archived&&fundQty(s,f.id)>0){setNote('Lepaskan atau gunakan saldo dana sebelum mengarsipkan.');return}
    const problem=commitFunds({...s,funds:s.funds.map(x=>x.id===f.id?{...x,archived:!x.archived}:x)});if(problem)setNote(problem);
  };
  const deleteFund=f=>{
    if(s.fundEntries.some(e=>e.fund===f.id)){setNote('Dana memiliki riwayat. Arsipkan agar riwayat tetap tersimpan.');return}
    update({...s,funds:s.funds.filter(x=>x.id!==f.id)});
  };
  const commitLecture=next=>{
    const problem=lecturerError(next)||academicError(next);if(problem)return problem;
    update(next);return '';
  };
  const patchLecture=(key,value)=>commitLecture({...s,lecturer:{...s.lecturer,[key]:value}});
  const sourceOptions=key=>s.sources.filter(x=>!['meal','monthly','semester'].some(k=>k!==key&&s.lecturer[k].enabled&&s.lecturer[k].source===x.id)&&!(key!=='academic'&&(s.academic.enabled||s.academic.receipts.length)&&x.id===s.academic.source)).map(x=>[x.id,x.name]);
  const toggleClosed=(id,ym)=>{
    const key=ym+'|'+id,closed={...s.lecturer.closed};if(closed[key])delete closed[key];else closed[key]=true;
    const msg=patchLecture('closed',closed);if(msg)setNote(msg);
  };
  const openMeal=()=>{
    const cfg=s.lecturer.meal;
    setModal({title:'Pengaturan uang makan',init:{...cfg,enabled:cfg.enabled?'yes':'no',rate:str(cfg.rate),lag:String(cfg.lag),start:cfg.start+'-01'},
      fields:()=>[{k:'enabled',label:'Hubungkan proyeksi uang makan',options:[['yes','Aktif · ganti estimasi sumber terkait'],['no','Nonaktif · gunakan estimasi sumber lama']]},{k:'source',label:'Sumber pemasukan',options:sourceOptions('meal')},{k:'rate',label:'Tarif per hari (Rp)',num:1},{k:'lag',label:'Pencairan setelah periode kerja',options:[['0','Bulan yang sama'],['1','Bulan berikutnya'],['2','2 bulan kemudian'],['3','3 bulan kemudian']]},{k:'start',label:'Mulai proyeksi pada bulan pembayaran',type:'date',future:true,hint:'Tanggal dalam bulan dipakai sebagai bulan awal, bukan tanggal pencairan.'}],
      onSave:v=>{
        const rate=moneyRound(parseNum(v.rate)),lag=Number(v.lag);
        if(!validDate(v.start)||!Number.isFinite(rate)||rate<0||!Number.isInteger(lag)||lag<0||lag>3)return 'Tarif, periode, atau tanggal tidak valid.';
        return patchLecture('meal',{...cfg,enabled:v.enabled==='yes',source:v.source,rate,lag,start:v.start.slice(0,7)});
      }});
  };
  const openCal=(e,date=month+'-01')=>{
    setModal({title:e?'Ubah catatan kalender':'Tambah libur / cuti',init:e?{...e}:{start:date,end:date,kind:'holiday',note:''},
      fields:()=>[{k:'kind',label:'Jenis pengecualian',options:Object.entries(CAL_KINDS)},{k:'start',label:'Mulai tanggal',type:'date',future:true},{k:'end',label:'Sampai tanggal (inklusif)',type:'date',future:true},{k:'note',label:'Keterangan (opsional)'}],
      onSave:v=>{
        if(!validDate(v.start)||!validDate(v.end)||v.end<v.start||!Object.hasOwn(CAL_KINDS,v.kind))return 'Isi rentang tanggal yang valid.';
        const item={id:e?.id||uid(),kind:v.kind,start:v.start,end:v.end,note:v.note.trim()};
        return patchLecture('calendar',e?s.lecturer.calendar.map(x=>x.id===e.id?item:x):[...s.lecturer.calendar,item]);
      }});
  };
  const removeCal=id=>{const msg=patchLecture('calendar',s.lecturer.calendar.filter(e=>e.id!==id));if(msg)setNote(msg)};
  const openMealOverride=ym=>{
    const cfg=s.lecturer.meal,a=mealStats(s,ym);
    setModal({title:'Koreksi uang makan · '+monthName(ym),init:{amount:str(a.amount)},fields:()=>[{k:'amount',label:'Estimasi akhir untuk periode kerja (Rp)',num:1,hint:'Hasil kalender '+m(a.raw)+'. Koreksi ini berlaku untuk bulan kerja, bukan pencairan.'}],onSave:v=>{
      const amount=moneyRound(parseNum(v.amount));if(!Number.isFinite(amount)||amount<0)return 'Masukkan nilai non-negatif.';
      return patchLecture('meal',{...cfg,overrides:{...cfg.overrides,[ym]:amount}});
    }});
  };
  const clearMealOverride=ym=>{const cfg=s.lecturer.meal,overrides={...cfg.overrides};delete overrides[ym];const msg=patchLecture('meal',{...cfg,overrides});if(msg)setNote(msg)};
  const openMonthly=()=>{
    const cfg=s.lecturer.monthly,old=s.sources.find(x=>x.id===cfg.source);
    setModal({title:'Pengaturan remunerasi bulanan',init:{...cfg,amount:str(cfg.enabled?cfg.amount:cfg.amount||old?.est||0),enabled:cfg.enabled?'yes':'no',start:cfg.start+'-01'},
      fields:()=>[{k:'enabled',label:'Proyeksi remunerasi bulanan',options:[['yes','Aktif · ganti estimasi sumber terkait'],['no','Nonaktif · gunakan estimasi sumber lama']]},{k:'source',label:'Sumber pemasukan',options:sourceOptions('monthly')},{k:'amount',label:'Nominal rutin (Rp)',num:1},{k:'start',label:'Mulai bulan',type:'date',future:true}],
      onSave:v=>{const amount=moneyRound(parseNum(v.amount));if(!validDate(v.start)||!Number.isFinite(amount)||amount<0)return 'Masukkan nominal dan tanggal yang valid.';
        return patchLecture('monthly',{...cfg,enabled:v.enabled==='yes',source:v.source,amount,start:v.start.slice(0,7)});
      }});
  };
  const openMonthOverride=ym=>{
    const cfg=s.lecturer.monthly;
    setModal({title:'Penyesuaian remun · '+monthName(ym),init:{amount:str(cfg.overrides[ym]??cfg.amount)},fields:()=>[{k:'amount',label:'Nominal khusus (Rp)',num:1,hint:'Masukkan 0 untuk bulan tanpa remunerasi. Berlaku ketika proyeksi bulanan aktif.'}],onSave:v=>{
      const amount=moneyRound(parseNum(v.amount));if(!Number.isFinite(amount)||amount<0)return 'Masukkan nilai non-negatif.';
      return patchLecture('monthly',{...cfg,overrides:{...cfg.overrides,[ym]:amount}});
    }});
  };
  const removeMonthOverride=ym=>{const cfg=s.lecturer.monthly,overrides={...cfg.overrides};delete overrides[ym];const msg=patchLecture('monthly',{...cfg,overrides});if(msg)setNote(msg)};
  const openSemester=()=>{
    const cfg=s.lecturer.semester;
    setModal({title:'Pengaturan remunerasi semester',init:{source:cfg.source,enabled:cfg.enabled?'yes':'no'},fields:()=>[{k:'enabled',label:'Gunakan jadwal semester',options:[['yes','Aktif · gunakan jadwal pencairan'],['no','Nonaktif · gunakan estimasi sumber lama']]},{k:'source',label:'Sumber pemasukan',options:sourceOptions('semester')}],onSave:v=>patchLecture('semester',{...cfg,enabled:v.enabled==='yes',source:v.source})});
  };
  const openSemesterEntry=e=>{
    const cfg=s.lecturer.semester;
    setModal({title:e?'Ubah jadwal pencairan':'Tambah jadwal remun semester',init:e?{...e,amount:str(e.amount)}:{name:'Remunerasi semester',date:month+'-01',amount:''},
      fields:()=>[{k:'name',label:'Nama jadwal'},{k:'date',type:'date',future:true,label:'Perkiraan tanggal pencairan'},{k:'amount',label:'Nominal estimasi (Rp)',num:1,hint:'Aktifkan sumber semester agar jadwal masuk proyeksi.'}],
      onSave:v=>{const amount=moneyRound(parseNum(v.amount));if(!v.name.trim()||!validDate(v.date)||!Number.isFinite(amount)||amount<0)return 'Lengkapi nama, tanggal, dan nominal.';
        const item={id:e?.id||uid(),name:v.name.trim(),date:v.date,amount};
        return patchLecture('semester',{...cfg,entries:e?cfg.entries.map(x=>x.id===e.id?item:x):[...cfg.entries,item]});
      }});
  };
  const removeSemesterEntry=id=>{const cfg=s.lecturer.semester,msg=patchLecture('semester',{...cfg,entries:cfg.entries.filter(e=>e.id!==id)});if(msg)setNote(msg)};
  /* ===== Phase 8 commands: one receipt, one existing or new ledger transaction ===== */
  const commitAcademic=next=>{const error=ledgerError(next);if(error)return error;update(next);return ''};
  const pubCfg=s.academic;
  const acadSources=()=>[...sourceOptions('academic'),...(!s.sources.some(x=>x.id==='p3')?[['p3','Buat sumber Insentif publikasi (P3)']]:[])];
  const withP3Source=id=>s.sources.some(x=>x.id===id)?s.sources:id==='p3'?[...s.sources,{id:'p3',name:'Insentif publikasi (P3)',est:0,when:''}]:s.sources;
  const openAcademic=()=>setModal({title:'Penghubung proyeksi P3',init:{enabled:pubCfg.enabled?'yes':'no',source:pubCfg.source},
    fields:()=>[{k:'enabled',label:'Proyeksi estimasi artikel',options:[['no','Nonaktif · gunakan estimasi sumber lama'],['yes','Aktif · gantikan estimasi sumber terkait']]},{k:'source',label:'Sumber pemasukan P3',options:pubCfg.receipts.length?[[pubCfg.source,s.sources.find(x=>x.id===pubCfg.source)?.name||'P3']]:acadSources(),hint:'Gunakan sumber P3 yang sudah ada supaya proyeksi tidak tercatat ganda. Sumber dikunci setelah pencairan ditautkan.'}],
    onSave:v=>{
      if(pubCfg.receipts.length&&v.source!==pubCfg.source)return 'Sumber tidak bisa diubah setelah ada pencairan.';
      if(!acadSources().some(x=>x[0]===v.source))return 'Pilih sumber yang tersedia.';
      return commitAcademic({...s,sources:withP3Source(v.source),academic:{...pubCfg,enabled:v.enabled==='yes',source:v.source}});
    }});
  const openPublication=p=>{
    const init=p?{...p,estimate:str(p.estimate),forecast:p.forecast?'yes':'no',closed:p.closed?'yes':'no'}:{title:'',journal:'',doi:'',year:'',quartile:'unknown',stage:'drafting',publishedDate:'',claim:'none',estimate:'0',expectedDate:'',forecast:'no',closed:'no',intendedGoal:'',note:''};
    setModal({title:p?'Ubah publikasi & P3':'Tambah publikasi akademik',init,fields:()=>[
      {k:'title',label:'Judul artikel / naskah'},{k:'journal',label:'Jurnal tujuan / jurnal terbit (opsional)'},{k:'doi',label:'DOI / ID artikel (opsional)'},{k:'stage',label:'Tahap publikasi',options:Object.entries(PUB_STAGES)},{k:'quartile',label:'Kuartil Scopus (manual)',options:Object.entries(QUARTILES)},{k:'year',label:'Tahun penilaian kuartil (opsional)',hint:'Contoh: 2026. Kuartil bisa berubah menurut tahun dan bidang.'},{k:'publishedDate',label:'Tanggal terbit (opsional)',type:'date'},
      {k:'claim',label:'Status pengajuan P3',options:Object.entries(CLAIM_STAGES)},{k:'estimate',label:'Estimasi total insentif bersih (Rp)',num:1,hint:'Masukkan nominal dari ketentuan institusi, termasuk pembagian penulis dan potongan bila ada. Bukan tarif otomatis.'},{k:'expectedDate',label:'Perkiraan tanggal pencairan (opsional)',type:'date',future:true},{k:'forecast',label:'Masukkan ke proyeksi pendapatan',options:[['no','Tidak · hanya catatan estimasi'],['yes','Ya · estimasi belum diterima']]},{k:'closed',label:'Status akhir pencairan',options:[['no','Masih terbuka'],['yes','Tutup · tidak ada pencairan tambahan']],hint:'Tutup bila sudah final walaupun nilai aktual berbeda dari perkiraan.'},{k:'intendedGoal',label:'Rencana tujuan penggunaan (opsional)',options:[['','Belum ditentukan'],...opt(s.funds.filter(f=>!f.archived||f.id===p?.intendedGoal))],hint:'Rencana saja. Tidak mengubah saldo tujuan.'},{k:'note',label:'Catatan (opsional)'}
    ],onSave:v=>{
      const item={id:p?.id||uid(),title:v.title.trim(),journal:v.journal.trim(),doi:v.doi.trim(),stage:v.stage,quartile:v.quartile,year:v.year.trim(),publishedDate:v.publishedDate||'',claim:v.claim,estimate:moneyRound(parseNum(v.estimate||0)),expectedDate:v.expectedDate||'',forecast:v.forecast==='yes',closed:v.closed==='yes',intendedGoal:v.intendedGoal||'',note:v.note.trim()};
      return commitAcademic({...s,academic:{...pubCfg,publications:p?pubCfg.publications.map(x=>x.id===p.id?item:x):[...pubCfg.publications,item]}});
    }});
  };
  const deletePublication=p=>{
    if(receiptRows(s,p).length){setNote('Artikel memiliki pencairan. Pertahankan riwayat atau tutup estimasi.');return}
    const err=commitAcademic({...s,academic:{...pubCfg,publications:pubCfg.publications.filter(x=>x.id!==p.id)}});if(err)setNote(err);
  };
  const openReceipt=p=>{
    if(!bankAccounts.length){setNote('Tambahkan rekening kas/bank yang menerima P3 terlebih dahulu.');return}
    const existing=s.tx.filter(t=>t.type==='in'&&t.src===pubCfg.source&&!t.p3Receipt&&bankAccounts.some(a=>a.id===t.acc));
    setModal({title:'Catat / tautkan pencairan · '+p.title,init:{mode:'new',existing:existing[0]?.id||'',acc:bankAccounts[0].id,date:TODAY,amount:'',note:''},
      fields:v=>[{k:'mode',label:'Jenis pencatatan',options:[['new','Catat pemasukan baru yang benar-benar cair'],...(existing.length?[['existing','Tautkan pemasukan yang sudah tercatat']]:[])]},
        ...(v.mode==='existing'?[{k:'existing',label:'Pemasukan P3 lama',options:existing.map(t=>[t.id,t.date+' · '+t.label+' · '+m(t.amt)]),hint:'Saldo tidak berubah.'}]:[{k:'acc',label:'Rekening penerima',options:opt(bankAccounts)},{k:'amount',label:'Nominal bersih diterima (Rp)',num:1},{k:'date',label:'Tanggal uang diterima',type:'date'},{k:'note',label:'Keterangan (opsional)'}])],
      onSave:v=>{
        const imported=v.mode==='existing',old=imported?existing.find(t=>t.id===v.existing):null;
        if(imported&&!old)return 'Pilih transaksi P3 yang belum ditautkan.';
        const acc=imported?old.acc:v.acc,date=imported?old.date:v.date,amount=imported?old.amt:moneyRound(parseNum(v.amount));
        if(!bankAccounts.some(a=>a.id===acc)||!validDate(date)||date>TODAY||!Number.isFinite(amount)||amount<=0)return 'Pilih rekening dan masukkan nominal serta tanggal pencairan aktual.';
        const id=uid(),txId=old?.id||uid(),r={id,pub:p.id,acc,date,amount,txId,imported};
        const tx=imported?s.tx.map(t=>t.id===txId?{...t,p3Receipt:id}:t):[...s.tx,{id:txId,type:'in',src:pubCfg.source,acc,date,amt:amount,label:v.note.trim()||'P3 · '+p.title,p3Receipt:id}];
        return commitAcademic({...s,sources:withP3Source(pubCfg.source),tx,academic:{...pubCfg,receipts:[...pubCfg.receipts,r]}});
      }});
  };
  const removeReceipt=r=>{
    if(allocationRows(s,r).length){setNote('Batalkan alokasi pencairan ini terlebih dahulu.');return}
    if(!r.imported&&snapshotLocked(s,r.txId)){setNote('Pencairan terkunci oleh snapshot.');return}
    const tx=r.imported?s.tx.map(t=>{if(t.id!==r.txId)return t;const {p3Receipt,...rest}=t;return rest}):s.tx.filter(t=>t.id!==r.txId);
    const account=s.accounts.find(a=>a.id===r.acc);
    if(!r.imported&&balance(tx,account)<0){setNote('Dana sudah digunakan; menghapus pencairan membuat saldo rekening negatif.');return}
    const allocations={...s.allocations};if(!r.imported)delete allocations[r.txId];
    const err=commitAcademic({...s,tx,allocations,academic:{...pubCfg,receipts:pubCfg.receipts.filter(x=>x.id!==r.id)}});if(err)setNote(err);
  };
  const openP3Allocation=(r,p)=>{
    const goals=s.funds.filter(f=>!f.archived),left=moneyRound(r.amount-allocatedReceipt(s,r));
    if(!goals.length){setNote('Buat tujuan keuangan atau sinking fund terlebih dahulu.');return}
    if(left<=0){setNote('Seluruh pencairan sudah dialokasikan.');return}
    const preferred=goals.find(f=>f.id===p?.intendedGoal)||goals[0];
    setModal({title:'Alokasi pencairan ke tujuan',init:{goal:preferred.id,amount:'',qty:'',mode:'reserve',date:TODAY,note:''},
      fields:v=>{
        const f=goals.find(x=>x.id===v.goal)||preferred,a=s.accounts.find(x=>x.id===f.acc);
        return [{k:'goal',label:'Tujuan atau sinking fund',options:goals.map(f=>[f.id,f.name+' · '+(s.accounts.find(a=>a.id===f.acc)?.name||'Akun')])},{k:'amount',label:'Bagian pencairan yang dialokasikan (Rp)',num:1,hint:'Maksimal '+m(left)+'. Ini batas historis pencairan, bukan jaminan saldo tersedia.'},
          ...(f.acc!==r.acc?[{k:'mode',label:'Pencatatan pemindahan dana',options:[['reserve','Transfer sudah dicatat sebelumnya · cadangkan saldo saja'],['transfer','Transfer nyata sudah dilakukan tetapi belum dicatat · catat transfer + cadangan']],hint:'Pilih catat transfer hanya jika uang benar-benar dipindahkan.'}]:[]),
          ...(f.unit?[{k:'qty',num:1,label:'Kuantitas aktual ('+f.unit+')',hint:'Gunakan jumlah unit yang benar-benar diperoleh; nilai pasar sekarang tidak harus sama dengan nominal Rp.'}]:[]),
          {k:'date',label:'Tanggal alokasi / transfer',type:'date'},{k:'note',label:'Keterangan (opsional)',hint:'Saldo bebas tujuan: '+m(freeQty(s,a),f.unit)}];
      },onSave:v=>{
        const f=goals.find(x=>x.id===v.goal),a=s.accounts.find(x=>x.id===f?.acc),bank=s.accounts.find(x=>x.id===r.acc),amount=moneyRound(parseNum(v.amount)),qty=f?.unit?round(parseNum(v.qty)):amount;
        if(!f||!a||!bank||!Number.isFinite(amount)||amount<=0||amount>left||!Number.isFinite(qty)||qty<=0||!validDate(v.date)||v.date<r.date||v.date>TODAY)return 'Isi nominal, kuantitas, tujuan, dan tanggal sesuai pencairan aktual.';
        const transfer=f.acc!==r.acc&&v.mode==='transfer';
        if(transfer&&amount>freeQty(s,bank))return 'Saldo bebas rekening pencairan tidak cukup untuk transfer.';
        if(!transfer&&qty>freeQty(s,a))return 'Saldo bebas rekening tujuan tidak cukup. Catat transfer aktual dahulu atau pilih pencatatan transfer jika belum tercatat.';
        const id=uid(),entryId=uid(),txId=transfer?uid():undefined,entry={id:entryId,fund:f.id,kind:'add',qty,date:v.date,note:'P3 · '+(v.note.trim()||p.title),p3Allocation:id};
        const tx=transfer?[...s.tx,{id:txId,type:'transfer',acc:bank.id,to:a.id,amt:amount,...(f.unit?{qty}:{}),date:v.date,cat:'Tabungan',label:'Alokasi P3 · '+f.name,p3Allocation:id}]:s.tx;
        const item={id,receipt:r.id,goal:f.id,amount,qty,date:v.date,entryId,...(txId?{txId}:{})};
        return commitAcademic({...s,tx,fundEntries:[...s.fundEntries,entry],academic:{...pubCfg,allocations:[...pubCfg.allocations,item]}});
      }});
  };
  const removeP3Allocation=a=>{
    if(a.txId&&snapshotLocked(s,a.txId)){setNote('Transfer terkunci oleh snapshot investasi.');return}
    const tx=a.txId?s.tx.filter(t=>t.id!==a.txId):s.tx;
    if(a.txId){const t=s.tx.find(t=>t.id===a.txId),dest=s.accounts.find(x=>x.id===t.to);if(balance(tx,dest)<0){setNote('Dana sudah digunakan, penghapusan membuat saldo tujuan negatif.');return}}
    const err=commitAcademic({...s,tx,fundEntries:s.fundEntries.filter(e=>e.id!==a.entryId),academic:{...pubCfg,allocations:pubCfg.allocations.filter(x=>x.id!==a.id)}});if(err)setNote(err);
  };

  const openSrc=x=>setModal({title:x?'Ubah sumber':'Tambah sumber',init:x?{...x,est:str(x.est)}:{name:'',est:'',when:'monthly'},
    fields:()=>[{k:'name',label:'Nama sumber'},{k:'est',num:1,label:'Perkiraan (Rp)'},{k:'when',label:'Perkiraan berlaku',options:[['monthly','Setiap bulan'],[month,'Hanya '+monthName(month)],['','Tanpa perkiraan'],...(x&&x.when&&x.when!=='monthly'&&x.when!==month?[[x.when,'Hanya '+monthName(x.when)]]:[])]}],
    onSave:v=>{const est=parseNum(v.est||0);if(!v.name.trim()||!Number.isFinite(est)||est<0)return 'Isi nama dan perkiraan yang valid.';put('sources',{id:v.id||uid(),name:v.name.trim(),est,when:v.when});return ''}});
  const delSrc=x=>{
    if(x.id===s.academic.source&&(s.academic.enabled||s.academic.receipts.length)){setNote('Sumber masih terhubung ke Publikasi & P3.');return}
    if(['meal','monthly','semester'].some(k=>s.lecturer[k].enabled&&s.lecturer[k].source===x.id)){setNote('Sumber masih terhubung ke proyeksi dosen. Nonaktifkan atau ubah sumber dahulu.');return}
    if(s.tx.some(t=>t.src===x.id)){setNote(x.name+' sudah dipakai transaksi, jadi tidak bisa dihapus.');return}
    const closed=Object.fromEntries(Object.entries(s.lecturer.closed).filter(([k])=>!k.endsWith('|'+x.id)));
    update({...s,sources:s.sources.filter(a=>a.id!==x.id),lecturer:{...s.lecturer,closed}});
  };
  const openRec=x=>setModal({title:x?'Ubah pengeluaran rutin':'Tambah pengeluaran rutin',init:x?{...x,amt:str(x.amt),day:str(x.day)}:{name:'',amt:'',day:'1',acc:rp[0]?.id,cat:'Tagihan'},
    fields:()=>[{k:'name',label:'Nama'},{k:'amt',num:1,label:'Nominal (Rp)'},{k:'day',num:1,label:'Tanggal jatuh tempo (1–28)'},{k:'acc',label:'Dibayar dari',options:opt(rp)},{k:'cat',label:'Pos anggaran',options:OUT.map(p=>[p,p])}],
    onSave:v=>{const amt=parseNum(v.amt),day=parseNum(v.day);if(!v.name.trim()||!(amt>0)||!(Number.isInteger(day)&&day>=1&&day<=28))return 'Lengkapi nama, nominal, dan tanggal 1–28.';put('recurring',{id:v.id||uid(),name:v.name.trim(),amt,day,acc:v.acc,cat:v.cat});return ''}});
  const openDest=()=>setModal({title:'Atur tujuan transfer',init:{from:s.from,...s.dest},
    fields:()=>[{k:'from',label:'Dari akun',options:opt(rp)},...POS.map(p=>({k:p,label:p,options:[['','Tidak ditransfer'],...opt(s.accounts)]}))],
    onSave:v=>{const {from,...dest}=v;update({...s,from,dest});return ''}});
  const openTpl=()=>setModal({title:'Simpan sebagai template',init:{name:''},fields:()=>[{k:'name',label:'Nama template'}],
    onSave:v=>{if(!v.name.trim())return 'Isi nama template.';put('templates',{id:uid(),name:v.name.trim(),pct:c.pct});return ''}});
  const setNominal=(p,val)=>update({...s,nominal:{...s.nominal,[month]:{...s.nominal[month],[p]:Math.max(0,Math.round(parseNum(val)||0))}}});
  const switchMode=()=>{const nominal={...s.nominal};if(nominal[month])delete nominal[month];else nominal[month]=Object.fromEntries(c.lines.map(l=>[l.p,l.planned]));update({...s,nominal})};
  const openAllocation=()=>{const income=s.tx.filter(t=>t.type==='in'&&t.date.startsWith(month));if(!income.length){setNote('Catat pemasukan aktual terlebih dahulu.');return}setModal({title:'Alokasi per pemasukan',init:{id:income[0].id},fields:v=>[{k:'id',label:'Pemasukan',options:income.map(t=>[t.id,t.label+' · '+m(t.amt)])},...POS.map(p=>({k:p,label:p,num:1,hint:'Nominal Rp'}))],onSave:v=>{const t=income.find(t=>t.id===v.id),a=Object.fromEntries(POS.map(p=>[p,parseNum(v[p]??s.allocations[t.id]?.[p]??0)]));if(Object.values(a).some(x=>!Number.isFinite(x)||x<0)||sum(Object.values(a),x=>x)>t.amt)return 'Alokasi tidak valid atau melebihi pemasukan.';const allocations={...s.allocations,[t.id]:a};const nominal=Object.fromEntries(POS.map(p=>[p,sum(income,x=>allocations[x.id]?.[p]||0)]));update({...s,allocations,nominal:{...s.nominal,[month]:nominal}});return ''}})};
  const backup=()=>{if(recoveryProblem){if(activeRaw!==null)downloadFile('finora-recovery-raw-'+TODAY+'.json',activeRaw,'application/json');else setNote('Data lokal tidak tersedia.');return}downloadFile('finora-backup-'+TODAY+'.json',JSON.stringify(s,null,2),'application/json')};
  const restoreData=next=>{if(window.confirm(locale==='en-US'?'Replace the ledger with '+next.accounts.length+' accounts and '+next.tx.length+' transactions? A local recovery copy will be saved.':'Ganti seluruh ledger dengan backup ini? '+next.accounts.length+' akun, '+next.tx.length+' transaksi. Salinan data sebelumnya disimpan lokal.')){if(update(next,true))setNote('Backup berhasil dipulihkan. Periksa saldo dan transaksi.')}};
  const restore=async e=>{const input=e.target;try{const file=input.files[0];if(!file)return;if(file.size>MAX_BACKUP*4)throw Error('Backup terlalu besar (maksimum 4 MiB).');restoreData(parseBackup(await file.text()))}catch(err){setNote('Impor gagal: '+err.message)}finally{input.value=''}};
  const recover=()=>{try{const raw=localStorage.getItem(RECOVERY_KEY);if(!raw)throw Error('Tidak ada snapshot pemulihan.');restoreData(parseBackup(raw))}catch(e){setNote('Pemulihan gagal: '+e.message)}};
  const exportRecovery=()=>{try{const raw=localStorage.getItem(RECOVERY_KEY);if(!raw)throw Error('Tidak ada snapshot pemulihan.');downloadFile('finora-recovery-'+TODAY+'.json',raw,'application/json')}catch(e){setNote(e.message)}};
  const checkData=()=>{try{validatedLedger(s);setNote('Validasi struktur dan perhitungan lulus. Cocokkan juga saldo dengan sumber resmi.')}catch(e){setNote('Audit gagal: '+e.message)}};
  const requestPersistent=async()=>{try{if(!navigator.storage?.persist)throw Error('Peramban tidak mendukung permintaan penyimpanan persisten.');const ok=await navigator.storage.persist();setNote(ok?'Penyimpanan persisten diizinkan. Backup tetap diperlukan.':'Izin penyimpanan persisten belum diberikan. Backup berkala tetap diperlukan.')}catch(e){setNote(e.message)}};
  const setPct=(p,val)=>update({...s,budgets:{...s.budgets,[month]:{...c.pct,[p]:Math.min(100,parseInt(val.replace(/\D/g,''),10)||0)}}});
  const applyTpl=id=>{const t=s.templates.find(x=>x.id===id);if(t){const nominal={...s.nominal};delete nominal[month];update({...s,nominal,budgets:{...s.budgets,[month]:t.pct}})}};
  const toggleEst=()=>update({...s,useEst:!s.useEst});
  const months=[...new Set([TODAY.slice(0,7),month,...Array.from({length:37},(_,i)=>shift(TODAY.slice(0,7),i-12)),...s.tx.map(t=>t.date.slice(0,7)),...s.fundEntries.map(e=>e.date.slice(0,7)),...s.liabilities.flatMap(l=>l.schedule?.rows.map(r=>r.date.slice(0,7))||[]),...s.lecturer.semester.entries.map(e=>e.date.slice(0,7)),...s.academic.publications.filter(p=>p.expectedDate).map(p=>p.expectedDate.slice(0,7)),...s.lecturer.calendar.flatMap(e=>[e.start.slice(0,7),e.end.slice(0,7)]),...Object.keys(s.lecturer.monthly.overrides),...Object.keys(s.lecturer.meal.overrides)])].sort().reverse();
  const inTabs=TABS.some(t=>t[0]===page);
  return html`<div className="app"><a href="#content" className="skip-link">Lewati ke konten</a>
    <aside><${Logo}/><${NavGroups} page=${page} go=${go}/><div className="side-bottom"><p className="sub">FINORA · V10.1.0</p></div></aside>
    <main id="content">
      <div className="mobile mobile-brand"><${Logo}/></div>
      <header>
        <div><h1>${page==='Ringkasan'?'Ringkasan keuangan':page}</h1><p className="sub">${s.demo===false?"Data pribadi":"Data contoh / lama"}${storageOK?', tersimpan di peramban ini':''}</p></div>
        <div className="tools"><${ThemeControl}/>
          ${READY.includes(page)&&page!=='Akun'&&page!=='Investasi'&&html`<select aria-label="Bulan" value=${month} onChange=${e=>setMonth(e.target.value)}>${months.map(k=>html`<option key=${k} value=${k}>${monthName(k)}</option>`)}</select>`}
          <button className="privacy" onClick=${toggle} aria-pressed=${hide} aria-label=${hide?'Tampilkan nominal':'Sembunyikan nominal'}>
            <${Icon} n=${hide?'off':'eye'}/><span>${hide?'Tampilkan':'Sembunyikan'}</span></button>
        </div>
      </header>
      ${(!storageOK||recoveryProblem)&&html`<p className="err note" role="alert">${recoveryProblem||'Penyimpanan peramban tidak tersedia. Perubahan tidak akan disimpan.'}</p>`}
      ${updateReady&&!modal&&html`<button className="btn" onClick=${window.finoraPwa.update}>Update tersedia · Muat ulang setelah menyimpan</button>`}
      ${note&&html`<p className="err note" role="alert">${note}</p>`}
      ${page==='Ringkasan'?html`<div>
          <div className="dashboard-top"><${NetWorth} go=${go} c=${c} m=${m}/><section className="card quick-card"><div className="toolbar"><h2>Aksi cepat</h2></div><${QuickActions} openTx=${openTx} go=${go} hasAccounts=${s.accounts.length>0}/>${!s.accounts.length&&html`<p className="sub">Tambahkan akun untuk mulai mencatat transaksi.</p>`}</section></div><div className="toolbar portfolio-jump"><span className="sub">Nilai investasi <b className="n">${m(sum(s.accounts.filter(investment),a=>valueOf(s,a)))}</b></span><button className="link" onClick=${()=>go('Investasi')}>Lihat portofolio</button></div>
          <${MonthSummary} c=${c} m=${m}/><div className="grid dashboard-charts"><${CashFlow} flow=${c.flow} m=${m}/><${Allocation} c=${hide?{...c,prices:'Disembunyikan'}:c} m=${m}/></div><div className="grid dashboard-goals"><${Goals} c=${c} m=${m} go=${go}/><${Recent} s=${s} m=${m} go=${go}/></div><div className="dashboard-lower"><section className="card"><div className="toolbar"><h2>Proyeksi pendapatan</h2><button className="link" onClick=${()=>go('Remunerasi')}>Lihat proyeksi</button></div><div className="portfolio-stats"><div><span className="sub">Aktual + estimasi bulan ini</span><b className="n">${m(c.income+c.pending)}</b></div><div><span className="sub">Belum diterima</span><b className="n">${m(c.pending)}</b></div></div></section><section className="card stack"><div className="toolbar"><h2>Cicilan · ${monthName(month,{month:'long'})}</h2><button className="link" onClick=${()=>go('Cicilan')}>Kelola cicilan</button></div><div className="portfolio-stats"><div><span className="sub">Pembayaran aktual</span><b className="n">${m(c.debtSummary.actual)}</b></div><div><span className="sub">Sisa tagihan terjadwal</span><b className="n">${m(c.debtSummary.due)}</b></div></div>${c.debtSummary.overdue>0&&html`<p className="sub err">Terlambat: ${m(c.debtSummary.overdue)}</p>`} ${c.debtSummary.noSchedule>0&&html`<p className="sub">${c.debtSummary.noSchedule} utang aktif belum memiliki jadwal.</p>`}</section>
          <section className="card"><div className="toolbar"><h2>Publikasi & P3</h2><button className="link" onClick=${()=>go('Publikasi & P3')}>Kelola publikasi</button></div><div className="portfolio-stats"><div><span className="sub">P3 diterima · bulan dipilih</span><b className="n">${m(sum(s.academic.receipts,r=>r.date.startsWith(month)?r.amount:0))}</b></div><div><span className="sub">Sisa estimasi artikel (semua periode)</span><b className="n">${m(sum(s.academic.publications,p=>publicationStats(s,p).pending))}</b></div></div><p className="sub">Estimasi belum menjadi aset.</p></section>
          <section className="card"><div className="toolbar"><h2>Simulasi keuangan</h2><button className="link" onClick=${()=>go('Simulator')}>Buka simulator</button></div><p className="sub">Uji target tabungan, perubahan pendapatan, pembelian, cicilan, dan proyeksi net worth tanpa mengubah catatan keuangan.</p></section></div>
        </div>`
      :page==='Akun'?html`<${Accounts} s=${s} m=${m} c=${c} openAcc=${openAcc} openTx=${openTx} delAcc=${delAcc} reset=${reset} go=${go}/>`
      :page==='Pemasukan'?html`<${Income} s=${s} m=${m} c=${c} month=${month} openTx=${openTx} openSrc=${openSrc} delSrc=${delSrc} go=${go} toggleClosed=${toggleClosed}/>`
      :page==='Anggaran'?html`<${Budget} s=${s} m=${m} c=${c} hide=${hide} month=${month} setPct=${setPct} setNominal=${setNominal} switchMode=${switchMode} openAllocation=${openAllocation} applyTpl=${applyTpl} openTpl=${openTpl} toggleEst=${toggleEst} openDest=${openDest} openRec=${openRec} delRec=${id=>drop('recurring',id)} openTx=${openTx}/>`
      :page==='Transaksi'?html`<${Transactions} s=${s} m=${m} month=${month} openTx=${openTx} delTx=${delTx}/>`
      :['Tujuan keuangan','Sinking fund'].includes(page)?html`<${FundsPage} key=${page} s=${s} m=${m} month=${month} kind=${page==='Sinking fund'?'sinking':'goal'} openFund=${openFund} openEntry=${openEntry} deleteEntry=${deleteEntry} archiveFund=${archiveFund} deleteFund=${deleteFund} go=${go}/>`
      :page==='Kekayaan bersih'?html`<${Overview} s=${s} c=${c} m=${m} go=${go}/>`
      :page==='Investasi'?html`<${Portfolio} delAcc=${delAcc} archive=${a=>patchAccount(a,{archived:!a.archived})} s=${s} m=${m} hide=${hide} openAcc=${openAcc} openPrice=${openPrice} openBasis=${openBasis} openTrade=${openTrade} deleteTrade=${deleteTrade} convertLegacy=${convertLegacy} go=${go}/>`
      :page==='Cicilan'?html`<${Installments} s=${s} m=${m} hide=${hide} month=${month} openLoan=${openLoan} openSchedule=${openSchedule} editDue=${editDue} openPayment=${openPayment} removePayment=${removePayment} archiveLoan=${archiveLoan} deleteLoan=${deleteLoan} go=${go}/>`
      :page==='Uang makan'?html`<${MealPage} s=${s} m=${m} month=${month} openMeal=${openMeal} openCal=${openCal} removeCal=${removeCal} openMealOverride=${openMealOverride} clearMealOverride=${clearMealOverride} go=${go} setMonth=${setMonth}/>`
      :page==='Remunerasi'?html`<${RemunPage} s=${s} m=${m} month=${month} openMonthly=${openMonthly} openMonthOverride=${openMonthOverride} removeMonthOverride=${removeMonthOverride} openSemester=${openSemester} openSemesterEntry=${openSemesterEntry} removeSemesterEntry=${removeSemesterEntry} go=${go} toggleClosed=${toggleClosed} setMonth=${setMonth}/>`
      :page==='Publikasi & P3'?html`<${Publications} s=${s} m=${m} month=${month} go=${go} openAcademic=${openAcademic} openPublication=${openPublication} deletePublication=${deletePublication} openReceipt=${openReceipt} removeReceipt=${removeReceipt} openP3Allocation=${openP3Allocation} removeP3Allocation=${removeP3Allocation}/>`
      :page==='Simulator'?html`<${SimView} key=${month} s=${s} m=${m} hide=${hide} month=${month} go=${go}/>`
       :page==='Laporan'?html`<${Reports} s=${s} m=${m} month=${month} hide=${hide}/>`
      :page==='Pengaturan'?html`<div className="stack settings-v10"><label className="card">Bahasa<select value=${language} onChange=${e=>{save('language',e.target.value);location.reload()}}><option value="system">System default</option><option value="id">Bahasa Indonesia</option><option value="en">English</option></select></label><section className="card stack"><${Logo}/><h2>Data & backup</h2><p className="sub">FINORA V10.1.0 · Backup JSON kompatibel skema v2. Semua ledger disimpan di browser, bukan server. File backup tidak terenkripsi: jangan unggah ke GitHub atau bagikan.</p><button className="btn primary" onClick=${backup}>Ekspor backup JSON</button><label>Impor backup JSON (mengganti ledger)<input type="file" accept=".json,application/json" onChange=${restore}/></label><div className="report-actions"><button className="btn" onClick=${exportRecovery}>Unduh snapshot sebelum penggantian</button><button className="btn" onClick=${recover}>Pulihkan snapshot lokal</button></div><p className="sub">Satu snapshot sebelumnya dibuat saat impor/reset. Simpan backup di luar browser secara rutin.</p></section>
      <section className="card stack"><h2>Integritas keuangan</h2><button className="btn" onClick=${checkData}>Periksa integritas ledger</button>${integrityWarnings(s).map(w=>html`<p key=${w} className="sub note">${w}</p>`)}${!integrityWarnings(s).length&&html`<p className="sub">Tidak ada peringatan rekonsiliasi yang terdeteksi.</p>`}<p className="sub">Pemeriksaan tidak dapat memastikan saldo rekening eksternal atau kebenaran harga pasar.</p></section>
      <section className="card stack"><h2>Offline & penyimpanan</h2><${PwaStatus}/><button className="btn" onClick=${requestPersistent}>Minta penyimpanan persisten</button><p className="sub">Install dari menu browser jika tersedia. HTTPS atau localhost diperlukan untuk offline. Penyimpanan lokal tidak disinkronkan antar perangkat.</p><a className="link" href="assets/branding/brand-guidelines.webp" target="_blank" rel="noopener">Lihat pedoman brand FINORA</a></section>
      <section className="card stack"><h2>Penggantian data</h2><${Confirm} label="Mulai dari nol (hapus seluruh data)" onYes=${()=>update(blank(),true)}/><${Confirm} label="Muat data contoh (ganti seluruh data)" onYes=${reset}/></section></div>`
      :page==='Lainnya'?html`<section className="card more-menu"><${NavGroups} page=${page} go=${go}/></section>`
      :html`<section className="card"><h2>Segera hadir</h2><p className="sub">Modul ${page} belum dibangun.</p></section>`}
    </main>
    <nav className="bottom">${TABS.map(([p,icon,label])=>html`<button key=${p} className=${p==='Tambah'?'add-tab':page===p||(p==='Lainnya'&&!inTabs)?'on':''} aria-label=${label} onClick=${()=>p==='Tambah'?setModal({kind:'quick'}):go(p)}>
      <${Icon} n=${icon}/>${label}${!READY.includes(p)&&p!=='Lainnya'&&p!=='Tambah'&&html`<small>segera</small>`}</button>`)}</nav>
    ${modal?.kind==='quick'?html`<div className="modal" onClick=${e=>e.target===e.currentTarget&&setModal(null)}><section className="card sheet" role="dialog" tabIndex="-1" ref=${focusDialog} aria-modal="true" aria-label="Aksi cepat" onKeyDown=${e=>dialogKeys(e,()=>setModal(null))}><div className="toolbar"><h2>Aksi cepat</h2><button className="btn" onClick=${()=>setModal(null)}>Tutup</button></div><${QuickActions} openTx=${openTx} go=${go} hasAccounts=${s.accounts.length>0} onClose=${()=>setModal(null)}/></section></div>`:modal&&html`<${Form} hide=${hide} title=${modal.title} init=${modal.init} fields=${modal.fields||(modal.kind==='tx'?txFields(s,m):accFields(s))} onSave=${modal.onSave||(modal.kind==='tx'?saveTx:saveAcc)} onClose=${()=>setModal(null)}/>`}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);

function Overview({s,c,m,go}){
  const holdings=s.accounts.filter(investment);
  const total=list=>sum(list,a=>valueOf(s,a));
  const row=(label,value,page,id)=>html`<button className="row worth-row" key=${id||label} onClick=${()=>{
    go(page);
    if(id)requestAnimationFrame(()=>document.getElementById('item-'+id)?.scrollIntoView({block:'center'}));
  }}><span>${id?personal(label):label}</span><b className="n">${m(value)} ›</b></button>`;
  const allocation=by=>[...new Set(holdings.map(by))].map(k=>row(k,total(holdings.filter(a=>by(a)===k)),'Investasi'));
  return html`<div className="stack">
    <section className="hero"><span>Kekayaan bersih</span><strong className="big n">${m(c.net)}</strong>
      <div className="split"><div>Total aset<br/>${m(c.assets)}</div><div>Total liabilitas<br/>${m(c.debts)}</div></div>
    </section>
    <section className="card"><h2>Komposisi aset</h2>
      ${row('Kas & bank',total(s.accounts.filter(a=>a.cls==='Kas & bank')),'Akun')}
      ${row('Investasi',total(holdings),'Investasi')}
      ${row('Lainnya',total(s.accounts.filter(a=>!investment(a)&&a.cls!=='Kas & bank')),'Akun')}
    </section>
    <div className="grid"><section className="card"><h2>Kategori</h2>${allocation(a=>category(a.cls))}</section>
    <section className="card"><h2>Mata uang</h2>${allocation(quoteCurrency)}</section></div>
    <section className="card"><h2>Akun</h2>${s.accounts.map(a=>row(a.name,valueOf(s,a),investment(a)&&!a.archived?'Investasi':'Akun',a.id))}</section>
    <section className="card"><h2>Cicilan</h2>${s.liabilities.map(l=>row(l.name,owed(s.tx,l),'Cicilan',l.id))}</section>
    <button className="btn" onClick=${()=>go('Ringkasan')}>Beranda</button>
  </div>`;
}
