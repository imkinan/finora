const language=(()=>{try{return JSON.parse(localStorage.getItem('finora.language'))||'system'}catch{return 'system'}})();
const locale=(language==='system'?navigator.language:language).startsWith('id')?'id-ID':'en-US';
document.documentElement.lang=locale;
const translations=new Map(Object.entries(english));
for(const [key,label] of `
Ringkasan|Overview
Akun|Accounts
Transaksi|Transactions
Pemasukan|Income
Pengeluaran|Expenses
Anggaran|Budget
Tujuan keuangan|Financial goals
Sinking fund|Sinking funds
Investasi|Investments
Cicilan|Installments
Uang makan|Meal allowance
Remunerasi|Remuneration
Publikasi & P3|Publications & P3
Laporan|Reports
Pengaturan|Settings
Beranda|Home
Aktivitas|Activity
Tambah|Add
Tujuan|Goals
Lainnya|More
Bahasa|Language
Kekayaan bersih|Net worth
Total aset|Total assets
Total liabilitas|Total liabilities
Komposisi aset|Asset mix
Kas & bank|Cash & bank
Mata uang|Currency
Kategori|Category
Tambah akun|Add account
Ubah akun|Edit account
Nama akun / instrumen|Account / instrument name
Sederhana|Simple
Lanjutan|Advanced
Mata uang instrumen (nilai dalam Rp)|Instrument currency (enter IDR amounts)
Mata uang harga|Price currency
Nilai saat ini (Rp)|Current value (IDR)
Nilai saat ini|Current value
Ticker (opsional)|Ticker (optional)
Catatan (opsional)|Notes (optional)
Total modal dari saldo awal (Rp, opsional)|Opening cost (IDR, optional)
Kosongkan jika tidak tahu. Modal tidak sama dengan nilai pasar saat ini.|Leave blank if unknown. Cost may differ from market value.
Simpan|Save
Batal|Cancel
Hapus|Delete
Arsipkan|Archive
Arsip|Archive
Pulihkan|Restore
Ubah|Edit
Tutup|Close
+ Tambah investasi|+ Add investment
Kepemilikan|Holdings
Semua instrumen|All instruments
Belum ada instrumen|No holdings yet
Belum diketahui|Unknown
Modal tersisa|Remaining cost
Harga rata-rata (Rp)|Average price (IDR)
Saldo tercatat|Recorded balance
Kuantitas|Quantity
Penilaian|Valuation
Nilai IDR|IDR value
Harga pasar / kurs|Market price / rate
Belum direalisasi|Unrealized
Terealisasi|Realized
Riwayat tercatat|Recorded history
+ Beli / top up|+ Buy / top up
Jual / cairkan|Sell / redeem
Perbarui nilai|Update value
Perbarui harga|Update price
Atur snapshot modal|Set cost basis
Ubah instrumen|Edit instrument
Aktifkan unit|Enable units
RDPU · Pasar uang|RDPU · Money market fund
RDPT · Pendapatan tetap|RDPT · Fixed income fund
Reksa dana saham|Equity fund
Reksa dana campuran|Balanced fund
Saham Indonesia|Indonesian stocks
Saham AS|US stocks
ETF Indonesia|Indonesian ETFs
ETF global|Global ETFs
Emas|Gold
Valuta asing|Foreign currency
SBN · Obligasi pemerintah|SBN · Government bonds
Obligasi lain|Other bonds
Investasi lainnya|Other investments
Tabungan USD|USD savings
Hapus permanen? Nilai aset keluar dari kekayaan bersih. Tidak ada penjualan atau perubahan kas.|Delete permanently? This removes the asset from net worth without a sale or cash movement.
Instrumen terhubung. Arsipkan untuk menjaga riwayat dan saldo.|Linked instrument. Archive it to keep history and balances intact.
Isi saldo awal yang valid.|Enter a valid opening balance.
Isi nama dan kategori akun.|Enter a name and category.
Update tersedia · Muat ulang setelah menyimpan|Update available · Reload after saving
Transfer internal|Internal transfer
Penyesuaian saldo|Balance adjustment
Bayar pokok utang|Principal payment
Tempat tinggal|Housing
Makan|Food
Transportasi|Transport
Tagihan|Bills
Kebutuhan|Essentials
Tabungan|Savings
Pakaian|Clothing
Dana darurat|Emergency fund
Cadangan tunai|Cash reserve
Aksi cepat|Quick actions
Bulan|Month
Tanggal|Date
Jenis|Type
Nominal (Rp)|Amount (IDR)
Keterangan|Description
Data & backup|Data & backup
`.trim().split('\n').map(line=>line.split("|")))translations.set(key,label);
function tr(value){
  if(locale!=='en-US'||typeof value!=='string')return value;
  const key=value.trim();
  if(translations.has(key))return value.replace(key,()=>translations.get(key));
  // Translate the interface part of composite titles, retaining literal names.
  const title=key.match(/^(.+?) · (.+)$/);
  if(title&&translations.has(title[1]))return translations.get(title[1])+' · '+title[2];
  const message=key.match(/^(Impor gagal|Pemulihan gagal|Audit gagal|Perubahan tidak disimpan): (.+)$/);
  if(message)return tr(message[1])+': '+tr(message[2]);
  const fragment=key.match(/^(· Return belum direalisasi|· hasil terealisasi|· biaya|Saldo bebas|Kuantitas saat ini|Nilai Rp lama|Maksimal|Nominal|Persen) (.+)$/);
  if(fragment)return value.replace(fragment[1],tr(fragment[1]));
  const quantity=key.match(/^(Jumlah unit|Jumlah|Saldo sebenarnya saat ini) \((.+)\)$/);
  if(quantity)return tr(quantity[1])+' ('+tr(quantity[2])+')';
  return value;
}
function localizedElement(type,props,...children){
  if(typeof type==='string'&&locale==='en-US'){
    props={...props};
    for(const k of ['aria-label','placeholder','title'])if(props[k])props[k]=tr(props[k]);
    children=children.map(child=>child instanceof String?String(child):tr(child));
  }
  return React.createElement(type,props,...children);
}
